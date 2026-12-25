import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");

type Field = Record<string, unknown>;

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

describe("release v0.19.1 (Group 69)", () => {
  it("bumps SPEC_VERSION and package.json to 0.19.1", () => {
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

  it("bumps CITATION.cff to 0.19.1", () => {
    const citation = readFileSync(resolve(root, "CITATION.cff"), "utf8");
    expect(citation).toContain("version: 0.19.1");
    expect(citation).toContain('date-released: "2026-12-26"');
  });

  it("records the patch in the changelog", () => {
    const changelog = readFileSync(resolve(root, "CHANGELOG.md"), "utf8");
    expect(changelog).toContain("## [0.19.1] — 2026-12-26");
    expect(changelog).toContain("### Fixed");
    expect(changelog).toContain("syntheticOnlyRecommended");
  });

  it("keeps the bundle specVersion and registry counts in lockstep", () => {
    const bundle = JSON.parse(
      readFileSync(
        resolve(root, "dist", "claimbridge-medula-spec.json"),
        "utf8",
      ),
    ) as { specVersion: string; methods: unknown[]; dvos: unknown[] };
    expect(bundle.specVersion).toBe("0.19.1");
    // A metadata patch: no method or DVO is added or removed.
    expect(bundle.methods).toHaveLength(77);
    expect(bundle.dvos).toHaveLength(227);
  });

  it("keeps the PHP package's shape: 227 DVOs and 129 rule classes", () => {
    expect(php("Dto").length).toBe(227);
    expect(php("Rules").length).toBe(129);
    expect(existsSync(resolve(root, "dist", "php", "src", "Enum"))).toBe(true);
  });

  it("carries the two annotations into the PHP docblocks", () => {
    const read = (domain: string, dvo: string): string =>
      readFileSync(
        resolve(root, "dist", "php", "src", "Dto", domain, `${dvo}.php`),
        "utf8",
      );
    expect(read("HastaKabul", "KemikIligiTCIleOkuCevapDVO")).toContain(
      "the item table is Tablo 4.1.18.b",
    );
    expect(read("YardimciIslemler", "TakipBilgisiCevapDVO")).toContain(
      "repeat the first two rows of Tablo 4.5.8.a",
    );
  });

  it("recommends synthetic-only values on all 67 sensitive fields", () => {
    const bundle = JSON.parse(
      readFileSync(
        resolve(root, "dist", "claimbridge-medula-spec.json"),
        "utf8",
      ),
    ) as { dvos: Array<{ id: string; fields: Field[] }> };
    const fields = bundle.dvos.flatMap((d) => d.fields);
    const sensitive = fields.filter((f) => f["sensitive"] === true);
    expect(sensitive).toHaveLength(67);
    expect(
      sensitive.filter((f) => f["syntheticOnlyRecommended"] === true),
    ).toHaveLength(67);
    // 147 before: the 33 corrected flags, and nothing else, move.
    expect(
      fields.filter((f) => f["syntheticOnlyRecommended"] === true),
    ).toHaveLength(180);
  });
});
