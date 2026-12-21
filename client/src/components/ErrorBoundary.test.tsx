import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ErrorBoundary from "@/components/ErrorBoundary";

describe("ErrorBoundary", () => {
  it("announces its failure fallback to assistive technologies", () => {
    const boundary = new ErrorBoundary({ children: null });
    boundary.state = {
      ...ErrorBoundary.getDerivedStateFromError(new Error("test error")),
    };

    const markup = renderToStaticMarkup(boundary.render());

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Something went wrong loading this page.");
  });
});
