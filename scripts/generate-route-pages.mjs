import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT_DIR = resolve(
  process.env.ROUTE_HTML_OUTPUT_DIR ?? resolve(PROJECT_ROOT, "dist/public")
);
const SITE_ORIGIN = "https://karneltermux.vercel.app";
const CANONICAL_TAG = /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi;
const OPEN_GRAPH_URL_TAG = /<meta\b(?=[^>]*\bproperty=["']og:url["'])[^>]*>/gi;

function routePageDestination(route) {
  if (
    typeof route !== "string" ||
    !/^\/[A-Za-z0-9][A-Za-z0-9/_-]*$/.test(route) ||
    route.includes("//") ||
    route.split("/").includes("..")
  ) {
    throw new Error(`Unsafe or unsupported route source: ${route}`);
  }
  return `/route-pages${route}.html`;
}

function escapeAttribute(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
}

function replaceTagAttribute(html, tagPattern, attribute, value, label) {
  const tags = html.match(tagPattern) ?? [];
  if (tags.length !== 1) {
    throw new Error(`Expected exactly one ${label} tag in the HTML template.`);
  }

  const tag = tags[0];
  const attributePattern = new RegExp(
    `(^|\\s)${attribute}=(['"])(.*?)\\2`,
    "i"
  );
  if (!attributePattern.test(tag)) {
    throw new Error(`Missing ${attribute} on the ${label} tag.`);
  }

  const updatedTag = tag.replace(
    attributePattern,
    (_match, prefix, quote) =>
      `${prefix}${attribute}=${quote}${escapeAttribute(value)}${quote}`
  );
  return html.replace(tag, updatedTag);
}

function htmlForRoute(template, route) {
  const canonicalUrl = new URL(route, SITE_ORIGIN).href;
  const withCanonical = replaceTagAttribute(
    template,
    CANONICAL_TAG,
    "href",
    canonicalUrl,
    "canonical"
  );
  return replaceTagAttribute(
    withCanonical,
    OPEN_GRAPH_URL_TAG,
    "content",
    canonicalUrl,
    "Open Graph URL"
  );
}

async function main() {
  const [template, vercelJson] = await Promise.all([
    readFile(resolve(OUTPUT_DIR, "index.html"), "utf8"),
    readFile(resolve(PROJECT_ROOT, "vercel.json"), "utf8"),
  ]);
  const config = JSON.parse(vercelJson);
  if (!Array.isArray(config.rewrites) || config.rewrites.length === 0) {
    throw new Error("vercel.json must define route rewrites.");
  }

  const destinations = new Set();
  for (const rewrite of config.rewrites) {
    const expectedDestination = routePageDestination(rewrite.source);
    if (rewrite.destination !== expectedDestination) {
      throw new Error(
        `Rewrite ${rewrite.source} must target ${expectedDestination}.`
      );
    }
    if (destinations.has(rewrite.destination)) {
      throw new Error(
        `Duplicate route HTML destination: ${rewrite.destination}`
      );
    }
    destinations.add(rewrite.destination);

    const outputPath = resolve(OUTPUT_DIR, `.${rewrite.destination}`);
    const outputRelativePath = relative(OUTPUT_DIR, outputPath);
    if (isAbsolute(outputRelativePath) || outputRelativePath.startsWith("..")) {
      throw new Error(`Route HTML output escapes the build directory.`);
    }

    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, htmlForRoute(template, rewrite.source));
  }

  console.log(`Generated route metadata HTML for ${destinations.size} routes.`);
}

await main();
