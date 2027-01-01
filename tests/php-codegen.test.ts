import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { tmpdir } from "node:os";
import { afterAll, describe, expect, it } from "vitest";
import { loadRegistry } from "../tools/src/loadRegistry.js";
import { buildPhp, stalePhpFiles, writePhp } from "../tools/src/generatePhp.js";

const root = resolve(import.meta.dirname, "..");
const phpDir = resolve(root, "dist", "php");

function listPhp(dir: string): string[] {
  const out: string[] = [];
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      out.push(
        ...listPhp(resolve(dir, entry.name)).map((p) => `${entry.name}/${p}`),
      );
    } else if (entry.name.endsWith(".php")) {
      out.push(entry.name);
    }
  }
  return out.sort();
}

function dvoFiles(): string[] {
  return listPhp(resolve(phpDir, "src", "Dto"));
}

describe("php dto codegen (Group 47)", () => {
  it("emits a self-contained composer package into dist/php", () => {
    const composer = readFileSync(resolve(phpDir, "composer.json"), "utf8");
    expect(composer).toContain("kefyusuf/claimbridge-medula-dto");
    expect(composer).toContain('"php": "^8.3"');
    expect(readFileSync(resolve(phpDir, "README.md"), "utf8")).toContain(
      "regenerate",
    );
  });

  it("generates one backed enum per registry enum", () => {
    expect(listPhp(resolve(phpDir, "src", "Enum"))).toHaveLength(82);
    expect(listPhp(resolve(phpDir, "src", "Enum"))).toContain("TakipTipi.php");
    expect(listPhp(resolve(phpDir, "src", "Enum"))).toContain("RaporTuru.php");
  });

  it("generates one readonly DTO class per registry DVO", () => {
    expect(dvoFiles().length).toBe(235);
    expect(dvoFiles()).toContain("HastaKabul/ProvizyonGirisDVO.php");
    expect(dvoFiles()).toContain("ImzaliRapor/MaluliyetRaporDVO.php");
    expect(dvoFiles()).toContain("YardimciIslemler/IlacListDVO.php");
  });

  it("generates string-backed enums with sanitized case names", () => {
    const content = readFileSync(
      resolve(phpDir, "src", "Enum", "TakipTipi.php"),
      "utf8",
    );
    expect(content).toContain("enum TakipTipi: string");
    expect(content).toContain('case Normal = "N";');
    expect(content).toContain("strict_types=1");
    expect(content).toContain("@deprecated");
  });

  it("types enum-bound fields with the generated enum class", () => {
    const content = readFileSync(
      resolve(phpDir, "src", "Dto", "HastaKabul", "ProvizyonGirisDVO.php"),
      "utf8",
    );
    expect(content).toContain("public readonly ?TakipTipi $takipTipi");
    expect(content).toContain("TakipTipi::tryFrom(");
    expect(content).toContain("public static function fromArray(");
    expect(content).toContain("public function toArray(): array");
  });

  it("annotates guide provenance on every generated class", () => {
    const content = readFileSync(
      resolve(phpDir, "src", "Dto", "HastaKabul", "ProvizyonGirisDVO.php"),
      "utf8",
    );
    expect(content).toContain("guideVersion 3.1.1");
    expect(content).toContain("Tablo 4.1.1.a");
  });

  it("regenerates byte-identical output into a temp directory", () => {
    // A fresh directory per run, removed afterwards: a full suite used to
    // leave one copy of the package behind in the OS temp directory.
    const temp = mkdtempSync(resolve(tmpdir(), "claimbridge-php-"));
    try {
      writePhp(loadRegistry(root), temp);
      for (const rel of [
        "src/Enum/TakipTipi.php",
        "src/Dto/HastaKabul/ProvizyonGirisDVO.php",
        "composer.json",
      ]) {
        expect(readFileSync(resolve(temp, rel), "utf8")).toBe(
          readFileSync(resolve(phpDir, rel), "utf8"),
        );
      }
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });

  it("coerces unknown enum codes to null via tryFrom", () => {
    const content = readFileSync(
      resolve(phpDir, "src", "Dto", "HastaKabul", "ProvizyonGirisDVO.php"),
      "utf8",
    );
    expect(content).toContain('tryFrom((string) $data["takipTipi"])');
    expect(content).not.toContain("::from(");
  });
});

// The first DVO removal (G65) left its class behind in an existing
// checkout: generate never pruned, and check never looked at the package.
describe("php package pruning (Group 65)", () => {
  // Shared by the tests below and removed once they have run.
  const temp = mkdtempSync(resolve(tmpdir(), "claimbridge-php-prune-"));

  afterAll(() => {
    rmSync(temp, { recursive: true, force: true });
  });

  it("mirrors the registry exactly - a DVO that leaves it leaves no class", () => {
    const reg = loadRegistry(root);
    writePhp(reg, temp);
    const stray = resolve(
      temp,
      "src",
      "Dto",
      "FaturaKayit",
      "FaturaHizmetDetayDVO.php",
    );
    writeFileSync(stray, "<?php // stale\n", "utf8");
    writePhp(reg, temp);
    expect(existsSync(stray)).toBe(false);
    expect(listPhp(resolve(temp, "src", "Dto"))).toEqual(dvoFiles());
  });

  it("builds the package as a pure path -> content map", () => {
    const files = buildPhp(loadRegistry(root));
    // 82 enums + 235 DTOs + 133 rule classes (input DVOs only) + composer + README.
    expect(files.size).toBe(82 + 235 + 133 + 2);
    expect(files.has("src/Dto/FaturaKayit/FaturaHizmetDetayDVO.php")).toBe(
      false,
    );
    expect(files.has("src/Dto/FaturaKayit/FaturaHataDVO.php")).toBe(true);
    expect(files.has("src/Rules/FaturaKayit/FaturaGirisDVORules.php")).toBe(
      true,
    );
    // Output rows get no rule class.
    expect(files.has("src/Rules/FaturaKayit/FaturaDetayDVORules.php")).toBe(
      false,
    );
    expect(String(files.get("composer.json"))).toContain(
      "kefyusuf/claimbridge-medula-dto",
    );
  });

  it("reports committed sources the registry no longer generates", () => {
    const files = buildPhp(loadRegistry(root));
    expect(stalePhpFiles(temp, files)).toEqual([]);
    const stray = resolve(
      temp,
      "src",
      "Rules",
      "FaturaKayit",
      "FaturaHizmetDetayDVORules.php",
    );
    mkdirSync(resolve(stray, ".."), { recursive: true });
    writeFileSync(stray, "<?php // stale\n", "utf8");
    expect(stalePhpFiles(temp, files)).toEqual([
      "src/Rules/FaturaKayit/FaturaHizmetDetayDVORules.php",
    ]);
  });

  it("keeps the committed package free of sources the registry dropped", () => {
    const files = buildPhp(loadRegistry(root));
    expect(stalePhpFiles(phpDir, files)).toEqual([]);
    for (const file of files.keys()) {
      expect(existsSync(resolve(phpDir, file)), file).toBe(true);
    }
  });
});
