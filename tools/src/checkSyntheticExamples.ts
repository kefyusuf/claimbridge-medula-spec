/**
 * Synthetic-example guard (PRD 20.5): a simple, high-signal scanner that
 * fails examples containing likely-real data — 11-digit identity values,
 * personal-looking names, phone numbers and addresses, non-placeholder
 * credentials, or log files. Deliberately not over-engineered.
 *
 * It reads two places: the JSON examples, as raw text, and the YAML
 * scenario contracts, parsed — their request blocks are the examples the
 * bundle publishes.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import type { ValidationIssue } from "./validateSchemas.js";

/** Identity columns as the guide names them (4.1.1.a, 4.1.12.a, 4.5.6.a). */
const REAL_IDENTITY_PATTERN =
  /"(hastaTCKimlikNo|hastaTCK|tcKimlikNo|tckNo)"\s*:\s*"(?!\s*SYNTHETIC_)\d{11}"/g;

/**
 * Keys of a scenario contract under which a string would identify or
 * locate a person: identity numbers, names, phone numbers, e-mail and
 * postal addresses. Matched case-sensitively, so ordinary keys such as
 * `payload` or `operand` stay out.
 */
const PERSONAL_KEY =
  /TCK|TcKimlik|^tckNo$|^tcNo$|kimlikNo|(Anne|Baba|Alan|Hasta)(Ad|Soyad)$|^ad$|^soyad$|^dr(Adi|Soyadi)$|Telefon|Tel$|Eposta|Email|adress|Adres/;

const CREDENTIAL_KEYS = [
  "password",
  "sifre",
  "username",
  "kullaniciAdi",
  "secret",
  "token",
  "apiKey",
];

const PLACEHOLDER_PATTERN = /^(SYNTHETIC_|<|%|\$)/;

function scanValue(
  key: string,
  value: unknown,
  file: string,
  issues: ValidationIssue[],
): void {
  if (typeof value === "string" && CREDENTIAL_KEYS.includes(key)) {
    if (!PLACEHOLDER_PATTERN.test(value)) {
      issues.push({
        file,
        message: `"${key}" has a non-placeholder value; credentials must use SYNTHETIC_* placeholders (PRD 17.2)`,
      });
    }
  }
}

function walk(dir: string, issues: ValidationIssue[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      walk(path, issues);
      continue;
    }
    if (entry.name.endsWith(".log")) {
      issues.push({
        file: path,
        message: "request/response logs must never be committed (PRD 17.1)",
      });
      continue;
    }
    if (!entry.name.endsWith(".json")) {
      continue;
    }
    const text = readFileSync(path, "utf8");
    // One finding per identity column; the value itself is never echoed.
    const reported = new Set<string>();
    for (const match of text.matchAll(REAL_IDENTITY_PATTERN)) {
      const column = match[1] ?? "";
      if (reported.has(column)) continue;
      reported.add(column);
      issues.push({
        file: path,
        message: `${column} looks like a real 11-digit identity value; use SYNTHETIC_* placeholders`,
      });
    }
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      issues.push({ file: path, message: "example does not parse as JSON" });
      continue;
    }
    const obj = data;
    if (obj !== null && typeof obj === "object" && !Array.isArray(obj)) {
      for (const [key, value] of Object.entries(obj)) {
        scanValue(key, value, path, issues);
      }
    }
  }
}

function walkScenario(
  node: unknown,
  path: string[],
  file: string,
  issues: ValidationIssue[],
): void {
  if (typeof node === "string") {
    const where = path.join(".");
    // The offending value is named by its column, never echoed.
    if (/^\d{11}$/.test(node)) {
      issues.push({
        file,
        message: `"${where}" looks like a real 11-digit identity value; use SYNTHETIC_* placeholders (PRD 17.2)`,
      });
    } else if (PERSONAL_KEY.test(path[path.length - 1] ?? "")) {
      if (!PLACEHOLDER_PATTERN.test(node)) {
        issues.push({
          file,
          message: `"${where}" is a personal column; its value must be a SYNTHETIC_* placeholder (PRD 17.2)`,
        });
      }
    }
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((child, index) =>
      walkScenario(child, [...path, String(index)], file, issues),
    );
    return;
  }
  if (node !== null && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      walkScenario(value, [...path, key], file, issues);
    }
  }
}

/** The guard over the YAML scenario contracts of a registry directory. */
export function checkSyntheticScenarios(dir: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".yml")) continue;
    const path = resolve(dir, entry.name);
    let doc: unknown;
    try {
      doc = parse(readFileSync(path, "utf8"));
    } catch {
      issues.push({
        file: path,
        message: "scenario contract does not parse as YAML",
      });
      continue;
    }
    walkScenario(doc, [], path, issues);
  }
  return issues;
}

export function checkSyntheticExamples(dir: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  walk(dir, issues);
  return issues;
}
