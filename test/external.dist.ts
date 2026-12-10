// ---
// relationships:
//   verifies: site
// ---
/*
 * The external product outpost in the product fixture build
 * (`pnpm build:product-fixture`, dist-fixtures/products/): its marketing and
 * docs live on its own site, so wyrd.foo shows its releases and links out,
 * and its old docs URLs redirect there (site.yml, external-products).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse, type HTMLElement } from "node-html-parser";
import { describe, expect, it } from "vitest";

const DIST = "dist-fixtures/products";

function built(path: string): HTMLElement {
  const file = join(DIST, path);
  expect(existsSync(file), `${file}: run \`pnpm build:product-fixture\` first`).toBe(true);
  return parse(readFileSync(file, "utf8"));
}

const text = (el: HTMLElement | null | undefined) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();

describe("an external product's page", () => {
  const page = () => built("tools/outpost/index.html");

  it("is a releases page with links out, and no marketing, install or docs sections", () => {
    const root = page();
    expect(root.querySelector("article.product")?.getAttribute("data-page")).toBe("external");
    const sections = root.querySelectorAll("article.product > section[id], article.product section.section[id]").map((el) => el.id);
    expect(sections).toEqual(["releases"]);
    expect(root.querySelector(".hero-install")).toBeNull();
    expect(text(root.querySelector("[data-external-note]"))).toBe("outpost's product site and docs are on outpost.example. wyrd.foo lists its releases.");
  });

  it("shows its light and dark marks in the hero", () => {
    const marks = page().querySelectorAll(".hero-title img.product-mark-img").map((img) => [img.getAttribute("class"), img.getAttribute("src")?.split("/").pop()]);
    expect(marks.map(([klass]) => klass)).toEqual(["product-mark-img is-light", "product-mark-img is-dark"]);
    expect(marks.map(([, src]) => src)).toEqual([expect.stringMatching(/^logo\b/), expect.stringMatching(/^logo-dark\b/)]);
  });

  it("names where each link out goes, product site or docs, and its host", () => {
    const root = page();
    const site = root.querySelector('.hero-actions a[data-external="site"]')!;
    const docs = root.querySelector('.hero-actions a[data-external="docs"]')!;
    expect([site.getAttribute("href"), text(site), site.getAttribute("rel")]).toEqual(["https://outpost.example/", "Product site outpost.example ↗", "external"]);
    expect(site.getAttribute("aria-label")).toBe("outpost product site on outpost.example (external site)");
    expect([docs.getAttribute("href"), text(docs)]).toEqual(["https://outpost.example/docs/", "Docs outpost.example/docs ↗"]);
    expect(docs.getAttribute("aria-label")).toBe("outpost docs on outpost.example/docs (external site)");
    // No wyrd.foo docs link: the product has no pages here.
    expect(root.querySelectorAll('a[href^="/docs/outpost"]')).toEqual([]);
  });

  it("shows the latest release and links its full changelog", () => {
    const root = page();
    expect(text(root.querySelector('[data-fact="latest"]'))).toContain("2.1.0");
    expect(root.querySelector('#releases a[href="/tools/outpost/releases"]')).not.toBeNull();
    expect(text(built("tools/outpost/releases/index.html").querySelector("main"))).toContain("Rename the sample flag.");
  });

  it("has a Markdown form with the links out and no Install section", () => {
    const markdown = readFileSync(join(DIST, "tools", "outpost.md"), "utf8");
    expect(markdown).toContain("- Product site: [outpost.example](<https://outpost.example/>)");
    expect(markdown).toContain("- Docs: [outpost.example/docs](<https://outpost.example/docs/>)");
    expect(markdown).not.toContain("## Install");
    expect(markdown).toContain("## Releases");
  });
});

describe("the catalog", () => {
  it("gives an external product's row links out in place of the get-it command and the docs button", () => {
    const row = built("index.html").querySelector('[data-catalog-row="outpost"]')!;
    expect(row.querySelector(".home-row-getit")).toBeNull();
    expect(row.querySelector("[data-copy]")).toBeNull();
    const site = row.querySelector('a[data-external="site"]')!;
    const docs = row.querySelector('a[data-external="docs"]')!;
    expect([site.getAttribute("href"), text(site), site.getAttribute("aria-label")]).toEqual([
      "https://outpost.example/",
      "Product site outpost.example ↗",
      "outpost product site on outpost.example (external site)",
    ]);
    expect([docs.getAttribute("href"), text(docs), docs.getAttribute("title")]).toEqual(["https://outpost.example/docs/", "Docs ↗", "outpost.example/docs"]);
    // The row itself still opens the product's page on wyrd.foo.
    expect(row.querySelector("a.home-row-link")?.getAttribute("href")).toBe("/tools/outpost");
  });
});

describe("the docs index", () => {
  it("lists an external product's docs as a link out, apart from the docs on wyrd.foo", () => {
    const root = built("docs/index.html");
    const links = root.querySelectorAll("[data-external-docs] a");
    expect(links.map((a) => [a.getAttribute("href"), a.getAttribute("rel"), a.getAttribute("aria-label")])).toEqual([
      ["https://outpost.example/docs/", "external", "outpost docs on outpost.example/docs (external site)"],
    ]);
    expect(text(root.querySelector("#elsewhere"))).toBe("Docs on their own sites");
  });

  it("builds no docs pages for it", () => {
    expect(existsSync(join(DIST, "docs", "outpost"))).toBe(false);
  });
});

describe("/_redirects", () => {
  it("sends each mapped old docs URL to its page, then every other one to the docs home", () => {
    expect(readFileSync(join(DIST, "_redirects"), "utf8")).toBe(
      [
        "/docs/outpost/overview https://outpost.example/docs/cli/overview/ 301",
        "/docs/outpost/overview/ https://outpost.example/docs/cli/overview/ 301",
        "/docs/outpost/overview.md https://outpost.example/docs/cli/overview/ 301",
        "/docs/outpost/usage https://outpost.example/docs/cli/usage/ 301",
        "/docs/outpost/usage/ https://outpost.example/docs/cli/usage/ 301",
        "/docs/outpost/usage.md https://outpost.example/docs/cli/usage/ 301",
        "/docs/outpost https://outpost.example/docs/ 301",
        "/docs/outpost/ https://outpost.example/docs/ 301",
        "/docs/outpost/* https://outpost.example/docs/ 301",
        "",
      ].join("\n"),
    );
  });

  it("is not in the sitemap", () => {
    expect(readFileSync(join(DIST, "sitemap-0.xml"), "utf8")).not.toContain("_redirects");
  });
});
