import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { loadRegistry } from "../tools/src/loadRegistry.js";
import { readsAsRowAfterType } from "../tools/extract/lib/table-rows.mjs";

const root = resolve(import.meta.dirname, "..");

// Tablo 4.1.19.b KemikIligiIslemDuzeltmeCevapDVO (s.183-184), guide order —
// seven columns.
const DUZELTME_COLUMNS = [
  "hastaTcNo",
  "islemTarihi",
  "islemKodu",
  "yeniIslemKodu",
  "bildirimNo",
  "sonucKodu",
  "sonucMesaji",
];

// The head of Tablo 4.9.1.g EngellilikRaporDVO (s.333) up to the recovered
// dates; the table runs on to s.335 with thirty columns.
const RAPOR_HEAD = [
  "raporTakipNo",
  "tckimlikNo",
  "fotograf",
  "tesisKodu",
  "takipNo",
  "muracaatTarihi",
  "raporTarihi",
  "raporBitisTarihi",
  "raporNo",
];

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

const pages = (f: Field): number[] =>
  (f["sourceRefs"] as Array<{ page?: number }>).map((r) => r.page ?? -1);

describe("v0.19 the last candidate columns (Group 68)", () => {
  it("carries every column of Tablo 4.1.19.b in guide order", () => {
    expect(names("KemikIligiIslemDuzeltmeCevapDVO")).toEqual(DUZELTME_COLUMNS);
    expect(DUZELTME_COLUMNS).toHaveLength(7);
    expect(dvo("KemikIligiIslemDuzeltmeCevapDVO").direction).toBe("output");
    expect(dvo("KemikIligiIslemDuzeltmeCevapDVO").status).toBe("reviewed");
  });

  it("recovers the old operation code of the correction response (s.184)", () => {
    const f = field("KemikIligiIslemDuzeltmeCevapDVO", "islemKodu");
    // String, N/A, and an output table has no required column.
    expect(f["type"]).toBe("string");
    expect(f["length"]).toBeNull();
    expect(f["required"]).toBe(false);
    expect(f["codeSystem"]).toBe("SUT");
    expect(f["introducedIn"]).toBe("0.19.0");
    expect(f["deprecatedIn"]).toBeNull();
    expect(f["sensitive"]).toBe(false);
    expect(pages(f)).toContain(184);
    // The response repeats the new code's wording; Tablo 4.1.19.a names the
    // column as the code being corrected.
    expect(String(f["description"])).toContain("corrected");
  });

  it("cites the result pair of the correction response where it is printed (s.184)", () => {
    for (const name of [
      "sonucKodu",
      "sonucMesaji",
      "yeniIslemKodu",
      "bildirimNo",
    ]) {
      expect(
        pages(field("KemikIligiIslemDuzeltmeCevapDVO", name)),
        name,
      ).toContain(184);
    }
    expect(
      JSON.stringify(dvo("KemikIligiIslemDuzeltmeCevapDVO").sourceRefs),
    ).toContain('"page":184');
  });

  it("recovers the three dates of the disability report (s.333)", () => {
    const all = names("EngellilikRaporDVO");
    expect(all).toHaveLength(30);
    expect(all.slice(0, RAPOR_HEAD.length)).toEqual(RAPOR_HEAD);
    for (const name of ["muracaatTarihi", "raporTarihi", "raporBitisTarihi"]) {
      const f = field("EngellilikRaporDVO", name);
      // String 10, "Evet", dd.MM.yyyy.
      expect(f["type"], name).toBe("date");
      expect(f["length"], name).toBe(10);
      expect(f["required"], name).toBe(true);
      expect(f["introducedIn"], name).toBe("0.19.0");
      expect(f["deprecatedIn"], name).toBeNull();
      expect(f["sensitive"], name).toBe(false);
      expect(pages(f), name).toContain(333);
    }
    const cited = JSON.stringify(dvo("EngellilikRaporDVO").sourceRefs);
    expect(cited).toContain('"page":333');
    expect(cited).toContain('"page":334');
  });

  it("keeps the co-payment response as the guide prints it — no islemler column (s.294)", () => {
    // The parameter name cell prints KatilimPayiDVO, the row type; "islemler"
    // is the wrapped tail of the plain-language cell.
    expect(names("KatilimPayiCevapDVO")).toEqual([
      "sonucKodu",
      "sonucMesaji",
      "evrakRefNo",
      "KatilimPayiDVO",
    ]);
    expect(
      String(field("KatilimPayiCevapDVO", "KatilimPayiDVO")["description"]),
    ).toContain("array olarak");
    expect(JSON.stringify(dvo("KatilimPayiCevapDVO").sourceRefs)).toContain(
      '"page":294',
    );
  });

  it("records the closed candidate list in the page map", () => {
    const pageMap = readFileSync(
      resolve(root, "tools", "extract", "guide-page-map.md"),
      "utf8",
    );
    expect(pageMap).toContain("G68");
    expect(pageMap).toContain("as of v0.19.0");
  });
});

// Every row text below is copied from guide edition 3.1.1 (pages 184, 227,
// 234, 242, 294); descriptions are cut where they wrap.
describe("field audit row gate (Group 68)", () => {
  it("does not read prose that mentions a type word as a row", () => {
    // Tablo 4.5.7.b (s.294): the plain-language cell "Katılım Payı alınan
    // işlemler array olarak gönderilir" wraps, and its second line opens
    // with a camelCase word followed by "array".
    expect(readsAsRowAfterType(["islemler", "array", "olarak"])).toBe(false);
  });

  it("leaves a line without a type word to the other gates", () => {
    expect(readsAsRowAfterType(["gönderilir"])).toBe(true);
  });

  it("reads a row whose description opens with a capital after the type", () => {
    // The very row whose wrapped cell produced the prose line above.
    expect(
      readsAsRowAfterType([
        "KatilimPayiDVO",
        "Katılım",
        "Payı",
        "alınan",
        "String[]",
        "Bkz.",
        "Tablo",
        "4.5.7.c",
      ]),
    ).toBe(true);
  });

  it("reads a row that prints N/A or a length after the type", () => {
    expect(
      readsAsRowAfterType([
        "islemKodu",
        "Sut",
        "İşlem",
        "Kodu",
        "String",
        "N/A",
        "Planlanan",
        "işleme",
        "ait",
        "Sut",
        "işlem",
        "kodu",
      ]),
    ).toBe(true);
    expect(
      readsAsRowAfterType([
        "bransKodu",
        "String",
        "4",
        "Evet",
        "İşlemin",
        "yapıldığı",
        "branş",
        "kodu",
      ]),
    ).toBe(true);
  });

  it("reads a row whose required cell opens with a condition, and a bracketed type", () => {
    // Tablo 4.2.1.j (s.227): the Gerekli cell prints "tedaviTürü ...".
    expect(
      readsAsRowAfterType([
        "tahlilSonuclari",
        "Tahlil",
        "Sonuçları",
        "TahlilSonucDVO[]",
        "tedaviTürü",
        "Yapılan",
        "tahlillerin",
      ]),
    ).toBe(true);
    // Tablo 4.9.1.g (s.333): "byte []" then the flag.
    expect(
      readsAsRowAfterType([
        "fotograf",
        "Fotoğraf",
        "byte",
        "[]",
        "Evet",
        "Hasta",
        "vesikalık",
        "fotoğrafı",
      ]),
    ).toBe(true);
    // Tablo 4.3.1.b (s.241): "array FaturaHataDVO[ ] NA".
    expect(
      readsAsRowAfterType([
        "hataliKayitlar",
        "Hatalı",
        "kayıtlar",
        "array",
        "FaturaHataDVO[",
        "]",
        "NA",
        "Faturanın",
        "hatalı",
      ]),
    ).toBe(true);
  });

  it("reads a row whose description opens with a format string", () => {
    expect(
      readsAsRowAfterType([
        "islemTarihi",
        "İşlem",
        "Tarihi",
        "String",
        "10",
        "dd.mm.yyyy",
        "formatında",
      ]),
    ).toBe(true);
  });
});
