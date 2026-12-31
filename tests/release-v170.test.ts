import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");

describe("release v0.17.0 (Group 66, superseded by v0.20.0)", () => {
  it("keeps the pre-0.20.0 version history coherent (release superseded)", () => {
    const specVersion = readFileSync(
      resolve(root, "SPEC_VERSION"),
      "utf8",
    ).trim();
    expect(specVersion).toBe("0.20.0");
    const pkg = JSON.parse(
      readFileSync(resolve(root, "package.json"), "utf8"),
    ) as { version: string };
    expect(pkg.version).toBe("0.20.0");
  });

  it("keeps the 0.17.0 release date in the changelog", () => {
    const changelog = readFileSync(resolve(root, "CHANGELOG.md"), "utf8");
    expect(changelog).toContain("## [0.17.0] — 2026-12-18");
  });

  it("records the 0.17.0 release and the corrected names in the changelog", () => {
    const changelog = readFileSync(resolve(root, "CHANGELOG.md"), "utf8");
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
    expect(bundle.specVersion).toBe("0.20.0");
    expect(bundle.methods).toHaveLength(80);
    // An audit changes attributes, not the number of DVOs.
    expect(bundle.dvos).toHaveLength(235);
  });

  it("ships the generated PHP package for 235 DVOs and 133 rules", () => {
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
    expect(php("Dto").length).toBe(235);
    expect(php("Rules").length).toBe(133);
    expect(existsSync(resolve(root, "dist", "php", "src", "Enum"))).toBe(true);
  });
});
