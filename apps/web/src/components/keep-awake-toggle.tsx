"use client";

import { useWakeLock } from "@/hooks/useWakeLock";

export function KeepAwakeToggle() {
  const { isSupported, isEnabled, error, toggle } = useWakeLock();

  if (!isSupported) return null;

  return (
    <div className="mt-2">
      <button
        type="button"
        role="switch"
        aria-checked={isEnabled}
        onClick={toggle}
        className="flex items-center gap-2 py-1 text-sm text-gray-600"
      >
        <span
          aria-hidden="true"
          className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
            isEnabled ? "bg-indigo-600" : "bg-gray-300"
          }`}
        >
          <span
            className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
              isEnabled ? "translate-x-4" : ""
            }`}
          />
        </span>
        Keep screen on
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
