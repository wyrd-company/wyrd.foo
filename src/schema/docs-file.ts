import { z } from "zod";
import {
  assetPath,
  ociRef,
  oneLine,
  productKey,
  relationships,
  releaseUnitId,
  repoPath,
  semver,
  sourceFilePath,
} from "./fields.ts";
import {
  CATEGORIES,
  FEATURE_ENTRY_CATEGORY,
  KINDS,
  INSTALL_METHODS,
  LABELLED_METHODS,
  MCP_INSTALL_METHODS,
  OPERATING_SYSTEMS,
  OS_FREE_METHODS,
  PLUGIN_ELEMENTS,
  SITE_SETUP_METHODS,
  STATUSES,
} from "./vocabulary.ts";

// The schema of `docs/user/docs.yml`. Checks that need more than one file
// (pages, assets) are in cross-check.ts.

type Ctx = z.RefinementCtx;

const includes = (list: readonly string[], value: string) => list.includes(value);

// --- install --------------------------------------------------------------

export const containerManifestShape = {
  compose: assetPath.optional().describe("Authored Compose YAML, relative to the product docs folder; listed in assets."),
  kubernetes: assetPath.optional().describe("Authored Kubernetes YAML, relative to the product docs folder; listed in assets."),
};

const installEntryShape = {
    os: z
      .array(z.enum(OPERATING_SYSTEMS))
      .min(1)
      .optional()
      .describe("Systems the command runs on. Required, except for docker."),
    label: oneLine.optional().describe("Short qualifier, for example \"Debian, Ubuntu\". Required for other."),
    default: z.boolean().optional().describe("The command shown in the hero. At most one entry."),
    command: z
      .string()
      .min(1)
      .describe("One line, or several. For apt and rpm, only the install line: the site owns the repo setup."),
  };

const installEntry = z.discriminatedUnion("method", [
  z.strictObject({ ...installEntryShape, method: z.enum(INSTALL_METHODS).exclude(["docker"]) }),
  z.strictObject({ ...installEntryShape, method: z.literal("docker"), ...containerManifestShape }),
]).superRefine((entry, ctx) => {
    if (entry.os === undefined && !includes(OS_FREE_METHODS, entry.method)) {
      ctx.addIssue({ code: "custom", path: ["os"], message: `is required for method ${entry.method}` });
    }
    if (entry.os !== undefined && new Set(entry.os).size !== entry.os.length) {
      ctx.addIssue({ code: "custom", path: ["os"], message: "lists a system more than once" });
    }
    checkLabel(entry, ctx);
    if (includes(SITE_SETUP_METHODS, entry.method) && !isSingleCommand(entry.command)) {
      ctx.addIssue({
        code: "custom",
        path: ["command"],
        message: `must be only the install line for method ${entry.method}; the site writes the repository setup`,
      });
    }
  });

const mcpInstallEntry = z
  .strictObject({
    method: z.enum(MCP_INSTALL_METHODS),
    label: oneLine.optional().describe("Tab qualifier. Required for plugin and other."),
    default: z.boolean().optional().describe("The command shown in the hero. At most one entry."),
    command: z.string().min(1).describe("The command or configuration for this client."),
  })
  .superRefine(checkLabel);

function checkLabel(entry: { method: string; label?: string }, ctx: Ctx) {
  if (entry.label === undefined && includes(LABELLED_METHODS, entry.method)) {
    ctx.addIssue({ code: "custom", path: ["label"], message: `is required for method ${entry.method}` });
  }
}

// One shell command: no line break and no command list or pipeline.
function isSingleCommand(command: string) {
  return !/[\r\n;|]|&&/.test(command.trim());
}

function atMostOneDefault(entries: { default?: boolean }[], ctx: Ctx) {
  const defaults = entries.flatMap((entry, index) => (entry.default ? [index] : []));
  for (const index of defaults.slice(1)) {
    ctx.addIssue({ code: "custom", path: [index, "default"], message: "is set on more than one entry" });
  }
}

const installList = z.array(installEntry).min(1).superRefine(atMostOneDefault);
const mcpInstallList = z.array(mcpInstallEntry).min(1).superRefine(atMostOneDefault);

// --- kinds ----------------------------------------------------------------

const mcpTool = z.strictObject({
  name: oneLine,
  description: oneLine,
  effect: oneLine.describe("Side effects, for example \"Read-only\" or \"Writes\"."),
});

const imageTag = z.strictObject({
  tag: oneLine,
  base: oneLine.optional(),
  architectures: z.array(oneLine).min(1).optional(),
});

export const cliKind = z.strictObject({ kind: z.literal("cli"), install: installList });
export const appKind = z.strictObject({ kind: z.literal("app"), install: installList });
export const mcpServerKind = z.strictObject({
  kind: z.literal("mcp-server"),
  install: mcpInstallList.describe("Client tabs are made from the entries present."),
  tools: z.array(mcpTool).min(1).describe("The tools the server exposes."),
});
export const devcontainerFeatureKind = z.strictObject({
  kind: z.literal("devcontainer-feature"),
  ref: ociRef,
});
export const devcontainerImageKind = z.strictObject({
  kind: z.literal("devcontainer-image"),
  ref: ociRef,
  ...containerManifestShape,
  tags: z
    .array(imageTag)
    .min(1)
    .optional()
    .describe("Registry tags, when the publisher cannot read them from the image build config."),
});

// What a plugin contributes to the harness. The site owns each element's
// display name; the names and descriptions are authored.
const pluginProvide = z.strictObject({
  element: z.enum(PLUGIN_ELEMENTS),
  name: oneLine.describe("For example a hook event, or a skill or server name."),
  description: oneLine,
  harnesses: z
    .array(oneLine)
    .min(1)
    .optional()
    .describe("Harness labels from install that get the element. Default: every harness in install."),
});

function checkProvides(
  block: { install: { harness: string }[]; provides?: z.output<typeof pluginProvide>[] },
  ctx: Ctx,
) {
  const labels = new Set(block.install.map((entry) => entry.harness));
  const seen = new Set<string>();
  block.provides?.forEach((item, index) => {
    const id = `${item.element}\u0000${item.name}`;
    if (seen.has(id)) {
      ctx.addIssue({
        code: "custom",
        path: ["provides", index, "name"],
        message: `${item.element} ${item.name} is listed more than once`,
      });
    }
    seen.add(id);
    item.harnesses?.forEach((label, position) => {
      if (!labels.has(label)) {
        ctx.addIssue({
          code: "custom",
          path: ["provides", index, "harnesses", position],
          message: `${label} is not the harness label of an install entry`,
        });
      }
    });
    if (item.harnesses !== undefined && new Set(item.harnesses).size !== item.harnesses.length) {
      ctx.addIssue({ code: "custom", path: ["provides", index, "harnesses"], message: "lists a harness more than once" });
    }
  });
}

// Plugin labels and instructions belong to the product repo, so new harnesses
// need no vocabulary or install-command changes in the site.
export const codingHarnessPluginKind = z
  .strictObject({
    kind: z.literal("coding-harness-plugin"),
    install: z.array(z.strictObject({
      harness: oneLine.describe("The coding harness or marketplace tab label."),
      command: z.string().trim().min(1)
        .describe("Authored install instructions, including marketplace setup when needed."),
      default: z.boolean().optional().describe("The install shown in the hero. At most one entry."),
    })).min(1).superRefine(atMostOneDefault),
    provides: z
      .array(pluginProvide)
      .min(1)
      .optional()
      .describe("What the plugin contributes to the harness: hooks, skills, commands and so on."),
  })
  .superRefine(checkProvides);

export const kindBlock = z.discriminatedUnion("kind", [
  cliKind,
  codingHarnessPluginKind,
  mcpServerKind,
  appKind,
  devcontainerFeatureKind,
  devcontainerImageKind,
]);

function uniqueKinds(kinds: { kind: string }[], ctx: Ctx) {
  const seen = new Set<string>();
  kinds.forEach((block, index) => {
    if (seen.has(block.kind)) {
      ctx.addIssue({ code: "custom", path: [index, "kind"], message: `${block.kind} is listed more than once` });
    }
    seen.add(block.kind);
  });
}

// --- product entry --------------------------------------------------------

const mediaItem = z.strictObject({
  src: assetPath,
  caption: oneLine,
  alt: oneLine.optional(),
});

export const navSchema = z
  .array(
    z.strictObject({
      section: oneLine,
      groups: z
        .array(z.strictObject({ group: oneLine, pages: z.array(oneLine).min(1) }))
        .min(1),
    }),
  )
  .min(1)
  .describe("Docs sections, groups and page slugs. Pages not listed go into a trailing More group.");

/** The fields of a full product entry. The ingested tool.yaml extends them. */
export const productEntryShape = {
  name: oneLine,
  version: semver.describe("The installed version, from the code unit. Written by intentional."),
  "docs-version": semver.describe("The docs version, from the docs unit <key>-docs or <release-unit>-docs. Written by intentional."),
  "release-unit": releaseUnitId.optional().describe("The code release unit. Default: the product key."),
  tagline: oneLine,
  blurb: z.string().min(1),
  status: z.enum(STATUSES),
  category: z.enum(CATEGORIES),
  order: z.number().int().optional().describe("Catalog position, lower first. Products without order sort after, by name."),
  kinds: z.array(kindBlock).min(1).superRefine(uniqueKinds).describe("Kind blocks. The first is the primary kind."),
  highlights: z.array(oneLine).min(1).max(6),
  media: z
    .array(mediaItem)
    .min(1)
    .optional()
    .describe("Required, except when the primary kind is coding-harness-plugin."),
  nav: navSchema.optional(),
  logo: assetPath.optional().describe("Square SVG mark, listed in assets."),
  "logo-dark": assetPath.optional().describe("SVG mark for the dark theme, listed in assets."),
  favicon: assetPath.optional().describe("SVG or PNG, listed in assets."),
  "social-image": assetPath.optional().describe("PNG or JPEG, 1200x630, listed in assets."),
};

/** `media` is required unless the primary kind is a coding harness plugin. */
export function requireMedia(entry: { kinds: { kind: string }[]; media?: unknown }, ctx: Ctx) {
  if (entry.media === undefined && entry.kinds[0]?.kind !== "coding-harness-plugin") {
    ctx.addIssue({
      code: "custom",
      path: ["media"],
      message: "is required unless the primary kind is coding-harness-plugin",
    });
  }
}

export const productEntry = z.strictObject(productEntryShape).superRefine(requireMedia);

// --- feature entry --------------------------------------------------------

/** The fields of a feature entry. The ingested tool.yaml extends them. */
export const featureEntryShape = {
  kinds: z.tuple([
    z.strictObject({
      kind: z.literal("devcontainer-feature"),
      ref: ociRef
        .optional()
        .describe("Overrides the derived reference ghcr.io/<owner>/<repo>/<feature id>:<major>."),
    }),
  ]),
  source: repoPath.describe("Folder that holds devcontainer-feature.json and README.md."),
  category: z.enum(CATEGORIES).default(FEATURE_ENTRY_CATEGORY),
  logo: sourceFilePath.optional().describe("Square SVG mark, relative to source. Not listed in assets."),
  "release-unit": releaseUnitId.optional().describe("The feature's release unit. Default: the key."),
};

export const featureEntry = z
  .strictObject(featureEntryShape)
  .describe("Short entry for a dev container feature with its own README.md and devcontainer-feature.json.");

// --- external product -----------------------------------------------------

/** An https URL. */
const httpsUrl = z.url({ protocol: /^https$/, normalize: true }).regex(/^https:\/\/\S+$/, "must be an https URL with no spaces");

/** An old wyrd.foo docs page slug: the file name of a page without `.md`. */
const movedPageSlug = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, "must be a page slug: letters, digits, dots, hyphens and underscores")
  .regex(/^(?!.*\.[Mm][Dd]$)/, "is the slug, without .md");

/**
 * A redirect target: a path, or an https URL. The published JSON Schema
 * carries this pattern; whether the target resolves to an https URL against
 * docs is checked by the publisher (externalLinks).
 */
const PATH_OR_HTTPS = /^(?:https:\/\/|(?![A-Za-z][A-Za-z0-9+.-]*:))/;
const redirectTarget = oneLine.regex(/^\S+$/, "must have no spaces").regex(PATH_OR_HTTPS, "must be a path, or an https URL");

/** Where an external product's marketing and docs live, and where its old docs URLs go. */
export const externalLinks = z
  .strictObject({
    site: httpsUrl.describe("The product's own site: its marketing pages."),
    docs: httpsUrl.optional().describe("The product's documentation home. Every old /docs/<key>/ URL goes here."),
    redirects: z
      .record(movedPageSlug, redirectTarget)
      .optional()
      .describe("Old wyrd.foo docs page slugs, each to a URL reference resolved against docs as a folder, for example verify/."),
  })
  .superRefine((links, ctx) => {
    if (links.redirects === undefined) return;
    if (links.docs === undefined) {
      ctx.addIssue({ code: "custom", path: ["redirects"], message: "needs docs: each target is resolved against it" });
      return;
    }
    for (const [slug, target] of Object.entries(links.redirects)) {
      if (!PATH_OR_HTTPS.test(target)) continue; // refused by redirectTarget
      const url = resolveRedirect(links.docs, target);
      if (url === undefined) {
        ctx.addIssue({ code: "custom", path: ["redirects", slug], message: `${target} does not resolve to an https URL against ${links.docs}` });
      }
    }
  })
  // So the published JSON Schema refuses redirects without docs, as the check above does.
  .meta({ dependentRequired: { redirects: ["docs"] } })
  .describe("The product's own site and docs: wyrd.foo links to them and keeps only its releases.");

/**
 * A redirect target resolved against the docs URL as a folder, so `verify/`
 * against `https://example.org/docs` is `https://example.org/docs/verify/`.
 * Undefined unless the result is an https URL.
 */
export function resolveRedirect(docs: string, target: string): string | undefined {
  try {
    const base = new URL(docs);
    if (!base.pathname.endsWith("/")) base.pathname += "/";
    const url = new URL(target, base);
    return url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** An external product's kind block: the kind only, for its badge, catalog tab and search filter. */
export const externalKind = z.strictObject({ kind: z.enum(KINDS) });

/**
 * The fields of an external product: one whose marketing and docs live on its
 * own site. wyrd.foo lists it, links to that site and publishes its releases.
 * The ingested tool.yaml extends them.
 */
export const externalEntryShape = {
  name: oneLine,
  version: semver.describe("The released version, from the code unit. Written by intentional."),
  "release-unit": releaseUnitId.optional().describe("The code release unit. Default: the product key."),
  tagline: oneLine,
  status: z.enum(STATUSES),
  category: z.enum(CATEGORIES),
  order: z.number().int().optional().describe("Catalog position, lower first. Products without order sort after, by name."),
  kinds: z.array(externalKind).min(1).superRefine(uniqueKinds).describe("Kinds, by name only. The first is the primary kind."),
  external: externalLinks,
  logo: assetPath.optional().describe("Square SVG mark, listed in assets."),
  "logo-dark": assetPath.optional().describe("SVG mark for the dark theme, listed in assets."),
  favicon: assetPath.optional().describe("SVG or PNG, listed in assets."),
  "social-image": assetPath.optional().describe("PNG or JPEG, 1200x630, listed in assets."),
};

export const externalEntry = z
  .strictObject(externalEntryShape)
  .describe("Entry for a product whose marketing and docs live on its own site: wyrd.foo keeps its releases and links out.");

// --- docs.yml -------------------------------------------------------------

export const productOrFeatureEntry = z.union([featureEntry, externalEntry, productEntry]);

export const docsFileSchema = z
  .strictObject({
    schemaVersion: z.literal(1).describe("The site schema version this file targets."),
    assets: z.array(assetPath).default([]).describe("Files, relative to docs/user/, that are published."),
    products: z
      .record(productKey, productOrFeatureEntry)
      .refine((products) => Object.keys(products).length > 0, "must hold at least one product")
      .describe("Products, keyed by product key."),
    relationships: relationships.optional(),
  })
  .describe("docs/user/docs.yml: the products a tool repo publishes to wyrd.foo.");

export type DocsFile = z.output<typeof docsFileSchema>;
export type ProductEntry = z.output<typeof productEntry>;
export type FeatureEntry = z.output<typeof featureEntry>;
export type ExternalEntry = z.output<typeof externalEntry>;
export type KindBlock = z.output<typeof kindBlock>;

/** True when the entry is a feature entry, the short entry for a dev container feature. */
export function isFeatureEntry<E extends object>(entry: E): entry is Extract<E, { source: string }> {
  return Object.hasOwn(entry, "source");
}

/** True when the entry is an external product: its marketing and docs live on its own site. */
export function isExternalEntry<E extends object>(entry: E): entry is Extract<E, { external: unknown }> {
  return Object.hasOwn(entry, "external");
}

/** The release unit of a product, feature or external entry: `release-unit`, or the key. */
export function releaseUnitOf(key: string, entry: ProductEntry | FeatureEntry | ExternalEntry): string {
  return entry["release-unit"] ?? key;
}
