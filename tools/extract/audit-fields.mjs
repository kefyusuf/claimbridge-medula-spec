/**
 * G63 field-level audit (read-only report, writes nothing): compares the
 * parameter-name column of every guide table with the fields of the
 * registry DVO registered for that table. The caption audit only proves a
 * table is registered; this reports columns the registry may be missing.
 *
 * Heuristic by design — the PDF text wraps table cells across lines, so
 * every hit is a CANDIDATE for manual review against the cited page, not a
 * finding. A row line must carry a type keyword early on (String, Integer,
 * a PascalCase DVO type, ...); continuation lines of a wrapped cell do not.
 *
 * Usage: node tools/extract/audit-fields.mjs
 */
import { readFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const guide = JSON.parse(
  readFileSync(resolve(ROOT, "local-guide", "guide-text.json"), "utf8"),
);

const dvosDir = resolve(ROOT, "registry", "dvos");
const registry = readdirSync(dvosDir, { recursive: true })
  .filter((f) => String(f).endsWith(".yml"))
  .map((f) => parse(readFileSync(resolve(dvosDir, String(f)), "utf8")));

const byId = new Map(registry.map((d) => [d.id, d]));
const vocabulary = new Set(
  registry.flatMap((d) => d.fields.map((f) => f.name)),
);

// Registry ids that stand in for a guide caption under another name.
const RENAMED = {
  DoktorBilgisiDVO: ["DoktorBilgisiDVO", "ImzaliDoktorBilgisiDVO"],
  RaporCevapDVO: ["RaporCevapDVO", "ImzaliRaporCevapDVO"],
  TaniBilgisiDVO: ["TaniBilgisiDVO", "ImzaliTaniBilgisiDVO"],
  HastaYatisBilgisiDVO: ["HastaYatisBilgisiDVO", "HastaYatisBilgisiRaporDVO"],
  MalzemeBilgisiDVO: ["MalzemeBilgisiDVO", "MalzemeBilgisiRaporDVO"],
};

const CAPTION =
  /Tablo\s*[–-]+\s*([0-9]+(?:\.[0-9a-z]+)+)\s*[:：]?\s*([A-Za-z][A-Za-z0-9 ]*DVO)\s*$/;
const SECTION = /^\d+(?:\.\d+)+\s+\S/;
// G64: the guide prints one type with a slip - "İntager" (Tablo 4.1.2.a,
// s.165) - and lowercasing a Turkish dotted İ is lossy, so the keyword match
// runs on a normalized token. Parameter names the guide prints with a
// capital first letter (HastaBilgileri, Tablo 4.1.2.b) are names too.
const TYPE_KEYWORD =
  /^(string|integer|intager|int|double|decimal|boolean|byte|long|float|tarih|saat|array)(\[\])?$/i;
const CODE_LIKE = /^[A-Z]{2,}\d+[A-Za-z0-9]*$/;

const normalize = (token) =>
  token
    .normalize("NFC")
    .replace(/İ/g, "I")
    .replace(/\u0307/g, "");

const isTypeToken = (token) => {
  const t = normalize(token);
  return (
    TYPE_KEYWORD.test(t) ||
    /^[A-Z][A-Za-z0-9]*[A-Z][A-Za-z0-9]*(DVO|VO)(\[\])?$/.test(t) ||
    /^[A-Z][a-z0-9]+(?:[A-Z][A-Za-z0-9]*){2,}$/.test(t)
  );
};

const tokensOf = (row) => row.text.split(/\s+/);
const hasType = (tokens) => tokens.slice(1, 9).some(isTypeToken);
const isPascalCaseName = (token) =>
  /^[A-Z][a-z0-9]+(?:[A-Z][A-Za-z0-9]*)+$/.test(token) &&
  !/(DVO|VO)(\[\])?$/.test(token) &&
  !isTypeToken(token);
const looksLikeName = (token) =>
  (/^[a-z][A-Za-z0-9]*$/.test(token) &&
    (/[A-Z0-9]/.test(token.slice(1)) || vocabulary.has(token))) ||
  isPascalCaseName(token);

// Flat line stream of the detail sections with page numbers.
const lines = [];
for (const page of guide.data.pages) {
  if (page.page < 100) continue;
  for (const raw of page.text.split("\n")) {
    const text = raw.trim();
    if (!text || /^M E D U L A/.test(text) || /^SYDB\//.test(text)) continue;
    lines.push({ text, page: page.page });
  }
}

// Segment the stream at captions; the header rows of a method table and
// section headings end a table.
const tables = [];
let current = null;
for (const line of lines) {
  const caption = line.text.match(CAPTION);
  if (caption) {
    current = {
      table: caption[1],
      dvo: caption[2].replace(/\s+/g, ""),
      page: line.page,
      rows: [],
    };
    tables.push(current);
    continue;
  }
  if (!current) continue;
  if (SECTION.test(line.text) || /^Metot Adı/.test(line.text)) {
    current = null;
    continue;
  }
  if (line.text.startsWith("Parametre Adı")) continue;
  current.rows.push(line);
}

let candidates = 0;
let codeColumns = 0;
const report = [];
for (const t of tables) {
  const ids = RENAMED[t.dvo] ?? [t.dvo];
  const dvo =
    ids
      .map((id) => byId.get(id))
      .find((d) => d && JSON.stringify(d.sourceRefs ?? []).includes(t.table)) ??
    ids.map((id) => byId.get(id)).find(Boolean);
  if (!dvo) continue; // unregistered table: tracked by the caption audit
  const names = new Set(dvo.fields.map((f) => f.name));
  const missing = [];
  const codes = new Set();
  t.rows.forEach((row, i) => {
    const tokens = tokensOf(row);
    const token = tokens[0];
    if (!token || !hasType(tokens)) return;
    if (CODE_LIKE.test(token)) {
      if (!names.has(token)) codes.add(token);
      return;
    }
    if (!looksLikeName(token) || names.has(token)) return;
    // A parameter name wrapped onto the next line: rejoin and re-check.
    const rest = tokensOf(t.rows[i + 1] ?? { text: "" });
    const next = rest[0] ?? "";
    if (next && names.has(token + next)) return;
    // A name can wrap once more before a capitalized part ("...EdilenBra" /
    // "ns Kodu", Tablo 4.1.8.a) - rejoin that part too.
    if (next && rest[1] && names.has(`${token}${next}${rest[1]}`)) return;
    const joined =
      next && /^[a-z]{1,6}$/.test(next) && !hasType(rest)
        ? `${token}${next}`
        : token;
    missing.push(`${joined}${joined === token ? "" : "?"} (s.${row.page})`);
  });
  if (codes.size > 0) {
    codeColumns += codes.size;
    missing.push(`{code-list columns: ${codes.size}, first ${[...codes][0]}}`);
  }
  if (missing.length > 0) {
    candidates += missing.length;
    report.push(
      `${t.table} ${dvo.id} [${dvo.fields.length} fields]: ${missing.join(", ")}`,
    );
  }
}

console.log(`tables with a registry DVO: ${tables.length}`);
console.log(`candidate missing columns: ${candidates}`);
console.log(report.join("\n"));
