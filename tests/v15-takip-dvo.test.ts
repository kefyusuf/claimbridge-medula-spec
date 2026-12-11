import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { loadRegistry } from "../tools/src/loadRegistry.js";

const root = resolve(import.meta.dirname, "..");
const GUIDE_ID = "medula-hastane-guide-3-1-1-2026-10-19";

let reg: ReturnType<typeof loadRegistry>;

beforeAll(() => {
  reg = loadRegistry(root);
});

type Field = Record<string, unknown>;

interface DvoData {
  domain: string;
  direction: string;
  status: string;
  fields: Field[];
  sourceRefs: unknown;
}

const dvo = (id: string): DvoData => {
  const entry = reg.dvos.find((x) => x.data["id"] === id);
  expect(entry, `${id} must exist`).toBeTruthy();
  return entry?.data as DvoData;
};

const field = (id: string, name: string): Field => {
  const match = dvo(id).fields.find((f) => f["name"] === name);
  expect(match, `${id}.${name} must exist`).toBeTruthy();
  return match as Field;
};

const names = (id: string): string[] =>
  dvo(id).fields.map((f) => String(f["name"]));

// Tablo 4.1.2.b (s.165-168), guide order — every column of the table.
// Three names are the guide's own spellings: proviyonTipi, fatutaIptalHakki
// and HastaBilgileri.
const GUIDE_COLUMNS = [
  "sonucKodu",
  "sonucMesaji",
  "takipNo",
  "ilkTakipNo",
  "takipTarihi",
  "kayitTarihi",
  "tesisKodu",
  "bransKodu",
  "donorTCKimlikNo",
  "hastaBasvuruNo",
  "takipTipi",
  "tedaviTuru",
  "takipDurumu",
  "proviyonTipi",
  "HastaBilgileri",
  "tedaviTipi",
  "faturaTeslimNo",
  "sevkDurumu",
  "yeniDoganDogumTarihi",
  "yeniDoganCocukSiraNo",
  "istisnaiHal",
  "fatutaIptalHakki",
  "faturaTarihi",
  "hastaTelefon",
  "hastaAdres",
  "kurumSevkTalepNo",
  "maluliyetSevkTarihi",
  "ekdsYontemGerekce",
];

// Columns the registry carried before this group.
const PRE_EXISTING_COLUMNS = [
  "takipNo",
  "ilkTakipNo",
  "takipTipi",
  "takipDurumu",
  "hastaBasvuruNo",
  "bransKodu",
  "ekdsYontemGerekce",
];

// name, type, enumRef, length, sensitive, required
const NEW_COLUMNS: Array<
  [string, string, string | null, number | null, boolean, boolean]
> = [
  // TakipDVO is the response root of hasta-kabul-oku: the result pair is
  // always present, the table has no required column for the rest.
  ["sonucKodu", "string", null, 4, false, true],
  ["sonucMesaji", "string", null, null, false, true],
  ["takipTarihi", "date", null, 10, false, false],
  ["kayitTarihi", "date", null, 10, false, false],
  ["tesisKodu", "integer", null, null, false, false],
  ["donorTCKimlikNo", "string", null, 11, true, false],
  ["tedaviTuru", "enum", "tedavi-turu", 1, false, false],
  ["proviyonTipi", "enum", "provizyon-tipi", 1, false, false],
  ["HastaBilgileri", "object", null, null, true, false],
  ["tedaviTipi", "enum", "tedavi-tipi", 1, false, false],
  ["faturaTeslimNo", "string", null, null, false, false],
  ["sevkDurumu", "enum", "evet-hayir", 1, false, false],
  ["yeniDoganDogumTarihi", "date", null, 10, false, false],
  ["yeniDoganCocukSiraNo", "string", null, null, false, false],
  ["istisnaiHal", "enum", "istisnai-hal", 1, false, false],
  ["fatutaIptalHakki", "integer", null, null, false, false],
  ["faturaTarihi", "date", null, 10, false, false],
  ["hastaTelefon", "string", null, 10, true, false],
  ["hastaAdres", "string", null, null, true, false],
  ["kurumSevkTalepNo", "string", null, null, false, false],
  ["maluliyetSevkTarihi", "date", null, null, false, false],
];

describe("v0.15 TakipDVO completion (Group 64)", () => {
  it("carries every column of Tablo 4.1.2.b in guide order", () => {
    expect(names("TakipDVO")).toEqual(GUIDE_COLUMNS);
    expect(GUIDE_COLUMNS).toHaveLength(
      PRE_EXISTING_COLUMNS.length + NEW_COLUMNS.length,
    );
    for (const name of PRE_EXISTING_COLUMNS) {
      expect(GUIDE_COLUMNS, name).toContain(name);
    }
  });

  it("shapes the twenty-one recovered columns per the guide", () => {
    for (const [
      name,
      type,
      enumRef,
      length,
      sensitive,
      required,
    ] of NEW_COLUMNS) {
      const f = field("TakipDVO", name);
      expect(f["type"], name).toBe(type);
      expect(f["enumRef"], name).toBe(enumRef);
      expect(f["length"], name).toBe(length);
      expect(f["sensitive"], name).toBe(sensitive);
      // Sensitive columns are always synthetic-only.
      if (sensitive) expect(f["syntheticOnlyRecommended"], name).toBe(true);
      expect(f["required"], name).toBe(required);
      expect(f["introducedIn"], name).toBe("0.15.0");
      expect(f["deprecatedIn"], name).toBeNull();
      expect(JSON.stringify(f["sourceRefs"]), name).toContain(GUIDE_ID);
    }
    // Enum-bound fields keep the external code system empty.
    const hasta = field("TakipDVO", "HastaBilgileri");
    expect(hasta["enumRef"]).toBeNull();
    expect(JSON.stringify(hasta["sourceRefs"])).toContain('"page":166');
    // faturaTeslimNo is not personal data but identifies an invoice.
    expect(
      field("TakipDVO", "faturaTeslimNo")["syntheticOnlyRecommended"],
    ).toBe(true);
  });

  it("keeps the guide's own spellings and says so", () => {
    // The parameter-name column prints proviyonTipi and fatutaIptalHakki;
    // the sibling Tablo 4.1.1.a spells the same concepts provizyonTipi and
    // the table's own description says "Fatura iptal hakkı".
    const proviyon = String(field("TakipDVO", "proviyonTipi")["description"]);
    expect(proviyon).toContain("provizyonTipi");
    expect(proviyon).toContain("guide");
    const fatuta = String(field("TakipDVO", "fatutaIptalHakki")["description"]);
    expect(fatuta).toContain("faturaIptalHakki");
    expect(fatuta).toContain("guide");
    // HastaBilgileri is printed with a capital H; Tablo 4.1.1.b spells the
    // same composite hastaBilgileri.
    const hasta = String(field("TakipDVO", "HastaBilgileri")["description"]);
    expect(hasta).toContain("hastaBilgileri");
    expect(hasta).toContain("HastaBilgileriDVO");
    expect(hasta).toContain("4.1.1.c");
  });

  it("annotates the truncated code lists the table prints", () => {
    // Tablo 4.1.2.b prints ten takipTipi values (no C) and six provizyon
    // tipi values; the binding follows the complete Tablo 4.1.1.a lists.
    const tipi = String(field("TakipDVO", "takipTipi")["description"]);
    expect(tipi).toContain("4.1.2.b");
    expect(tipi).toContain("no C");
    const proviyon = String(field("TakipDVO", "proviyonTipi")["description"]);
    expect(proviyon).toContain("six");
  });

  it("completes TakipOkuGirisDVO with yeniTedaviTipi (Tablo 4.1.2.a, s.165)", () => {
    expect(names("TakipOkuGirisDVO")).toEqual([
      "saglikTesisKodu",
      "takipNo",
      "yeniTedaviTipi",
      "ktsHbysKodu",
    ]);
    const f = field("TakipOkuGirisDVO", "yeniTedaviTipi");
    expect(f["type"]).toBe("integer");
    expect(f["enumRef"]).toBeNull();
    expect(f["required"]).toBe(false);
    expect(f["length"]).toBeNull();
    expect(f["introducedIn"]).toBe("0.15.0");
    expect(String(f["description"])).toContain("4.1.9");
    expect(JSON.stringify(f["sourceRefs"])).toContain('"page":165');
  });

  it("keeps the registry counts unchanged", () => {
    expect(reg.methods).toHaveLength(77);
    expect(reg.dvos).toHaveLength(225);
    expect(reg.enums).toHaveLength(81);
  });

  it("records the completion in the page map", () => {
    const pageMap = readFileSync(
      resolve(root, "tools", "extract", "guide-page-map.md"),
      "utf8",
    );
    expect(pageMap).toContain("G64");
    expect(pageMap).toContain("as of v0.15.0");
  });
});
