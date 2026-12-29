import base64
import io
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi import HTTPException
from httpx import AsyncClient
from PIL import Image
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import create_access_token, hash_password
from app.models import User
from app.services.ai_service import MAX_IMAGE_DIMENSION, AIService

pytestmark = pytest.mark.anyio


# --- Helpers ---


async def create_family_with_member(client: AsyncClient, auth_headers: dict) -> str:
    resp = await client.post(
        "/v1/families", json={"name": "AI Test Family"}, headers=auth_headers
    )
    return resp.json()["id"]


def _make_mock_anthropic(response_text: str = '[{"content": "Milk"}, {"content": "Eggs"}]'):
    """Create a mock AsyncAnthropic client."""
    mock_client = MagicMock()
    mock_message = MagicMock()
    mock_message.content = [MagicMock(text=response_text)]
    mock_message.usage.input_tokens = 1000
    mock_message.usage.output_tokens = 50
    mock_client.messages = MagicMock()
    mock_client.messages.create = AsyncMock(return_value=mock_message)
    return mock_client


def _encode(img: Image.Image, fmt: str = "JPEG", **save_options) -> bytes:
    buf = io.BytesIO()
    img.save(buf, format=fmt, **save_options)
    return buf.getvalue()


SMALL_JPEG = _encode(Image.new("RGB", (20, 20), "white"))


# --- Tests ---


@patch("app.services.ai_service.anthropic.AsyncAnthropic")
async def test_image_to_list_success(
    mock_cls, client: AsyncClient, auth_headers: dict
):
    mock_cls.return_value = _make_mock_anthropic()
    fid = await create_family_with_member(client, auth_headers)

    resp = await client.post(
        f"/v1/families/{fid}/ai/image-to-list",
        headers=auth_headers,
        files={"image": ("test.jpg", SMALL_JPEG, "image/jpeg")},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["items"]) == 2
    assert data["items"][0]["content"] == "Milk"
    assert data["items"][1]["content"] == "Eggs"
    assert data["input_tokens"] == 1000
    assert data["output_tokens"] == 50


@patch("app.services.ai_service.anthropic.AsyncAnthropic")
async def test_image_to_list_with_markdown_fences(
    mock_cls, client: AsyncClient, auth_headers: dict
):
    mock_cls.return_value = _make_mock_anthropic(
        '```json\n[{"content": "Bread"}]\n```'
    )
    fid = await create_family_with_member(client, auth_headers)

    resp = await client.post(
        f"/v1/families/{fid}/ai/image-to-list",
        headers=auth_headers,
        files={"image": ("test.jpg", SMALL_JPEG, "image/jpeg")},
    )
    assert resp.status_code == 200
    assert resp.json()["items"][0]["content"] == "Bread"


@patch("app.services.ai_service.anthropic.AsyncAnthropic")
async def test_image_to_list_with_list_type(
    mock_cls, client: AsyncClient, auth_headers: dict
):
    mock_cls.return_value = _make_mock_anthropic()
    fid = await create_family_with_member(client, auth_headers)

    resp = await client.post(
        f"/v1/families/{fid}/ai/image-to-list",
        headers=auth_headers,
        files={"image": ("test.jpg", SMALL_JPEG, "image/jpeg")},
        data={"list_type": "grocery"},
    )
    assert resp.status_code == 200


async def test_image_to_list_unsupported_type(
    client: AsyncClient, auth_headers: dict
):
    fid = await create_family_with_member(client, auth_headers)

    resp = await client.post(
        f"/v1/families/{fid}/ai/image-to-list",
        headers=auth_headers,
        files={"image": ("test.txt", b"hello", "text/plain")},
    )
    assert resp.status_code == 400
    assert "Unsupported image type" in resp.json()["detail"]


async def test_image_to_list_too_large(
    client: AsyncClient, auth_headers: dict
):
    fid = await create_family_with_member(client, auth_headers)

    big_image = b"\xff\xd8\xff\xe0" + b"\x00" * (11 * 1024 * 1024)
    resp = await client.post(
        f"/v1/families/{fid}/ai/image-to-list",
        headers=auth_headers,
        files={"image": ("big.jpg", big_image, "image/jpeg")},
    )
    assert resp.status_code == 400
    assert "too large" in resp.json()["detail"]


@patch("app.services.ai_service.anthropic.AsyncAnthropic")
async def test_image_to_list_malformed_response(
    mock_cls, client: AsyncClient, auth_headers: dict
):
    mock_cls.return_value = _make_mock_anthropic("This is not JSON at all")
    fid = await create_family_with_member(client, auth_headers)

    resp = await client.post(
        f"/v1/families/{fid}/ai/image-to-list",
        headers=auth_headers,
        files={"image": ("test.jpg", SMALL_JPEG, "image/jpeg")},
    )
    assert resp.status_code == 422
    assert "Could not extract" in resp.json()["detail"]


@patch("app.services.ai_service.anthropic.AsyncAnthropic")
async def test_image_to_list_rate_limit(
    mock_cls, client: AsyncClient, auth_headers: dict
):
    mock_cls.return_value = _make_mock_anthropic()
    fid = await create_family_with_member(client, auth_headers)

    # Send 11 requests (limit is 10)
    for i in range(11):
        resp = await client.post(
            f"/v1/families/{fid}/ai/image-to-list",
            headers=auth_headers,
            files={"image": ("test.jpg", SMALL_JPEG, "image/jpeg")},
        )
        if i < 10:
            assert resp.status_code == 200
        else:
            assert resp.status_code == 429
            assert "rate limit" in resp.json()["detail"].lower()


async def test_image_to_list_unauthenticated(client: AsyncClient):
    resp = await client.post(
        "/v1/families/00000000-0000-0000-0000-000000000000/ai/image-to-list",
        files={"image": ("test.jpg", SMALL_JPEG, "image/jpeg")},
    )
    assert resp.status_code in (401, 403)


async def test_image_to_list_non_member(
    client: AsyncClient, auth_headers: dict, db: AsyncSession
):
    # Create family with first user
    fid = await create_family_with_member(client, auth_headers)

    # Create second user who is NOT a member
    user2 = User(
        email="other@example.com",
        username="otheruser",
        password_hash=hash_password("password123"),
    )
    db.add(user2)
    await db.commit()
    await db.refresh(user2)
    token2, _ = create_access_token(user2.id)
    headers2 = {"Authorization": f"Bearer {token2}"}

    resp = await client.post(
        f"/v1/families/{fid}/ai/image-to-list",
        headers=headers2,
        files={"image": ("test.jpg", SMALL_JPEG, "image/jpeg")},
    )
    assert resp.status_code == 403


# --- Image preparation: resizing and metadata removal ---


def _prepare(image_bytes: bytes) -> Image.Image:
    prepared = Image.open(io.BytesIO(AIService._prepare_image(image_bytes)))
    prepared.load()
    assert prepared.format == "JPEG"
    assert prepared.mode == "RGB"
    return prepared


def test_prepare_downscales_large_image():
    prepared = _prepare(_encode(Image.new("RGB", (4000, 3000), "red")))
    assert prepared.size == (MAX_IMAGE_DIMENSION, 1536)


def test_prepare_keeps_small_image_size():
    assert _prepare(_encode(Image.new("RGB", (200, 150), "red"))).size == (200, 150)


def test_prepare_flattens_transparency_onto_white():
    """Dark text on a transparent background must stay readable."""
    img = Image.new("RGBA", (40, 40), (0, 0, 0, 0))
    img.paste((0, 0, 0, 255), (0, 0, 16, 40))
    prepared = _prepare(_encode(img, "PNG"))
    assert max(prepared.getpixel((4, 20))) < 30
    assert min(prepared.getpixel((36, 20))) > 225


def test_prepare_applies_exif_orientation():
    """Phones store rotation in EXIF, so it must be applied before EXIF is dropped."""
    exif = Image.Exif()
    exif[0x0112] = 6  # Orientation: rotate 90 degrees clockwise to display
    img = Image.new("RGB", (64, 32), "white")
    img.paste("black", (0, 0, 32, 32))  # left half ends up on top
    prepared = _prepare(_encode(img, exif=exif))
    assert prepared.size == (32, 64)
    assert max(prepared.getpixel((16, 8))) < 30
    assert min(prepared.getpixel((16, 56))) > 225


@pytest.mark.parametrize("feature", ["image-to-list", "image-to-schedule"])
@pytest.mark.parametrize("fmt", ["JPEG", "PNG", "WEBP", "HEIF"])
@patch("app.services.ai_service.anthropic.AsyncAnthropic")
async def test_metadata_is_not_sent_to_anthropic(
    mock_cls, fmt: str, feature: str, client: AsyncClient, auth_headers: dict
):
    mock_client = _make_mock_anthropic("[]")
    mock_cls.return_value = mock_client
    exif = Image.Exif()
    exif[0x010F] = "SECRET-camera"
    exif.get_ifd(0x8825).update({1: "N", 2: (51.0, 30.0, 0.0), 29: "SECRET-gps"})
    options = {"exif": exif}
    if fmt == "JPEG":
        options |= {"comment": b"SECRET-comment", "xmp": b"<x>SECRET-xmp</x>"}
    elif fmt == "WEBP":
        options |= {"xmp": b"<x>SECRET-xmp</x>"}
    original = _encode(Image.new("RGB", (20, 20), "white"), fmt, **options)
    # Guard against a vacuous test: the upload really does carry the metadata
    assert b"SECRET-camera" in original
    assert b"SECRET-gps" in original
    fid = await create_family_with_member(client, auth_headers)

    resp = await client.post(
        f"/v1/families/{fid}/ai/{feature}",
        headers=auth_headers,
        files={"image": ("photo", original, f"image/{fmt.lower()}")},
    )

    assert resp.status_code == 200
    source = mock_client.messages.create.await_args.kwargs["messages"][0]["content"][0]["source"]
    assert source["media_type"] == "image/jpeg"
    sent = base64.b64decode(source["data"])
    assert b"SECRET" not in sent
    sent_image = Image.open(io.BytesIO(sent))
    assert not sent_image.getexif()
    assert not {"exif", "xmp", "comment"} & sent_image.info.keys()


@pytest.mark.parametrize("keep", [0.1, 0.5, 0.9])
def test_truncated_heic_is_rejected_cleanly(keep: float):
    original = _encode(Image.effect_noise((200, 200), 50).convert("RGB"), "HEIF")
    with pytest.raises(HTTPException) as exc_info:
        AIService._prepare_image(original[: int(len(original) * keep)])
    assert exc_info.value.status_code == 400


@patch("app.services.ai_service.anthropic.AsyncAnthropic")
async def test_unreadable_image_is_rejected_not_forwarded(
    mock_cls, client: AsyncClient, auth_headers: dict
):
    """If we can't strip an image, it must never be sent as-is."""
    mock_client = _make_mock_anthropic()
    mock_cls.return_value = mock_client
    fid = await create_family_with_member(client, auth_headers)

    resp = await client.post(
        f"/v1/families/{fid}/ai/image-to-list",
        headers=auth_headers,
        files={"image": ("photo.heic", b"not decodable", "image/heic")},
    )

    assert resp.status_code == 400
    assert "Could not read this image" in resp.json()["detail"]
    mock_client.messages.create.assert_not_called()
