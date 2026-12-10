// Fetch every URL an external product's links and redirects lead to, so a
// cutover can prove the destination is live before wyrd.foo sends visitors
// there (publishing.yml, external-products). Reads content/ (or
// WYRD_CONTENT_DIR); pass product keys to check only those.
//
//   pnpm check:external [key...]
//
// Exits 0 only when at least one URL was checked and every one answered 2xx
// after redirects. It reaches the network, so it is not part of `pnpm check`.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { externalLinks, externalRedirects, isExternal } from "../src/lib/external.ts";
import { toolFileSchema } from "../src/schema/index.ts";

export interface ExternalTarget {
  key: string;
  /** What leads there: the product site, the docs link, or the old docs URLs that redirect there. */
  from: string[];
  url: string;
}

/** The URLs each external product in `contentDir` links or redirects to, once each, in content order. */
export function externalTargets(contentDir: string, keys: readonly string[] = []): ExternalTarget[] {
  const targets: ExternalTarget[] = [];
  const folders = readdirSync(contentDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(contentDir, entry.name, "tool.yaml")))
    .map((entry) => entry.name)
    .sort();
  for (const key of folders) {
    if (keys.length > 0 && !keys.includes(key)) continue;
    const data = toolFileSchema.parse(parse(readFileSync(join(contentDir, key, "tool.yaml"), "utf8")));
    if (!isExternal(data)) continue;
    const add = (url: string, from: string) => {
      const known = targets.find((target) => target.key === key && target.url === url);
      if (known) known.from.push(from);
      else targets.push({ key, from: [from], url });
    };
    const links = externalLinks(data);
    add(links.site.href, links.site.label);
    if (links.docs) add(links.docs.href, links.docs.label);
    for (const rule of externalRedirects(key, data)) add(rule.to, rule.from);
  }
  return targets;
}

async function status(url: string): Promise<string | undefined> {
  try {
    const response = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15_000) });
    return response.ok ? undefined : `HTTP ${response.status}`;
  } catch (error) {
    const cause = (error as { cause?: { code?: string } }).cause?.code;
    return cause ?? (error as Error).message;
  }
}

async function main(keys: string[]) {
  const targets = externalTargets(process.env.WYRD_CONTENT_DIR ?? "content", keys);
  if (targets.length === 0) {
    console.error(`No external product${keys.length > 0 ? ` named ${keys.join(", ")}` : ""} in content: nothing checked.`);
    return 1;
  }
  let failed = 0;
  for (const target of targets) {
    const problem = await status(target.url);
    if (problem) failed++;
    const from = target.from.length > 3 ? `${target.from.slice(0, 3).join(", ")} and ${target.from.length - 3} more` : target.from.join(", ");
    console.log(`${problem ? "FAIL" : "ok  "} ${target.key} ${target.url}${problem ? ` (${problem})` : ""} <- ${from}`);
  }
  console.log(`${targets.length - failed} of ${targets.length} URLs answered`);
  return failed === 0 ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
