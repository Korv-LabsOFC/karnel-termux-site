import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react", () => ({
  useCallback: (callback: unknown) => callback,
  useEffect: () => {},
  useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => string) =>
    getSnapshot(),
}));

describe("navigation notifications", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("notifies pending work of both new and same-page navigation requests", async () => {
    const browser = Object.assign(new EventTarget(), {
      location: { pathname: "/terms" },
      history: { pushState: vi.fn() },
    });
    vi.stubGlobal("window", browser);
    const { NAVIGATION_EVENT } = await import("./transitionController");
    const useTransitionLocation = (await import("./useTransitionLocation"))
      .default;
    const notified = vi.fn();
    browser.addEventListener(NAVIGATION_EVENT, notified);
    const [, navigate] = useTransitionLocation();

    navigate("/terms");
    expect(notified).toHaveBeenCalledTimes(1);
    expect(browser.history.pushState).not.toHaveBeenCalled();

    navigate("/");
    expect(notified).toHaveBeenCalledTimes(2);
    expect(browser.history.pushState).toHaveBeenCalledWith(null, "", "/");
  });
});
