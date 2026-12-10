import { manifestRefs } from "./container-manifests.ts";
import { isMap, parseAllDocuments } from "yaml";
import { isExternalEntry, isFeatureEntry, type DocsFile, type ExternalEntry, type FeatureEntry, type ProductEntry } from "./docs-file.ts";
import { productDocsFolder } from "./docs-folder.ts";
import { readImageHeader, type ImageType } from "./image-header.ts";
import { fieldPath, type ContractIssue } from "./issues.ts";
import { pageSlugOf, reservedSlugPurpose, type PageFrontMatter } from "./page.ts";

// The checks of a repo's docs/user/ tree that the schema cannot express,
// because they read more than one file.

export interface DocsTree {
  /** Path of docs.yml, as it is named in messages (for example `docs/user/docs.yml`). */
  docsFile: string;
  /** docs.yml, parsed with docsFileSchema. */
  docs: DocsFile;
  /**
   * Every page (each file `isPageFile` accepts), parsed with pageSchema.
   * `path` is named in messages; its file name is the slug.
   */
  pages: readonly { path: string; data: PageFrontMatter }[];
  /** The files under docs/user/, keyed by their path relative to docs/user/. */
  files: ReadonlyMap<string, Uint8Array>;
  /**
   * The files that feature entries' `logo` fields name, keyed by repo path
   * (`<source>/<logo>`). A path that is not in the map does not exist.
   */
  sources: ReadonlyMap<string, Uint8Array>;
}

type Entry = ProductEntry | FeatureEntry | ExternalEntry;

interface AssetRef {
  field: (string | number)[];
  path: string;
  /** File types the field accepts, when it is restricted. */
  types?: readonly ImageType[];
  /** Pixel size the field requires. */
  size?: { width: number; height: number };
}

const SOCIAL_IMAGE_SIZE = { width: 1200, height: 630 };

const EXTENSION_TYPES = new Map<string, ImageType>([
  ["svg", "svg"],
  ["png", "png"],
  ["jpg", "jpeg"],
  ["jpeg", "jpeg"],
]);

const TYPE_NAMES: Record<ImageType, string> = { svg: "SVG", png: "PNG", jpeg: "JPEG" };

/**
 * The products of docs.yml by key. Keys are matched as own keys only, so a
 * key such as `constructor` never matches an inherited object member.
 */
function productMap(docs: DocsFile): Map<string, Entry> {
  return new Map(Object.entries(docs.products) as [string, Entry][]);
}

/** Every cross-file contract violation in the tree. An empty list means the tree passes. */
export function crossCheck(tree: DocsTree): ContractIssue[] {
  return [...checkPages(tree), ...checkNav(tree), ...checkAssets(tree)];
}

function checkPages({ docs, pages }: DocsTree): ContractIssue[] {
  const issues: ContractIssue[] = [];
  const products = productMap(docs);
  const slugOwners = new Map<string, string>();
  for (const page of pages) {
    const key = page.data.product;
    const entry = products.get(key);
    if (entry === undefined) {
      issues.push({ file: page.path, field: "product", message: `names product ${key}, which docs.yml does not list` });
      continue;
    }
    if (isFeatureEntry(entry)) {
      issues.push({ file: page.path, field: "product", message: `names feature entry ${key}; feature entries have no docs pages` });
      continue;
    }
    if (isExternalEntry(entry)) {
      issues.push({
        file: page.path,
        field: "product",
        message: `names external product ${key}; its docs live at ${entry.external.docs ?? entry.external.site}, so it has no pages on wyrd.foo`,
      });
      continue;
    }
    const slug = pageSlugOf(page.path);
    const reserved = reservedSlugPurpose(slug, key);
    if (reserved !== undefined) {
      issues.push({ file: page.path, field: "slug", message: `${slug} is reserved for ${reserved}; rename the file` });
      continue;
    }
    const owner = slugOwners.get(`${key}/${slug}`);
    if (owner !== undefined) {
      issues.push({ file: page.path, field: "slug", message: `${slug} is also the slug of ${owner} in product ${key}` });
    } else {
      slugOwners.set(`${key}/${slug}`, page.path);
    }
  }
  return issues;
}

function checkNav({ docsFile, docs, pages }: DocsTree): ContractIssue[] {
  const issues: ContractIssue[] = [];
  for (const [key, entry] of productMap(docs)) {
    if (isFeatureEntry(entry) || isExternalEntry(entry) || entry.nav === undefined) continue;
    const slugs = new Set(pages.filter((page) => page.data.product === key).map((page) => pageSlugOf(page.path)));
    entry.nav.forEach((section, s) =>
      section.groups.forEach((group, g) =>
        group.pages.forEach((slug, p) => {
          if (!slugs.has(slug)) {
            issues.push({
              file: docsFile,
              field: fieldPath(["products", key, "nav", s, "groups", g, "pages", p]),
              message: `names page ${slug}, which product ${key} does not have`,
            });
          }
        }),
      ),
    );
  }
  return issues;
}

function checkAssets({ docsFile, docs, files, sources }: DocsTree): ContractIssue[] {
  const issues: ContractIssue[] = [];
  docs.assets.forEach((path, index) => {
    if (!files.has(path)) {
      issues.push({ file: docsFile, field: fieldPath(["assets", index]), message: `${path} does not exist under docs/user/` });
    }
  });
  const listed = new Set(docs.assets);
  for (const [key, entry] of productMap(docs)) {
    if (isFeatureEntry(entry)) {
      issues.push(...checkFeatureLogo(docsFile, key, entry, sources));
      continue;
    }
    // Asset fields are relative to the product's docs folder; `assets` lists paths relative to docs/user/.
    const folder = productDocsFolder(key, files.keys());
    for (const ref of assetRefs(key, entry)) {
      const field = fieldPath(ref.field);
      const path = folder + ref.path;
      if (!listed.has(path)) {
        const message =
          folder === ""
            ? `${ref.path} is not listed in assets`
            : `${ref.path} is docs/user/${path}, which is not listed in assets as ${path}`;
        issues.push({ file: docsFile, field, message });
      }
      if (["compose", "kubernetes"].includes(String(ref.field.at(-1)))) {
        const bytes = files.get(path);
        if (bytes === undefined)
          issues.push({
            file: docsFile,
            field,
            message: `${path} does not exist under the product docs folder`,
          });
        else {
          try {
            const documents = parseAllDocuments(
              new TextDecoder("utf-8", { fatal: true }).decode(bytes),
            );
            if (
              documents.length === 0 ||
              documents.some(
                (doc) => doc.errors.length > 0 || !isMap(doc.contents),
              )
            )
              throw new Error("empty or invalid YAML");
          } catch {
            issues.push({
              file: docsFile,
              field,
              message: `${path} must contain non-empty UTF-8 YAML`,
            });
          }
        }
      }
      const problem = imageProblem(ref, files.get(path));
      if (problem !== undefined) issues.push({ file: docsFile, field, message: problem });
    }
  }
  return issues;
}

// A feature entry's logo is relative to its source folder and is not listed in assets.
function checkFeatureLogo(docsFile: string, key: string, entry: FeatureEntry, sources: ReadonlyMap<string, Uint8Array>): ContractIssue[] {
  if (entry.logo === undefined) return [];
  const field = fieldPath(["products", key, "logo"]);
  const path = `${entry.source}/${entry.logo}`;
  const bytes = sources.get(path);
  const issues: ContractIssue[] = [];
  if (bytes === undefined) issues.push({ file: docsFile, field, message: `${path} does not exist; logo is relative to source ${entry.source}` });
  const problem = imageProblem({ field: ["products", key, "logo"], path, types: ["svg"] }, bytes);
  if (problem !== undefined) issues.push({ file: docsFile, field, message: problem });
  return issues;
}

function assetRefs(key: string, entry: ProductEntry | ExternalEntry): AssetRef[] {
  const at = (...field: (string | number)[]) => ["products", key, ...field];
  const refs: AssetRef[] = [];
  if (entry.logo !== undefined) refs.push({ field: at("logo"), path: entry.logo, types: ["svg"] });
  if (entry["logo-dark"] !== undefined) refs.push({ field: at("logo-dark"), path: entry["logo-dark"], types: ["svg"] });
  if (entry.favicon !== undefined) refs.push({ field: at("favicon"), path: entry.favicon, types: ["svg", "png"] });
  if (entry["social-image"] !== undefined) {
    refs.push({ field: at("social-image"), path: entry["social-image"], types: ["png", "jpeg"], size: SOCIAL_IMAGE_SIZE });
  }
  // An external product names only its marks and images.
  if (isExternalEntry(entry)) return refs;
  for (const ref of manifestRefs(entry.kinds))
    refs.push({ field: at("kinds", ...ref.field), path: ref.path });
  (entry.media ?? []).forEach((item, index) => refs.push({ field: at("media", index, "src"), path: item.src }));
  return refs;
}

// The file's name and content must both be one of the accepted types, and a
// raster image must have the required size. A missing file is reported by the
// assets check.
function imageProblem(ref: AssetRef, bytes: Uint8Array | undefined): string | undefined {
  if (ref.types === undefined) return undefined;
  const expected = ref.types.map((type) => TYPE_NAMES[type]).join(" or ");
  const extension = ref.path.split(".").pop()?.toLowerCase() ?? "";
  const named = EXTENSION_TYPES.get(extension);
  if (named === undefined || !ref.types.includes(named)) return `${ref.path} must be ${expected}; its file extension is .${extension}`;
  if (bytes === undefined) return undefined;
  const header = readImageHeader(bytes);
  if (header === undefined || header.type !== named) return `${ref.path} must be ${expected}; its content is not ${TYPE_NAMES[named]}`;
  if (ref.size !== undefined && (header.width !== ref.size.width || header.height !== ref.size.height)) {
    return `${ref.path} must be ${ref.size.width}x${ref.size.height}; it is ${header.width}x${header.height}`;
  }
  return undefined;
}
