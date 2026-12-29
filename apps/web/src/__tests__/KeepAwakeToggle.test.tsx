import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { KeepAwakeToggle } from "@/components/keep-awake-toggle";

class FakeSentinel extends EventTarget {
  released = false;
  release = vi.fn(async () => {
    if (this.released) return;
    this.released = true;
    this.dispatchEvent(new Event("release"));
  });
}

let locks: FakeSentinel[];
let request: ReturnType<typeof vi.fn>;
let visibility: DocumentVisibilityState;

async function setVisibility(state: DocumentVisibilityState) {
  await act(async () => {
    visibility = state;
    // Browsers release the lock when the page is hidden
    if (state === "hidden") await locks.at(-1)?.release();
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

async function clickToggle() {
  await act(async () => {
    fireEvent.click(screen.getByRole("switch", { name: "Keep screen on" }));
  });
}

describe("KeepAwakeToggle", () => {
  beforeEach(() => {
    locks = [];
    visibility = "visible";
    request = vi.fn(async () => {
      const lock = new FakeSentinel();
      locks.push(lock);
      return lock;
    });
    Object.defineProperty(navigator, "wakeLock", {
      value: { request },
      configurable: true,
    });
    vi.spyOn(document, "visibilityState", "get").mockImplementation(
      () => visibility,
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, "wakeLock");
  });

  it("renders nothing when the browser has no wake lock support", () => {
    Reflect.deleteProperty(navigator, "wakeLock");
    render(<KeepAwakeToggle />);
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("is off by default, then acquires and releases the lock", async () => {
    render(<KeepAwakeToggle />);
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(request).not.toHaveBeenCalled();

    await clickToggle();
    expect(request).toHaveBeenCalledWith("screen");
    expect(screen.getByRole("switch")).toBeChecked();

    await clickToggle();
    expect(locks[0].released).toBe(true);
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("re-acquires the lock when the page becomes visible again", async () => {
    render(<KeepAwakeToggle />);
    await clickToggle();
    await setVisibility("hidden");
    expect(screen.getByRole("switch")).toBeChecked();
    await setVisibility("visible");
    expect(request).toHaveBeenCalledTimes(2);
    expect(locks[1].released).toBe(false);
  });

  it("releases the lock on unmount", async () => {
    const { unmount } = render(<KeepAwakeToggle />);
    await clickToggle();
    unmount();
    expect(locks[0].released).toBe(true);
  });

  it("releases a lock that is granted after unmount", async () => {
    const lock = new FakeSentinel();
    let grant!: (l: FakeSentinel) => void;
    request.mockReturnValueOnce(new Promise((r) => (grant = r)));
    const { unmount } = render(<KeepAwakeToggle />);
    await clickToggle();
    unmount();
    await act(async () => grant(lock));
    expect(lock.released).toBe(true);
  });

  it("switches off with a message when the request is refused", async () => {
    request.mockRejectedValueOnce(new Error("NotAllowedError"));
    render(<KeepAwakeToggle />);
    await clickToggle();
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("switches off when the system drops the lock while visible", async () => {
    render(<KeepAwakeToggle />);
    await clickToggle();
    await act(async () => locks[0].release());
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
