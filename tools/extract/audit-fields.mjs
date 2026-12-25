/**
 * G63 field-level audit (read-only report, writes nothing): compares the
 * parameter-name column of every guide table with the fields of the
 * registry DVO registered for that table. The caption audit only proves a
 * table is registered; this reports columns the registry may be missing.
 *
 * Heuristic by design - the PDF text wraps table cells across lines, so
 * every hit is a CANDIDATE for manual review against the cited page, not a
 * finding. A row line must carry a type keyword early on (String, Integer,
 * a PascalCase DVO type, ...); continuation lines of a wrapped cell do not.
 * A name the registry carries under another spelling shows up here too, as
 * a missing column - the attribute audit (audit-attributes.mjs) tells the
 * two apart.
 *
 * A parameter name the guide prints with a capital first letter and no
 * inner capital ("Adet", Tablo 4.2.1.j, s.227) is read as a name when the
 * registry carries that word (looksLikeFieldName). Until v0.18.0 such a row
 * was skipped as a plain-language word, which hid the column.
 *
 * A wrapped plain-language cell can continue with a lowercase word and a
 * type word - "... islemler array olarak", Tablo 4.5.7.b, s.294 - and that
 * line is not a row (readsAsRowAfterType). Until v0.19.0 it was reported as
 * a missing column; --all lists the lines set aside as prose.
 *
 * Usage: node tools/extract/audit-fields.mjs [--all]
 */
import {
  createNameMatcher,
  foldName,
  looksLikeFieldName,
  readsAsRowAfterType,
  resolveRowName,
  segmentTables,
} from "./lib/table-rows.mjs";
import { loadDvos, loadGuideLines, resolveDvo } from "./lib/source.mjs";

const registry = loadDvos();
const byId = new Map(registry.map((d) => [d.id, d]));
// Every field name the registry carries, folded - a parameter name printed
// with a capital first letter and no inner capital ("Adet", Tablo 4.2.1.j,
// s.227) is a name only when the registry carries that word.
const vocabulary = new Set(
  registry.flatMap((d) => d.fields.map((f) => foldName(f.name))),
);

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

const tables = segmentTables(loadGuideLines());
const all = process.argv.includes("--all");

let candidates = 0;
let spellings = 0;
let codeColumns = 0;
const prose = [];
const report = [];
for (const t of tables) {
  const dvo = resolveDvo(byId, t);
  if (!dvo) continue; // unregistered table: tracked by the caption audit
  const names = new Set(dvo.fields.map((f) => f.name));
  // The name resolution the attribute audit uses too: a name that is
  // wrapped, cut, folded or printed under another spelling is not missing.
  const matcher = createNameMatcher(names);
  const missing = [];
  const spelled = new Set();
  const codes = new Set();
  t.rows.forEach((row, i) => {
    const tokens = tokensOf(row);
    const token = tokens[0];
    if (!token || !hasType(tokens)) return;
    if (!readsAsRowAfterType(tokens)) {
      prose.push(`${t.table}: ${row.text} (s.${row.page})`);
      return;
    }
    if (CODE_LIKE.test(token)) {
      if (!names.has(token)) codes.add(token);
      return;
    }
    if (!looksLikeFieldName(token, vocabulary)) return;
    const line = resolveRowName(t.rows, i, matcher);
    if (line) {
      if (line.hit.printedAs !== undefined) {
        spelled.add(`${line.hit.printedAs} (registry: ${line.hit.name})`);
      }
      return;
    }
    missing.push(`${token} (s.${row.page})`);
  });
  if (spelled.size > 0) {
    spellings += spelled.size;
    missing.push(
      `{printed under another spelling: ${[...spelled].join(", ")}}`,
    );
  }
  if (codes.size > 0) {
    codeColumns += codes.size;
    missing.push(`{code-list columns: ${codes.size}, first ${[...codes][0]}}`);
  }
  if (missing.length > 0) {
    candidates += missing.filter((m) => !m.startsWith("{")).length;
    report.push(
      `${t.table} ${dvo.id} [${dvo.fields.length} fields]: ${missing.join(", ")}`,
    );
  }
}

console.log(`tables segmented: ${tables.length}`);
console.log(`candidate missing columns: ${candidates}`);
console.log(`names the guide prints under another spelling: ${spellings}`);
console.log(report.join("\n"));
console.log(`lines with a type word set aside as prose: ${prose.length}`);
if (all) {
  console.log(prose.join("\n"));
}
