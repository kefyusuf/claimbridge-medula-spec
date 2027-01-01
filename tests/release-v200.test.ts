import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");

type Field = Record<string, unknown>;

const php = (dir: string): string[] => {
  const files: string[] = [];
  const base = resolve(root, "dist", "php", "src", dir);
  for (const d of readdirSync(base, { withFileTypes: true })) {
    // Enum holds its classes directly; Dto and Rules sort them by domain.
    if (d.isFile()) {
      if (d.name.endsWith(".php")) files.push(d.name);
      continue;
    }
    if (!d.isDirectory()) continue;
    files.push(
      ...readdirSync(resolve(base, d.name)).filter((f) => f.endsWith(".php")),
    );
  }
  return files;
};

const rules = (domain: string, dvo: string): string =>
  readFileSync(
    resolve(root, "dist", "php", "src", "Rules", domain, `${dvo}Rules.php`),
    "utf8",
  );

describe("release v0.20.0 (Group 70)", () => {
  it("bumps SPEC_VERSION and package.json to 0.20.0", () => {
    const specVersion = readFileSync(
      resolve(root, "SPEC_VERSION"),
      "utf8",
    ).trim();
    expect(specVersion).toBe("0.20.1");
    const pkg = JSON.parse(
      readFileSync(resolve(root, "package.json"), "utf8"),
    ) as { version: string };
    expect(pkg.version).toBe("0.20.1");
  });

  it("bumps CITATION.cff to 0.20.0", () => {
    const citation = readFileSync(resolve(root, "CITATION.cff"), "utf8");
    expect(citation).toContain("version: 0.20.1");
    expect(citation).toContain('date-released: "2027-01-01"');
  });

  it("records the 0.20.0 release and the ÜTS methods in the changelog", () => {
    const changelog = readFileSync(resolve(root, "CHANGELOG.md"), "utf8");
    expect(changelog).toContain("## [0.20.0] — 2027-01-01");
    expect(changelog).toContain("### Added");
    expect(changelog).toContain("utsKullanimKesinlestirme");
    expect(changelog).toContain("kullanimBildirimID");
  });

  it("keeps the bundle specVersion and registry counts in lockstep", () => {
    const bundle = JSON.parse(
      readFileSync(
        resolve(root, "dist", "claimbridge-medula-spec.json"),
        "utf8",
      ),
    ) as {
      specVersion: string;
      services: unknown[];
      methods: unknown[];
      dvos: unknown[];
      enums: unknown[];
      rules: unknown[];
      workflows: unknown[];
      scenarios: unknown[];
    };
    expect(bundle.specVersion).toBe("0.20.1");
    expect(bundle.services).toHaveLength(9);
    // Three methods, eight DVOs, one enum, one rules file, one workflow,
    // four scenarios.
    expect(bundle.methods).toHaveLength(80);
    expect(bundle.dvos).toHaveLength(235);
    expect(bundle.enums).toHaveLength(82);
    expect(bundle.rules).toHaveLength(8);
    expect(bundle.workflows).toHaveLength(5);
    expect(bundle.scenarios).toHaveLength(13);
  });

  it("ships the generated PHP package for 235 DVOs, 82 enums and 133 rules", () => {
    expect(php("Dto").length).toBe(235);
    expect(php("Enum").length).toBe(82);
    // Four input DVOs: three requests and the material row.
    expect(php("Rules").length).toBe(133);
    // The class carries the row table's caption, capital UTS included.
    expect(php("Rules")).toContain("UTSKesinlestirmeKayitMalzemeDVORules.php");
    expect(
      existsSync(
        resolve(
          root,
          "dist",
          "php",
          "src",
          "Enum",
          "UtsKesinlestirmeDurum.php",
        ),
      ),
    ).toBe(true);
  });

  it("generates the rule classes of the three requests and the material row", () => {
    expect(rules("FaturaKayit", "UtsKesinlestirmeKayitGirisDVO")).toContain(
      "\"saglikTesisKodu\" => ['required', 'integer'],",
    );
    expect(rules("FaturaKayit", "UtsKesinlestirmeKayitGirisDVO")).toContain(
      "\"utsKesinlestirmeKayitMalzemeDVO\" => ['required', 'array'],",
    );
    // The row's class name keeps the caption's capital UTS (see above).
    expect(rules("FaturaKayit", "UTSKesinlestirmeKayitMalzemeDVO")).toContain(
      "\"hizmetSunucuRefNo\" => ['required', 'string'],",
    );
    expect(rules("FaturaKayit", "UtsKesinlestirmeSorguGirisDVO")).toContain(
      "\"tckNo\" => ['required', 'string', 'max:11'],",
    );
    expect(rules("FaturaKayit", "UtsKesinlestirmeIptalGirisDVO")).toContain(
      "\"kullanimBildirimID\" => ['required', 'string', 'max:36'],",
    );
  });

  it("generates the enum-bound state column and the three material columns", () => {
    const row = readFileSync(
      resolve(
        root,
        "dist",
        "php",
        "src",
        "Dto",
        "FaturaKayit",
        "UTSKesinlestirmeKayitDVO.php",
      ),
      "utf8",
    );
    expect(row).toContain("public readonly ?UtsKesinlestirmeDurum $durum");
    expect(row).toContain('"TCKimlikNo"');

    const material = rules("HizmetKayit", "MalzemeBilgisiDVO");
    for (const name of ["seriNo", "lotNo", "kullanimBildirimID"]) {
      expect(material, name).toContain(`"${name}" => ['nullable', 'string'`);
    }
    expect(material).toContain(
      "\"kullanimBildirimID\" => ['nullable', 'string', 'max:36'],",
    );
  });

  it("carries the four documented codes into the bundle's result-code enum", () => {
    const bundle = JSON.parse(
      readFileSync(
        resolve(root, "dist", "claimbridge-medula-spec.json"),
        "utf8",
      ),
    ) as { enums: Array<{ id: string; values: Field[] }> };
    const codes = bundle.enums
      .find((e) => e.id === "sonuc-kodu")
      ?.values.map((v) => v["code"]);
    expect(codes).toEqual(["0000", "9000", "0963", "0964", "0965", "0966"]);
  });
});
