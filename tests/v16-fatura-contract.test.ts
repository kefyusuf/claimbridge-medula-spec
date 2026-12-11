import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { loadRegistry } from "../tools/src/loadRegistry.js";

const root = resolve(import.meta.dirname, "..");
const GUIDE_ID = "medula-hastane-guide-3-1-1-2026-10-19";

// Tablo 4.3.1.a (s.240), guide order — sixteen columns.
const GIRIS_COLUMNS = [
  "saglikTesisKodu",
  "faturaTarihi",
  "hastaBasvuruNo",
  "faturaRefNo",
  "hizmetDetaylari",
  "yesilKartSevkEdilenBransKodu",
  "yesilKartSevkEdilenTesisKodu",
  "yesilKartSevkEdilenTesisAdi",
  "yesilKartSevkEdilenTakipTipi",
  "yesilKartSevkEdilenAciklama",
  "trafikKazasiOdemeYuzdesi",
  "ilaveUcret",
  "ktsHbysKodu",
  "hastaTelefon",
  "hastaAdres",
  "muvafakatVar",
];

// name, type, length, required — the guide's own attributes.
const GIRIS_SHAPES: Array<[string, string, number | null, boolean]> = [
  ["saglikTesisKodu", "integer", null, true],
  ["faturaTarihi", "date", 10, true],
  ["hastaBasvuruNo", "string", null, true],
  ["faturaRefNo", "string", 20, true],
  ["hizmetDetaylari", "array", null, true],
  ["yesilKartSevkEdilenBransKodu", "string", null, false],
  ["yesilKartSevkEdilenTesisKodu", "string", null, false],
  ["yesilKartSevkEdilenTesisAdi", "string", null, false],
  ["yesilKartSevkEdilenTakipTipi", "string", null, false],
  ["yesilKartSevkEdilenAciklama", "string", null, false],
  ["trafikKazasiOdemeYuzdesi", "integer", null, true],
  ["ilaveUcret", "decimal", null, true],
  ["ktsHbysKodu", "string", null, true],
  ["hastaTelefon", "string", 10, false],
  ["hastaAdres", "string", 100, false],
  ["muvafakatVar", "string", null, false],
];

// Columns of Tablo 4.3.1.a the registry had been missing.
const YESIL_KART_COLUMNS = [
  "yesilKartSevkEdilenBransKodu",
  "yesilKartSevkEdilenTesisKodu",
  "yesilKartSevkEdilenTesisAdi",
  "yesilKartSevkEdilenTakipTipi",
  "yesilKartSevkEdilenAciklama",
];

// Tablo 4.3.1.b (s.241), guide order.
const CEVAP_COLUMNS = [
  "sonucKodu",
  "sonucMesaji",
  "faturaTeslimNo",
  "faturaTutari",
  "hastaBasvuruNo",
  "faturaRefNo",
  "hataliKayitlar",
  "faturaDetaylari",
];

// Tablo 4.3.2.b (s.243), guide order.
const IPTAL_CEVAP_COLUMNS = ["sonucKodu", "sonucMesaji", "hataliKayitlar"];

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

describe("v0.16 fatura contract completion (Group 65)", () => {
  it("carries every column of Tablo 4.3.1.a in guide order", () => {
    expect(names("FaturaGirisDVO")).toEqual(GIRIS_COLUMNS);
    expect(GIRIS_COLUMNS).toHaveLength(16);
  });

  it("shapes the invoice input per the guide's own attributes", () => {
    for (const [name, type, length, required] of GIRIS_SHAPES) {
      const f = field("FaturaGirisDVO", name);
      expect(f["type"], name).toBe(type);
      expect(f["length"], name).toBe(length);
      expect(f["required"], name).toBe(required);
      expect(JSON.stringify(f["sourceRefs"]), name).toContain(GUIDE_ID);
      expect(JSON.stringify(f["sourceRefs"]), name).toContain('"page":240');
    }
  });

  it("corrects the three attributes the registry had wrong", () => {
    // The guide marks ktsHbysKodu "Evet" (it had been registered optional).
    expect(field("FaturaGirisDVO", "ktsHbysKodu")["required"]).toBe(true);
    // muvafakatVar is "Hayır" in the table and mandatory only for
    // uncontracted institutions.
    const muvafakat = field("FaturaGirisDVO", "muvafakatVar");
    expect(muvafakat["required"]).toBe(false);
    expect(JSON.stringify(muvafakat["conditionalRequired"])).toContain(
      "uncontracted",
    );
    // Contact columns carry the guide's lengths.
    expect(field("FaturaGirisDVO", "hastaTelefon")["length"]).toBe(10);
    expect(field("FaturaGirisDVO", "hastaAdres")["length"]).toBe(100);
    expect(field("FaturaGirisDVO", "faturaTarihi")["length"]).toBe(10);
  });

  it("recovers the five green-card referral columns", () => {
    for (const name of YESIL_KART_COLUMNS) {
      const f = field("FaturaGirisDVO", name);
      expect(f["introducedIn"], name).toBe("0.16.0");
      expect(f["deprecatedIn"], name).toBeNull();
      expect(f["sensitive"], name).toBe(false);
      expect(JSON.stringify(f["sourceRefs"]), name).toContain('"page":240');
    }
    // The guide's description column repeats the previous row for the
    // last column; the parameter name is the reliable part.
    const aciklama = String(
      field("FaturaGirisDVO", "yesilKartSevkEdilenAciklama")["description"],
    );
    expect(aciklama).toContain("copy-paste");
  });

  it("points the service-line array at the guide's own table", () => {
    const description = String(
      field("FaturaGirisDVO", "hizmetDetaylari")["description"],
    );
    // Tablo 4.3.1.c is published as HizmetDetayDVO (takipNo, protokolNo,
    // taburcuKodu, aciklama).
    expect(description).toContain("HizmetDetayDVO");
    expect(description).toContain("4.3.1.c");
    expect(description).not.toContain("FaturaHizmetDetayDVO");
    expect(names("HizmetDetayDVO")).toEqual([
      "aciklama",
      "protokolNo",
      "taburcuKodu",
      "takipNo",
    ]);
  });

  it("drops the service-line DVO the guide never published", () => {
    // FaturaHizmetDetayDVO was a v0.1 placeholder (draft, inferred fields,
    // 2026-06-17 references); edition 3.1.1 has no table of that name.
    const phantom = reg.dvos.find(
      (d) => d.data["id"] === "FaturaHizmetDetayDVO",
    );
    expect(phantom).toBeUndefined();
    for (const entry of reg.dvos) {
      for (const f of entry.data["fields"] as Field[]) {
        expect(String(f["description"] ?? ""), entry.file).not.toContain(
          "FaturaHizmetDetayDVO",
        );
      }
    }
  });

  it("completes FaturaCevapDVO to the eight guide columns", () => {
    expect(names("FaturaCevapDVO")).toEqual(CEVAP_COLUMNS);
    expect(dvo("FaturaCevapDVO").status).toBe("reviewed");
    expect(JSON.stringify(dvo("FaturaCevapDVO").sourceRefs)).toContain(
      '"page":241',
    );
    expect(field("FaturaCevapDVO", "sonucKodu")["length"]).toBe(4);
    // The response table has no required column beyond the result pair.
    for (const name of CEVAP_COLUMNS.slice(2)) {
      expect(field("FaturaCevapDVO", name)["required"], name).toBe(false);
    }
    for (const [name, type] of [
      ["hastaBasvuruNo", "string"],
      ["faturaRefNo", "string"],
      ["hataliKayitlar", "array"],
      ["faturaDetaylari", "array"],
    ] as const) {
      const f = field("FaturaCevapDVO", name);
      expect(f["type"], name).toBe(type);
      expect(f["introducedIn"], name).toBe("0.16.0");
    }
    expect(field("FaturaCevapDVO", "faturaRefNo")["length"]).toBe(20);
    expect(field("FaturaCevapDVO", "hataliKayitlar")["description"]).toContain(
      "FaturaHataDVO",
    );
    expect(field("FaturaCevapDVO", "faturaDetaylari")["description"]).toContain(
      "FaturaDetayDVO",
    );
  });

  it("registers the three invoice row DVOs", () => {
    const expected: Array<[string, string[], number]> = [
      [
        "FaturaHataDVO",
        ["takipNo", "hataKodu", "hataMesaji", "hizmetSunucuRefNo"],
        242,
      ],
      [
        "FaturaDetayDVO",
        ["takipNo", "takipToplamTutar", "islemDetaylari"],
        242,
      ],
      [
        "FaturaIptalHataliKayitDVO",
        ["hataKodu", "hataMesaji", "faturaTeslimNo"],
        243,
      ],
    ];
    for (const [id, columns, page] of expected) {
      const row = dvo(id);
      expect(names(id), id).toEqual(columns);
      expect(row.direction, id).toBe("output");
      expect(row.domain, id).toBe("fatura-kayit");
      expect(row.status, id).toBe("reviewed");
      expect(JSON.stringify(row.sourceRefs), id).toContain(`"page":${page}`);
      for (const f of row.fields) {
        expect(f["required"], `${id}.${String(f["name"])}`).toBe(false);
        expect(f["introducedIn"], `${id}.${String(f["name"])}`).toBe("0.16.0");
        expect(f["sensitive"], `${id}.${String(f["name"])}`).toBe(false);
      }
    }
    expect(field("FaturaHataDVO", "hataKodu")["length"]).toBe(4);
    expect(field("FaturaDetayDVO", "takipToplamTutar")["type"]).toBe("decimal");
    expect(field("FaturaDetayDVO", "islemDetaylari")["type"]).toBe("array");
    expect(field("FaturaDetayDVO", "islemDetaylari")["description"]).toContain(
      "IslemDetayDVO",
    );
    expect(field("FaturaIptalHataliKayitDVO", "hataKodu")["length"]).toBe(4);
  });

  it("returns the cancellation errors as rows (Tablo 4.3.2.b/c)", () => {
    expect(names("FaturaIptalCevapDVO")).toEqual(IPTAL_CEVAP_COLUMNS);
    expect(dvo("FaturaIptalCevapDVO").status).toBe("reviewed");
    const rows = field("FaturaIptalCevapDVO", "hataliKayitlar");
    expect(rows["type"]).toBe("array");
    expect(rows["introducedIn"]).toBe("0.16.0");
    expect(String(rows["description"])).toContain("FaturaIptalHataliKayitDVO");
    // hataKodu, hataMesaji and faturaTeslimNo belong to the row table; they
    // had been flattened onto the response in v0.2.
    expect(JSON.stringify(dvo("FaturaIptalCevapDVO").sourceRefs)).toContain(
      '"page":243',
    );
  });

  it("aligns the invoice required-fields rule with the guide", () => {
    const rule = reg.rules
      .flatMap((group) => (group.data["rules"] as Field[]) ?? [])
      .find((r) => r["id"] === "required-fatura-giris-fields");
    expect(rule).toBeTruthy();
    expect(rule?.["status"]).toBe("reviewed");
    // The guide marks eight columns "Evet" — the rule had named five and
    // left muvafakatVar's own condition unexplained.
    expect(String(rule?.["assertion"])).toContain("ktsHbysKodu");
    expect(String(rule?.["assertion"])).toContain("uncontracted");
    expect(JSON.stringify(rule?.["sourceRefs"])).toContain(GUIDE_ID);
    expect(JSON.stringify(rule?.["sourceRefs"])).toContain('"page":240');
  });

  it("keeps the invoice example valid against the corrected input", () => {
    const example = JSON.parse(
      readFileSync(
        resolve(root, "examples", "fatura-kayit", "fatura-kayit-request.json"),
        "utf8",
      ),
    ) as Record<string, unknown>;
    // The guide prints E/H, not a boolean, and marks no required column
    // as null.
    expect(example["muvafakatVar"]).toBe("E");
    expect(typeof example["trafikKazasiOdemeYuzdesi"]).toBe("number");
    expect(typeof example["ilaveUcret"]).toBe("number");
    for (const name of Object.keys(example)) {
      expect(GIRIS_COLUMNS, name).toContain(name);
    }
    const lines = example["hizmetDetaylari"] as Array<Record<string, unknown>>;
    for (const line of lines) {
      expect(Object.keys(line).sort()).toEqual(names("HizmetDetayDVO").sort());
    }
  });

  it("moves the registry counts to 227 DVOs", () => {
    expect(reg.methods).toHaveLength(77);
    // Three row DVOs registered, one placeholder dropped.
    expect(reg.dvos).toHaveLength(227);
    expect(reg.enums).toHaveLength(81);
    expect(reg.rules).toHaveLength(7);
  });

  it("records the completion in the page map", () => {
    const pageMap = readFileSync(
      resolve(root, "tools", "extract", "guide-page-map.md"),
      "utf8",
    );
    expect(pageMap).toContain("G65");
    expect(pageMap).toContain("as of v0.16.0");
  });
});
