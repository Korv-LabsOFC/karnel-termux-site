import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scheduleSupportScroll } from "./supportScroll";
import { NAVIGATION_EVENT } from "./transitionController";

describe("support scroll lifecycle", () => {
  const scrollIntoView = vi.fn();
  const target = { scrollIntoView };
  let currentTarget: typeof target | null;
  let browser: EventTarget & { location: { pathname: string } };
  let observers: FakeObserver[];

  class FakeObserver {
    observe = vi.fn();
    disconnect = vi.fn();
    constructor(private callback: MutationCallback) {
      observers.push(this);
    }
    notify() {
      this.callback([], this as unknown as MutationObserver);
    }
  }

  beforeEach(() => {
    vi.useFakeTimers();
    scrollIntoView.mockClear();
    currentTarget = null;
    observers = [];
    browser = Object.assign(new EventTarget(), { location: { pathname: "/" } });
    vi.stubGlobal("window", browser);
    vi.stubGlobal("document", {
      body: {},
      getElementById: vi.fn(() => currentTarget),
    });
    vi.stubGlobal("MutationObserver", FakeObserver);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("scrolls once and disconnects when the delayed Home content appears", () => {
    scheduleSupportScroll();
    vi.advanceTimersByTime(100);
    expect(observers).toHaveLength(1);
    currentTarget = target;
    observers[0].notify();
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" });
    expect(observers[0].disconnect).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("scrolls if Home content is already present after the delay", () => {
    currentTarget = target;
    scheduleSupportScroll();
    vi.advanceTimersByTime(100);
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(observers[0].disconnect).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels before observing if another navigation starts within the delay", () => {
    scheduleSupportScroll();
    browser.location.pathname = "/karnel/ai";
    vi.advanceTimersByTime(100);
    expect(observers).toHaveLength(0);
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("disconnects instead of scrolling after navigation interrupts a wait", () => {
    scheduleSupportScroll();
    vi.advanceTimersByTime(100);
    browser.location.pathname = "/karnel/ai";
    currentTarget = target;
    observers[0].notify();
    expect(observers[0].disconnect).toHaveBeenCalledOnce();
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels on browser back before the destination appears", () => {
    scheduleSupportScroll();
    vi.advanceTimersByTime(100);
    browser.location.pathname = "/terms";
    browser.dispatchEvent(new Event("popstate"));
    expect(observers[0].disconnect).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels immediately on another SPA navigation, even back to Home", () => {
    scheduleSupportScroll();
    vi.advanceTimersByTime(100);
    browser.dispatchEvent(new Event(NAVIGATION_EVENT));
    currentTarget = target;
    observers[0].notify();
    expect(observers[0].disconnect).toHaveBeenCalledOnce();
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("allows layout cleanup to cancel a pending wait", () => {
    const cancel = scheduleSupportScroll();
    vi.advanceTimersByTime(100);
    cancel();
    cancel();
    expect(observers[0].disconnect).toHaveBeenCalledOnce();
    currentTarget = target;
    observers[0].notify();
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears the pending delay when cancelled before observation starts", () => {
    const cancel = scheduleSupportScroll();
    cancel();
    vi.advanceTimersByTime(100);
    expect(observers).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("expires and disconnects if the Home content never appears", () => {
    scheduleSupportScroll();
    vi.advanceTimersByTime(30_000);
    expect(observers[0].disconnect).toHaveBeenCalledOnce();
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
