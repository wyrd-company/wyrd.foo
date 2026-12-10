/*
 * External products (docs/technical-designs/site.yml, external-products): a
 * product whose marketing and docs live on its own site. wyrd.foo lists it,
 * publishes its releases and links out. Every link out says where it goes,
 * product site or docs, and names the host, so a visitor knows before they
 * click that they are leaving wyrd.foo.
 */
import { isExternalEntry, resolveRedirect, type ToolExternal, type ToolFile } from "../schema/index.ts";

export function isExternal(data: ToolFile): data is ToolExternal {
  return isExternalEntry(data);
}

/** One link out: its URL, what it is, and the URL as shown (host and path). */
export interface ExternalLink {
  href: string;
  /** "Product site" or "Docs". */
  label: string;
  /** The URL as shown: host, then the path without its trailing slash. */
  shown: string;
}

/** `https://intentional.foo/docs/` → `intentional.foo/docs`. */
export function shownUrl(href: string): string {
  const url = new URL(href);
  const path = url.pathname.replace(/\/+$/, "");
  return `${url.host}${path}`;
}

export const SITE_LABEL = "Product site";
export const DOCS_LABEL = "Docs";

/** The product site link and, when the product names one, the docs link. */
export function externalLinks(data: ToolExternal): { site: ExternalLink; docs?: ExternalLink } {
  const { site, docs } = data.external;
  return {
    site: { href: site, label: SITE_LABEL, shown: shownUrl(site) },
    ...(docs === undefined ? {} : { docs: { href: docs, label: DOCS_LABEL, shown: shownUrl(docs) } }),
  };
}

/** The accessible name of a link out: "intentional product site on intentional.foo (external site)". */
export function externalLinkName(name: string, link: ExternalLink): string {
  return `${name} ${link.label.toLowerCase()} on ${link.shown} (external site)`;
}

/**
 * The sentence that says where an external product's product site and docs
 * are, naming each host when they differ, and that wyrd.foo lists its releases.
 */
export function externalNote(name: string, links: { site: ExternalLink; docs?: ExternalLink }): string {
  const host = (link: ExternalLink) => new URL(link.href).host;
  const where = links.docs && host(links.docs) !== host(links.site)
    ? `${name}'s product site is on ${links.site.shown} and its docs are on ${links.docs.shown}.`
    : links.docs
      ? `${name}'s product site and docs are on ${links.site.shown}.`
      : `${name}'s product site is ${links.site.shown}.`;
  return `${where} wyrd.foo lists its releases.`;
}

/** One Cloudflare Pages redirect rule: `<from> <to> <status>`. */
export interface RedirectRule {
  from: string;
  to: string;
  status: 301;
}

/**
 * The redirects of an external product's old docs URLs. Each slug in
 * `external.redirects` goes to its target, in its page, trailing-slash and
 * Markdown forms; then every other URL under `/docs/<key>/` goes to the docs
 * home. A product with no docs URL has none. Specific rules come first:
 * Cloudflare Pages uses the first rule that matches.
 */
export function externalRedirects(key: string, data: ToolExternal): RedirectRule[] {
  const { docs, redirects = {} } = data.external;
  if (docs === undefined) return [];
  const base = `/docs/${key}`;
  const rules: RedirectRule[] = [];
  for (const [slug, target] of Object.entries(redirects).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    const to = resolveRedirect(docs, target);
    if (to === undefined) throw new Error(`${key}/tool.yaml: external.redirects.${slug} ${target} does not resolve to an https URL`);
    for (const from of [`${base}/${slug}`, `${base}/${slug}/`, `${base}/${slug}.md`]) rules.push({ from, to, status: 301 });
  }
  for (const from of [base, `${base}/`, `${base}/*`]) rules.push({ from, to: docs, status: 301 });
  return rules;
}

/** The `_redirects` file: one rule per line. */
export function redirectsFile(rules: readonly RedirectRule[]): string {
  return rules.map((rule) => `${rule.from} ${rule.to} ${rule.status}\n`).join("");
}

/** An external product whose docs are on its own site, for the /docs/ index. */
export interface ExternalDocs {
  key: string;
  name: string;
  tagline: string;
  docs: ExternalLink;
  logo?: string;
  logoDark?: string;
}

/** Every external product that names its docs, in catalog order: `order` first, then by name, then key. */
export function externalDocsProducts(products: readonly { id: string; data: ToolFile }[], asset: (key: string, path: string) => string): ExternalDocs[] {
  const order = (data: ToolExternal) => data.order ?? Number.POSITIVE_INFINITY;
  // Code-unit order, the same in every locale.
  const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  return products
    .flatMap(({ id, data }) => (isExternal(data) && data.external.docs !== undefined ? [{ id, data }] : []))
    .sort((a, b) => {
      const oa = order(a.data);
      const ob = order(b.data);
      if (oa !== ob) return oa < ob ? -1 : 1;
      return compare(a.data.name.toLowerCase(), b.data.name.toLowerCase()) || compare(a.id, b.id);
    })
    .map(({ id, data }) => ({
      key: id,
      name: data.name,
      tagline: data.tagline,
      docs: externalLinks(data).docs!,
      logo: data.logo === undefined ? undefined : asset(id, data.logo),
      logoDark: data.logo === undefined || data["logo-dark"] === undefined ? undefined : asset(id, data["logo-dark"]),
    }));
}
