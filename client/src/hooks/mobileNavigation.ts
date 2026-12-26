type BreakpointMediaQuery = Pick<
  MediaQueryList,
  "matches" | "addEventListener" | "removeEventListener"
>;

export function watchForDesktopNavigationClose(
  mediaQuery: BreakpointMediaQuery,
  onDesktop: () => void
): () => void {
  let closed = false;
  const closeIfDesktop = () => {
    if (closed || !mediaQuery.matches) return;
    closed = true;
    onDesktop();
  };

  if (mediaQuery.matches) {
    closeIfDesktop();
    return () => {};
  }

  const handleChange = () => closeIfDesktop();
  mediaQuery.addEventListener("change", handleChange);
  closeIfDesktop();
  return () => mediaQuery.removeEventListener("change", handleChange);
}
