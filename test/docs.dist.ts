/*
 * Checks of the site built from the docs fixture content
 * (test/fixtures/docs-content) into dist-fixtures/docs/. Run after
 * `pnpm build:docs-fixture` (`pnpm test:dist`).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "node-html-parser";
import { describe, expect, it } from "vitest";
import { monogramDataUri } from "../src/lib/head";

const DIST = "dist-fixtures/docs";
const file = (path: string) => readFileSync(join(DIST, path), "utf8");
const page = (path: string) => parse(file(join(path, "index.html")));
const text = (s: string | undefined) => s?.replace(/\s+/g, " ").trim();

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === "pagefind" ? [] : htmlFiles(p);
    return e.name.endsWith(".html") ? [p] : [];
  });
}

describe("docs built from the fixture content", () => {
  it("has a build to check", () => {
    expect(existsSync(join(DIST, "docs/gadget/getting-started/index.html")), "run `pnpm build:docs-fixture` first").toBe(true);
  });

  it("routes two products of one repo that both have getting-started.md to their own pages", () => {
    const gadget = page("docs/gadget/getting-started");
    const gizmo = page("docs/gizmo/getting-started");
    expect(gadget.querySelector("h1")?.text).toBe("Getting started");
    expect(gizmo.querySelector("h1")?.text).toBe("Getting started with gizmo");
    expect(gadget.querySelector(".docs-switcher-name")?.text).toBe("gadget");
    expect(gizmo.querySelector(".docs-switcher-name")?.text).toBe("gizmo");
  });

  it("routes a nested page by its file name and edits it at its path in the repo", () => {
    const root = page("docs/gadget/configuration");
    expect(root.querySelector("h1")?.text).toBe("Configuration");
    const edit = root.querySelectorAll(".docs-toc-actions a").at(-1)?.getAttribute("href");
    expect(edit).toBe("https://github.dev/example-org/gadgets/blob/HEAD/docs/user/gadget/guides/configuration.md");
    expect(existsSync(join(DIST, "docs/gadget/guides"))).toBe(false);
  });

  it("preserves literal braces in the table of contents for a plain-text heading", () => {
    const root = page("docs/gadget/configuration");
    const label = "Expand {project} in the data path";
    const heading = root.querySelector(".docs-prose h3#expand-project-in-the-data-path");
    const link = root.querySelector('.docs-toc-nav a[href="#expand-project-in-the-data-path"]');
    expect(heading?.text).toBe(label);
    expect(text(link?.text)).toBe(label);
  });

  it("links from a footnote back to its reference inside a later footnote", () => {
    const root = page("docs/gadget/troubleshooting");
    const references = root.querySelectorAll(".docs-prose a[data-footnote-ref]");
    expect(references).toHaveLength(3);
    const [config, restart, nestedConfig] = references;
    const configHref = config.getAttribute("href")!;
    const configNote = root.getElementById(configHref.slice(1));
    const restartNote = root.getElementById(restart.getAttribute("href")!.slice(1));
    expect(restartNote?.querySelector("a[data-footnote-ref]")).toBe(nestedConfig);
    expect(nestedConfig.getAttribute("href")).toBe(configHref);
    expect(nestedConfig.id).toBeTruthy();
    expect(nestedConfig.id).not.toBe(config.id);
    expect(configNote?.querySelectorAll("a[data-footnote-backref]").map((link) => link.getAttribute("href"))).toEqual([
      `#${config.id}`,
      `#${nestedConfig.id}`,
    ]);
  });

  it("edits a page of a repo with one docs unit under docs/user", () => {
    const edit = page("docs/sprocket/tools").querySelectorAll(".docs-toc-actions a").at(-1)?.getAttribute("href");
    expect(edit).toBe("https://github.dev/example-org/sprocket/blob/HEAD/docs/user/tools.md");
  });

  it("links every docs article footer to its source in GitHub.dev, including the changelog", () => {
    const sources = {
      "gadget/getting-started": "gadgets/blob/HEAD/docs/user/gadget/getting-started.md",
      "gadget/install": "gadgets/blob/HEAD/docs/user/gadget/install.md",
      "gadget/configuration": "gadgets/blob/HEAD/docs/user/gadget/guides/configuration.md",
      "gadget/troubleshooting": "gadgets/blob/HEAD/docs/user/gadget/guides/troubleshooting.md",
      "gadget/changelog": "gadgets/blob/HEAD/docs/user/gadget/CHANGELOG.md",
      "gizmo/getting-started": "gadgets/blob/HEAD/docs/user/gizmo/getting-started.md",
      "gizmo/usage": "gadgets/blob/HEAD/docs/user/gizmo/usage.md",
      "sprocket/tools": "sprocket/blob/HEAD/docs/user/tools.md",
    };
    for (const [route, source] of Object.entries(sources)) {
      const link = page(`docs/${route}`).querySelector(".docs-article-foot .docs-edit-link");
      expect(link?.text, route).toContain("Edit this page");
      expect(link?.getAttribute("href"), route).toBe(`https://github.dev/example-org/${source}`);
    }
  });

  it("sets the theme before any stylesheet on every docs page, the redirects too", () => {
    const files = htmlFiles(join(DIST, "docs"));
    expect(files).toContain(join(DIST, "docs/gadget/index.html"));
    for (const path of files) {
      const html = parse(readFileSync(path, "utf8")).querySelector("head")!.innerHTML;
      const script = html.indexOf("wyrd-theme");
      const stylesheet = html.search(/<link[^>]+rel="stylesheet"/);
      expect(script, path).toBeGreaterThan(-1);
      expect(stylesheet === -1 || script < stylesheet, path).toBe(true);
    }
  });

  it("redirects /docs/<key>/ to the first page in reading order", () => {
    const root = page("docs/gadget");
    expect(root.querySelector('meta[http-equiv="refresh"]')?.getAttribute("content")).toBe("0; url=/docs/gadget/getting-started");
    expect(page("docs/gizmo").querySelector('meta[http-equiv="refresh"]')?.getAttribute("content")).toBe("0; url=/docs/gizmo/getting-started");
  });

  it("writes the version footer, links the docs changelog when there is one, and the product version to its releases", () => {
    const gadget = page("docs/gadget/install").querySelector(".docs-version");
    expect(text(gadget?.text)).toBe("Docs 0.2.3 · for gadget 0.2.0");
    expect(gadget?.querySelectorAll("a").map((a) => [text(a.text), a.getAttribute("href")])).toEqual([
      ["Docs 0.2.3", "/docs/gadget/changelog"],
      ["for gadget 0.2.0", "/tools/gadget/releases"],
    ]);
    expect(text(page("docs/gizmo/usage").querySelector(".docs-version")?.text)).toBe("Docs 0.1.0 · for gizmo 0.1.0");
    expect(page("docs/gizmo/usage").querySelectorAll(".docs-version a").map((a) => a.getAttribute("href"))).toEqual(["/tools/gizmo/releases"]);
  });

  it("renders the docs changelog, and none for a product without one", () => {
    expect(page("docs/gadget/changelog").querySelector(".docs-prose")?.text).toContain("Add the troubleshooting guide.");
    expect(existsSync(join(DIST, "docs/gizmo/changelog"))).toBe(false);
  });

  it("serves each page as Markdown for Copy as Markdown", () => {
    const md = file("docs/gadget/getting-started.md");
    expect(md.startsWith("# Getting started\n\ngadget runs a sample service")).toBe(true);
    expect(md).not.toContain("product: gadget");
  });

  it("shows only the current section in the sidebar, with More for pages nav does not list", () => {
    const root = page("docs/gadget/troubleshooting");
    expect(root.querySelectorAll(".docs-sidebar-heading").map((p) => p.text)).toEqual(["Configure", "More"]);
    expect(root.querySelectorAll(".docs-sidebar li").map((li) => li.getAttribute("data-progress"))).toEqual(["done", "current"]);
    expect(root.querySelector('.docs-tabs a[aria-current="page"]')?.text.trim()).toBe("Guides");
  });

  it("renders the install block on a page that asks for it", () => {
    const root = page("docs/gadget/install");
    const command = "docker run --rm -it ghcr.io/example-org/gadget";
    expect(root.querySelector(".docs-install [data-copy-text]")?.getAttribute("data-copy-text")).toBe(command);
    // Parse the raw <pre> contents to inspect the rendered <code> element.
    const pre = root.querySelector(".docs-install pre")!;
    expect(parse(pre.innerHTML).querySelector("code")?.textContent).toBe(command);
    expect(page("docs/gadget/getting-started").querySelector(".docs-install")).toBeNull();
  });

  it("indexes each docs page once, with its product and kinds", () => {
    const root = page("docs/gadget/getting-started");
    expect(root.querySelectorAll("[data-pagefind-body]")).toHaveLength(1);
    expect(root.querySelectorAll('[data-pagefind-filter="kind"]').map((e) => e.text)).toEqual(["app", "devcontainer-feature"]);
    expect(page("docs/gadget").querySelector("[data-pagefind-body]")).toBeNull();
  });

  it("indexes the docs pages, the docs changelog, the product pages and the releases pages, not the redirects", () => {
    const entry = JSON.parse(file("pagefind/pagefind-entry.json")) as { languages: Record<string, { page_count: number }> };
    // 7 fixture pages, gadget's docs changelog, the 3 product pages (/tools/<key>), their 3 releases pages and /releases.
    expect(Object.values(entry.languages).map((l) => l.page_count)).toEqual([15]);
  });

  it("gives a docs page of a product with no favicon or logo its monogram favicon and the site image", () => {
    const root = page("docs/gizmo/usage");
    expect(root.querySelector('link[rel="icon"]')?.getAttribute("href")).toBe(monogramDataUri("gizmo"));
    expect(root.querySelector('meta[name="twitter:image"]')?.getAttribute("content")).toBe("https://wyrd.foo/social.png");
  });

  it("lists every product with docs on /docs/", () => {
    expect(page("docs").querySelectorAll(".docs-index a").map((a) => a.getAttribute("href"))).toEqual([
      "/docs/gadget",
      "/docs/gizmo",
      "/docs/sprocket",
    ]);
  });

  it("sends relative links in a page to the site URLs of the pages and assets they name", () => {
    const hrefs = (path: string) => page(path).querySelectorAll(".docs-prose a").map((a) => a.getAttribute("href"));
    expect(hrefs("docs/gadget/getting-started")).toEqual([
      "/docs/gadget/install/",
      "/docs/gadget/configuration/#the-port",
      "/docs/gadget/troubleshooting/",
      "/docs/gadget/changelog/",
      "/assets/gadget/assets/demo.gif",
      "https://github.com/example-org/gadgets",
      "missing.md",
    ]);
    expect(hrefs("docs/gadget/configuration")).toEqual(["/docs/gadget/install/#with-docker", "/docs/gadget/troubleshooting/", "#the-port"]);
    expect(existsSync(join(DIST, "assets/gadget/assets/demo.gif"))).toBe(true);
  });
});
