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

// Composite names that registry descriptions mention without a matching
// registry DVO. Every entry is a triaged backlog item: a group that resolves
// one removes it here, and any new dangling name fails the governance test.
const TRACKED_UNRESOLVED_COMPOSITES = [
  // Real gaps — the guide publishes the table, the registry has no DVO yet.
  "TetkikveRadyolojiBilgisiDVO", // Tablo 4.2.1.l, s.232
  "EvHemodiyaliziRaporBilgisiDVO", // Tablo 4.4.1.hh, s.278
  "PulmonerRaporBilgisiDVO", // Tablo 4.4.1.ii, s.278
  // Referenced on s.253; the defining table still has to be located.
  "DogumRaporDVO",
  "ProtezRaporDVO",
  // The guide truncates the type column on s.253 ("DogumOncesiCalisabilirR").
  "DogumOncesiCalisabilirRaporDVO",
  // Description-name mismatch: the guide says AnalikIsgoremezlikRapor and the
  // table is registered as AnalikRaporDVO (Tablo 4.4.1.f, s.259).
  "AnalikIsgoremezlikRaporDVO",
  // Description-name mismatch: the guide says DoktorBilgisiDVO (Tablo 4.9.1.f).
  "DoktorBilgiDVO",
  // Guide gap: referenced on s.336, its table is never published.
  "SutIslemBilgisiDVO",
];

// Names the guide itself prints for a registered table besides its caption.
const KNOWN_GUIDE_ALIASES: Record<string, string> = {
  // Type column of Tablo 4.1.1.a (s.158) vs the Tablo 4.1.1.d caption.
  YeniDoganBilgisiDVO: "YeniDoganBilgiDVO",
};

// Guide tables (caption index) that have no registry DVO yet. Like the list
// above, every entry is backlog: a group that extracts the table removes it
// here. Fifteen of them belong to five whole methods the guide details
// outside the s.149 process list (UTS x3, ITS ilac islemi, Majistral tutar).
const TRACKED_MISSING_TABLES: Record<string, string> = {
  TetkikveRadyolojiBilgisiDVO: "4.2.1.l",
  UtsKesinlestirmeKayitGirisDVO: "4.2.4.a",
  UTSKesinlestirmeKayitMalzemeDVO: "4.2.4.b",
  UtsKesinlestirmeKayitCevapDVO: "4.2.4.c",
  UtsKesinlestirmeSorguGirisDVO: "4.2.5.a",
  UtsKesinlestirmeSorguCevapDVO: "4.2.5.b",
  UTSKesinlestirmeKayitDVO: "4.2.5.c",
  UtsKesinlestirmeIptalGirisDVO: "4.2.6.a",
  UtsKesinlestirmeIptalCevapDVO: "4.2.6.b",
  FaturaHataDVO: "4.3.1.d",
  FaturaDetayDVO: "4.3.1.e",
  FaturaIptalHataliKayitDVO: "4.3.2.c",
  ITSIslemGirisDVO: "4.3.5.a",
  ITSIslemCevapDVO: "4.3.5.b",
  TakipIlacBilgisiDVO: "4.3.5.c",
  ITSIlacBilgisiDVO: "4.3.5.d",
  MajistralIlacTutariSorguGirisDVO: "4.3.6.a",
  MajistralIlacTutariCevapDVO: "4.3.6.b",
  MajistralIlacTutariBilgiDVO: "4.3.6.b.1",
  EvHemodiyaliziRaporBilgisiDVO: "4.4.1.hh",
  PulmonerRaporBilgisiDVO: "4.4.1.ii",
};

// Registry ids that deliberately differ from the guide caption because the
// guide reuses one DVO name for different shapes in separate sections.
const DISAMBIGUATED_IDS: Record<string, string> = {
  FaturaHizmetDetayDVO: "HizmetDetayDVO",
  ImzaliDoktorBilgisiDVO: "DoktorBilgisiDVO",
  ImzaliRaporCevapDVO: "RaporCevapDVO",
  ImzaliTaniBilgisiDVO: "TaniBilgisiDVO",
  HastaYatisBilgisiRaporDVO: "HastaYatisBilgisiDVO",
  MalzemeBilgisiRaporDVO: "MalzemeBilgisiDVO",
};

const index = JSON.parse(
  readFileSync(resolve(root, "sources", "guide-table-index.json"), "utf8"),
) as {
  guideVersion: string;
  tables: Array<[string, string, number]>;
};

describe("v0.13 EKDS belge gereken takip satir DVO (Group 62)", () => {
  it("registers the EKDSBelgeGerekenTakipDVO row DVO from Tablo 4.1.22.c", () => {
    const row = dvo("EKDSBelgeGerekenTakipDVO");
    expect(row.domain).toBe("hasta-kabul");
    expect(row.direction).toBe("output");
    expect(row.status).toBe("reviewed");
    const refs = JSON.stringify(row.sourceRefs);
    expect(refs).toContain(GUIDE_ID);
    expect(refs).toContain('"page":188');
    expect(refs).toContain("Tablo 4.1.22.c");
  });

  it("keeps the thirteen guide columns in order (s.188)", () => {
    expect(
      dvo("EKDSBelgeGerekenTakipDVO").fields.map((f) => f["name"]),
    ).toEqual([
      "siraNo",
      "dogrulananTCKimlikNo",
      "dogrulamaSaati",
      "dogrulamaTarihi",
      "araciTCKimlikNo",
      "dogrulayanTCKimlikNo",
      "dogrulamaYontemi",
      "brans",
      "takipReceteNo",
      "evrakID",
      "bkdsBelgeYuklendi",
      "sonucKodu",
      "sonucMesaji",
    ]);
  });

  it("types siraNo and evrakID as integer and the verification date as date", () => {
    const types = Object.fromEntries(
      dvo("EKDSBelgeGerekenTakipDVO").fields.map((f) => [f["name"], f["type"]]),
    );
    expect(types).toEqual({
      siraNo: "integer",
      dogrulananTCKimlikNo: "string",
      dogrulamaSaati: "string",
      dogrulamaTarihi: "date",
      araciTCKimlikNo: "string",
      dogrulayanTCKimlikNo: "string",
      dogrulamaYontemi: "string",
      brans: "string",
      takipReceteNo: "string",
      evrakID: "integer",
      bkdsBelgeYuklendi: "string",
      sonucKodu: "string",
      sonucMesaji: "string",
    });
  });

  it("marks the three T.C. identity columns sensitive and synthetic-only", () => {
    for (const name of [
      "dogrulananTCKimlikNo",
      "araciTCKimlikNo",
      "dogrulayanTCKimlikNo",
    ]) {
      expect(field("EKDSBelgeGerekenTakipDVO", name)["sensitive"], name).toBe(
        true,
      );
      expect(
        field("EKDSBelgeGerekenTakipDVO", name)["syntheticOnlyRecommended"],
        name,
      ).toBe(true);
    }
    const others = dvo("EKDSBelgeGerekenTakipDVO").fields.filter(
      (f) => f["sensitive"] === true,
    );
    expect(others).toHaveLength(3);
  });

  it("annotates the guide-verbatim casing divergence against Tablo 4.1.21.c", () => {
    // Tablo 4.1.22.c spells the identity columns with "TCKimlikNo"
    // (dogrulananTCKimlikNo / araciTCKimlikNo / dogrulayanTCKimlikNo) while
    // the sibling verification-detail table 4.1.21.c (s.186) spells the same
    // concepts with "TckNo" — the registry keeps each table verbatim.
    for (const name of [
      "dogrulananTCKimlikNo",
      "araciTCKimlikNo",
      "dogrulayanTCKimlikNo",
    ]) {
      expect(
        String(field("EKDSBelgeGerekenTakipDVO", name)["description"]),
        name,
      ).toContain("4.1.21.c");
    }
  });

  it("leaves the document-upload flag code-less and notes the bkds/ekds naming", () => {
    const uploaded = field("EKDSBelgeGerekenTakipDVO", "bkdsBelgeYuklendi");
    expect(uploaded["enumRef"]).toBeNull();
    // The guide names the column bkdsBelgeYuklendi inside an EKDS method and
    // publishes no value list for it.
    expect(String(uploaded["description"])).toContain("no code list");
    expect(String(uploaded["description"]).toLowerCase()).toContain(
      "guide-verbatim",
    );
  });

  it("marks no row column required — the guide's response tables carry no required column", () => {
    const required = dvo("EKDSBelgeGerekenTakipDVO").fields.filter(
      (f) => f["required"] === true,
    );
    expect(required).toHaveLength(0);
    for (const f of dvo("EKDSBelgeGerekenTakipDVO").fields) {
      expect(f["introducedIn"], String(f["name"])).toBe("0.13.0");
      expect(f["deprecatedIn"], String(f["name"])).toBeNull();
    }
  });

  it("repoints the response composite at the registered row DVO", () => {
    const composite = field(
      "EKDSBelgeGerekenTakipCevapDVO",
      "ekdsBelgeGerekenTakipDVO",
    );
    expect(composite["type"]).toBe("array");
    const description = String(composite["description"]);
    expect(description).not.toContain("expansion is v0.3 scope");
    expect(description).toContain("EKDSBelgeGerekenTakipDVO");
    expect(description).toContain("4.1.22.c");
  });

  it("records the guide's response-table caption typo (4.1.23.b on s.186)", () => {
    // The guide prints the EKDSBelgeGerekenTakipCevapDVO table as
    // "Tablo – 4.1.23.b" although the method is 4.1.22 (s.186).
    const cevap = JSON.stringify(dvo("EKDSBelgeGerekenTakipCevapDVO"));
    expect(cevap).toContain("4.1.23.b");
  });

  it("grows the registry counts to 77 methods and 225 DVOs", () => {
    expect(reg.methods).toHaveLength(77);
    expect(reg.dvos).toHaveLength(225);
    expect(reg.enums).toHaveLength(81);
  });

  it("keeps every composite named in a description resolvable, except the tracked backlog", () => {
    const ids = new Set(reg.dvos.map((d) => String(d.data["id"])));
    const dangling = new Set<string>();
    for (const entry of reg.dvos) {
      for (const f of entry.data["fields"] as Field[]) {
        for (const m of String(f["description"] ?? "").matchAll(
          /\b([A-Z][A-Za-z0-9]*DVO)\b/g,
        )) {
          if (!ids.has(m[1]) && !ids.has(KNOWN_GUIDE_ALIASES[m[1]] ?? "")) {
            dangling.add(m[1]);
          }
        }
      }
    }
    expect([...dangling].sort()).toEqual(
      [...TRACKED_UNRESOLVED_COMPOSITES].sort(),
    );
    // An alias is only valid while its target stays registered.
    for (const target of Object.values(KNOWN_GUIDE_ALIASES)) {
      expect(ids.has(target), `alias target ${target}`).toBe(true);
    }
  });

  it("indexes every guide table caption (261 captions, 240 distinct DVO names)", () => {
    expect(index.guideVersion).toBe("3.1.1");
    expect(index.tables).toHaveLength(261);
    for (const [table, name, page] of index.tables) {
      expect(table, `${name} table label`).toMatch(/^\d+(?:\.[0-9a-z]+)+$/);
      expect(name, `${table} DVO name`).toMatch(/DVO$/);
      expect(page, `${table} page`).toBeGreaterThanOrEqual(100);
    }
    expect(new Set(index.tables.map(([, name]) => name)).size).toBe(240);
    expect(index.tables).toContainEqual([
      "4.1.22.c",
      "EKDSBelgeGerekenTakipDVO",
      188,
    ]);
  });

  it("resolves every guide table caption to a registry DVO, except the tracked gaps", () => {
    const ids = new Set(reg.dvos.map((d) => String(d.data["id"])));
    const missing = new Set(
      index.tables.map(([, name]) => name).filter((name) => !ids.has(name)),
    );
    expect([...missing].sort()).toEqual(
      Object.keys(TRACKED_MISSING_TABLES).sort(),
    );
    // The tracked label must stay the guide's own caption for that table.
    for (const [name, table] of Object.entries(TRACKED_MISSING_TABLES)) {
      expect(
        index.tables.find(([, tracked]) => tracked === name)?.[0],
        name,
      ).toBe(table);
    }
  });

  it("explains every registry id that differs from its guide caption", () => {
    const captions = new Set(index.tables.map(([, name]) => name));
    const renamed = reg.dvos
      .map((d) => String(d.data["id"]))
      .filter((id) => !captions.has(id));
    expect(renamed.sort()).toEqual(Object.keys(DISAMBIGUATED_IDS).sort());
    for (const guideName of Object.values(DISAMBIGUATED_IDS)) {
      expect(captions.has(guideName), guideName).toBe(true);
    }
  });

  it("resolves the page-map gap and tracks the remaining composites", () => {
    const pageMap = readFileSync(
      resolve(root, "tools", "extract", "guide-page-map.md"),
      "utf8",
    );
    expect(pageMap).toContain("G62");
    expect(pageMap).toContain("EKDSBelgeGerekenTakipDVO");
    // The stale "fully extracted" backlog rows are replaced by the triaged list.
    expect(pageMap).not.toContain("Yardımcı Web Servis methods");
    expect(pageMap).toContain("as of v0.13.0");
    // The page map mirrors both tracked lists.
    for (const name of [
      ...Object.keys(TRACKED_MISSING_TABLES),
      ...TRACKED_UNRESOLVED_COMPOSITES,
    ]) {
      expect(pageMap, name).toContain(name);
    }
  });
});
