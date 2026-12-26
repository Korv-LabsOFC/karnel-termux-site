import { ROUTES } from "@/lib/routes";
import { NAVIGATION_EVENT } from "./transitionController";

const SUPPORT_SCROLL_TIMEOUT = 30_000;

/** Wait for the lazy-loaded Home page, but never scroll after navigation away. */
export function scheduleSupportScroll(): () => void {
  let observer: MutationObserver | undefined;
  let cancelled = false;
  let startTimer: ReturnType<typeof setTimeout> | undefined;
  let expiryTimer: ReturnType<typeof setTimeout> | undefined;

  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    if (startTimer !== undefined) clearTimeout(startTimer);
    if (expiryTimer !== undefined) clearTimeout(expiryTimer);
    observer?.disconnect();
    window.removeEventListener("popstate", cancel);
    window.removeEventListener(NAVIGATION_EVENT, cancel);
  };

  const scrollWhenReady = () => {
    if (cancelled) return;
    if (window.location.pathname !== ROUTES.home) {
      cancel();
      return;
    }
    const target = document.getElementById("support-project");
    if (target) {
      cancel();
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  window.addEventListener("popstate", cancel);
  window.addEventListener(NAVIGATION_EVENT, cancel);
  expiryTimer = setTimeout(cancel, SUPPORT_SCROLL_TIMEOUT);
  startTimer = setTimeout(() => {
    if (window.location.pathname !== ROUTES.home) {
      cancel();
      return;
    }
    observer = new MutationObserver(scrollWhenReady);
    observer.observe(document.body, { childList: true, subtree: true });
    scrollWhenReady();
  }, 100);

  return cancel;
}
