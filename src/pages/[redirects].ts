/*
 * `/_redirects`: the Cloudflare Pages redirect rules (docs/technical-designs/site.yml,
 * external-products). Each external product's old docs URLs go to its own
 * docs. Astro does not route a file whose name starts with `_`, so this
 * dynamic route builds the one path `_redirects`.
 */
import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import { externalRedirects, isExternal, redirectsFile } from "../lib/external";

export const getStaticPaths = (() => [{ params: { redirects: "_redirects" } }]) satisfies GetStaticPaths;

export const GET: APIRoute = async () => {
  const products = await getCollection("products");
  const rules = products
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .flatMap(({ id, data }) => (isExternal(data) ? externalRedirects(id, data) : []));
  return new Response(redirectsFile(rules), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
