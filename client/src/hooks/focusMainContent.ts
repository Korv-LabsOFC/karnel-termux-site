export function focusMainContentOnRouteChange(
  previousLocation: string,
  currentLocation: string,
  mainContent: Pick<HTMLElement, "focus"> | null
): boolean {
  if (previousLocation === currentLocation) return false;
  mainContent?.focus({ preventScroll: true });
  return true;
}
