// ---
// relationships:
//   validates: publishing
// ---
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import mit from "spdx-license-list/licenses/MIT.json" with { type: "json" };
import apache from "spdx-license-list/licenses/Apache-2.0.json" with { type: "json" };
import { repoLicence } from "../../publisher/licence.ts";
import { Findings } from "../../publisher/report.ts";

async function detect(source?: string) {
  const findings = new Findings(true);
  const licence = await repoLicence({ list: async () => ["LICENSES/MIT.txt"], read: async (path) => path === "LICENSE" && source !== undefined ? new TextEncoder().encode(source) : undefined }, findings);
  return { licence, findings: findings.list };
}

describe("repository licence", () => {
  it("matches complete MIT and Apache texts with wrapping and numeric year variations", async () => {
    for (const [id, text] of [["MIT", mit.licenseText], ["Apache-2.0", apache.licenseText]]) {
      for (const year of [undefined, "2026", "2020-2026", "2020–2026", "2020, 2022-2026"]) {
        const source = year === undefined ? text : text.replace(id === "MIT" ? "<year>" : "[yyyy]", year);
        for (const wrapped of [source, source.replaceAll("\n", "\r\n"), source.replace(/\s+/g, " ")]) {
          const result = await detect(wrapped);
          assert.equal(result.licence, id);
          assert.deepEqual(result.findings, []);
        }
      }
    }
  });
  for (const [id, text] of [["MIT", mit.licenseText], ["Apache-2.0", apache.licenseText]]) {
    it(`preserves added conditions at every boundary in ${id}`, async () => {
      const restriction = "Copyright holders prohibit commercial use of this software.";
      const notice = text.match(/^Copyright[^\n]*/m)![0];
      const variants = [
        `${text}\n${restriction}\n`, // reviewer's first reproducer
        text.replace(notice, `${notice} Commercial use is prohibited.`), // second reproducer
        `${restriction}\n${text}`,
        text.replace(notice, `${restriction}\n${notice}`),
        text.replace(notice, `${notice}\n${restriction}`),
        text.replace(notice, `${notice}\nCopyright (c) 2026 Commercial use is prohibited`),
        text.replace(notice, `${notice} Commercial use is prohibited`),
        text.replace(notice, `${notice} No Commercial Use`),
        text.replace(notice, "Copyright (c) 2026 Example contributors No Commercial Use"),
        text.replace(notice, "Copyright (c) 2026 Commercial Use Is Prohibited"),
        text.replace(notice, "Copyright (c) 2026 Example contributors Commercial use is prohibited."),
        text.replace("Copyright", "Copyright holders prohibit commercial use. Copyright"),
        text.replace(notice, ""),
        text.replace(/software/i, "$& subject to additional conditions"),
        text + "\n" + text,
      ];
      // Probe each line boundary, including inside the body and appendix.
      const lines = text.split("\n");
      for (let index = 0; index <= lines.length; index++) {
        variants.push([...lines.slice(0, index), restriction, ...lines.slice(index)].join("\n"));
      }
      for (const body of variants) {
        for (const source of [body, `SPDX-License-Identifier: ${id}\n${body}`]) {
          const result = await detect(source);
          assert.equal(result.licence, undefined, source);
          assert.equal(result.findings.length, 1);
          assert.equal(result.findings[0].severity, "warning");
          assert.equal(result.findings[0].file, "LICENSE");
        }
      }
    });
  }
  it("accepts the reviewer's ordinary completed copyright notices", async () => {
    for (const [id, text, year, holder] of [
      ["MIT", mit.licenseText, "<year>", "<copyright holders>"],
      ["Apache-2.0", apache.licenseText, "[yyyy]", "[name of copyright owner]"],
    ]) {
      for (const name of ["Example contributors", "Example Foundation", "Alex Smith"]) {
        const source = text.replace(year, "2026").replace(holder, name);
        for (const declaration of ["", `SPDX-License-Identifier: ${id}\n`]) {
          const result = await detect(declaration + source);
          assert.equal(result.licence, id);
          assert.deepEqual(result.findings, []);
        }
      }
    }
  });
  describe("several copyright notices", () => {
    // A fork or derived work keeps the earlier notice (MIT and Apache require it).
    const forms = [
      { id: "MIT", text: mit.licenseText, line: (year: string, holder: string) => `Copyright (c) ${year} ${holder}` },
      { id: "Apache-2.0", text: apache.licenseText, line: (year: string, holder: string) => `Copyright ${year} ${holder}` },
    ];
    const withNotices = (text: string, notices: string[], separator = "\n") => text.replace(/^Copyright[^\n]*/m, notices.join(separator));
    for (const { id, text, line } of forms) {
      it(`accepts two and three consecutive notices in ${id}`, async () => {
        const sets = [
          [line("2021-2023", "Charmbracelet Inc"), line("2026", "Wyrd Company")],
          [line("2021-2023", "Example Foundation"), line("2024", "Alex Smith"), line("2026", "Wyrd Company")],
          [line("2020, 2022-2026", "Example contributors"), line("2026", "Example & Sons")],
        ];
        for (const notices of sets) {
          for (const separator of ["\n", "\r\n", "\n  ", " \n"]) {
            for (const declaration of ["", `SPDX-License-Identifier: ${id}\n`]) {
              const result = await detect(declaration + withNotices(text, notices, separator));
              assert.equal(result.licence, id, notices.join("|"));
              assert.deepEqual(result.findings, []);
            }
          }
        }
      });
      it(`still holds every notice in ${id} to the single-notice rule`, async () => {
        const good = line("2021-2023", "Example Foundation");
        const bad = [
          line("2026", "Wyrd Company No Commercial Use"),
          line("2026", "Wyrd Company, Corp"), // a comma suffix outside the closed list
          line("2026", "Commercial use is prohibited"),
          line("2026", "Example contributors Commercial use is prohibited."),
          line("20x6", "Wyrd Company"),
          line("2026", "wyrd company"),
          "Copyright holders prohibit commercial use of this software.",
          "Copyright (c) Wyrd Company",
          "Copyright",
        ];
        for (const notice of bad) {
          for (const notices of [[good, notice], [notice, good], [good, line("2024", "Alex Smith"), notice]]) {
            for (const declaration of ["", `SPDX-License-Identifier: ${id}\n`]) {
              const source = declaration + withNotices(text, notices);
              const result = await detect(source);
              assert.equal(result.licence, undefined, source);
              assert.equal(result.findings.length, 1);
              assert.equal(result.findings[0].severity, "warning");
            }
          }
        }
      });
      it(`warns when notices in ${id} are separated by a blank line or other text`, async () => {
        const [first, second] = [line("2021-2023", "Example Foundation"), line("2026", "Wyrd Company")];
        for (const separator of ["\n\n", "\r\n\r\n", "\n \n", "\nPortions of this software were written elsewhere.\n", "\nUse is subject to the terms below.\n"]) {
          const source = withNotices(text, [first, second], separator);
          const result = await detect(source);
          assert.equal(result.licence, undefined, source);
          assert.equal(result.findings.length, 1);
          assert.equal(result.findings[0].severity, "warning");
        }
      });
      it(`needs each ${id} notice on one physical line, directly after the previous one`, async () => {
        const first = line("2021-2023", "Example Foundation");
        const second = line("2026", "Wyrd Company");
        const [yearPart, holderPart] = [second.slice(0, second.indexOf("2026") + 4), "Wyrd Company"];
        const variants = [
          [first, yearPart, "", holderPart], // the second notice is split by a blank line
          [first, yearPart, holderPart], // or by a bare line break
          [first, `SPDX-License-Identifier: ${id}`, second], // an SPDX declaration between notices
          [first, "", second], // a blank line between notices
        ];
        for (const eol of ["\n", "\r\n"]) {
          for (const lines of variants) {
            for (const declaration of ["", `SPDX-License-Identifier: ${id}\n`]) {
              const source = (declaration + text.replace(/^Copyright[^\n]*/m, lines.join("\n"))).replaceAll("\n", eol);
              const result = await detect(source);
              assert.equal(result.licence, undefined, JSON.stringify(source.slice(0, 400)));
              assert.equal(result.findings.length, 1);
              assert.equal(result.findings[0].severity, "warning");
            }
          }
        }
      });
      it(`rejects a malformed ${id} text after many notices in linear time`, async () => {
        for (const count of [10, 50, 200]) {
          const notices = Array.from({ length: count }, (_, index) => line(String(2000 + (index % 26)), "Example Foundation") + "   ");
          const bodies = [
            withNotices(text, notices).replace(/software/i, "$& and then some"), // malformed text after the run
            withNotices(text, notices) + "\nAdditional restrictions apply.",
            withNotices(text, notices).replace(/\n\n/, "\n\nAn extra paragraph.\n\n"),
          ];
          for (const body of bodies) {
            const started = performance.now();
            const result = await detect(body);
            const elapsed = performance.now() - started;
            assert.equal(result.licence, undefined);
            assert.ok(elapsed < 50, `${count} notices took ${elapsed.toFixed(1)} ms`);
          }
        }
        // and a long valid run still matches
        const notices = Array.from({ length: 200 }, () => line("2026", "Example Foundation"));
        assert.equal((await detect(withNotices(text, notices))).licence, id);
      });
      it(`treats only LF and CRLF as line breaks between and inside ${id} notices`, async () => {
        const separators = ["\r", "\u2028", "\u2029", "\u0085", "\v", "\f"];
        const first = line("2021-2023", "Example Foundation");
        const second = line("2026", "Wyrd Company");
        const gap = second.indexOf(" ") + 1; // after "Copyright", before the rest of the prefix
        for (const sep of separators) {
          const variants = [
            [`${first}${sep}${second}`], // a break in place of the newline
            [first, `${sep}${second}`], // a break at the start of the second notice
            [`${first}${sep}`, second], // a break at the end of the first notice
            [first, `${second}${sep}`, line("2027", "Alex Smith")], // and at the end of a middle notice
            [first, `${second.slice(0, gap - 1)}${sep}${second.slice(gap)}`], // a break inside the prefix
            [first, `${second.slice(0, second.indexOf("2026") - 1)}${sep}${second.slice(second.indexOf("2026"))}`], // before the year
            [first, `${second.slice(0, second.indexOf("Wyrd") - 1)}${sep}Wyrd Company`], // before the holder
            [first, sep, second], // a line that holds only the break
          ];
          for (const lines of variants) {
            for (const eol of ["\n", "\r\n"]) {
              // In an LF file, a "\r" ending a line before the "\n" is a CRLF: a valid break.
              if (eol === "\n" && lines.slice(0, -1).some((line) => line.endsWith("\r"))) continue;
              for (const declaration of ["", `SPDX-License-Identifier: ${id}\n`]) {
                const source = (declaration + text.replace(/^Copyright[^\n]*/m, lines.join("\n"))).replaceAll("\n", eol);
                const result = await detect(source);
                assert.equal(result.licence, undefined, JSON.stringify(lines));
                assert.equal(result.findings.length, 1);
                assert.equal(result.findings[0].severity, "warning");
              }
            }
          }
        }
      });
      it(`matches long space padding in ${id} in linear time`, async () => {
        const first = line("2021-2023", "Example Foundation");
        const second = line("2026", "Wyrd Company");
        const pad = (count: number) => " ".repeat(count);
        for (const count of [4000, 16000, 64000]) {
          const variants = [
            [first + pad(count), second], // after the first holder
            [first, second + pad(count)],
            [first.replace("Copyright", `Copyright${pad(count)}`), second], // inside the prefix
            [first.replace("2021", `${pad(count)}2021`), second],
            [first.replace("Example", `${pad(count)}Example`), second],
            [`${pad(count)}${first}`, `${pad(count)}${second}`],
            [first, second, `${pad(count)}x`], // a third line that is not a notice
          ];
          for (const lines of variants) {
            const bodies = [
              text.replace(/^Copyright[^\n]*/m, lines.join("\r\n")), // valid or not, it must be quick
              text.replace(/^Copyright[^\n]*/m, lines.join("\n")).replace(/software/i, `$&${pad(count)}and more`), // malformed body
              pad(count) + text.replace(/^Copyright[^\n]*/m, lines.join("\n")),
              text.replace(/^Copyright[^\n]*/m, lines.join("\n")) + pad(count) + "tail",
            ];
            for (const body of bodies) {
              const started = performance.now();
              await detect(body);
              const elapsed = performance.now() - started;
              assert.ok(elapsed < 50, `${count} spaces took ${elapsed.toFixed(1)} ms: ${JSON.stringify(lines.map((l) => l.slice(0, 40)))}`);
            }
          }
        }
      });
      it(`keeps notices out of the rest of the ${id} text`, async () => {
        const second = line("2026", "Wyrd Company");
        // A notice repeated away from the notice position is added text.
        const source = `${text}\n${second}`;
        for (const body of [source, text.replace(/software/i, `$&\n${second}`), `${second}\n\n${text}`]) {
          const result = await detect(body);
          assert.equal(result.licence, undefined, body);
          assert.equal(result.findings.length, 1);
        }
      });
    }
    it("reads Gelato's LICENSE (two notices, one with a corporate suffix) as MIT", async () => {
      const source = `MIT License\n\nCopyright (c) 2021-2023 Charmbracelet, Inc\nCopyright (c) 2026 Wyrd Company\n\n${mit.licenseText.split("\n\n").slice(2).join("\n\n")}`;
      const result = await detect(source);
      assert.equal(result.licence, "MIT");
      assert.deepEqual(result.findings, []);
    });
    for (const { id, text, line } of forms) {
      it(`accepts only the listed corporate suffixes after a comma in ${id}`, async () => {
        for (const suffix of ["Inc", "Inc.", "LLC", "Ltd", "Ltd.", "GmbH", "S.A."]) {
          for (const notices of [[line("2026", `Example, ${suffix}`)], [line("2021", `Example Foundation, ${suffix}`), line("2026", "Wyrd Company")], [line("2026", "Wyrd Company"), line("2021", `Example, ${suffix}`)]]) {
            const result = await detect(withNotices(text, notices));
            assert.equal(result.licence, id, notices.join("|"));
            assert.deepEqual(result.findings, []);
          }
        }
        for (const tail of ["Corp", "Co", "inc", "llc", "Inc..", "S.A", "Inc, LLC", "Inc and others", "Inc No Commercial Use", "Inc. All rights reserved", "Ltd; use prohibited", "Commercial use is prohibited", "Inc 2026"]) {
          for (const holder of [`Example, ${tail}`, `Example,${tail}`, `Example , Inc`, `, Inc`]) {
            const source = withNotices(text, [line("2026", holder)]);
            const result = await detect(source);
            assert.equal(result.licence, undefined, source);
            assert.equal(result.findings.length, 1);
            assert.equal(result.findings[0].severity, "warning");
          }
        }
      });
    }
  });
  it("checks declared licences against all accompanying terms", async () => {
    for (const [id, text, other] of [["MIT", mit.licenseText, "Apache-2.0"], ["Apache-2.0", apache.licenseText, "MIT"]]) {
      const notice = text.match(/^Copyright[^\n]*/m)![0];
      const variants = [
        `SPDX-License-Identifier: ${id}\n${text}\nCommercial use is prohibited.`,
        `SPDX-License-Identifier: ${other}\n${text}`,
        `SPDX-License-Identifier: ${id} OR ${other}\n${text}`,
        `SPDX-License-Identifier: ${id} WITH Classpath-exception-2.0\n${text}`,
        `SPDX-License-Identifier: ${id}\n${text.replace(notice, notice + " No Commercial Use")}`,
        `SPDX-License-Identifier: ${id}\n${text.replace(/software/i, "$& subject to additional conditions")}`,
        `${text}\nSPDX-License-Identifier: ${id}\nCommercial use is prohibited.`,
        `SPDX-License-Identifier: ${id}\nSee LICENSES/ for texts.\nCommercial use is prohibited.`,
        `SPDX-License-Identifier:\n${id}`,
      ];
      for (const source of variants) {
        const result = await detect(source);
        assert.equal(result.licence, undefined, source);
        assert.equal(result.findings.length, 1);
        assert.equal(result.findings[0].severity, "warning");
      }
    }
  });
  it("keeps declaration-only expressions and matching bodies at line boundaries", async () => {
    for (const source of ["SPDX-License-Identifier: MIT", "SPDX-License-Identifier: MIT\nSPDX-License-Identifier: MIT", `  SPDX-License-Identifier: MIT\r\n${mit.licenseText}`, `${mit.licenseText}\nSPDX-License-Identifier: MIT`]) {
      assert.equal((await detect(source)).licence, "MIT");
    }
  });
  it("uses an explicit compound expression without inferring AND or OR from LICENSES", async () => {
    assert.equal((await detect("SPDX-License-Identifier: MIT OR Apache-2.0\nSee LICENSES/ for texts.")).licence, "MIT OR Apache-2.0");
    assert.equal((await detect("SPDX-License-Identifier: GPL-2.0-only WITH Classpath-exception-2.0")).licence, "GPL-2.0-only WITH Classpath-exception-2.0");
  });
  it("warns and omits missing, unknown, modified, invalid and ambiguous licences even in strict mode", async () => {
    for (const source of [undefined, "MIT", "Custom terms", mit.licenseText + "\nAdditional restrictions apply.", mit.licenseText + apache.licenseText,
      "SPDX-License-Identifier: No-Such-License", "SPDX-License-Identifier: MIT\nSPDX-License-Identifier: Apache-2.0"]) {
      const result = await detect(source);
      assert.equal(result.licence, undefined);
      assert.equal(result.findings.length, 1);
      assert.equal(result.findings[0].severity, "warning");
      assert.equal(result.findings[0].file, "LICENSE");
    }
  });
});
