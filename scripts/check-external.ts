// Fetch every URL an external product's links and redirects lead to, so a
// cutover can prove the destination is live before wyrd.foo sends visitors
// there (publishing.yml, external-products). Reads content/ (or
// WYRD_CONTENT_DIR); pass product keys to check only those.
//
//   pnpm check:external [key...]
//
// Each link and redirect target must answer 2xx after redirects. A made-up
// path under the product's site and under its docs must answer 404 or 410: a
// host that serves one page for every path (such as Cloudflare Pages with no
// 404.html) answers 200 for each target whatever it holds, so a 2xx there
// means the targets prove nothing.
//
// Exits 0 only when at least one URL was checked and every check passed. It
// reaches the network, so it is not part of `pnpm check`.

import { randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { externalLinks, externalRedirects, isExternal } from "../src/lib/external.ts";
import { toolFileSchema } from "../src/schema/index.ts";

export interface ExternalTarget {
  key: string;
  /** What leads there: the product site, the docs link, the old docs URLs that redirect there, or a made-up path. */
  from: string[];
  url: string;
  /** `page`: a real page, which must answer 2xx. `missing`: a made-up path, which must answer 404 or 410. */
  expect: "page" | "missing";
}

/** A path segment no real page has, fresh on each run. */
export function madeUpSegment(): string {
  return `wyrd-check-external-${randomUUID()}`;
}

/** How many segments to try before giving up on one that names no configured page. */
const SEGMENT_TRIES = 5;

/**
 * The URLs each external product in `contentDir` links or redirects to, once
 * each, in content order, then a made-up path under its site and under its
 * docs. The made-up segment is drawn again when a made-up path would be one
 * of the configured pages, so a probe is never merged into a page's check.
 */
export function externalTargets(contentDir: string, keys: readonly string[] = [], makeSegment: () => string = madeUpSegment): ExternalTarget[] {
  const products: { key: string; pages: ExternalTarget[]; folders: { label: string; url: URL }[] }[] = [];
  const folders = readdirSync(contentDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(contentDir, entry.name, "tool.yaml")))
    .map((entry) => entry.name)
    .sort();
  for (const key of folders) {
    if (keys.length > 0 && !keys.includes(key)) continue;
    const data = toolFileSchema.parse(parse(readFileSync(join(contentDir, key, "tool.yaml"), "utf8")));
    if (!isExternal(data)) continue;
    const pages: ExternalTarget[] = [];
    const add = (url: string, from: string) => {
      const known = pages.find((target) => target.url === url);
      if (known) known.from.push(from);
      else pages.push({ key, from: [from], url, expect: "page" });
    };
    const links = externalLinks(data);
    add(links.site.href, links.site.label);
    if (links.docs) add(links.docs.href, links.docs.label);
    for (const rule of externalRedirects(key, data)) add(rule.to, rule.from);
    const bases = [links.site, links.docs].flatMap((link) => {
      if (!link) return [];
      const url = new URL(link.href);
      if (!url.pathname.endsWith("/")) url.pathname += "/";
      return [{ label: link.label, url }];
    });
    products.push({ key, pages, folders: bases });
  }

  const configured = new Set(products.flatMap((product) => product.pages.map((page) => page.url)));
  const probe = (base: URL, segment: string) => new URL(`${segment}/`, base).href;
  let segment: string | undefined;
  for (let tries = 0; tries < SEGMENT_TRIES && segment === undefined; tries++) {
    const candidate = makeSegment();
    if (products.every((product) => product.folders.every((folder) => !configured.has(probe(folder.url, candidate))))) segment = candidate;
  }
  if (segment === undefined) throw new Error(`no made-up path segment in ${SEGMENT_TRIES} tries names no configured page`);

  const targets: ExternalTarget[] = [];
  for (const { key, pages, folders: bases } of products) {
    targets.push(...pages);
    for (const { label, url } of bases) {
      const href = probe(url, segment);
      const known = targets.find((target) => target.key === key && target.url === href);
      if (known) known.from.push(`a made-up path under ${label}`);
      else targets.push({ key, from: [`a made-up path under ${label}`], url: href, expect: "missing" });
    }
  }
  return targets;
}

/** The answer to one request, after redirects, or the error that stopped it. */
export type Answer = { status: number } | { error: string };
export type Fetcher = (url: string) => Promise<Answer>;

const fetchAnswer: Fetcher = async (url) => {
  try {
    const response = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15_000) });
    await response.body?.cancel();
    return { status: response.status };
  } catch (error) {
    return { error: (error as { cause?: { code?: string } }).cause?.code ?? (error as Error).message };
  }
};

/** Why a target fails its check, or undefined when it passes. */
export function problemWith(target: ExternalTarget, answer: Answer): string | undefined {
  if ("error" in answer) return answer.error;
  const ok = answer.status >= 200 && answer.status < 300;
  if (target.expect === "page") return ok ? undefined : `HTTP ${answer.status}`;
  if (answer.status === 404 || answer.status === 410) return undefined;
  if (ok) return `HTTP ${answer.status} for a page that does not exist: the host serves one page for every path, so the other answers prove nothing`;
  return `HTTP ${answer.status} for a page that does not exist; expected 404 or 410`;
}

/** Each target with the problem its check found, if any. */
export async function checkTargets(targets: readonly ExternalTarget[], fetcher: Fetcher = fetchAnswer) {
  const results: { target: ExternalTarget; problem?: string }[] = [];
  for (const target of targets) results.push({ target, problem: problemWith(target, await fetcher(target.url)) });
  return results;
}

async function main(keys: string[]) {
  const targets = externalTargets(process.env.WYRD_CONTENT_DIR ?? "content", keys);
  if (targets.length === 0) {
    console.error(`No external product${keys.length > 0 ? ` named ${keys.join(", ")}` : ""} in content: nothing checked.`);
    return 1;
  }
  const results = await checkTargets(targets);
  for (const { target, problem } of results) {
    const from = target.from.length > 3 ? `${target.from.slice(0, 3).join(", ")} and ${target.from.length - 3} more` : target.from.join(", ");
    console.log(`${problem ? "FAIL" : "ok  "} ${target.key} ${target.url}${problem ? ` (${problem})` : ""} <- ${from}`);
  }
  const failed = results.filter((result) => result.problem).length;
  console.log(`${results.length - failed} of ${results.length} checks passed`);
  return failed === 0 ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
