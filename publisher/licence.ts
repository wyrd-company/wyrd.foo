// ---
// relationships:
//   implements: publishing
// ---
import mit from "spdx-license-list/licenses/MIT.json" with { type: "json" };
import apache from "spdx-license-list/licenses/Apache-2.0.json" with { type: "json" };
import { licenceSchema } from "../src/schema/licence.ts";
import type { RepoFiles } from "./repo-files.ts";
import type { Findings } from "./report.ts";

// Only the two canonical placeholder slots vary. In particular, never delete
// copyright lines: a notice can carry an added condition on the same line.
const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
const year = String.raw`\d{4}(?:[-–]\d{4})?(?:, \d{4}(?:[-–]\d{4})?)*`;
// Conservatively accept name tokens, plus common connecting/suffix words.
// These are identifiers, not a free-form sentence slot. Unusual notices warn.
const nameToken = String.raw`(?:[\p{Lu}][\p{L}\p{M}'’–-]*|contributors|and|of|the|&)`;
const holderName = new RegExp(`^${nameToken}(?:[ \t]+${nameToken})*$`, "u");
// A corporate suffix after a comma is the one punctuation a holder may carry.
// The list is closed: any other text after the comma is refused.
const corporateSuffix = /,[ \t]+(?:Inc\.?|LLC|Ltd\.?|GmbH|S\.A\.)$/u;
const terms = /\b(?:no|not|only|use|commercial|noncommercial|prohibit\w*|restrict\w*|permission\w*|condition\w*|licen[cs]\w*|must|shall|may|require\w*|except\w*|subject|allow\w*|permit\w*|forbid\w*)\b/i;
const holderOk = (holder: string, holderSlot: string) => {
  const name = holder.replace(corporateSuffix, "");
  return holder === holderSlot || (holderName.test(name) && !terms.test(name));
};
// Strip spaces and tabs only. A Unicode line or paragraph separator, a form
// feed or a bare carriage return at the edge of a line must stay visible, and
// a regex such as /[ \t]+$/ rescans every space run, which is quadratic.
const trimHorizontal = (line: string) => {
  let start = 0;
  let end = line.length;
  while (start < end && (line[start] === " " || line[start] === "\t")) start++;
  while (end > start && (line[end - 1] === " " || line[end - 1] === "\t")) end--;
  return line.slice(start, end);
};
// A repository that keeps an earlier author's notice (a fork or derived work,
// as the MIT and Apache terms require) carries several notices. They are
// accepted only when each sits on its own physical line of the file, directly
// after the previous one, and each is held to the single-notice rule. A
// physical line ends at "\n" or "\r\n" and nowhere else: a lone "\r", U+2028,
// U+2029, U+0085, a vertical tab or a form feed inside or between notices is a
// mismatch, and so is a blank line, an SPDX declaration line or any other
// text between two notices. That gap is where an added paragraph would sit.
// A lone notice is matched as it always was; a run is checked line by line,
// then replaced by the canonical notice so the rest is matched literally.
// Nothing repeats a group and every whitespace match is followed by text that
// cannot be whitespace, so matching stays linear in the file size.
const matches = (source: string, canonical: string): boolean => {
  const yearSlot = canonical === mit.licenseText ? "<year>" : "[yyyy]";
  const holderSlot = canonical === mit.licenseText ? "<copyright holders>" : "[name of copyright owner]";
  const [before, rest] = canonical.split(yearSlot);
  const [between, after] = rest.split(holderSlot);
  // The holder starts and ends on a non-space, so the whitespace after it is
  // matched once, not once per way of splitting trailing spaces off the holder.
  const pattern = new RegExp(`^${literal(before)}(?:${literal(yearSlot)}|${year})${literal(between)}(${literal(holderSlot)}|\\S(?:[^\\r\\n]*\\S)?)${literal(after)}$`, "u");
  const text = source.trim();
  const lone = pattern.exec(text);
  if (lone !== null && holderOk(lone[1], holderSlot)) return true;

  const lead = before.slice(before.lastIndexOf("Copyright"));
  // Inside a notice only spaces and tabs separate words: \s would take a line break.
  const horizontal = (piece: string) => literal(piece).replaceAll("\\s+", "[ \\t]+");
  const noticeLine = new RegExp(`^${horizontal(lead)}(?:${horizontal(yearSlot)}|${year})[ \\t]+(\\S.*)$`, "u");
  const lines = text.split(/\r?\n/);
  const holders = lines.map((line) => noticeLine.exec(trimHorizontal(line))?.[1]);
  const first = holders.findIndex((holder) => holder !== undefined);
  if (first === -1) return false;
  let end = first;
  while (end < lines.length && holders[end] !== undefined) end++;
  if (!holders.slice(first, end).every((holder) => holderOk(holder!, holderSlot))) return false;
  const canonicalNotice = `${lead}${yearSlot}${between}${holderSlot}`;
  return pattern.test([...lines.slice(0, first), canonicalNotice, ...lines.slice(end)].join("\n"));
};
const known = [["MIT", mit.licenseText], ["Apache-2.0", apache.licenseText]] as const;

/** The root LICENSE governs the repo; LICENSES/ alone cannot say AND or OR. */
export async function repoLicence(files: RepoFiles, findings: Findings): Promise<string | undefined> {
  const bytes = await files.read("LICENSE");
  if (bytes === undefined) {
    findings.warning({ file: "LICENSE", message: "does not exist; no licence recorded" });
    return undefined;
  }
  const source = new TextDecoder().decode(bytes);
  // Parse one physical line at a time so an empty declaration cannot consume
  // the first line of accompanying terms. All other content remains checked.
  // The separators are kept, so the body reads the same line breaks as the file:
  // joining with "\n" would turn a stray "\r" before a break into a CRLF.
  const parts = source.split(/(\r?\n)/);
  const lines = parts.filter((_, index) => index % 2 === 0);
  const declarationLine = /^[ \t]*SPDX-License-Identifier:[ \t]*(.*)$/;
  const declarations = lines.flatMap((line) => {
    const match = declarationLine.exec(line);
    return match ? [match[1].trim()] : [];
  });
  // A declaration line becomes an empty line, not nothing, so it cannot make two
  // notices on either side of it look adjacent.
  const body = parts.map((part, index) => (index % 2 === 0 && declarationLine.test(part) ? "" : part)).join("");
  if (declarations.length > 0) {
    const unique = [...new Set(declarations)];
    if (unique.length === 1 && licenceSchema.safeParse(unique[0]).success) {
      // A declaration-only expression states the relationship without guessing.
      // A body must be one complete supported text with the same simple ID;
      // we cannot establish compound/exception semantics from partial texts.
      if (["", "See LICENSES/ for texts."].includes(normalize(body))) return unique[0];
      if (known.some(([id, text]) => id === unique[0] && matches(body, text))) return unique[0];
    }
  } else {
    const match = known.find(([, text]) => matches(source, text));
    if (match !== undefined) return match[0];
  }
  findings.warning({ file: "LICENSE", message: "licence is unidentifiable or ambiguous; declaration and any accompanying terms must agree with a supported canonical text; no licence recorded" });
  return undefined;
}
