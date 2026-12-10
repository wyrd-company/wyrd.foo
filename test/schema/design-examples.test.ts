import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { parse } from "yaml";
import { docsFileSchema, formatIssue, parseWith } from "../../src/schema/index.ts";

// The docs.yml examples in the publishing design must pass the schema, so the
// design and the schema state one contract.

const design = readFileSync(new URL("../../docs/technical-designs/publishing.yml", import.meta.url), "utf8");
const yamlBlocks = [...design.matchAll(/```yaml\n([\s\S]*?)```/g)].map((match) => parse(match[1]));

function assertValid(input: unknown) {
  const result = parseWith(docsFileSchema, input, "docs/technical-designs/publishing.yml");
  assert.ok(result.ok, result.ok ? "" : result.issues.map(formatIssue).join(" | "));
}

describe("publishing design examples", () => {
  it("the full docs.yml example passes the schema", () => {
    const examples = yamlBlocks.filter((block) => block?.schemaVersion !== undefined);
    assert.equal(examples.length, 1);
    assertValid(examples[0]);
  });

  const entryExamples = (field: string) =>
    yamlBlocks.filter(
      (block) =>
        block?.products !== undefined &&
        block.schemaVersion === undefined &&
        Object.values(block.products as Record<string, object>).every((entry) => Object.hasOwn(entry, field)),
    );

  it("the external product example passes the schema", () => {
    const examples = entryExamples("external");
    assert.equal(examples.length, 1);
    const products = examples[0].products as Record<string, { logo?: string }>;
    const assets = Object.values(products).flatMap((entry) => (entry.logo ? [entry.logo] : []));
    assertValid({ schemaVersion: 1, assets, products });
  });

  it("the feature entries example passes the schema", () => {
    const examples = entryExamples("source");
    assert.equal(examples.length, 1);
    const logos = Object.values(examples[0].products as Record<string, { logo?: string }>).flatMap((entry) =>
      entry.logo ? [entry.logo] : [],
    );
    assertValid({ schemaVersion: 1, assets: logos, products: examples[0].products });
  });
});
