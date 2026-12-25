import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");

const php = (dir: string): string[] => {
  const files: string[] = [];
  for (const d of readdirSync(resolve(root, "dist", "php", "src", dir), {
    withFileTypes: true,
  })) {
    if (!d.isDirectory()) continue;
    files.push(
      ...readdirSync(resolve(root, "dist", "php", "src", dir, d.name)).filter(
        (f) => f.endsWith(".php"),
      ),
    );
  }
  return files;
};

const rules = (domain: string, dvo: string): string =>
  readFileSync(
    resolve(root, "dist", "php", "src", "Rules", domain, `${dvo}Rules.php`),
    "utf8",
  );

describe("release v0.19.0 (Group 68, superseded by v0.19.1)", () => {
  it("keeps the pre-0.19.1 version history coherent (release superseded)", () => {
    const specVersion = readFileSync(
      resolve(root, "SPEC_VERSION"),
      "utf8",
    ).trim();
    expect(specVersion).toBe("0.19.1");
    const pkg = JSON.parse(
      readFileSync(resolve(root, "package.json"), "utf8"),
    ) as { version: string };
    expect(pkg.version).toBe("0.19.1");
  });

  it("keeps the 0.19.0 release date in the changelog", () => {
    const changelog = readFileSync(resolve(root, "CHANGELOG.md"), "utf8");
    expect(changelog).toContain("## [0.19.0] — 2026-12-25");
  });

  it("records the 0.19.0 release and the closed candidate list in the changelog", () => {
    const changelog = readFileSync(resolve(root, "CHANGELOG.md"), "utf8");
    expect(changelog).toContain("## [0.19.0] — 2026-12-25");
    expect(changelog).toContain("### Added");
    expect(changelog).toContain("islemKodu");
    expect(changelog).toContain("muracaatTarihi");
  });

  it("keeps the bundle specVersion and registry counts in lockstep", () => {
    const bundle = JSON.parse(
      readFileSync(
        resolve(root, "dist", "claimbridge-medula-spec.json"),
        "utf8",
      ),
    ) as { specVersion: string; methods: unknown[]; dvos: unknown[] };
    expect(bundle.specVersion).toBe("0.19.1");
    expect(bundle.methods).toHaveLength(77);
    // Four columns recovered, no DVO added or removed.
    expect(bundle.dvos).toHaveLength(227);
  });

  it("ships the generated PHP package for 227 DVOs and 129 rules", () => {
    expect(php("Dto").length).toBe(227);
    expect(php("Rules").length).toBe(129);
    expect(existsSync(resolve(root, "dist", "php", "src", "Enum"))).toBe(true);
  });

  it("requires the three dates in the disability report rules", () => {
    const content = rules("ImzaliRapor", "EngellilikRaporDVO");
    for (const name of ["muracaatTarihi", "raporTarihi", "raporBitisTarihi"]) {
      expect(content, name).toContain(
        `"${name}" => ['required', 'date', 'max:10'],`,
      );
    }
  });

  it("generates no rule class for the correction response", () => {
    // Tablo 4.1.19.b is an output table.
    expect(
      existsSync(
        resolve(
          root,
          "dist",
          "php",
          "src",
          "Rules",
          "HastaKabul",
          "KemikIligiIslemDuzeltmeCevapDVORules.php",
        ),
      ),
    ).toBe(false);
  });
});
