/**
 * G66 attribute audit (read-only report, writes nothing): compares the type,
 * length and required columns of every guide table with the fields of the
 * registry DVO registered for that table. The field audit only proves the
 * columns exist; this reports columns the registry may carry with the wrong
 * type, length or required flag.
 *
 * Heuristic by design - the PDF text wraps table cells across lines, so
 * every hit is a CANDIDATE for review against the cited page, not a
 * finding. A registry field whose required flag the guide marks "Evet"
 * while the field is optional-with-conditions is reported as explained.
 *
 * Usage: node tools/extract/audit-attributes.mjs [--all] [--table 4.3.1.a]
 *   --all          also list the tables without a mismatch
 *   --table <id>   only that table, with every row it prints
 */
import {
  diffAttributes,
  segmentTables,
  tableAttributes,
} from "./lib/table-rows.mjs";
import { loadDvos, loadGuideLines, resolveDvo } from "./lib/source.mjs";

const args = process.argv.slice(2);
const only = args.includes("--table")
  ? args[args.indexOf("--table") + 1]
  : null;
const all = args.includes("--all");

const byId = new Map(loadDvos().map((d) => [d.id, d]));
const tables = segmentTables(loadGuideLines());

const printedType = (row) =>
  `${row.type}${row.family === "array" && row.itemType ? ` of ${row.itemType}` : ""}${
    row.family.endsWith("[]") ? "[]" : ""
  }`;

const totals = {
  tables: 0,
  fields: 0,
  rows: 0,
  rewrapped: 0,
  type: 0,
  length: 0,
  required: 0,
  explained: 0,
};
const report = [];
for (const table of tables) {
  if (only && table.table !== only) continue;
  const dvo = resolveDvo(byId, table);
  if (!dvo) continue; // unregistered table: tracked by the caption audit
  const byName = new Map(dvo.fields.map((f) => [f.name, f]));
  const { order, rewrapped, rows } = tableAttributes(
    table,
    dvo.fields.map((f) => f.name),
  );

  totals.tables += 1;
  totals.fields += dvo.fields.length;
  totals.rows += rows.length;
  totals.rewrapped += rewrapped;

  const lines = [];
  for (const row of rows) {
    for (const diff of diffAttributes(byName.get(row.name), row)) {
      if (diff.explained) totals.explained += 1;
      else totals[diff.attribute] += 1;
      const guide = diff.attribute === "type" ? printedType(row) : diff.guide;
      lines.push(
        `  ${row.name.padEnd(32)} ${diff.attribute.padEnd(9)} guide=${guide} registry=${diff.registry}${
          diff.explained ? " (conditional in the registry)" : ""
        }  [s.${row.page}]`,
      );
    }
  }
  // Registered fields the table did not yield: printed but unreadable, or
  // not printed at all.
  const read = new Set(rows.map((r) => r.name));
  const unreadable = [];
  const notPrinted = [];
  for (const field of dvo.fields) {
    if (read.has(field.name)) continue;
    const printed = table.rows.some((line) => {
      const first = line.text.split(/\s+/)[0] ?? "";
      return (
        first === field.name ||
        (first.length >= 8 && field.name.startsWith(first))
      );
    });
    (printed ? unreadable : notPrinted).push(field.name);
  }
  if (unreadable.length > 0) {
    lines.push(`  ? printed but not read: ${unreadable.join(", ")}`);
  }
  if (notPrinted.length > 0) {
    lines.push(`  + not in the table: ${notPrinted.join(", ")}`);
  }
  if (all || only || lines.length > 0) {
    report.push(
      `${table.table} ${dvo.id} (s.${table.page}, ${order}, ${rows.length}/${dvo.fields.length} read):`,
    );
    report.push(...lines);
  }
}

const pct = Math.round((totals.rows / totals.fields) * 100);
console.log(`tables with a registry DVO: ${totals.tables}`);
console.log(
  `rows read: ${totals.rows} of ${totals.fields} registered fields (${pct}%), ${totals.rewrapped} rewrapped names`,
);
console.log(
  `mismatches: type ${totals.type}, length ${totals.length}, required ${totals.required}; explained by a conditional requirement: ${totals.explained}`,
);
console.log(report.join("\n"));
