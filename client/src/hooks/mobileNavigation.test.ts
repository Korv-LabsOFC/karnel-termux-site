import { describe, expect, it, vi } from "vitest";
import { watchForDesktopNavigationClose } from "./mobileNavigation";

describe("watchForDesktopNavigationClose", () => {
  it("closes once when the viewport crosses into the desktop breakpoint", () => {
    let isDesktop = false;
    let changeListener: (() => void) | undefined;
    const addEventListener = vi.fn(
      (_type: string, listener: () => void) => (changeListener = listener)
    );
    const removeEventListener = vi.fn();
    const mediaQuery = {
      get matches() {
        return isDesktop;
      },
      addEventListener,
      removeEventListener,
    } as unknown as Pick<
      MediaQueryList,
      "matches" | "addEventListener" | "removeEventListener"
    >;
    const closeNavigation = vi.fn();

    const unsubscribe = watchForDesktopNavigationClose(
      mediaQuery,
      closeNavigation
    );

    expect(closeNavigation).not.toHaveBeenCalled();
    expect(addEventListener).toHaveBeenCalledWith(
      "change",
      expect.any(Function)
    );

    changeListener?.();
    expect(closeNavigation).not.toHaveBeenCalled();

    isDesktop = true;
    changeListener?.();
    changeListener?.();
    expect(closeNavigation).toHaveBeenCalledOnce();

    unsubscribe();
    expect(removeEventListener).toHaveBeenCalledWith("change", changeListener);
  });

  it("closes immediately if the menu is already open at desktop width", () => {
    const closeNavigation = vi.fn();
    const addEventListener = vi.fn();
    const removeEventListener = vi.fn();
    const mediaQuery = {
      matches: true,
      addEventListener,
      removeEventListener,
    } as unknown as Pick<
      MediaQueryList,
      "matches" | "addEventListener" | "removeEventListener"
    >;

    const unsubscribe = watchForDesktopNavigationClose(
      mediaQuery,
      closeNavigation
    );

    expect(closeNavigation).toHaveBeenCalledOnce();
    expect(addEventListener).not.toHaveBeenCalled();
    unsubscribe();
    expect(removeEventListener).not.toHaveBeenCalled();
  });
});
