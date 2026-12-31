import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { loadRegistry } from "../tools/src/loadRegistry.js";
import { tableAttributes } from "../tools/extract/lib/table-rows.mjs";

const root = resolve(import.meta.dirname, "..");

const SERVICE = "medula.hastane.fatura-kayit";
const CONFIRM = `${SERVICE}.uts-kullanim-kesinlestirme`;
const QUERY = `${SERVICE}.uts-kullanim-kesinlestirme-sorgu`;
const CANCEL = `${SERVICE}.uts-kullanim-kesinlestirme-iptal`;
const HIZMET_KAYIT = "medula.hastane.hizmet-kayit.hizmet-kayit";

// The four codes the guide documents for the ÜTS flow (s.43-44), verbatim.
// {0} / {1} are the guide's own placeholders.
const GUIDE_MESSAGES = {
  "0963":
    "{0} nolu takip içinde {1} hizmet sunucu referans nolu malzeme için kesinleştirme yapılmamıştır. Faturalamadan önce utsKullanimKesinlestirme servisi ile bildirim yapmanız gerekmektedir.",
  "0964":
    "Göndermiş olduğunuz {0} kullanım bildirim ID'li malzeme daha önce ÜTS'ye farklı veriler ile bildirimi yapıldığından önce utsKullanimKesinlestirmeIptal servisi ile bildirim iptal edilmelidir.",
  "0965":
    "2 Temmuz 2018'den sonra satın alınan tekil takipli malzemeler için Kullanım Bildirim ID bilgisi gönderilmesi zorunludur.",
  "0966":
    "Göndermiş olduğunuz kullanım bildirimi, hizmet sunucu referans numarası {0} olan işlem ile beraber gönderilmiştir. Önce bu işlemi silmelisiniz.",
} as const;

// Rule id = scenario id, as the annex-7 and takip-ara contracts do. The
// synthetic values stand in for the guide's {0} / {1} placeholders.
const SYNTHETIC_A = "SYNTHETIC_KULLANIM_BILDIRIM_000001";
const SYNTHETIC_B = "SYNTHETIC_MALZEME_REF_000001";
const CATALOG: Array<[string, string, string, number, string, string]> = [
  // code, rule/scenario id, the method the code surfaces on, guide page,
  // value for {0}, value for {1}
  [
    "0963",
    "uts-kesinlestirme-before-invoice",
    `${SERVICE}.fatura-kayit`,
    43,
    "SYNTHETIC_TAKIPNO_000001",
    SYNTHETIC_B,
  ],
  ["0964", "uts-kesinlestirme-bildirim-mismatch", CONFIRM, 44, SYNTHETIC_A, ""],
  ["0965", "uts-kullanim-bildirim-id-required", HIZMET_KAYIT, 44, "", ""],
  [
    "0966",
    "uts-kesinlestirme-iptal-conflict",
    CANCEL,
    44,
    "SYNTHETIC_MALZEME_REF_000002",
    "",
  ],
];

const filledMessage = (code: string, first: string, second: string): string =>
  GUIDE_MESSAGES[code as keyof typeof GUIDE_MESSAGES]
    .replace("{0}", first)
    .replace("{1}", second);

// Tablo 4.2.5.c (s.248) prints eight columns; the caption spells the row
// type UTSKesinlestirmeKayitDVO, the response's parameter utsKesinlestirmeKayitDVO.
const KAYIT_ROW = [
  "kullanimBildirimID",
  "saglikTesisKodu",
  "TCKimlikNo",
  "seriNo",
  "lotNo",
  "hizmetSunucuReferansNo",
  "takipNo",
  "durum",
];

let reg: ReturnType<typeof loadRegistry>;

beforeAll(() => {
  reg = loadRegistry(root);
});

type Field = Record<string, unknown>;

interface MethodData {
  service: string;
  names: {
    documentationHeading: string;
    operationName: string;
    aliases: string[];
  };
  contract: { inputDvo: string | null; outputDvo: string | null };
  sourceRefs: Array<{ page?: number; section?: string }>;
  stateEffects: Record<string, string[]>;
  success: { successCode: string };
  sandbox: { supported: boolean; defaultScenario: string | null };
  status: string;
}

const dvo = (id: string): Record<string, unknown> => {
  const entry = reg.dvos.find((x) => x.data["id"] === id);
  expect(entry, `${id} must exist`).toBeTruthy();
  return entry?.data as Record<string, unknown>;
};

const field = (id: string, name: string): Field => {
  const match = (dvo(id)["fields"] as Field[]).find((f) => f["name"] === name);
  expect(match, `${id}.${name} must exist`).toBeTruthy();
  return match as Field;
};

const names = (id: string): string[] =>
  (dvo(id)["fields"] as Field[]).map((f) => String(f["name"]));

const method = (id: string): MethodData => {
  const entry = reg.methods.find((m) => m.data["id"] === id);
  expect(entry, `method ${id} must exist`).toBeTruthy();
  return entry?.data as MethodData;
};

const rules = (): Array<Record<string, unknown>> =>
  reg.rules.flatMap((r) => r.data["rules"] as Array<Record<string, unknown>>);

const rule = (id: string): Record<string, unknown> => {
  const match = rules().find((r) => r["id"] === id);
  expect(match, `rule ${id} must exist`).toBeTruthy();
  return match as Record<string, unknown>;
};

const scenario = (id: string): Record<string, unknown> => {
  const entry = reg.scenarios.find((s) => s.data["id"] === id);
  expect(entry, `scenario ${id} must exist`).toBeTruthy();
  return entry?.data as Record<string, unknown>;
};

const pages = (refs: unknown): number[] =>
  (refs as Array<{ page?: number }>).map((r) => r.page ?? -1);

describe("v0.20 ÜTS kesinleştirme methods (Group 70)", () => {
  it("registers the three methods on fatura-kayit, in guide order", () => {
    const service = reg.services.find((s) => s.data["id"] === SERVICE)
      ?.data as { methods: string[] };
    expect(service.methods.slice(-3)).toEqual([CONFIRM, QUERY, CANCEL]);

    const expected: Array<[string, string, string, number]> = [
      // id, input DVO, output DVO, page of the method table
      [
        CONFIRM,
        "UtsKesinlestirmeKayitGirisDVO",
        "UtsKesinlestirmeKayitCevapDVO",
        246,
      ],
      [
        QUERY,
        "UtsKesinlestirmeSorguGirisDVO",
        "UtsKesinlestirmeSorguCevapDVO",
        247,
      ],
      [
        CANCEL,
        "UtsKesinlestirmeIptalGirisDVO",
        "UtsKesinlestirmeIptalCevapDVO",
        248,
      ],
    ];
    for (const [id, inputDvo, outputDvo, page] of expected) {
      const m = method(id);
      expect(m.service, id).toBe(SERVICE);
      expect(m.contract, id).toEqual({ inputDvo, outputDvo });
      expect(m.status, id).toBe("reviewed");
      expect(m.sandbox.supported, id).toBe(true);
      expect(m.success.successCode, id).toBe("0000");
      expect(pages(m.sourceRefs), id).toContain(page);
    }
  });

  it("takes the operation names from the guide's headings and prose", () => {
    // The headings (s.246-248), the changelog (s.33) and the process notes
    // (s.48) print lowerCamel; only the method tables capitalize the U.
    const expected: Array<[string, string, string]> = [
      [CONFIRM, "utsKullanimKesinlestirme", "UtsKullanimKesinlestirme"],
      [QUERY, "utsKullanimKesinlestirmeSorgu", "UtsKullanimKesinlestirmeSorgu"],
      [
        CANCEL,
        "utsKullanimKesinlestirmeIptal",
        "UtsKullanimKesinlestirmeIptal",
      ],
    ];
    for (const [id, operationName, tablePrint] of expected) {
      const m = method(id);
      expect(m.names.documentationHeading, id).toBe(operationName);
      expect(m.names.operationName, id).toBe(operationName);
      expect(m.names.aliases, id).toContain(tablePrint);
    }
  });

  it("carries the confirm request's two columns (Tablo 4.2.4.a)", () => {
    const id = "UtsKesinlestirmeKayitGirisDVO";
    expect(dvo(id)["direction"]).toBe("input");
    expect(names(id)).toEqual([
      "saglikTesisKodu",
      "utsKesinlestirmeKayitMalzemeDVO",
    ]);
    expect(field(id, "saglikTesisKodu")["type"]).toBe("integer");
    expect(field(id, "saglikTesisKodu")["required"]).toBe(true);
    const list = field(id, "utsKesinlestirmeKayitMalzemeDVO");
    expect(list["type"]).toBe("array");
    expect(list["required"]).toBe(true);
    // The plain-language cell says "Takip Numarası": a guide slip.
    expect(String(list["description"])).toContain("Takip Numarası");
    expect(String(list["description"])).toContain(
      "UTSKesinlestirmeKayitMalzemeDVO",
    );
  });

  it("carries the material row's two columns (Tablo 4.2.4.b)", () => {
    const id = "UTSKesinlestirmeKayitMalzemeDVO";
    expect(dvo(id)["direction"]).toBe("input");
    expect(names(id)).toEqual(["hizmetSunucuRefNo", "takipNo"]);
    for (const name of names(id)) {
      expect(field(id, name)["type"], name).toBe("string");
      expect(field(id, name)["required"], name).toBe(true);
      // The guide prints no length for either column.
      expect(field(id, name)["length"], name).toBeNull();
    }
    // The row runs over the page break: s.246 and s.247.
    expect(pages(dvo(id)["sourceRefs"])).toEqual([246, 247]);
  });

  it("carries the confirm response's three columns (Tablo 4.2.4.c)", () => {
    const id = "UtsKesinlestirmeKayitCevapDVO";
    expect(dvo(id)["direction"]).toBe("output");
    expect(names(id)).toEqual([
      "sonucKodu",
      "sonucMesaji",
      "hataliIslemBilgisiDVO",
    ]);
    expect(field(id, "sonucKodu")["length"]).toBe(4);
    expect(field(id, "sonucKodu")["required"]).toBe(true);
    const rows = field(id, "hataliIslemBilgisiDVO");
    expect(rows["type"]).toBe("array");
    expect(rows["required"]).toBe(false);
    expect(String(rows["description"])).toContain("HataliIslemBilgisiDVO");
  });

  it("carries the query's request and response (Tablo 4.2.5.a/b)", () => {
    const input = "UtsKesinlestirmeSorguGirisDVO";
    expect(dvo(input)["direction"]).toBe("input");
    expect(names(input)).toEqual(["saglikTesisKodu", "tckNo"]);
    const tck = field(input, "tckNo");
    expect(tck["type"]).toBe("string");
    expect(tck["length"]).toBe(11);
    expect(tck["required"]).toBe(true);
    // A citizen-ID column: synthetic values only.
    expect(tck["sensitive"]).toBe(true);
    expect(tck["syntheticOnlyRecommended"]).toBe(true);

    const output = "UtsKesinlestirmeSorguCevapDVO";
    expect(dvo(output)["direction"]).toBe("output");
    expect(names(output)).toEqual([
      "sonucKodu",
      "sonucMesaji",
      "utsKesinlestirmeKayitDVO",
    ]);
    expect(field(output, "utsKesinlestirmeKayitDVO")["type"]).toBe("array");
  });

  it("carries the eight columns of the row table (Tablo 4.2.5.c)", () => {
    const id = "UTSKesinlestirmeKayitDVO";
    expect(dvo(id)["direction"]).toBe("output");
    expect(names(id)).toEqual(KAYIT_ROW);
    // A response row: output tables have no Gerekli column.
    for (const name of KAYIT_ROW) {
      expect(field(id, name)["required"], name).toBe(false);
      expect(field(id, name)["introducedIn"], name).toBe("0.20.0");
    }
    expect(field(id, "kullanimBildirimID")["length"]).toBe(36);
    expect(field(id, "saglikTesisKodu")["type"]).toBe("integer");
    expect(field(id, "durum")["length"]).toBe(1);
  });

  it("annotates the row table's three guide slips", () => {
    const id = "UTSKesinlestirmeKayitDVO";
    // TCKimlikNo: guide-verbatim with a capital T, and its plain-language
    // cell repeats the stock sonucMesaji text.
    const tc = field(id, "TCKimlikNo");
    expect(tc["sensitive"]).toBe(true);
    expect(tc["syntheticOnlyRecommended"]).toBe(true);
    expect(String(tc["description"])).toContain("copy-paste slip");
    expect(String(tc["description"])).toContain("tckNo");
    // seriNo and lotNo carry each other's plain-language cell.
    expect(String(field(id, "seriNo")["description"])).toContain("swapped");
    expect(String(field(id, "lotNo")["description"])).toContain("swapped");
    // hizmetSunucuReferansNo has no plain-language cell at all.
    expect(
      String(field(id, "hizmetSunucuReferansNo")["description"]),
    ).toContain("hizmetSunucuRefNo");
  });

  it("binds durum to the enum its two printed values match", () => {
    const durum = field("UTSKesinlestirmeKayitDVO", "durum");
    expect(durum["type"]).toBe("enum");
    expect(durum["enumRef"]).toBe("uts-kesinlestirme-durum");
    const entry = reg.enums.find(
      (e) => e.data["id"] === "uts-kesinlestirme-durum",
    )?.data as {
      values: Array<{ code: string; label: string }>;
      sourceRefs: unknown;
    };
    expect(entry.values.map((v) => v.code)).toEqual(["E", "H"]);
    expect(entry.values[0]?.label).toContain("Kesinlestirilmis");
    expect(entry.values[1]?.label).toContain("Kesinlestirilmemis");
    expect(pages(entry.sourceRefs)).toContain(248);
  });

  it("carries the cancel's request and response (Tablo 4.2.6.a/b)", () => {
    const input = "UtsKesinlestirmeIptalGirisDVO";
    expect(dvo(input)["direction"]).toBe("input");
    expect(names(input)).toEqual(["saglikTesisKodu", "kullanimBildirimID"]);
    const id = field(input, "kullanimBildirimID");
    expect(id["type"]).toBe("string");
    expect(id["length"]).toBe(36);
    expect(id["required"]).toBe(true);
    // The caption is on s.248, the rows on s.249.
    expect(pages(dvo(input)["sourceRefs"])).toEqual([248, 249]);

    const output = "UtsKesinlestirmeIptalCevapDVO";
    expect(dvo(output)["direction"]).toBe("output");
    expect(names(output)).toEqual(["sonucKodu", "sonucMesaji"]);
    expect(field(output, "sonucKodu")["length"]).toBe(4);
  });

  it("resolves every ÜTS caption of the guide's table index", () => {
    const index = JSON.parse(
      readFileSync(resolve(root, "sources", "guide-table-index.json"), "utf8"),
    ) as { tables: Array<[string, string, number]> };
    const captions = index.tables
      .filter(([no]) => /^4\.2\.[456]\./.test(no))
      .map(([, name]) => name);
    expect(captions).toHaveLength(8);
    const ids = new Set(reg.dvos.map((d) => String(d.data["id"])));
    for (const caption of captions) {
      expect(ids.has(caption), caption).toBe(true);
    }
  });

  it("orders the flow: the confirmation sits between the service record and the invoice", () => {
    const confirm = method(CONFIRM);
    expect(confirm.stateEffects).toEqual({
      creates: ["utsKesinlestirme"],
      reads: ["takip", "serviceRecord"],
      updates: [],
      deletes: [],
      generates: [],
    });
    expect(method(QUERY).stateEffects.creates).toEqual([]);
    const cancel = method(CANCEL);
    expect(cancel.stateEffects.reads).toEqual(["utsKesinlestirme"]);
    expect(cancel.stateEffects.deletes).toEqual(["utsKesinlestirme"]);
  });

  it("publishes a workflow for the unit-tracked material flow", () => {
    const flow = reg.workflows.find(
      (w) => w.data["id"] === "uts-confirmation-flow",
    )?.data as { steps: Array<Record<string, unknown>> };
    expect(flow.steps.map((s) => s["id"])).toEqual([
      "uts-kullanim-kesinlestirme",
      "invoice-registration",
    ]);
    expect(flow.steps[0]?.["method"]).toBe(CONFIRM);
    expect(flow.steps[1]?.["method"]).toBe(`${SERVICE}.fatura-kayit`);
    // s.48: without the confirmation, invoicing is not allowed.
    expect(flow.steps[1]?.["requires"]).toContain("utsKesinlestirme");
    expect(flow.steps[1]?.["next"]).toEqual([]);
  });

  it("catalogs the four documented codes on sonuc-kodu", () => {
    const entry = reg.enums.find((e) => e.data["id"] === "sonuc-kodu")
      ?.data as {
      values: Array<{ code: string; description: string }>;
      sourceRefs: unknown;
    };
    expect(entry.values.map((v) => v.code)).toEqual([
      "0000",
      "9000",
      "0963",
      "0964",
      "0965",
      "0966",
    ]);
    for (const [code, , on] of CATALOG) {
      const value = entry.values.find((v) => v.code === code);
      expect(value?.description, code).toContain(GUIDE_MESSAGES[code]);
      // Each description names the method the code surfaces on.
      expect(value?.description, code).toContain(on.split(".").pop());
    }
    expect(pages(entry.sourceRefs)).toEqual(expect.arrayContaining([43, 44]));
  });

  it.each(CATALOG)(
    "states %s as a rule with the guide's verbatim message",
    (code, ruleId, on, page) => {
      const r = rule(ruleId);
      const appliesTo = r["appliesTo"] as Record<string, string>;
      expect(appliesTo["method"], ruleId).toBe(on);
      // a.b.<service>.<method>: the service is the first three segments.
      expect(appliesTo["service"], ruleId).toBe(
        on.split(".").slice(0, 3).join("."),
      );
      expect(String(r["assertion"]), ruleId).toContain(GUIDE_MESSAGES[code]);
      expect(r["severity"], ruleId).toBe("error");
      const refs = r["sourceRefs"] as Array<{
        page?: number;
        guideVersion?: string;
      }>;
      expect(
        refs.map((x) => x.page),
        ruleId,
      ).toContain(page);
      expect(
        refs.map((x) => x.guideVersion),
        ruleId,
      ).toContain("3.1.1");
    },
  );

  it("points the 0965 rule at the material line's kullanım bildirim column", () => {
    const appliesTo = rule("uts-kullanim-bildirim-id-required")[
      "appliesTo"
    ] as Record<string, string>;
    expect(appliesTo["dvo"]).toBe("MalzemeBilgisiDVO");
    expect(appliesTo["field"]).toBe("kullanimBildirimID");
  });

  it.each(CATALOG)(
    "publishes %s as a replayable scenario",
    (code, scenarioId, on, _page, first, second) => {
      const s = scenario(scenarioId);
      expect(s["method"], scenarioId).toBe(on);
      const expected = s["expected"] as { result: Record<string, string> };
      expect(expected.result.sonucKodu, scenarioId).toBe(code);
      // The guide's message, its placeholders filled by synthetic values.
      expect(expected.result.sonucMesaji, scenarioId).toBe(
        filledMessage(code, first, second),
      );
      expect(s["sandbox"]).toEqual({
        deterministic: true,
        httpStatus: 200,
        latencyMs: null,
      });
      // No 11-digit identity value anywhere in the scenario.
      expect(
        JSON.stringify([s["given"], s["request"]]),
        scenarioId,
      ).not.toMatch(/\d{11}/);
    },
  );

  it("registers the three unit-tracking columns the guide's material table omits", () => {
    // s.48: "bayiNo", "seriNo", "lotNo", "kullanimBildirimID" were added to
    // MalzemeBilgisiDVO; Tablo 4.2.1.h (s.224-226) prints only bayiNo.
    const id = "MalzemeBilgisiDVO";
    const all = names(id);
    const at = all.indexOf("bayiNo");
    expect(all.slice(at + 1, at + 4)).toEqual([
      "seriNo",
      "lotNo",
      "kullanimBildirimID",
    ]);
    for (const name of ["seriNo", "lotNo", "kullanimBildirimID"]) {
      const f = field(id, name);
      expect(f["type"], name).toBe("string");
      expect(f["required"], name).toBe(false);
      expect(f["introducedIn"], name).toBe("0.20.0");
      const refs = f["sourceRefs"] as Array<{
        page?: number;
        confidence?: string;
      }>;
      expect(
        refs.map((x) => x.page),
        name,
      ).toContain(48);
      // The guide states the columns in prose, not in the table.
      expect(refs[0]?.confidence, name).toBe("inferred");
    }
    const bildirim = field(id, "kullanimBildirimID");
    expect(bildirim["length"]).toBe(36);
    expect(bildirim["syntheticOnlyRecommended"]).toBe(true);
    const conditions = (
      bildirim["conditionalRequired"] as Array<{ condition: string }>
    ).map((c) => c.condition);
    expect(conditions.join(" ")).toContain("02.07.2018");
  });

  it("records the group in the page map", () => {
    const pageMap = readFileSync(
      resolve(root, "tools", "extract", "guide-page-map.md"),
      "utf8",
    );
    expect(pageMap).toContain("G70 ");
    expect(pageMap).toContain("0966");
    expect(pageMap).toContain("80 methods");
    expect(pageMap).toContain("kullanimBildirimID");
  });
});

// Tablo 4.2.4.a (s.246) prints its list column over two lines: the name
// cell and the type cell are each split inside a word, and both tails open
// the second line.
const SPLIT_TABLE = {
  table: "4.2.4.a",
  dvo: "UtsKesinlestirmeKayitGirisDVO",
  page: 246,
  header: ["Parametre Adı Açık Adı Tipi Uzunluk Gerekli mi?", "Açıklama"],
  rows: [
    {
      text: "saglikTesisKodu Tesis kodu Integer Evet Sağlık tesisinin GSS tarafından verilmiş kodu",
      page: 246,
    },
    {
      text: "utsKesinlestirmeKayitMalze Takip Numarası UTSKesinlestirmeKayitMalzeme N/A Evet (bkz. Tablo 4.2.4.b)",
      page: 246,
    },
    { text: "meDVO DVO[]", page: 246 },
    {
      text: "hizmetSunucuRefNo Hizmet sunucu referans numarası String Evet Kesinleştirilmek istenen malzeme kaydına ait",
      page: 246,
    },
  ],
};

describe("attribute audit reads a row whose cells are split mid-word (Group 70)", () => {
  const fields = [
    "saglikTesisKodu",
    "utsKesinlestirmeKayitMalzemeDVO",
    "hizmetSunucuRefNo",
  ];

  it("rejoins the name cell and completes the type cell of the list column", () => {
    const { rows, rewrapped } = tableAttributes(SPLIT_TABLE, fields);
    expect(rewrapped).toBe(1);
    const list = rows.find((r) => r.name === "utsKesinlestirmeKayitMalzemeDVO");
    expect(list, "the split row must be read").toBeTruthy();
    // The type cell reads as the DVO array it prints, once "DVO[]" joins
    // its cut head; the length and the flag that follow are the row's own.
    expect(list?.family).toBe("array");
    expect(list?.type).toBe("UTSKesinlestirmeKayitMalzemeDVO");
    expect(list?.length).toBeNull();
    expect(list?.required).toBe(true);
  });

  it("consumes the tail line once and reads the next row on its own", () => {
    const { rows } = tableAttributes(SPLIT_TABLE, fields);
    expect(rows.map((r) => r.name)).toEqual([
      "saglikTesisKodu",
      "utsKesinlestirmeKayitMalzemeDVO",
      "hizmetSunucuRefNo",
    ]);
    const head = rows.find((r) => r.name === "saglikTesisKodu");
    expect(head?.family).toBe("integer");
    expect(head?.required).toBe(true);
    const ref = rows.find((r) => r.name === "hizmetSunucuRefNo");
    expect(ref?.family).toBe("string");
    expect(ref?.required).toBe(true);
  });
});
