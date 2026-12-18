import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { loadRegistry } from "../tools/src/loadRegistry.js";

const root = resolve(import.meta.dirname, "..");

// The attribute audit (Group 66) read every guide table's name, type,
// length and required columns and compared them with the registry; each
// line below was then checked against the guide text and the rendered page.

// Tablo and page - the guide's own length cell.
const LENGTHS: Array<[string, string, number | null]> = [
  // Tablo 4.1.1.b (s.161): "String 4".
  ["ProvizyonCevapDVO", "sonucKodu", 4],
  // Tablo 4.2.1.f.1.1 (s.201): "String 1", codes 1 Gram / 2 Miligram.
  ["MajistralHamMaddeDVO", "hamMaddeBirimi", 1],
  // Tablo 4.2.2.c (s.238): the length cell prints N/A.
  ["HizmetDVO", "odemeSorguDurum", null],
];

// An explicit flag in the guide's Gerekli column.
const REQUIRED: Array<[string, string, boolean]> = [
  // Tablo 4.4.1.f (s.259): "hayır" - mandatory only while the stay continues.
  ["AnalikRaporDVO", "isKontTarihi", false],
  // Tablo 4.9.7.b (s.343): "ImzaliRaporDVO[] Evet".
  ["RaporSorguCevapDVO", "raporBilgileri", true],
  // Tablo 4.9.7.c (s.343): the one print of this table that flags them.
  ["ImzaliRaporDVO", "maluliyetRaporu", true],
  ["ImzaliRaporDVO", "engellilikRaporu", true],
];

// Registry names that keep the registry's ASCII camelCase while the guide
// prints another case or a Turkish letter. The wire form is not decided
// until a WSDL confirms it; until then every description says what the
// guide prints.
const PRINTED_NAMES: Array<[string, string, string]> = [
  // Tablo 4.1.21.b (s.185), 4.1.23.b (s.187): the type in capitals.
  [
    "BKDSDogrulamaKisiSorguCevapDVO",
    "bkdsDogrulamaDetayDVO",
    "BKDSDogrulamaDetayDVO",
  ],
  [
    "EKDSBelgeGerekenTakipCevapDVO",
    "ekdsBelgeGerekenTakipDVO",
    "EKDSBelgeGerekenTakipDVO",
  ],
  // Tablo 4.2.1.c (s.191)
  ["AmeliyatveGirisimBilgisiDVO", "euroscore", "Euroscore"],
  // Tablo 4.4.1.c (s.255)
  [
    "IsgoremezlikRaporDVO",
    "saglikKuruluRaporTarihi",
    "SaglikKuruluRaporTarihi",
  ],
  // Tablo 4.4.1.k (s.265)
  ["RaporDVO", "klinikTani", "klinikTanı"],
  // Tablo 4.4.1.ee (s.277)
  ["IsgoremezlikRaporEkDVO", "tanilar", "Tanilar"],
  // Tablo 4.5.13.c (s.301)
  ["TesisYatakBilgiDVO", "seviye", "Seviye"],
  // Tablo 4.6.1.c (s.313-314) and 4.6.1.d (s.317-318)
  [
    "DiabetTakipFormuKayitDVO",
    "periferikSensoryalNoropati",
    "periferikSensoryalNöropati",
  ],
  ["DiabetTakipFormuKayitDVO", "insulinPompasi", "İnsulinPompasi"],
  [
    "DiabetTakipFormuDVO",
    "periferikSensoryalNoropati",
    "periferikSensoryalNöropati",
  ],
  ["DiabetTakipFormuDVO", "insulinPompasi", "İnsulinPompasi"],
  // Tablo 4.9.1.c (s.331): the Turkish word itself.
  ["MaluliyetRaporDVO", "uyeler", "Üyeler"],
];

let reg: ReturnType<typeof loadRegistry>;

const dvo = (id: string) => {
  const file = reg.dvos.find((d) => d.data["id"] === id);
  expect(file, id).toBeDefined();
  return file!.data as { fields: Array<Record<string, unknown>> };
};

const field = (id: string, name: string) => {
  const found = dvo(id).fields.find((f) => f["name"] === name);
  expect(found, `${id}.${name}`).toBeDefined();
  return found!;
};

beforeAll(() => {
  reg = loadRegistry(root);
});

describe("v0.17.0 attribute audit (Group 66)", () => {
  it("carries the length the guide prints", () => {
    for (const [id, name, length] of LENGTHS) {
      expect(field(id, name)["length"], `${id}.${name}`).toBe(length);
    }
  });

  it("carries the required flag the guide prints", () => {
    for (const [id, name, required] of REQUIRED) {
      expect(field(id, name)["required"], `${id}.${name}`).toBe(required);
    }
    // "Yatış devam H ise zorunlu alan": the condition is what makes it mandatory.
    const conditional = field("AnalikRaporDVO", "isKontTarihi")[
      "conditionalRequired"
    ] as Array<Record<string, unknown>>;
    expect(conditional.length).toBeGreaterThan(0);
    expect(JSON.stringify(conditional)).toContain("yatisDevam");
  });

  it("does not turn a blank flag cell into a change", () => {
    // The guide leaves the Gerekli cell blank for these rows; it does the
    // same for takipNo (Tablo 4.2.1.a, s.238), which no request can do
    // without - a blank is not a "Hayır". The descriptions say so instead.
    for (const [id, name] of [
      ["ImzaliRaporDVO", "turu"],
      ["RaporSorguCevapDVO", "uyariMesaji"],
    ]) {
      expect(field(id, name)["required"], `${id}.${name}`).toBe(true);
      expect(String(field(id, name)["description"])).toContain(
        "leaves the Gerekli cell blank",
      );
    }
  });

  it("names the raw material as the guide does", () => {
    // Tablo 4.2.1.f.1.1 (s.201): the parameter is "majistralHamMadde";
    // "kodu" belongs to the plain-language column ("Majistral Ham madde kodu").
    expect(dvo("MajistralHamMaddeDVO").fields.map((f) => f["name"])).toEqual([
      "islemSiraNo",
      "majistralHamMadde",
      "miktar",
      "hamMaddeBirimi",
    ]);
    const raw = field("MajistralHamMaddeDVO", "majistralHamMadde");
    expect(raw["type"]).toBe("enum");
    expect(raw["enumRef"]).toBe("majistral-ham-madde");
    expect(raw["required"]).toBe(true);
  });

  it("names the group education count as the guide does", () => {
    // Tablo 4.6.1.f (s.319): "grupEgitimiSayisi".
    expect(
      dvo("TakipFormuDiabetEgitimiDVO").fields.map((f) => f["name"]),
    ).toEqual([
      "bireyselEgitimSayisi",
      "grupEgitimiSayisi",
      "dmEgitimiAlmisMi",
    ]);
  });

  it("says in each description what the guide prints for the name", () => {
    for (const [id, name, printed] of PRINTED_NAMES) {
      expect(String(field(id, name)["description"]), `${id}.${name}`).toContain(
        `Guide prints this name as "${printed}"`,
      );
    }
    // Tablo 4.1.12.b (s.176): the guide prints the types in the
    // parameter-name column, and its type cell says String for both.
    for (const name of [
      "yesilKartliHastaSevkBilgileriDVO",
      "hastaBilgileriDVO",
    ]) {
      const f = field("YesilKartliSevkliHastaCevapDVO", name);
      expect(String(f["description"])).toContain("Guide prints this name as");
      expect(String(f["description"])).toContain("type cell");
    }
  });

  it("states the open cardinality of the EKDS reason column", () => {
    // Tablo 4.1.1.a (s.160) and 4.1.2.b (s.167): "Integer[]".
    for (const id of ["ProvizyonGirisDVO", "TakipDVO"]) {
      const description = String(field(id, "ekdsYontemGerekce")["description"]);
      expect(description).toContain("Integer[]");
      expect(description).toContain("cardinality");
      expect(description).not.toContain("modeled as an array");
    }
  });

  it("drops the stale deferral notes from the signed report objects", () => {
    for (const name of [
      "maluliyetRaporu",
      "engellilikRaporu",
      "tibbiGereklilikRaporu",
    ]) {
      expect(
        String(field("ImzaliRaporDVO", name)["description"]),
      ).not.toContain("deferred");
    }
  });

  it("ships the audit as a repeatable, reviewed tool", () => {
    const audit = resolve(root, "tools", "extract", "audit-attributes.mjs");
    expect(existsSync(audit)).toBe(true);
    const source = readFileSync(audit, "utf8");
    // Every hit that was reviewed and left as is is listed with its reason,
    // so a re-run reports only what is new.
    expect(source).toContain("REVIEWED");
    expect(source).toContain("left as is");
    expect(
      existsSync(resolve(root, "tools", "extract", "lib", "table-rows.mjs")),
    ).toBe(true);
  });

  it("keeps the registry counts and records the audit in the page map", () => {
    expect(reg.methods).toHaveLength(77);
    expect(reg.dvos).toHaveLength(227);
    expect(reg.enums).toHaveLength(81);
    const pageMap = readFileSync(
      resolve(root, "tools", "extract", "guide-page-map.md"),
      "utf8",
    );
    expect(pageMap).toContain("G66");
    expect(pageMap).toContain("as of v0.17.0");
  });
});
