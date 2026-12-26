/*
 * Renamed products (docs/technical-designs/site.yml, renamed-products): a
 * product that took a new key. Its old wyrd.foo URLs go to the same place
 * under the new key.
 */
import type { RedirectRule } from "./external.ts";

/** Old key to new key. An entry stays for good, because old links do. */
export const RENAMED_PRODUCTS: Readonly<Record<string, string>> = {
  dcb: "dcbuild",
};

/**
 * The redirects of the renamed products, over the keys the site publishes. A
 * rename starts to redirect when its new key is published and the old one is
 * gone, so an entry can land before the product's first release under the new
 * name.
 */
export function renamedRedirects(published: ReadonlySet<string>, renamed: Readonly<Record<string, string>> = RENAMED_PRODUCTS): RedirectRule[] {
  return Object.entries(renamed)
    .filter(([from, to]) => published.has(to) && !published.has(from))
    .flatMap(([from, to]): RedirectRule[] => [
      { from: `/docs/${from}`, to: `/docs/${to}`, status: 301 },
      { from: `/docs/${from}/*`, to: `/docs/${to}/:splat`, status: 301 },
      { from: `/tools/${from}`, to: `/tools/${to}`, status: 301 },
      { from: `/tools/${from}.md`, to: `/tools/${to}.md`, status: 301 },
      { from: `/tools/${from}/*`, to: `/tools/${to}/:splat`, status: 301 },
      { from: `/assets/${from}/*`, to: `/assets/${to}/:splat`, status: 301 },
    ]);
}
