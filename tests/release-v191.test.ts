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

describe("release v0.19.1 (Group 69, superseded by v0.20.1)", () => {
  it("keeps the pre-0.20.0 version history coherent (release superseded)", () => {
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

  it("keeps the 0.19.1 release date in the changelog", () => {
    const changelog = readFileSync(resolve(root, "CHANGELOG.md"), "utf8");
    expect(changelog).toContain("## [0.19.1] — 2026-12-26");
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
    expect(bundle.specVersion).toBe("0.20.1");
    // A metadata patch: no method or DVO is added or removed.
    expect(bundle.methods).toHaveLength(80);
    expect(bundle.dvos).toHaveLength(235);
  });

  it("keeps the PHP package's shape: 235 DVOs and 133 rule classes", () => {
    expect(php("Dto").length).toBe(235);
    expect(php("Rules").length).toBe(133);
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

  it("recommends synthetic-only values on all 88 sensitive fields", () => {
    const bundle = JSON.parse(
      readFileSync(
        resolve(root, "dist", "claimbridge-medula-spec.json"),
        "utf8",
      ),
    ) as { dvos: Array<{ id: string; fields: Field[] }> };
    const fields = bundle.dvos.flatMap((d) => d.fields);
    const sensitive = fields.filter((f) => f["sensitive"] === true);
    // 67 at v0.19.1; the ÜTS query and its row add two citizen-ID columns,
    // and G71 flags nineteen identity, name, contact and address columns.
    expect(sensitive).toHaveLength(88);
    expect(
      sensitive.filter((f) => f["syntheticOnlyRecommended"] === true),
    ).toHaveLength(88);
    // 147 before the fix, 180 after it; the ÜTS group adds seven keys and
    // G71 eighteen.
    expect(
      fields.filter((f) => f["syntheticOnlyRecommended"] === true),
    ).toHaveLength(205);
  });
});
