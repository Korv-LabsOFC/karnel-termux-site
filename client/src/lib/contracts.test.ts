import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { APP_ROUTE_PATHS } from "@/App";
import {
  AI_TOOLS,
  CATALOG_COUNTS,
  DB_TOOLS,
  DEPLOY_TOOLS,
  DEV_TOOLS,
  EDITOR_TOOLS,
  GAMES_TOOLS,
  LANG_TOOLS,
  NETWORK_TOOLS,
  NPM_TOOLS,
  OSINT_TOOLS,
  SHELL_TOOLS,
  UI_TOOLS,
  UTILS_TOOLS,
  SECURITY_TOOLS,
} from "@/data/catalog";
import { DOCUMENTATION_NAV, ROUTES, ROUTE_PATHS } from "@/lib/routes";
import {
  getActiveSearchOptionId,
  getSearchOptionId,
  getSearchResultKey,
  searchIndex,
  searchTools,
} from "@/lib/search";

describe("site contracts", () => {
  it("keeps every documentation navigation entry routable", () => {
    const registered = new Set(APP_ROUTE_PATHS);
    expect(DOCUMENTATION_NAV.every(item => registered.has(item.href))).toBe(
      true
    );
    expect(registered.has(ROUTES.osint)).toBe(true);
    expect(registered).toEqual(new Set(ROUTE_PATHS));
  });

  it("keeps statically declared internal links routable", () => {
    const sourceRoot = resolve(process.cwd(), "client/src");
    const registered = new Set(ROUTE_PATHS);
    const sourceFiles = (directory: string): string[] =>
      readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
        const path = resolve(directory, entry.name);
        if (entry.isDirectory()) return sourceFiles(path);
        return entry.name.endsWith(".tsx") && !entry.name.endsWith(".test.tsx")
          ? [path]
          : [];
      });
    const links = sourceFiles(sourceRoot).flatMap(file => {
      const hrefAttributes =
        readFileSync(file, "utf8").match(/\bhref\s*=\s*["']\/[^"'?#]*/g) ?? [];
      return hrefAttributes.map(href => ({
        file,
        href: href.replace(/^\bhref\s*=\s*["']/, ""),
      }));
    });

    expect(links.length).toBeGreaterThan(0);
    for (const { file, href } of links) {
      expect(
        registered,
        `Internal link ${href} in ${file} is missing from ROUTES`
      ).toContain(href);
    }
  });

  it("keeps navigation paths and labels unique", () => {
    expect(new Set(DOCUMENTATION_NAV.map(item => item.href)).size).toBe(
      DOCUMENTATION_NAV.length
    );
    expect(new Set(DOCUMENTATION_NAV.map(item => item.label)).size).toBe(
      DOCUMENTATION_NAV.length
    );
  });

  it("matches the released Karnel registries", () => {
    expect(CATALOG_COUNTS).toEqual({
      ai: 46,
      dev: 22,
      network: 2,
      utils: 13,
      osint: 1,
      lang: 8,
      db: 5,
      editor: 3,
      auto: 1,
      deploy: 4,
      npm: 11,
      shell: 10,
      ui: 4,
      games: 6,
      security: 30,
    });
    expect(AI_TOOLS).toHaveLength(CATALOG_COUNTS.ai);
    expect(DEV_TOOLS).toHaveLength(CATALOG_COUNTS.dev);
    expect(OSINT_TOOLS).toHaveLength(CATALOG_COUNTS.osint);
    expect(OSINT_TOOLS[0]).toMatchObject({
      name: "Robin",
      flag: "--robin",
    });
  });

  it("does not duplicate install flags", () => {
    for (const tools of [
      AI_TOOLS,
      DB_TOOLS,
      DEPLOY_TOOLS,
      DEV_TOOLS,
      EDITOR_TOOLS,
      GAMES_TOOLS,
      LANG_TOOLS,
      NETWORK_TOOLS,
      NPM_TOOLS,
      OSINT_TOOLS,
      SHELL_TOOLS,
      UI_TOOLS,
      UTILS_TOOLS,
      SECURITY_TOOLS,
    ]) {
      expect(new Set(tools.map(tool => tool.flag)).size).toBe(tools.length);
    }
  });

  it("keeps search result keys unique across categories", () => {
    const vercelResults = searchTools("vercel").filter(
      entry => entry.flag === "--vercel"
    );
    const keys = searchIndex.map(getSearchResultKey);

    expect(vercelResults.map(entry => entry.category)).toEqual([
      "Deploy",
      "NPM",
    ]);
    expect(new Set(keys).size).toBe(searchIndex.length);
    expect(new Set(vercelResults.map(getSearchResultKey)).size).toBe(2);
  });

  it("exposes only a valid active search option", () => {
    const results = searchTools("vercel");

    expect(getActiveSearchOptionId(results, 1)).toBe(getSearchOptionId(1));
    expect(getActiveSearchOptionId(results, -1)).toBeUndefined();
    expect(getActiveSearchOptionId(results, results.length)).toBeUndefined();
  });

  it("does not overwrite the catalog when a source registry is unavailable", () => {
    const root = process.cwd();
    const script = resolve(root, "scripts/generate-catalog.mjs");
    const catalog = resolve(root, "client/src/data/catalog.ts");
    const before = readFileSync(catalog, "utf8");

    expect(() =>
      execFileSync(process.execPath, [script, "--check"], {
        env: { ...process.env, KARNEL_REPO_DIR: "/tmp/missing-karnel-source" },
        stdio: "pipe",
      })
    ).toThrow();
    expect(readFileSync(catalog, "utf8")).toBe(before);
  });

  it("checks pinned registries without changing the catalog", () => {
    const root = process.cwd();
    const script = resolve(root, "scripts/generate-catalog.mjs");
    const catalog = resolve(root, "client/src/data/catalog.ts");
    const before = readFileSync(catalog, "utf8");
    const env = { ...process.env };
    if (!env.KARNEL_REPO_DIR) {
      env.KARNEL_ALLOW_NETWORK_CATALOG_CHECK = "1";
    }

    execFileSync(process.execPath, [script, "--check"], {
      env,
      stdio: "pipe",
      timeout: 30_000,
    });
    expect(readFileSync(catalog, "utf8")).toBe(before);
  }, 35_000);

  it("keeps Vercel routes, the custom 404 page, and sitemap in sync", () => {
    const root = process.cwd();
    const vercel = JSON.parse(
      readFileSync(resolve(root, "vercel.json"), "utf8")
    ) as { rewrites: { source: string; destination: string }[] };
    const rewritten = new Set(vercel.rewrites.map(r => r.source));
    const destinations = new Map(
      vercel.rewrites.map(({ source, destination }) => [source, destination])
    );
    // Every route except home must survive a direct hit / refresh on Vercel.
    for (const path of ROUTE_PATHS) {
      if (path !== ROUTES.home) {
        expect(rewritten.has(path)).toBe(true);
        expect(destinations.get(path)).toBe(`/route-pages${path}.html`);
      }
    }
    expect(new Set(destinations.values()).size).toBe(vercel.rewrites.length);

    const sitemap = readFileSync(
      resolve(root, "client/public/sitemap.xml"),
      "utf8"
    );
    const notFoundPage = readFileSync(
      resolve(root, "client/public/404.html"),
      "utf8"
    );
    expect(notFoundPage).toContain(
      "<title>Page not found | Karnel Termux</title>"
    );
    expect(notFoundPage).toContain("<h1>Page Not Found</h1>");
    expect(notFoundPage).not.toContain("<h2");
    expect(notFoundPage).toContain('<a href="/">Go Home</a>');
    expect(notFoundPage).not.toContain("<script");

    for (const path of ROUTE_PATHS) {
      if (path === ROUTES.notFound) continue;
      expect(sitemap).toContain(
        `https://karneltermux.vercel.app${path === ROUTES.home ? "/" : path}</loc>`
      );
    }
  });

  it("generates route-specific canonical and Open Graph URLs", () => {
    const root = process.cwd();
    const script = resolve(root, "scripts/generate-route-pages.mjs");
    const outputDir = mkdtempSync(join(tmpdir(), "karnel-route-pages-"));
    const template = [
      "<!doctype html>",
      '<link rel="canonical" data-href="/tracking" href="https://karneltermux.vercel.app/" />',
      '<meta property="og:url" data-content="/tracking" content="https://karneltermux.vercel.app" />',
      '<script src="/assets/app.js"></script>',
    ].join("\n");
    writeFileSync(join(outputDir, "index.html"), template);
    let homeHtmlAfterBuild = "";
    let routeHtml = "";

    try {
      execFileSync(process.execPath, [script], {
        env: { ...process.env, ROUTE_HTML_OUTPUT_DIR: outputDir },
        stdio: "pipe",
        timeout: 30_000,
      });
      homeHtmlAfterBuild = readFileSync(join(outputDir, "index.html"), "utf8");
      routeHtml = readFileSync(
        join(outputDir, "route-pages/karnel/ai.html"),
        "utf8"
      );
    } finally {
      rmSync(outputDir, { recursive: true, force: true });
    }

    expect(homeHtmlAfterBuild).toBe(template);
    expect(routeHtml).toContain(
      '<link rel="canonical" data-href="/tracking" href="https://karneltermux.vercel.app/karnel/ai" />'
    );
    expect(routeHtml).toContain(
      '<meta property="og:url" data-content="/tracking" content="https://karneltermux.vercel.app/karnel/ai" />'
    );
    expect(routeHtml).toContain('<script src="/assets/app.js"></script>');
  });
});
