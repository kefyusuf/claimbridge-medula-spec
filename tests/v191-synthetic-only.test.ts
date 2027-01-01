import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { loadRegistry } from "../tools/src/loadRegistry.js";
import { validateReferences } from "../tools/src/validateReferences.js";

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

const bundleFields = (): Array<[string, Field]> => {
  const bundle = JSON.parse(
    readFileSync(resolve(root, "dist", "claimbridge-medula-spec.json"), "utf8"),
  ) as { dvos: Array<{ id: string; fields: Field[] }> };
  return bundle.dvos.flatMap((d) =>
    d.fields.map((f) => [d.id, f] as [string, Field]),
  );
};

const field = (id: string, name: string): Field => {
  const match = registryFields().find(
    ([dvo, f]) => dvo === id && f["name"] === name,
  );
  expect(match, `${id}.${name} must exist`).toBeTruthy();
  return match![1];
};

const isSensitive = ([, f]: [string, Field]): boolean =>
  f["sensitive"] === true;

// The rule runs one way: a field may recommend synthetic-only values
// without being sensitive (keys such as takipNo) — never the reverse.
const notRecommended = (fields: Array<[string, Field]>): string[] =>
  fields
    .filter(
      ([, f]) =>
        f["sensitive"] === true && f["syntheticOnlyRecommended"] !== true,
    )
    .map(([id, f]) => `${id}.${String(f["name"])}`);

describe("v0.19.1 sensitive fields recommend synthetic-only values (Group 69)", () => {
  it("marks every sensitive field syntheticOnlyRecommended in the registry", () => {
    // 67 at v0.19.1; the ÜTS query and its row add two citizen-ID columns,
    // and G71 (v0.20.1) flags nineteen identity, name, contact and address
    // columns the definition covers.
    expect(registryFields().filter(isSensitive)).toHaveLength(88);
    expect(notRecommended(registryFields())).toEqual([]);
  });

  it("carries the rule into the generated bundle", () => {
    expect(notRecommended(bundleFields())).toEqual([]);
  });

  it("lets the validator reject a sensitive field that does not recommend them", () => {
    const copy = loadRegistry(root);
    const dvo = copy.dvos.find((d) => d.data["id"] === "ProvizyonGirisDVO")!;
    const hasta = (dvo.data["fields"] as Field[]).find(
      (f) => f["name"] === "hastaTCKimlikNo",
    )!;
    hasta["syntheticOnlyRecommended"] = false;
    const issues = validateReferences(copy);
    expect(
      issues.some(
        (i) =>
          i.message.includes("syntheticOnlyRecommended") &&
          i.message.includes("hastaTCKimlikNo"),
      ),
    ).toBe(true);
  });

  it("keeps the rule one way: a non-sensitive key may recommend them", () => {
    const takipNo = field("ProvizyonGirisDVO", "takipNo");
    expect(takipNo["sensitive"]).toBe(false);
    expect(takipNo["syntheticOnlyRecommended"]).toBe(true);
  });

  it("annotates the two rows Tablo 4.5.8.b repeats from the input table", () => {
    for (const name of ["evrakRefNo", "saglikTesisKodu"]) {
      const description = String(
        field("TakipBilgisiCevapDVO", name)["description"],
      );
      expect(description, name).toContain("Tablo 4.5.8.a");
      expect(description, name).toContain("WSDL");
    }
  });

  it("annotates the guide's wrong cross-reference in Tablo 4.1.20.b", () => {
    const description = String(
      field("KemikIligiTCIleOkuCevapDVO", "kemikIligiCevapDVO")["description"],
    );
    expect(description).toContain("Tablo 4.1.18.b");
    expect(description).toContain("slip");
  });

  it("states the contract in the domain model", () => {
    const doc = readFileSync(
      resolve(root, "docs", "01-domain-model.md"),
      "utf8",
    );
    expect(doc).toContain("Three contracts are enforced by tooling");
    expect(doc).toContain(
      "`sensitive: true` fields **must** carry `syntheticOnlyRecommended: true`",
    );
  });

  it("records the group and the open WSDL question in the page map", () => {
    const pageMap = readFileSync(
      resolve(root, "tools", "extract", "guide-page-map.md"),
      "utf8",
    );
    expect(pageMap).toContain("G69 sensitive fields");
    expect(pageMap).toContain("repeats the first two rows of Tablo 4.5.8.a");
  });
});
