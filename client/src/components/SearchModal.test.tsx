// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SearchModal from "@/components/SearchModal";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("wouter", () => ({ useLocation: () => ["/", navigate] }));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open search</button>
      <SearchModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

describe("SearchModal keyboard interaction", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.useFakeTimers();
    navigate.mockReset();
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    act(() => root.render(<Harness />));
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.useRealTimers();
  });

  function openSearch() {
    const button = container.querySelector("button")!;
    act(() => {
      button.focus();
      button.click();
    });
    act(() => vi.advanceTimersByTime(50));
    return container.querySelector("input")!;
  }

  function search(input: HTMLInputElement, value: string) {
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value"
    )!.set!;
    act(() => {
      setValue.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  it("prevents Enter from activating the restored search button", () => {
    const input = openSearch();
    search(input, "python");
    expect(container.querySelector('[role="option"]')?.textContent).toContain(
      "Python"
    );
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    act(() => input.dispatchEvent(enter));
    expect(enter.defaultPrevented).toBe(true);
    expect(navigate).toHaveBeenCalledWith("/karnel/lang");
    expect(container.querySelector('[role="dialog"]')).toBeNull();
  });

  it("keeps the modal open when Enter has no result to select", () => {
    const input = openSearch();
    search(input, "not-a-real-search-result-12345");
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    act(() => input.dispatchEvent(enter));
    expect(navigate).not.toHaveBeenCalled();
    expect(container.querySelector('[role="dialog"]')).not.toBeNull();
    expect(enter.defaultPrevented).toBe(false);
  });

  it("still navigates and closes when a result is clicked", () => {
    const input = openSearch();
    search(input, "python");
    const option = container.querySelector<HTMLElement>('[role="option"]')!;
    act(() => option.click());
    expect(navigate).toHaveBeenCalledWith("/karnel/lang");
    expect(container.querySelector('[role="dialog"]')).toBeNull();
  });

  it("closes with Escape and restores focus to the opener", () => {
    const input = openSearch();
    act(() => {
      input.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        })
      );
    });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(container.querySelector("button"));
    expect(navigate).not.toHaveBeenCalled();
  });
});
