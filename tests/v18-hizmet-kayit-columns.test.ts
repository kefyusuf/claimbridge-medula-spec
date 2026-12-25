import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { loadRegistry } from "../tools/src/loadRegistry.js";
import { looksLikeFieldName } from "../tools/extract/lib/table-rows.mjs";

const root = resolve(import.meta.dirname, "..");

// Tablo 4.2.1.e DisBilgisiDVO (s.193-195), guide order — twenty-five columns.
const DIS_COLUMNS = [
  "drTescilNo",
  "anomali",
  "adet",
  "bransKodu",
  "hizmetSunucuRefNo",
  "islemSiraNo",
  "islemTarihi",
  "sagAltCene",
  "sagSutAltCene",
  "sagSutUstCene",
  "sagUstCene",
  "solAltCene",
  "solSutAltCene",
  "solSutUstCene",
  "solUstCene",
  "sagAltCeneAnomaliDis",
  "sagUstCeneAnomaliDis",
  "solAltCeneAnomaliDis",
  "solUstCeneAnomaliDis",
  "sutKodu",
  "ayniFarkliKesi",
  "ozelDurum",
  "disTaahhutNo",
  "cokluOzelDurum",
  "raporTakipNo",
];

// Tablo 4.2.1.f.1 MajistralIlacDVO (s.199-200), guide order — nine columns.
const MAJISTRAL_COLUMNS = [
  "islemSiraNo",
  "preparatTuru",
  "bolunmusTozTuru",
  "preparatAdet",
  "ambalajTuru",
  "ambalajBoyutu",
  "ambalajAdet",
  "hamMaddeler",
  "eklenenIlaclar",
];

// Tablo 4.2.1.j TahlilBilgisiDVO (s.227-228), guide order — fourteen columns.
// "Adet" is the guide's own print of the quantity column (capital A, s.227).
const TAHLIL_COLUMNS = [
  "bransKodu",
  "drTescilNo",
  "istemYapanDrTescilNo",
  "sutKodu",
  "hizmetSunucuRefNo",
  "islemSiraNo",
  "islemTarihi",
  "Adet",
  "ozelDurum",
  "tahlilSonuclari",
  "cokluOzelDurum",
  "raporTakipNo",
  "istemYapanDrBrans",
  "genBilgisi",
];

// Tablo 4.2.1.j.1 TahlilSonucDVO (s.228-231), guide order — seven columns.
const SONUC_COLUMNS = [
  "islemSiraNo",
  "sonuc",
  "tahlilTipi",
  "birim",
  "sagSol",
  "ayniFarkliKesi",
  "aciklama",
];

// Tablo 4.2.1.o HastaYatisBilgisiDVO (s.234), guide order — twelve columns.
const YATIS_COLUMNS = [
  "bransKodu",
  "drTescilNo",
  "sutKodu",
  "hizmetSunucuRefNo",
  "islemSiraNo",
  "refakatciGunSayisi",
  "yatisBaslangicTarihi",
  "yatisBitisTarihi",
  "ozelDurum",
  "aciklama",
  "cokluOzelDurum",
  "yatakKodu",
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

describe("v0.18 hizmet-kayit column completion (Group 67)", () => {
  it("carries every column of Tablo 4.2.1.e DisBilgisiDVO in guide order", () => {
    expect(names("DisBilgisiDVO")).toEqual(DIS_COLUMNS);
    expect(DIS_COLUMNS).toHaveLength(25);
  });

  it("shapes the four recovered dental columns per the guide (s.194-195)", () => {
    // name, type, length, required, page — the guide's own cells.
    const shapes: Array<[string, string, number | null, boolean, number]> = [
      ["ozelDurum", "string", 1, false, 194],
      ["disTaahhutNo", "integer", null, false, 194],
      ["cokluOzelDurum", "array", null, false, 194],
      ["raporTakipNo", "string", null, false, 195],
    ];
    for (const [name, type, length, required, page] of shapes) {
      const f = field("DisBilgisiDVO", name);
      expect(f["type"], name).toBe(type);
      expect(f["length"], name).toBe(length);
      expect(f["required"], name).toBe(required);
      expect(f["introducedIn"], name).toBe("0.18.0");
      expect(f["deprecatedIn"], name).toBeNull();
      expect(f["sensitive"], name).toBe(false);
      expect(pages(f), name).toContain(page);
    }
    // "Taahhüt kaydı yapılan diş protez işlemleri için sistem devreye
    // alındıktan sonra zorunlu olacaktır."
    expect(
      JSON.stringify(
        field("DisBilgisiDVO", "disTaahhutNo")["conditionalRequired"],
      ),
    ).toContain("zorunlu");
  });

  it("binds ayniFarkliKesi of the dental table to the enum its values match", () => {
    // The five values the guide prints on s.194 are those of Tablo 4.2.1.c
    // (s.191); the registry had kept a plain string because the list was
    // cut in extraction.
    const f = field("DisBilgisiDVO", "ayniFarkliKesi");
    expect(f["type"]).toBe("enum");
    expect(f["enumRef"]).toBe("ayni-farkli-kesi");
    expect(f["length"]).toBe(1);
    expect(f["required"]).toBe(false);
    expect(String(f["description"])).not.toContain("cut in extraction");
  });

  it("carries preparatAdet on Tablo 4.2.1.f.1 MajistralIlacDVO (s.199)", () => {
    expect(names("MajistralIlacDVO")).toEqual(MAJISTRAL_COLUMNS);
    const f = field("MajistralIlacDVO", "preparatAdet");
    expect(f["type"]).toBe("string");
    expect(f["length"]).toBe(4);
    expect(f["required"]).toBe(true);
    expect(f["introducedIn"]).toBe("0.18.0");
    expect(f["sensitive"]).toBe(false);
    expect(pages(f)).toContain(199);
    // "*Preparat Türü : 3, 4 ise Preparat Adet zorunlu."
    const condition = JSON.stringify(f["conditionalRequired"]);
    expect(condition).toContain("3");
    expect(condition).toContain("4");
  });

  it("carries every column of Tablo 4.2.1.j TahlilBilgisiDVO in guide order", () => {
    expect(names("TahlilBilgisiDVO")).toEqual(TAHLIL_COLUMNS);
    expect(TAHLIL_COLUMNS).toHaveLength(14);
  });

  it("keeps the quantity column guide-verbatim: Adet with a capital A (s.227)", () => {
    const f = field("TahlilBilgisiDVO", "Adet");
    expect(f["type"]).toBe("integer");
    expect(f["length"]).toBeNull();
    expect(f["required"]).toBe(true);
    expect(f["introducedIn"]).toBe("0.18.0");
    expect(pages(f)).toContain(227);
    // Sibling tables print "adet"; the guide's print is the registry's name.
    expect(String(f["description"])).toContain("capital");
  });

  it("points tahlilSonuclari at the lab result rows with the guide's condition", () => {
    const f = field("TahlilBilgisiDVO", "tahlilSonuclari");
    expect(f["type"]).toBe("array");
    expect(f["length"]).toBeNull();
    expect(f["introducedIn"]).toBe("0.18.0");
    expect(pages(f)).toContain(227);
    expect(String(f["description"])).toContain("TahlilSonucDVO");
    // The Gerekli cell prints a condition, not a flag: required for an
    // inpatient stay, or for an outpatient EK10C or molecular genetics
    // procedure (s.227-228).
    expect(f["required"]).toBe(false);
    const condition = JSON.stringify(f["conditionalRequired"]);
    expect(condition).toContain("yatarak tedavi");
    expect(condition).toContain("EK10C");
  });

  it("moves the five result columns from TahlilBilgisiDVO to TahlilSonucDVO", () => {
    expect(names("TahlilSonucDVO")).toEqual(SONUC_COLUMNS);
    // name, type, length, required, enumRef — unchanged by the move.
    const shapes: Array<
      [string, string, number | null, boolean, string | null]
    > = [
      ["tahlilTipi", "enum", 6, true, "tahlil-tipi"],
      ["birim", "string", 15, true, null],
      ["sagSol", "string", 1, false, null],
      ["ayniFarkliKesi", "enum", 1, false, "ayni-farkli-kesi"],
      ["aciklama", "string", null, false, null],
    ];
    for (const [name, type, length, required, enumRef] of shapes) {
      const f = field("TahlilSonucDVO", name);
      expect(f["type"], name).toBe(type);
      expect(f["length"], name).toBe(length);
      expect(f["required"], name).toBe(required);
      expect(f["enumRef"], name).toBe(enumRef);
      // On the registry since v0.2.0 — on the parent DVO.
      expect(f["introducedIn"], name).toBe("0.2.0");
    }
    expect(pages(field("TahlilSonucDVO", "tahlilTipi"))).toContain(229);
    expect(pages(field("TahlilSonucDVO", "aciklama"))).toContain(231);
  });

  it("makes TahlilSonucDVO an input row of the lab test", () => {
    const row = dvo("TahlilSonucDVO");
    expect(row.direction).toBe("input");
    expect(row.domain).toBe("hizmet-kayit");
    expect(row.status).toBe("reviewed");
    const cited = JSON.stringify(row.sourceRefs);
    expect(cited).toContain('"page":228');
    expect(cited).toContain('"page":229');
    expect(cited).toContain('"page":231');
  });

  it("carries yatakKodu on Tablo 4.2.1.o HastaYatisBilgisiDVO (s.234)", () => {
    expect(names("HastaYatisBilgisiDVO")).toEqual(YATIS_COLUMNS);
    const f = field("HastaYatisBilgisiDVO", "yatakKodu");
    expect(f["type"]).toBe("string");
    expect(f["length"]).toBe(15);
    expect(f["required"]).toBe(true);
    expect(f["introducedIn"]).toBe("0.18.0");
    expect(f["sensitive"]).toBe(false);
    expect(pages(f)).toContain(234);
  });

  it("records the completion in the page map", () => {
    const pageMap = readFileSync(
      resolve(root, "tools", "extract", "guide-page-map.md"),
      "utf8",
    );
    expect(pageMap).toContain("G67");
    expect(pageMap).toContain("as of v0.18.0");
  });
});

describe("field audit name gate (Group 67)", () => {
  // `names` holds the folded field names of the registry.
  const vocabulary = new Set(["adet", "tahliltipi", "aciklama"]);

  it("reads a capitalized plain word as a name when the registry carries it", () => {
    // Tablo 4.2.1.j (s.227): "Adet Adet Integer Evet İşlemin adedi." — a
    // parameter name with a capital first letter and no inner capital.
    expect(looksLikeFieldName("Adet", vocabulary)).toBe(true);
  });

  it("does not read a capitalized plain word the registry does not carry", () => {
    expect(looksLikeFieldName("Adet", new Set())).toBe(false);
  });

  it("reads the names it read before", () => {
    expect(looksLikeFieldName("hizmetSunucuRefNo", vocabulary)).toBe(true);
    expect(looksLikeFieldName("tahlilTipi", vocabulary)).toBe(true);
    // A PascalCase name, with or without a registry match.
    expect(looksLikeFieldName("HastaBilgileri", new Set())).toBe(true);
  });

  it("reads the other capitalized plain words the registry carries", () => {
    // "Euroscore Euroscore String 1 Evet" (Tablo 4.2.1.c, s.191) and
    // "Seviye Yatak Seviye int N/A" (s.301) are of the same class as "Adet".
    expect(looksLikeFieldName("Euroscore", new Set(["euroscore"]))).toBe(true);
    expect(looksLikeFieldName("Seviye", new Set(["seviye"]))).toBe(true);
  });

  it("does not read a capitalized word of a wrapped cell or a code list", () => {
    // "Bilgileri array olarak" closes the hamMaddeler row (Tablo 4.2.1.f.1,
    // s.200).
    expect(looksLikeFieldName("Bilgileri", vocabulary)).toBe(false);
    // "Onguent Mercuriel double 376" is a code-list row (s.215).
    expect(looksLikeFieldName("Onguent", vocabulary)).toBe(false);
  });
});
