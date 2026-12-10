import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  crossCheck,
  docsFileSchema,
  formatIssue,
  isExternalEntry,
  isFeatureEntry,
  parseWith,
  releaseUnitOf,
  resolveRedirect,
  toolExternalSchema,
  toolFileSchema,
  type ContractIssue,
} from "../../src/schema/index.ts";
import { loadTree, readRawDocs, type Raw } from "./load-tree.ts";

// An external product: its marketing and docs live on its own site. wyrd.foo
// keeps its releases and links out (publishing.yml, external-products).

function issuesAfter(edit: (entry: Raw, raw: Raw) => void): ContractIssue[] {
  const raw = readRawDocs("external");
  edit(raw.products.outpost, raw);
  const result = parseWith(docsFileSchema, raw, "external/docs.yml");
  return result.ok ? [] : result.issues;
}

function assertIssue(issues: ContractIssue[], field: string, message: RegExp) {
  const text = issues.map(formatIssue).join(" | ");
  assert.equal(issues.length, 1, `one issue, got: ${text}`);
  assert.equal(issues[0].field, field, text);
  assert.match(issues[0].message, message, text);
}

describe("external product entry", () => {
  it("passes the schema and every cross-check, as an external entry", () => {
    const { tree, issues } = loadTree("external");
    assert.deepEqual(issues, []);
    assert.ok(tree);
    assert.deepEqual(crossCheck(tree), []);
    const entry = tree.docs.products.outpost;
    assert.ok(isExternalEntry(entry));
    assert.ok(!isFeatureEntry(entry));
    assert.equal(releaseUnitOf("outpost", entry), "outpost");
    assert.deepEqual(entry.kinds, [{ kind: "cli" }, { kind: "app" }]);
  });

  it("refuses the fields of a full product's page: blurb, highlights, media, nav and docs-version", () => {
    for (const [field, value] of [
      ["blurb", "Marketing copy."],
      ["highlights", ["Does a thing."]],
      ["media", [{ src: "assets/logo.svg", caption: "A mark." }]],
      ["nav", [{ section: "Start", groups: [{ group: "Basics", pages: ["intro"] }] }]],
      ["docs-version", "1.0.0"],
    ] as const) {
      const issues = issuesAfter((entry) => (entry[field] = value));
      assert.ok(issues.some((issue) => issue.field === `products.outpost.${field}`), `${field}: ${issues.map(formatIssue).join(" | ")}`);
    }
  });

  it("names kinds only: an install list is refused", () => {
    const issues = issuesAfter((entry) => (entry.kinds[0].install = [{ method: "npm", os: ["linux"], command: "npm i -g outpost" }]));
    assert.ok(issues.some((issue) => issue.field === "products.outpost.kinds[0].install"), issues.map(formatIssue).join(" | "));
  });

  it("requires an https site and allows no docs", () => {
    const http = issuesAfter((entry) => (entry.external.site = "http://outpost.example/"));
    assert.ok(http.length > 0 && http.every((issue) => issue.field === "products.outpost.external.site"), http.map(formatIssue).join(" | "));
    assertIssue(issuesAfter((entry) => delete entry.external.site), "products.outpost.external.site", /expected string/);
    assert.deepEqual(issuesAfter((entry) => {
      delete entry.external.docs;
      delete entry.external.redirects;
    }), []);
  });

  it("needs docs for redirects, and each target must resolve to an https URL", () => {
    assertIssue(issuesAfter((entry) => delete entry.external.docs), "products.outpost.external.redirects", /needs docs/);
    assertIssue(
      issuesAfter((entry) => (entry.external.redirects.usage = "http://outpost.example/usage/")),
      "products.outpost.external.redirects.usage",
      /a path, or an https URL/,
    );
    assertIssue(issuesAfter((entry) => (entry.external.redirects.usage = "https://[bad/")), "products.outpost.external.redirects.usage", /does not resolve to an https URL/);
    assertIssue(issuesAfter((entry) => (entry.external.redirects["usage.md"] = "cli/usage/")), "products.outpost.external.redirects.usage.md", /without \.md/);
    assertIssue(issuesAfter((entry) => (entry.external.redirects["../x"] = "cli/usage/")), "products.outpost.external.redirects.../x", /page slug/);
  });

  it("resolves a redirect against docs as a folder, keeping a fragment", () => {
    assert.equal(resolveRedirect("https://outpost.example/docs", "cli/usage/"), "https://outpost.example/docs/cli/usage/");
    assert.equal(resolveRedirect("https://outpost.example/docs/", "cli/usage/#run"), "https://outpost.example/docs/cli/usage/#run");
    assert.equal(resolveRedirect("https://outpost.example/docs/", "/changelog/"), "https://outpost.example/changelog/");
    assert.equal(resolveRedirect("https://outpost.example/docs/", "javascript:alert(1)"), undefined);
  });

  it("refuses a page that names the external product", () => {
    const { tree } = loadTree("external");
    assert.ok(tree);
    const issues = crossCheck({ ...tree, pages: [{ path: "external/intro.md", data: { title: "Intro", product: "outpost", install: false } }] });
    assertIssue(issues, "product", /external product outpost; its docs live at https:\/\/outpost\.example\/docs\//);
  });

  it("lists its marks in assets, like a full product", () => {
    const issues = (() => {
      const raw = readRawDocs("external");
      raw.assets = raw.assets.filter((path: string) => path !== "assets/favicon.png");
      return crossCheck(loadTree("external", raw).tree!);
    })();
    assertIssue(issues, "products.outpost.favicon", /not listed in assets/);
  });
});

describe("external product tool.yaml", () => {
  const tool = {
    ...readRawDocs("external").products.outpost,
    "release-unit": "outpost",
    owner: "example-org/outpost",
    release: { version: "2.1.0", date: "2026-12-01T00:00:00.000Z", url: "https://github.com/example-org/outpost/releases/tag/2.1.0" },
  };

  it("parses as the external schema, through the tool.yaml union", () => {
    assert.ok(toolExternalSchema.safeParse(tool).success);
    const data = toolFileSchema.parse(tool);
    assert.ok(isExternalEntry(data));
  });

  it("is never featured and has no docs path", () => {
    assert.ok(!toolExternalSchema.safeParse({ ...tool, featured: { from: "2026-12-01", until: "2026-12-02", reason: "New", version: "2.1.0" } }).success);
    assert.ok(!toolExternalSchema.safeParse({ ...tool, "docs-path": "docs/user" }).success);
  });
});
