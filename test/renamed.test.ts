/* Renamed products (site.yml, renamed-products): the redirects from an old key to its new one. */
import { describe, expect, it } from "vitest";
import { redirectsFile } from "../src/lib/external";
import { RENAMED_PRODUCTS, renamedRedirects } from "../src/lib/renamed";

describe("a renamed product", () => {
  it("sends every old docs, product and asset URL to the same place under the new key", () => {
    expect(redirectsFile(renamedRedirects(new Set(["toha", "dcbuild"])))).toBe(
      [
        "/docs/dcb /docs/dcbuild 301",
        "/docs/dcb/* /docs/dcbuild/:splat 301",
        "/tools/dcb /tools/dcbuild 301",
        "/tools/dcb.md /tools/dcbuild.md 301",
        "/tools/dcb/* /tools/dcbuild/:splat 301",
        "/assets/dcb/* /assets/dcbuild/:splat 301",
        "",
      ].join("\n"),
    );
  });

  it("does not redirect before the new key is published", () => {
    expect(renamedRedirects(new Set(["dcb", "toha"]))).toEqual([]);
    expect(renamedRedirects(new Set(["toha"]))).toEqual([]);
  });

  it("does not redirect while the old key is published", () => {
    expect(renamedRedirects(new Set(["dcb", "dcbuild"]))).toEqual([]);
  });

  it("goes to the final key at once", () => {
    for (const to of Object.values(RENAMED_PRODUCTS)) expect(RENAMED_PRODUCTS).not.toHaveProperty(to);
  });
});
