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

// Tablo 4.1.1.a (s.154-160), guide order — every column of the table.
const GUIDE_INPUT_COLUMNS = [
  "saglikTesisKodu",
  "hastaTCKimlikNo",
  "sigortaliTuru",
  "bransKodu",
  "devredilenKurum",
  "provizyonTarihi",
  "provizyonTipi",
  "tedaviTuru",
  "tedaviTipi",
  "takipTipi",
  "takipNo",
  "istisnaiHal",
  "yeniDoganBilgisi",
  "yatisBitisTarihi",
  "donorTCKimlikNo",
  "yakinlikKodu",
  "plakaNo",
  "yesilKartSevkEdenTesisKodu",
  "hastaTelefon",
  "hastaAdres",
  "vakaTarihi",
  "ktsHbysKodu",
  "kurumSevkTalepNo",
  "maluliyetSevkTarihi",
  "vakaIl",
  "vakaIlce",
  "ekdsYontemGerekce",
];

// Columns registered before this group (the field-level audit found the
// other eleven missing from a table the registry carried as complete).
const PRE_EXISTING_INPUT_COLUMNS = [
  "saglikTesisKodu",
  "hastaTCKimlikNo",
  "sigortaliTuru",
  "bransKodu",
  "devredilenKurum",
  "provizyonTarihi",
  "provizyonTipi",
  "tedaviTuru",
  "tedaviTipi",
  "takipTipi",
  "takipNo",
  "istisnaiHal",
  "hastaTelefon",
  "hastaAdres",
  "ktsHbysKodu",
  "ekdsYontemGerekce",
];

const NEW_INPUT_COLUMNS: Array<
  [string, string, number | null, boolean, boolean]
> = [
  // name, type, length, sensitive, conditionally required
  ["yeniDoganBilgisi", "object", null, false, true],
  ["yatisBitisTarihi", "date", 10, false, true],
  ["donorTCKimlikNo", "string", 11, true, true],
  ["yakinlikKodu", "string", null, false, true],
  ["plakaNo", "string", null, true, false],
  ["yesilKartSevkEdenTesisKodu", "integer", null, false, false],
  ["vakaTarihi", "date", 10, false, false],
  ["kurumSevkTalepNo", "string", null, false, true],
  ["maluliyetSevkTarihi", "date", null, false, true],
  ["vakaIl", "integer", null, false, false],
  ["vakaIlce", "integer", null, false, false],
];

// Columns the guide states in prose only (changed-sections history, s.48):
// registered in 0.20.0 (Group 70) after bayiNo, which the same note lists.
const PROSE_MATERIAL_COLUMNS = ["seriNo", "lotNo", "kullanimBildirimID"];

// Tablo 4.2.1.h (s.224-226), guide order — every column of the table.
const GUIDE_MATERIAL_COLUMNS = [
  "kodsuzMalzemeAdi",
  "adet",
  "barkod",
  "hizmetSunucuRefNo",
  "islemSiraNo",
  "islemTarihi",
  "kodsuzMalzemeFiyati",
  "malzemeKodu",
  "malzemeTuru",
  "paketHaric",
  "katkiPayi",
  "ozelDurum",
  "kdv",
  "bransKodu",
  "drTescilNo",
  "firmaTanimlayiciNo",
  "cokluOzelDurum",
  "malzemeSatinAlisTarihi",
  "donorId",
  "ihaleKesinlesmeTarihi",
  "ikNoAlimNo",
  "bayiNo",
  "raporTakipNo",
  "sagSol",
  "birlikteYapilanIslemSUTKodu",
  "birlikteYapilanIslemHizmetSunucuRefNo",
];

describe("v0.14 hasta kabul contract completion (Group 63)", () => {
  it("carries every column of Tablo 4.1.1.a in guide order", () => {
    // doktorTescilNo is the one documented non-guide field (PRD 13.4).
    expect(
      names("ProvizyonGirisDVO").filter((n) => n !== "doktorTescilNo"),
    ).toEqual(GUIDE_INPUT_COLUMNS);
    expect(GUIDE_INPUT_COLUMNS).toHaveLength(
      PRE_EXISTING_INPUT_COLUMNS.length + NEW_INPUT_COLUMNS.length,
    );
  });

  it("shapes the eleven recovered input columns per the guide", () => {
    for (const [
      name,
      type,
      length,
      sensitive,
      conditional,
    ] of NEW_INPUT_COLUMNS) {
      const f = field("ProvizyonGirisDVO", name);
      expect(f["type"], name).toBe(type);
      expect(f["length"], name).toBe(length);
      expect(f["enumRef"], name).toBeNull();
      // The guide marks kurumSevkTalepNo and maluliyetSevkTarihi "Evet"
      // but qualifies them in the description — modelled as conditional.
      expect(f["required"], name).toBe(false);
      expect(f["sensitive"], name).toBe(sensitive);
      expect(f["syntheticOnlyRecommended"], name).toBe(sensitive);
      const conditions = f["conditionalRequired"] as unknown[];
      expect(conditions.length > 0, `${name} conditionalRequired`).toBe(
        conditional,
      );
      expect(f["introducedIn"], name).toBe("0.14.0");
      expect(f["deprecatedIn"], name).toBeNull();
      expect(JSON.stringify(f["sourceRefs"]), name).toContain(GUIDE_ID);
    }
  });

  it("points the newborn composite at its table and keeps the guide's two names", () => {
    const f = field("ProvizyonGirisDVO", "yeniDoganBilgisi");
    const description = String(f["description"]);
    expect(description).toContain("YeniDoganBilgiDVO");
    expect(description).toContain("4.1.1.d");
    // The guide's type column names the class differently from its caption.
    expect(description).toContain("YeniDoganBilgisiDVO");
  });

  it("registers YeniDoganBilgiDVO from Tablo 4.1.1.d (s.164)", () => {
    const row = dvo("YeniDoganBilgiDVO");
    expect(row.domain).toBe("hasta-kabul");
    expect(row.direction).toBe("input");
    expect(row.status).toBe("reviewed");
    expect(
      row.fields.map((f) => [f["name"], f["type"], f["length"], f["required"]]),
    ).toEqual([
      ["dogumTarihi", "date", 10, false],
      ["cocukSira", "integer", null, false],
    ]);
    expect(JSON.stringify(row.sourceRefs)).toContain('"page":164');
  });

  it("registers HastaBilgileriDVO from Tablo 4.1.1.c (s.162-164)", () => {
    const hasta = dvo("HastaBilgileriDVO");
    expect(hasta.domain).toBe("hasta-kabul");
    expect(hasta.direction).toBe("output");
    expect(hasta.status).toBe("reviewed");
    expect(
      hasta.fields.map((f) => [
        f["name"],
        f["type"],
        f["enumRef"],
        f["length"],
        f["sensitive"],
      ]),
    ).toEqual([
      ["tcKimlikNo", "string", null, 11, true],
      ["ad", "string", null, 50, true],
      ["soyad", "string", null, 50, true],
      ["cinsiyet", "enum", "cinsiyet", 1, false],
      ["dogumTarihi", "date", null, 10, false],
      ["sigortaliTuru", "enum", "sigortali-turu", 1, false],
      ["devredilenKurum", "enum", "devredilen-kurum", 1, false],
      ["katilimPayindanMuaf", "string", null, 1, false],
      ["kapsamAdi", "string", null, null, false],
      ["ilaveUcrettenMuaf", "string", null, 1, false],
    ]);
    for (const f of hasta.fields) {
      expect(f["required"], String(f["name"])).toBe(false);
    }
    const refs = JSON.stringify(hasta.sourceRefs);
    expect(refs).toContain(GUIDE_ID);
    expect(refs).toContain('"page":162');
  });

  it("annotates the guide's copy-paste errors in the patient composite", () => {
    // Açık Adı of ilaveUcrettenMuaf repeats the katilimPayindanMuaf title.
    expect(
      String(field("HastaBilgileriDVO", "ilaveUcrettenMuaf")["description"]),
    ).toContain("copy-paste");
  });

  it("registers SigortaliAdliGecmisDVO from Tablo 4.1.1.b.1 (s.161)", () => {
    const history = dvo("SigortaliAdliGecmisDVO");
    expect(history.domain).toBe("hasta-kabul");
    expect(history.direction).toBe("output");
    expect(history.status).toBe("reviewed");
    expect(
      history.fields.map((f) => [
        f["name"],
        f["type"],
        f["enumRef"],
        f["length"],
        f["sensitive"],
      ]),
    ).toEqual([
      ["tckNo", "string", null, 11, true],
      ["provTipi", "enum", "provizyon-tipi", 1, false],
      ["provTarihi", "date", null, 10, false],
      ["vakaTarihi", "date", null, 10, false],
      ["plakaNo", "string", null, null, true],
      ["vakaIl", "integer", null, null, false],
      ["vakaIlce", "integer", null, null, false],
    ]);
    // The guide prints this parameter name as "Vaka Tarihi" — a name with
    // a space cannot be a wire element; it is registered in lower camelCase.
    const vaka = String(
      field("SigortaliAdliGecmisDVO", "vakaTarihi")["description"],
    );
    expect(vaka).toContain("Vaka Tarihi");
    expect(JSON.stringify(history.sourceRefs)).toContain('"page":161');
  });

  it("completes the admission response per Tablo 4.1.1.b (s.161)", () => {
    const cevap = dvo("ProvizyonCevapDVO");
    expect(names("ProvizyonCevapDVO")).toEqual([
      "sonucKodu",
      "sonucMesaji",
      "takipNo",
      "hastaBilgileri",
      "hastaBasvuruNo",
      "sigortaliAdliGecmisi",
      "takipler",
    ]);
    expect(cevap.status).toBe("reviewed");
    expect(JSON.stringify(cevap.sourceRefs)).toContain('"page":161');

    const hasta = field("ProvizyonCevapDVO", "hastaBilgileri");
    expect(hasta["type"]).toBe("object");
    expect(hasta["sensitive"]).toBe(true);
    expect(String(hasta["description"])).toContain("HastaBilgileriDVO");

    const history = field("ProvizyonCevapDVO", "sigortaliAdliGecmisi");
    expect(history["type"]).toBe("array");
    expect(history["sensitive"]).toBe(true);
    expect(String(history["description"])).toContain("SigortaliAdliGecmisDVO");

    // takipler is not a column of the 3.1.1 table — it must say so.
    expect(
      String(field("ProvizyonCevapDVO", "takipler")["description"]),
    ).toContain("Not listed in the guide's Tablo 4.1.1.b");
  });

  it("carries every column of Tablo 4.2.1.h in guide order", () => {
    // G70 added three unit-tracking columns the guide states in prose
    // (s.48) and does not print in the table; they sit right after bayiNo.
    expect(
      names("MalzemeBilgisiDVO").filter(
        (n) => !PROSE_MATERIAL_COLUMNS.includes(n),
      ),
    ).toEqual(GUIDE_MATERIAL_COLUMNS);
    const all = names("MalzemeBilgisiDVO");
    const at = all.indexOf("bayiNo");
    expect(all.slice(at + 1, at + 4)).toEqual(PROSE_MATERIAL_COLUMNS);
  });

  it("makes kdv required per the guide's required column", () => {
    // The table prints Evet for kdv (s.225); it had been registered optional.
    expect(field("MalzemeBilgisiDVO", "kdv")["required"]).toBe(true);
  });

  it("shapes the three recovered material columns per the guide", () => {
    for (const name of ["bransKodu", "drTescilNo"]) {
      const f = field("MalzemeBilgisiDVO", name);
      expect(f["type"], name).toBe("string");
      expect(f["required"], name).toBe(true);
      expect(f["introducedIn"], name).toBe("0.14.0");
      expect(JSON.stringify(f["sourceRefs"]), name).toContain('"page":225');
    }
    const firma = field("MalzemeBilgisiDVO", "firmaTanimlayiciNo");
    expect(firma["type"]).toBe("string");
    expect(firma["required"]).toBe(false);
    expect(JSON.stringify(firma["conditionalRequired"])).toContain(
      "01.09.2012",
    );
  });

  it("keeps the registry counts in lockstep", () => {
    expect(reg.methods).toHaveLength(80);
    expect(reg.dvos).toHaveLength(235);
    expect(reg.enums).toHaveLength(82);
  });

  it("records the field-level audit in the page map", () => {
    const pageMap = readFileSync(
      resolve(root, "tools", "extract", "guide-page-map.md"),
      "utf8",
    );
    expect(pageMap).toContain("G63");
    expect(pageMap).toContain("audit-fields");
    expect(pageMap).toContain("as of v0.14.0");
  });
});
