import { describe, expect, it, vi } from "vitest";
import { focusMainContentOnRouteChange } from "./focusMainContent";

describe("focusMainContentOnRouteChange", () => {
  it("focuses the main landmark only when the route changes", () => {
    const focus = vi.fn();
    const mainContent = { focus };

    expect(
      focusMainContentOnRouteChange("/karnel", "/karnel", mainContent)
    ).toBe(false);
    expect(focus).not.toHaveBeenCalled();

    expect(
      focusMainContentOnRouteChange("/karnel", "/termux", mainContent)
    ).toBe(true);
    expect(focus).toHaveBeenCalledOnce();
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });
});
