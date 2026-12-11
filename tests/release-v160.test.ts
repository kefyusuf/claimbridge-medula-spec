import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");

describe("release v0.16.0 (Group 65)", () => {
  it("bumps SPEC_VERSION and package.json to 0.16.0", () => {
    const specVersion = readFileSync(
      resolve(root, "SPEC_VERSION"),
      "utf8",
    ).trim();
    expect(specVersion).toBe("0.16.0");
    const pkg = JSON.parse(
      readFileSync(resolve(root, "package.json"), "utf8"),
    ) as { version: string };
    expect(pkg.version).toBe("0.16.0");
  });

  it("bumps CITATION.cff to 0.16.0", () => {
    const citation = readFileSync(resolve(root, "CITATION.cff"), "utf8");
    expect(citation).toContain("version: 0.16.0");
    expect(citation).toContain('date-released: "2026-12-11"');
  });

  it("records the 0.16.0 release and the removal in the changelog", () => {
    const changelog = readFileSync(resolve(root, "CHANGELOG.md"), "utf8");
    expect(changelog).toContain("## [0.16.0] — 2026-12-11");
    expect(changelog).toContain("FaturaCevapDVO");
    expect(changelog).toContain("FaturaHataDVO");
    // A removed registry entity is announced, never dropped silently.
    expect(changelog).toContain("### Removed");
    expect(changelog).toContain("FaturaHizmetDetayDVO");
  });

  it("keeps the bundle specVersion and registry counts in lockstep", () => {
    const bundle = JSON.parse(
      readFileSync(
        resolve(root, "dist", "claimbridge-medula-spec.json"),
        "utf8",
      ),
    ) as { specVersion: string; methods: unknown[]; dvos: unknown[] };
    expect(bundle.specVersion).toBe("0.16.0");
    expect(bundle.methods).toHaveLength(77);
    // Three invoice row DVOs registered, one placeholder dropped.
    expect(bundle.dvos).toHaveLength(227);
  });

  it("ships the generated PHP package for 227 DVOs and 128 rules", () => {
    const dtoDir = resolve(root, "dist", "php", "src", "Dto");
    const dtoFiles: string[] = [];
    for (const d of readdirSync(dtoDir, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      dtoFiles.push(
        ...readdirSync(resolve(dtoDir, d.name)).filter((f) =>
          f.endsWith(".php"),
        ),
      );
    }
    expect(dtoFiles.length).toBe(227);
    for (const name of [
      "FaturaHataDVO",
      "FaturaDetayDVO",
      "FaturaIptalHataliKayitDVO",
    ]) {
      expect(dtoFiles).toContain(`${name}.php`);
    }
    expect(dtoFiles).not.toContain("FaturaHizmetDetayDVO.php");
    expect(
      existsSync(resolve(dtoDir, "FaturaKayit", "FaturaHizmetDetayDVO.php")),
    ).toBe(false);

    const rulesDir = resolve(root, "dist", "php", "src", "Rules");
    const ruleFiles: string[] = [];
    for (const d of readdirSync(rulesDir, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      ruleFiles.push(
        ...readdirSync(resolve(rulesDir, d.name)).filter((f) =>
          f.endsWith(".php"),
        ),
      );
    }
    // The row DVOs are output rows and the dropped DVO was shared: the
    // rule-class count stays.
    expect(ruleFiles.length).toBe(128);
  });
});
