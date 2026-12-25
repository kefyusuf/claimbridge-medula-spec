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

describe("release v0.18.0 (Group 67)", () => {
  it("bumps SPEC_VERSION and package.json to 0.18.0", () => {
    const specVersion = readFileSync(
      resolve(root, "SPEC_VERSION"),
      "utf8",
    ).trim();
    expect(specVersion).toBe("0.18.0");
    const pkg = JSON.parse(
      readFileSync(resolve(root, "package.json"), "utf8"),
    ) as { version: string };
    expect(pkg.version).toBe("0.18.0");
  });

  it("bumps CITATION.cff to 0.18.0", () => {
    const citation = readFileSync(resolve(root, "CITATION.cff"), "utf8");
    expect(citation).toContain("version: 0.18.0");
    expect(citation).toContain('date-released: "2026-12-25"');
  });

  it("records the 0.18.0 release and the moved result columns in the changelog", () => {
    const changelog = readFileSync(resolve(root, "CHANGELOG.md"), "utf8");
    expect(changelog).toContain("## [0.18.0] — 2026-12-25");
    expect(changelog).toContain("### Added");
    // Five columns change DVO on the wire: announced, never silently.
    expect(changelog).toContain("TahlilSonucDVO");
    expect(changelog).toContain("tahlilSonuclari");
  });

  it("keeps the bundle specVersion and registry counts in lockstep", () => {
    const bundle = JSON.parse(
      readFileSync(
        resolve(root, "dist", "claimbridge-medula-spec.json"),
        "utf8",
      ),
    ) as { specVersion: string; methods: unknown[]; dvos: unknown[] };
    expect(bundle.specVersion).toBe("0.18.0");
    expect(bundle.methods).toHaveLength(77);
    // Columns are completed, no DVO is added or removed.
    expect(bundle.dvos).toHaveLength(227);
  });

  it("ships the generated PHP package for 227 DVOs and 129 rules", () => {
    expect(php("Dto").length).toBe(227);
    // The lab result row becomes an input DVO and gains its rule class.
    expect(php("Rules").length).toBe(129);
    expect(php("Rules")).toContain("TahlilSonucDVORules.php");
    expect(existsSync(resolve(root, "dist", "php", "src", "Enum"))).toBe(true);
  });

  it("validates the recovered columns where the guide prints them", () => {
    // Tablo 4.2.1.j: the quantity column, guide-verbatim.
    expect(rules("HizmetKayit", "TahlilBilgisiDVO")).toContain(
      "\"Adet\" => ['required', 'integer'],",
    );
    // Tablo 4.2.1.o (s.234).
    expect(rules("HizmetKayit", "HastaYatisBilgisiDVO")).toContain(
      "\"yatakKodu\" => ['required', 'string', 'max:15'],",
    );
    // Tablo 4.2.1.f.1 (s.199).
    expect(rules("HizmetKayit", "MajistralIlacDVO")).toContain(
      "\"preparatAdet\" => ['required', 'string', 'max:4'],",
    );
    // Tablo 4.2.1.e (s.194): the incision column is bound to its enum.
    expect(rules("HizmetKayit", "DisBilgisiDVO")).toContain(
      "\"ayniFarkliKesi\" => ['nullable', 'string', 'in:1,2,3,4,5'],",
    );
  });

  it("moves the result columns' rules to the lab result row", () => {
    expect(rules("HizmetKayit", "TahlilSonucDVO")).toContain(
      "\"tahlilTipi\" => ['required', 'string', 'in:0,HEM102,",
    );
    expect(rules("HizmetKayit", "TahlilSonucDVO")).toContain(
      "\"birim\" => ['required', 'string', 'max:15'],",
    );
    const parent = rules("HizmetKayit", "TahlilBilgisiDVO");
    for (const name of ["tahlilTipi", "birim", "sagSol", "aciklama"]) {
      expect(parent, name).not.toContain(`"${name}" =>`);
    }
  });
});
