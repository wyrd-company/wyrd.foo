import { manifestRefs } from "../schema/container-manifests.ts";
/*
 * The asset files a product's tool.yaml names: `logo`; for an external
 * product also `logo-dark`, `favicon` and `social-image`; and for a full
 * product those and each `media[].src` and authored container manifest. Their
 * paths are relative to the product's docs folder (productDocsFolder in
 * src/schema), which the publisher mirrors to `<content root>/<key>/docs/`;
 * the assets endpoint serves each one at productAssetUrl(key, path).
 */
import { join } from "node:path";
import { isExternalEntry, type ToolFile } from "../schema/index.ts";

/** The asset paths a tool.yaml names, each once, in field order. */
export function namedAssetPaths(data: ToolFile): string[] {
  const paths = [data.logo];
  if (isExternalEntry(data)) {
    paths.push(data["logo-dark"], data.favicon, data["social-image"]);
  } else if (!("source" in data)) {
    paths.push(data["logo-dark"], data.favicon, data["social-image"], ...(data.media ?? []).map((item) => item.src), ...manifestRefs(data.kinds).map((ref) => ref.path));
  }
  return [...new Set(paths.filter((path): path is string => path !== undefined))];
}

export interface ProductAssetFile {
  /** The path tool.yaml names, relative to the product's docs folder. */
  path: string;
  /** The published file: `<root>/<key>/docs/<path>`. */
  file: string;
}

/**
 * The published file of each asset a product's tool.yaml names. Throws when a
 * named file was not published, so the build fails and names the product and
 * the field value, instead of a page linking to a missing file.
 */
export function productAssetFiles(
  root: string,
  key: string,
  data: ToolFile,
  exists: (file: string) => boolean,
): ProductAssetFile[] {
  return namedAssetPaths(data).map((path) => {
    const file = join(root, key, "docs", path);
    if (!exists(file)) throw new Error(`${key}/tool.yaml names ${path}, but ${file} does not exist`);
    return { path, file };
  });
}

/**
 * The files the assets endpoint serves for a product: each named asset
 * (productAssetFiles), then each other published file in its docs folder that
 * is not Markdown. The publisher publishes only the listed assets that the
 * fields name or the pages link to, so those are the files a page links to
 * (lib/docs-links.ts).
 */
export function servedAssetFiles(
  root: string,
  key: string,
  data: ToolFile,
  exists: (file: string) => boolean,
  linked: readonly string[],
): ProductAssetFile[] {
  const named = productAssetFiles(root, key, data, exists);
  const paths = new Set(named.map((asset) => asset.path));
  return [...named, ...linked.filter((path) => !paths.has(path)).map((path) => ({ path, file: join(root, key, "docs", path) }))];
}
