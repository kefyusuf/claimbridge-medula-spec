import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");

type Field = Record<string, unknown>;
type Scenario = { id: string; request: Record<string, unknown> };

describe("release v0.20.1 (Group 71)", () => {
  it("bumps SPEC_VERSION and package.json to 0.20.1", () => {
    const specVersion = readFileSync(
      resolve(root, "SPEC_VERSION"),
      "utf8",
    ).trim();
    expect(specVersion).toBe("0.20.1");
    const pkg = JSON.parse(
      readFileSync(resolve(root, "package.json"), "utf8"),
    ) as { version: string };
    expect(pkg.version).toBe("0.20.1");
  });

  it("bumps CITATION.cff to 0.20.1", () => {
    const citation = readFileSync(resolve(root, "CITATION.cff"), "utf8");
    expect(citation).toContain("version: 0.20.1");
    expect(citation).toContain('date-released: "2027-01-01"');
  });

  it("records the 0.20.1 release in the changelog", () => {
    const changelog = readFileSync(resolve(root, "CHANGELOG.md"), "utf8");
    expect(changelog).toContain("## [0.20.1] — 2027-01-01");
    expect(changelog).toContain("SYNTHETIC_");
    expect(changelog).toContain("nineteen");
  });

  it("keeps every collection at the v0.20.0 counts", () => {
    const bundle = JSON.parse(
      readFileSync(
        resolve(root, "dist", "claimbridge-medula-spec.json"),
        "utf8",
      ),
    ) as {
      specVersion: string;
      services: unknown[];
      methods: unknown[];
      dvos: unknown[];
      enums: unknown[];
      rules: unknown[];
      workflows: unknown[];
      scenarios: unknown[];
    };
    expect(bundle.specVersion).toBe("0.20.1");
    expect(bundle.services).toHaveLength(9);
    expect(bundle.methods).toHaveLength(80);
    expect(bundle.dvos).toHaveLength(235);
    expect(bundle.enums).toHaveLength(82);
    expect(bundle.rules).toHaveLength(8);
    expect(bundle.workflows).toHaveLength(5);
    expect(bundle.scenarios).toHaveLength(13);
  });

  it("publishes placeholders only in the personal columns of the two corrected scenarios", () => {
    const bundle = JSON.parse(
      readFileSync(
        resolve(root, "dist", "claimbridge-medula-spec.json"),
        "utf8",
      ),
    ) as { scenarios: Scenario[] };
    const request = (id: string): Record<string, unknown> => {
      const scenario = bundle.scenarios.find((s) => s.id === id);
      expect(scenario, id).toBeTruthy();
      return scenario!.request;
    };
    expect(request("takip-ara-window-limit")["hastaTCK"]).toBe(
      "SYNTHETIC_TC_000000001",
    );
    // A province code is an administrative code and stays a number.
    expect(request("taahhut-dis-annex7-restriction")["taahhut"]).toEqual({
      hastaTCKimlikNo: "SYNTHETIC_TC_000000001",
      adressIlPlaka: 34,
      adressIlce: "SYNTHETIC_ILCE_000001",
      adressPostaKodu: "SYNTHETIC_POSTAKODU_000001",
      adressCaddeSokak: "SYNTHETIC_ADRES_000001",
      adressDisKapiNo: "SYNTHETIC_KAPINO_000001",
      adressIcKapiNo: "SYNTHETIC_ICKAPINO_000001",
      adressTelefon: "SYNTHETIC_TELEFON_000001",
      taahhutAlanAd: "SYNTHETIC_AD_000001",
      taahhutAlanSoyad: "SYNTHETIC_SOYAD_000001",
    });
  });

  it("publishes no 11-digit value in any scenario", () => {
    const bundle = JSON.parse(
      readFileSync(
        resolve(root, "dist", "claimbridge-medula-spec.json"),
        "utf8",
      ),
    ) as { scenarios: unknown[] };
    expect(JSON.stringify(bundle.scenarios)).not.toMatch(/"\d{11}"/);
  });

  it("carries the nineteen newly sensitive columns into the bundle", () => {
    const bundle = JSON.parse(
      readFileSync(
        resolve(root, "dist", "claimbridge-medula-spec.json"),
        "utf8",
      ),
    ) as { dvos: Array<{ id: string; fields: Field[] }> };
    const fields = bundle.dvos.flatMap((d) =>
      d.fields.map((f) => [d.id, f] as [string, Field]),
    );
    const sensitive = fields.filter(([, f]) => f["sensitive"] === true);
    expect(sensitive).toHaveLength(88);
    expect(
      sensitive
        .filter(([, f]) => f["syntheticOnlyRecommended"] !== true)
        .map(([id, f]) => `${id}.${String(f["name"])}`),
    ).toEqual([]);
    for (const [id, name] of [
      ["KemikIligiTCIleOkuGirisDVO", "tcNo"],
      ["TaahhutDVO", "taahhutAlanSoyad"],
      ["DoktorListDVO", "drAdi"],
    ]) {
      const f = fields.find(
        ([dvo, field]) => dvo === id && field["name"] === name,
      );
      expect(f?.[1]["sensitive"], `${id}.${name}`).toBe(true);
    }
  });
});
