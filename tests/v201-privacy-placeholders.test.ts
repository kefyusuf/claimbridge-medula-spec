import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import {
  checkSyntheticExamples,
  checkSyntheticScenarios,
} from "../tools/src/checkSyntheticExamples.js";
import { loadRegistry } from "../tools/src/loadRegistry.js";

const root = resolve(import.meta.dirname, "..");

type Field = Record<string, unknown>;

let reg: ReturnType<typeof loadRegistry>;

beforeAll(() => {
  reg = loadRegistry(root);
});

const registryFields = (): Array<[string, Field]> =>
  reg.dvos.flatMap((d) =>
    (d.data["fields"] as Field[]).map((f) => [String(d.data["id"]), f]),
  );

const field = (id: string, name: string): Field => {
  const match = registryFields().find(
    ([dvo, f]) => dvo === id && f["name"] === name,
  );
  expect(match, `${id}.${name} must exist`).toBeTruthy();
  return match![1];
};

/**
 * The columns the domain model's definition covers — identity numbers,
 * names, phone numbers, e-mail and postal addresses — that v0.20.0 left
 * unflagged: two citizen-ID columns, the commitment holder's name and
 * address, and the physicians' names.
 */
const NEWLY_SENSITIVE: Array<[string, string]> = [
  ["KemikIligiTCIleOkuGirisDVO", "tcNo"],
  ["YesilKartliSevkliHastaGirisDVO", "hastaTCKNo"],
  ["TaahhutDVO", "adressIlce"],
  ["TaahhutDVO", "adressPostaKodu"],
  ["TaahhutDVO", "adressCaddeSokak"],
  ["TaahhutDVO", "adressDisKapiNo"],
  ["TaahhutDVO", "adressIcKapiNo"],
  ["TaahhutDVO", "adressTelefon"],
  ["TaahhutDVO", "adressEposta"],
  ["TaahhutDVO", "taahhutAlanAd"],
  ["TaahhutDVO", "taahhutAlanSoyad"],
  ["DoktorAraGirisDVO", "drAdi"],
  ["DoktorAraGirisDVO", "drSoyadi"],
  ["DoktorBilgisiDVO", "drAdi"],
  ["DoktorBilgisiDVO", "drSoyadi"],
  ["DoktorListDVO", "drAdi"],
  ["DoktorListDVO", "drSoyadi"],
  ["ImzaliDoktorBilgisiDVO", "drAdi"],
  ["ImzaliDoktorBilgisiDVO", "drSoyadi"],
];

/** A scenario contract written the way the registry prints one. */
const scenario = (taahhut: Record<string, unknown>): string =>
  [
    "id: temp",
    "title: A temporary scenario",
    "request:",
    "  saglikTesisKodu: 1",
    "  taahhut:",
    ...Object.entries(taahhut).map(
      ([key, value]) => `    ${key}: ${JSON.stringify(value)}`,
    ),
    "",
  ].join("\n");

describe("v0.20.1 privacy placeholders (Group 71)", () => {
  it("flags every identity, name, contact and address column as sensitive", () => {
    for (const [id, name] of NEWLY_SENSITIVE) {
      const f = field(id, name);
      expect(f["sensitive"], `${id}.${name}`).toBe(true);
      expect(f["syntheticOnlyRecommended"], `${id}.${name}`).toBe(true);
    }
    // 69 at v0.20.0 plus the nineteen above.
    const sensitive = registryFields().filter(
      ([, f]) => f["sensitive"] === true,
    );
    expect(sensitive).toHaveLength(88);
    expect(
      sensitive
        .filter(([, f]) => f["syntheticOnlyRecommended"] !== true)
        .map(([id, f]) => `${id}.${String(f["name"])}`),
    ).toEqual([]);
  });

  it("keeps a province code and a birth date outside the definition", () => {
    // A province code is an administrative code, like a branch code; a
    // birth date on its own does not identify or locate anyone. Both are
    // recorded as open decisions in the page map.
    expect(field("TaahhutDVO", "adressIlPlaka")["sensitive"]).toBe(false);
    expect(field("HastaBilgileriDVO", "dogumTarihi")["sensitive"]).toBe(false);
  });

  it("passes the synthetic guard over the committed scenario contracts", () => {
    const issues = checkSyntheticScenarios(
      resolve(root, "registry", "scenarios"),
    );
    expect(issues, JSON.stringify(issues, null, 2)).toEqual([]);
  });

  it("catches personal-looking values in a scenario and accepts placeholders", () => {
    const tmp = mkdtempSync(resolve(tmpdir(), "cbms-scenario-"));
    try {
      writeFileSync(
        resolve(tmp, "bad.yml"),
        scenario({
          hastaTCKimlikNo: "10000000001",
          taahhutAlanAd: "Mehmet",
          adressIlce: "Kadikoy",
          adressTelefon: "5320000000",
        }),
      );
      const issues = checkSyntheticScenarios(tmp);
      const messages = issues.map((i) => i.message).join("\n");
      for (const key of [
        "hastaTCKimlikNo",
        "taahhutAlanAd",
        "adressIlce",
        "adressTelefon",
      ]) {
        expect(messages, key).toContain(key);
      }
      // The offending value is named by its column, never echoed.
      expect(messages).not.toContain("Mehmet");

      writeFileSync(
        resolve(tmp, "good.yml"),
        scenario({
          hastaTCKimlikNo: "SYNTHETIC_TC_000000001",
          taahhutAlanAd: "SYNTHETIC_AD_000001",
          adressIlPlaka: 34,
          adressIlce: "SYNTHETIC_ILCE_000001",
          adressTelefon: "SYNTHETIC_TELEFON_000001",
          adressEposta: "SYNTHETIC_EPOSTA_000001",
        }),
      );
      rmSync(resolve(tmp, "bad.yml"));
      expect(checkSyntheticScenarios(tmp)).toEqual([]);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("does not take an ordinary key for a personal one", () => {
    const tmp = mkdtempSync(resolve(tmpdir(), "cbms-scenario-"));
    try {
      writeFileSync(
        resolve(tmp, "plain.yml"),
        [
          "id: temp",
          "request:",
          "  payload: SYNTHETIC-free text is fine here",
          '  sutKodu: "404060"',
          "  operand: 12",
          "  faturaRefNo: ANY-VALUE",
          "  expected:",
          "    sonucMesaji: Islem basari ile tamamlandi.",
          "",
        ].join("\n"),
      );
      expect(checkSyntheticScenarios(tmp)).toEqual([]);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("catches an 11-digit value wherever a scenario carries it", () => {
    const tmp = mkdtempSync(resolve(tmpdir(), "cbms-scenario-"));
    try {
      writeFileSync(
        resolve(tmp, "bad.yml"),
        'id: temp\nrequest:\n  note: "10000000001"\n',
      );
      const issues = checkSyntheticScenarios(tmp);
      expect(issues.length).toBeGreaterThan(0);
      expect(issues[0]!.message).toContain("11-digit");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("knows every identity column name on the JSON guard", () => {
    const tmp = mkdtempSync(resolve(tmpdir(), "cbms-synthetic-"));
    try {
      for (const name of [
        "hastaTCKimlikNo",
        "hastaTCK",
        "tckNo",
        "tcKimlikNo",
      ]) {
        writeFileSync(
          resolve(tmp, "bad.json"),
          JSON.stringify({ [name]: "10000000001" }),
        );
        const issues = checkSyntheticExamples(tmp);
        expect(
          issues.some((i) => i.message.includes(name)),
          name,
        ).toBe(true);
      }
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("states the widened definition in the domain model", () => {
    const doc = readFileSync(
      resolve(root, "docs", "01-domain-model.md"),
      "utf8",
    );
    expect(doc).toContain(
      "identity numbers, names, phone numbers, e-mail and postal addresses",
    );
  });

  it("records the group and its two open decisions in the page map", () => {
    const pageMap = readFileSync(
      resolve(root, "tools", "extract", "guide-page-map.md"),
      "utf8",
    );
    expect(pageMap).toContain("G71 privacy placeholders");
    expect(pageMap).toContain("adressIlPlaka");
    expect(pageMap).toContain("dogumTarihi");
  });
});
