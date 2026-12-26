import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Doctor from "@/pages/Doctor";

describe("Doctor source documentation", () => {
  it("links to the canonical source file in the Karnel repository", () => {
    const markup = renderToStaticMarkup(<Doctor />);
    expect(markup).toMatch(
      /<a\b[^>]*href="https:\/\/github\.com\/Korv-LabsOFC\/karnel-termux\/blob\/main\/docs\/doctor\/index\.md"[^>]*>Documentation<\/a>/
    );
  });
});
