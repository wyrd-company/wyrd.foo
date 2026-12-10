/*
 * External products (site.yml, external-products): the catalog row, Recent
 * releases, the featured pool, /llms.txt notes and the redirect rules, over
 * the fixture test/fixtures/product-content/outpost.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { externalLinks, externalNote, externalRedirects, redirectsFile, shownUrl } from "../src/lib/external";
import { productMarkdown } from "../src/lib/product-markdown";
import { externalTargets } from "../scripts/check-external";
import { catalogRows, featuredCandidates, featuredCards, recentReleases, type HomeEntry } from "../src/lib/home";
import { llmsTxt } from "../src/lib/llms-txt";
import { toolExternalSchema, toolFileSchema, type ToolExternal } from "../src/schema/index";

const read = (key: string) => toolFileSchema.parse(parse(readFileSync(`test/fixtures/product-content/${key}/tool.yaml`, "utf8")));
const outpost = (): ToolExternal => toolExternalSchema.parse(parse(readFileSync("test/fixtures/product-content/outpost/tool.yaml", "utf8")));
const entries = (): HomeEntry[] => [
  { key: "outpost", data: read("outpost"), hasDocs: false },
  { key: "widget", data: read("widget"), hasDocs: true },
];

describe("an external product on the home page", () => {
  it("is a catalog row with links out and no get-it command", () => {
    const row = catalogRows(entries()).find((r) => r.key === "outpost")!;
    expect(row).toMatchObject({ name: "outpost", tagline: "Ship sample releases from anywhere.", status: "stable", kinds: ["cli", "app"], primaryKind: "cli", hasDocs: false, isFeature: false });
    expect(row.getIt).toBeUndefined();
    expect(row.copyText).toBeUndefined();
    expect(row.external).toEqual({
      site: { href: "https://outpost.example/", label: "Product site", shown: "outpost.example" },
      docs: { href: "https://outpost.example/docs/", label: "Docs", shown: "outpost.example/docs" },
    });
  });

  it("keeps its catalog order", () => {
    expect(catalogRows(entries()).map((r) => r.key)).toEqual(["widget", "outpost"]);
  });

  it("is listed in Recent releases", () => {
    expect(recentReleases(entries()).map((r) => [r.key, r.version, r.kind])).toContainEqual(["outpost", "2.1.0", "cli"]);
  });

  it("is never featured: it is not a candidate and has no card", () => {
    expect(featuredCandidates(entries()).map((c) => c.key)).toEqual(["widget"]);
    expect([...featuredCards(entries()).keys()]).toEqual(["widget"]);
  });

  it("names its product site and docs in /llms.txt", () => {
    const text = llmsTxt("https://wyrd.foo", catalogRows(entries()), []);
    expect(text).toContain("- [outpost](https://wyrd.foo/tools/outpost): Ship sample releases from anywhere. Product site: https://outpost.example/. Docs: https://outpost.example/docs/.");
  });
});

describe("links out", () => {
  it("shows a URL as its host and path, without the trailing slash", () => {
    expect(shownUrl("https://intentional.foo/")).toBe("intentional.foo");
    expect(shownUrl("https://intentional.foo/docs/")).toBe("intentional.foo/docs");
    expect(shownUrl("https://example.org:8443/a/b")).toBe("example.org:8443/a/b");
  });

  it("says where the product site and docs are, naming each host when they differ", () => {
    const data = outpost();
    expect(externalNote("outpost", externalLinks(data))).toBe("outpost's product site and docs are on outpost.example. wyrd.foo lists its releases.");
    data.external.docs = "https://docs.outpost.example/";
    expect(externalNote("outpost", externalLinks(data))).toBe("outpost's product site is on outpost.example and its docs are on docs.outpost.example. wyrd.foo lists its releases.");
    delete data.external.docs;
    expect(externalNote("outpost", externalLinks(data))).toBe("outpost's product site is outpost.example. wyrd.foo lists its releases.");
  });

  it("gives a site-only product's Markdown page the site and no docs", () => {
    const data = outpost();
    delete data.external.docs;
    delete data.external.redirects;
    const markdown = productMarkdown("outpost", data, []);
    expect(markdown).toContain("outpost's product site is outpost.example. wyrd.foo lists its releases.");
    expect(markdown).toContain("- Product site: [outpost.example](<https://outpost.example/>)");
    expect(markdown).not.toMatch(/docs/i);
  });

  it("has no docs link when the product names no docs", () => {
    const data = outpost();
    delete data.external.docs;
    delete data.external.redirects;
    expect(externalLinks(data).docs).toBeUndefined();
    expect(externalRedirects("outpost", data)).toEqual([]);
  });
});

describe("redirects of an external product's old docs URLs", () => {
  it("sends each mapped slug in all three forms, then everything else to the docs home", () => {
    expect(redirectsFile(externalRedirects("outpost", outpost()))).toBe(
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

  it("orders mapped slugs by code unit, so the file is the same on every build", () => {
    const data = outpost();
    data.external.redirects = { zeta: "z/", Alpha: "a/", alpha: "b/" };
    expect(externalRedirects("outpost", data).filter((rule) => !rule.from.includes(".") && !rule.from.endsWith("/")).map((rule) => rule.from)).toEqual([
      "/docs/outpost/Alpha",
      "/docs/outpost/alpha",
      "/docs/outpost/zeta",
      "/docs/outpost",
      "/docs/outpost/*",
    ]);
  });
});

describe("pnpm check:external", () => {
  it("checks each URL an external product links or redirects to, once, naming what leads there", () => {
    expect(externalTargets("test/fixtures/product-content")).toEqual([
      { key: "outpost", url: "https://outpost.example/", from: ["Product site"] },
      { key: "outpost", url: "https://outpost.example/docs/", from: ["Docs", "/docs/outpost", "/docs/outpost/", "/docs/outpost/*"] },
      { key: "outpost", url: "https://outpost.example/docs/cli/overview/", from: ["/docs/outpost/overview", "/docs/outpost/overview/", "/docs/outpost/overview.md"] },
      { key: "outpost", url: "https://outpost.example/docs/cli/usage/", from: ["/docs/outpost/usage", "/docs/outpost/usage/", "/docs/outpost/usage.md"] },
    ]);
  });

  it("checks only the products named", () => {
    expect(externalTargets("test/fixtures/product-content", ["widget"])).toEqual([]);
  });
});
