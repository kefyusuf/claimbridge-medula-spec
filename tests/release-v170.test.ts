import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");

describe("release v0.17.0 (Group 66)", () => {
  it("bumps SPEC_VERSION and package.json to 0.17.0", () => {
    const specVersion = readFileSync(
      resolve(root, "SPEC_VERSION"),
      "utf8",
    ).trim();
    expect(specVersion).toBe("0.17.0");
    const pkg = JSON.parse(
      readFileSync(resolve(root, "package.json"), "utf8"),
    ) as { version: string };
    expect(pkg.version).toBe("0.17.0");
  });

  it("bumps CITATION.cff to 0.17.0", () => {
    const citation = readFileSync(resolve(root, "CITATION.cff"), "utf8");
    expect(citation).toContain("version: 0.17.0");
    expect(citation).toContain('date-released: "2026-12-18"');
  });

  it("records the 0.17.0 release and the corrected names in the changelog", () => {
    const changelog = readFileSync(resolve(root, "CHANGELOG.md"), "utf8");
    expect(changelog).toContain("## [0.17.0] — 2026-12-18");
    expect(changelog).toContain("### Fixed");
    // Two parameter names change on the wire: announced, never silently.
    expect(changelog).toContain("majistralHamMadde");
    expect(changelog).toContain("grupEgitimiSayisi");
  });

  it("keeps the bundle specVersion and registry counts in lockstep", () => {
    const bundle = JSON.parse(
      readFileSync(
        resolve(root, "dist", "claimbridge-medula-spec.json"),
        "utf8",
      ),
    ) as { specVersion: string; methods: unknown[]; dvos: unknown[] };
    expect(bundle.specVersion).toBe("0.17.0");
    expect(bundle.methods).toHaveLength(77);
    // An audit changes attributes, not the number of DVOs.
    expect(bundle.dvos).toHaveLength(227);
  });

  it("ships the generated PHP package for 227 DVOs and 128 rules", () => {
    const php = (dir: string) => {
      const files: string[] = [];
      for (const d of readdirSync(resolve(root, "dist", "php", "src", dir), {
        withFileTypes: true,
      })) {
        if (!d.isDirectory()) continue;
        files.push(
          ...readdirSync(
            resolve(root, "dist", "php", "src", dir, d.name),
          ).filter((f) => f.endsWith(".php")),
        );
      }
      return files;
    };
    expect(php("Dto").length).toBe(227);
    expect(php("Rules").length).toBe(128);
    expect(existsSync(resolve(root, "dist", "php", "src", "Enum"))).toBe(true);
  });
});
