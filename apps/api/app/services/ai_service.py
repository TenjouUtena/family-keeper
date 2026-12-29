import asyncio
import base64
import io
import json
import logging
import time
from uuid import UUID

import anthropic
from fastapi import HTTPException, status
from PIL import Image, ImageOps
from pillow_heif import register_heif_opener

from app.config import settings
from app.core.redis import get_redis

logger = logging.getLogger(__name__)

register_heif_opener()  # Lets Pillow read HEIC/HEIF, the iPhone default

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"}
MAX_IMAGE_SIZE = 10 * 1024 * 1024  # 10 MB
MAX_API_IMAGE_SIZE = 4_800_000  # Stay under Claude's 5MB base64 limit
MAX_IMAGE_DIMENSION = 2048  # Max width/height — larger is unnecessary for list extraction


class AIService:
    def __init__(self):
        self.client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)

    async def check_rate_limit(self, family_id: UUID) -> None:
        """10 requests per family per hour, sliding window via Redis sorted set."""
        redis = await get_redis()
        key = f"ratelimit:ai:{family_id}"
        now = time.time()
        window = 3600  # 1 hour

        pipe = redis.pipeline()
        pipe.zremrangebyscore(key, 0, now - window)
        pipe.zadd(key, {str(now): now})
        pipe.zcard(key)
        pipe.expire(key, window)
        results = await pipe.execute()

        if results[2] > settings.AI_RATE_LIMIT_PER_HOUR:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="AI rate limit exceeded (10 requests per hour per family)",
            )

    @staticmethod
    def _prepare_image(image_bytes: bytes) -> bytes:
        """Re-encode an image as a metadata-free JPEG that fits Claude's 5MB limit.

        Every photo must go through here before leaving our servers: only pixels are
        kept, so EXIF (GPS location, device, timestamps), XMP and comments are dropped.
        """
        try:
            img = Image.open(io.BytesIO(image_bytes))
            # Orientation lives in EXIF, so apply it before the EXIF is dropped
            img = ImageOps.exif_transpose(img)
            if img.has_transparency_data:
                # Flatten onto white; otherwise dark text on transparency turns black on black
                rgba = img.convert("RGBA")
                img = Image.new("RGB", rgba.size, "white")
                img.paste(rgba, mask=rgba.getchannel("A"))
            else:
                img = img.convert("RGB")
        except (OSError, SyntaxError, ValueError, RuntimeError, Image.DecompressionBombError) as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Could not read this image. Please try a JPEG, PNG or WebP photo.",
            ) from e

        # Pillow writes some leftover info (e.g. JPEG comments) back out on save
        img.info.clear()

        # Downscale if larger than MAX_IMAGE_DIMENSION
        img.thumbnail((MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION), Image.Resampling.LANCZOS)

        # Decrease quality until the base64 form (4/3 the size) is under the limit
        for quality in (85, 70, 50, 30):
            buf = io.BytesIO()
            img.save(buf, format="JPEG", quality=quality, optimize=True)
            data = buf.getvalue()
            if len(data) * 4 / 3 <= MAX_API_IMAGE_SIZE:
                logger.info("Prepared image: %d bytes (quality=%d)", len(data), quality)
                return data

        # Last resort: aggressive resize
        img = img.resize((img.size[0] // 2, img.size[1] // 2), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=50, optimize=True)
        data = buf.getvalue()
        logger.info("Aggressively resized image to %d bytes", len(data))
        return data

    async def image_to_list(
        self,
        image_bytes: bytes,
        list_type: str | None = None,
    ) -> dict:
        """Send image to Claude Vision and extract list items as JSON."""
        # CPU-bound, so keep it off the event loop
        prepared = await asyncio.to_thread(self._prepare_image, image_bytes)
        image_b64 = base64.b64encode(prepared).decode()

        hint = f"This is a {list_type} list. " if list_type else ""
        prompt = (
            f"Extract all items from this image of a list. {hint}"
            "Return a JSON array of objects, each with a 'content' field (the item text) "
            "and an optional 'notes' field for any extra detail. "
            "Return ONLY valid JSON, no other text. Example: "
            '[{"content": "Milk", "notes": "2%"}, {"content": "Eggs"}]'
        )

        message = await self.client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "image",
                            "source": {
                                "type": "base64",
                                "media_type": "image/jpeg",
                                "data": image_b64,
                            },
                        },
                        {"type": "text", "text": prompt},
                    ],
                }
            ],
        )

        logger.info(
            "ai_image_to_list tokens: input=%d output=%d",
            message.usage.input_tokens,
            message.usage.output_tokens,
        )

        raw_text = message.content[0].text.strip()
        # Strip markdown code fences if present
        if raw_text.startswith("```"):
            raw_text = raw_text.split("\n", 1)[1].rsplit("```", 1)[0].strip()

        items = json.loads(raw_text)

        return {
            "items": items,
            "input_tokens": message.usage.input_tokens,
            "output_tokens": message.usage.output_tokens,
        }

    async def image_to_schedule(self, image_bytes: bytes) -> dict:
        """Send image to Claude Vision and extract schedule events as JSON."""
        # CPU-bound, so keep it off the event loop
        prepared = await asyncio.to_thread(self._prepare_image, image_bytes)
        image_b64 = base64.b64encode(prepared).decode()

        prompt = (
            "Extract all scheduled events from this image (calendar, planner, "
            "whiteboard schedule, event flyer, etc). "
            "Return a JSON array of objects, each with:\n"
            '- "title" (string, the event name)\n'
            '- "start_at" (string, ISO 8601 datetime e.g. "2026-04-15T09:00:00", '
            "or date only for all-day events)\n"
            '- "end_at" (string or null, ISO 8601 datetime for end time)\n'
            '- "all_day" (boolean, true if no specific time is given)\n'
            '- "location" (string or null, the venue/place if mentioned)\n'
            '- "notes" (string or null, any extra details)\n'
            "Return ONLY valid JSON, no other text. Example: "
            '[{"title": "Soccer practice", "start_at": "2026-04-15T16:00:00", '
            '"end_at": "2026-04-15T17:30:00", "all_day": false, '
            '"location": "City Park", "notes": "Bring water bottle"}]'
        )

        message = await self.client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "image",
                            "source": {
                                "type": "base64",
                                "media_type": "image/jpeg",
                                "data": image_b64,
                            },
                        },
                        {"type": "text", "text": prompt},
                    ],
                }
            ],
        )

        logger.info(
            "ai_image_to_schedule tokens: input=%d output=%d",
            message.usage.input_tokens,
            message.usage.output_tokens,
        )

        raw_text = message.content[0].text.strip()
        if raw_text.startswith("```"):
            raw_text = raw_text.split("\n", 1)[1].rsplit("```", 1)[0].strip()

        events = json.loads(raw_text)

        return {
            "events": events,
            "input_tokens": message.usage.input_tokens,
            "output_tokens": message.usage.output_tokens,
        }
