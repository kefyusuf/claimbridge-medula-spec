/**
 * G66 attribute audit (read-only report, writes nothing): compares what
 * every guide table prints for a parameter - its name, type, length and
 * required flag - with the field of the registry DVO registered for that
 * table. The field audit only proves the columns exist; this reports
 * columns the registry may carry under another name or with the wrong
 * type, length or required flag.
 *
 * Heuristic by design - the PDF text wraps and scrambles cells across
 * lines - so every hit is a CANDIDATE for review against the cited page,
 * not a finding. A DVO that stands in several tables is judged on all of
 * them: an explicit flag outranks a blank cell in a sibling table, and
 * sibling tables that print both answers are reported as an inconsistency
 * of the guide, not of the registry. Blank flag cells alone are a weak,
 * informational report: the guide leaves that cell blank even for fields
 * no request can do without (TakipDVO's takipNo, s.238).
 *
 * Usage: node tools/extract/audit-attributes.mjs [--all] [--table 4.3.1.a]
 *   --all          also list the reviewed hits with their reasons and the
 *                  tables without a report
 *   --table <id>   only that table, with every row it reads
 */
import {
  diffField,
  segmentTables,
  tableAttributes,
} from "./lib/table-rows.mjs";
import { loadDvos, loadGuideLines, resolveDvo } from "./lib/source.mjs";

// Hits reviewed against the cited page and left as they are on purpose
// (Group 66, spec v0.17.0). Key: "<DVO id>.<field> <attribute>". Everything
// the audit reports outside this list is new.
const REVIEWED = new Map([
  [
    "ProvizyonGirisDVO.ekdsYontemGerekce type",
    "guide prints Integer[] (Tablo 4.1.1.a); the registry binds one ekds-yontem-gerekce code - arrays cannot carry an enum, cardinality open (page map, section E)",
  ],
  [
    "TakipDVO.ekdsYontemGerekce type",
    "guide prints Integer[] (Tablo 4.1.2.b); same open cardinality as the input column",
  ],
  [
    "YesilKartliSevkliHastaCevapDVO.yesilKartliHastaSevkBilgileriDVO type",
    "the type cell prints String; the name cell carries the brackets and the description cites Tablo 4.1.11.c (s.176)",
  ],
  [
    "YesilKartliSevkliHastaCevapDVO.hastaBilgileriDVO type",
    "the type cell prints String; the description cites Tablo 4.1.1.c (s.176)",
  ],
  [
    "YesilKartliSevkliHastaCevapDVO.yesilKartliHastaSevkBilgileriDVO name",
    "the guide prints the type in the parameter-name cell, with a capital Y (Tablo 4.1.12.b); annotated in the registry",
  ],
  [
    "YesilKartliSevkliHastaCevapDVO.hastaBilgileriDVO name",
    "the guide prints the type in the parameter-name cell (Tablo 4.1.12.b); annotated in the registry",
  ],
  [
    "FaturaOkuGirisDVO.faturaTeslimNo type",
    "the type cell prints String; the description says the numbers go 'array olarak' (Tablo 4.3.3.a)",
  ],
  [
    "FaturaOkuCevapDVO.faturaTeslimNo type",
    "the type cell prints String; the description says 'array olarak' (Tablo 4.3.3.b)",
  ],
  [
    "BKDSDogrulamaKisiSorguCevapDVO.bkdsDogrulamaDetayDVO name",
    "guide prints the type in capitals (Tablo 4.1.21.b); annotated in the registry",
  ],
  [
    "EKDSBelgeGerekenTakipCevapDVO.ekdsBelgeGerekenTakipDVO name",
    "guide prints the type in capitals (Tablo 4.1.23.b); annotated in the registry",
  ],
  [
    "AmeliyatveGirisimBilgisiDVO.euroscore name",
    "guide prints Euroscore with a capital (Tablo 4.2.1.c); annotated in the registry",
  ],
  [
    "IsgoremezlikRaporDVO.saglikKuruluRaporTarihi name",
    "guide prints a capital S (Tablo 4.4.1.c); annotated in the registry",
  ],
  [
    "RaporDVO.klinikTani name",
    "guide prints klinikTanı with a dotless ı (Tablo 4.4.1.k); annotated in the registry",
  ],
  [
    "IsgoremezlikRaporEkDVO.tanilar name",
    "guide prints Tanilar with a capital (Tablo 4.4.1.ee); annotated in the registry",
  ],
  [
    "TesisYatakBilgiDVO.seviye name",
    "guide prints Seviye with a capital (Tablo 4.5.13.c); annotated in the registry",
  ],
  [
    "DiabetTakipFormuKayitDVO.periferikSensoryalNoropati name",
    "guide prints periferikSensoryalNöropati with an ö (Tablo 4.6.1.c); annotated in the registry",
  ],
  [
    "DiabetTakipFormuDVO.periferikSensoryalNoropati name",
    "guide prints periferikSensoryalNöropati with an ö (Tablo 4.6.1.d); annotated in the registry",
  ],
  [
    "DiabetTakipFormuKayitDVO.insulinPompasi name",
    "guide prints İnsulinPompasi with a capital İ (Tablo 4.6.1.c); annotated in the registry",
  ],
  [
    "DiabetTakipFormuDVO.insulinPompasi name",
    "guide prints İnsulinPompasi with a capital İ (Tablo 4.6.1.d); annotated in the registry",
  ],
  [
    "MaluliyetRaporDVO.uyeler name",
    "guide prints the Turkish word Üyeler (Tablo 4.9.1.c); the registry carries the ASCII spelling - wire name awaits a WSDL (page map, section E)",
  ],
]);

const args = process.argv.slice(2);
const only = args.includes("--table")
  ? args[args.indexOf("--table") + 1]
  : null;
const all = args.includes("--all");

const byId = new Map(loadDvos().map((d) => [d.id, d]));
const tables = segmentTables(loadGuideLines());

const printedType = (row) =>
  `${row.type}${row.itemType ? ` of ${row.itemType}` : ""}${
    row.family === "array" && !row.itemType ? "[]" : ""
  }`;

// Every row read for a field, across all the tables its DVO stands in.
const evidence = new Map();
const prints = [];
let registered = 0;
let fields = 0;
let rewrapped = 0;
for (const table of tables) {
  if (only && table.table !== only) continue;
  const dvo = resolveDvo(byId, table);
  if (!dvo) continue; // unregistered table: tracked by the caption audit
  const {
    order,
    rewrapped: rejoined,
    rows,
  } = tableAttributes(
    table,
    dvo.fields.map((f) => f.name),
  );
  registered += 1;
  rewrapped += rejoined;
  if (!evidence.has(dvo.id)) {
    fields += dvo.fields.length;
    evidence.set(
      dvo.id,
      new Map(dvo.fields.map((f) => [f.name, { field: f, rows: [] }])),
    );
  }
  const seen = new Set();
  for (const row of rows) {
    evidence
      .get(dvo.id)
      .get(row.name)
      .rows.push({ table: table.table, ...row });
    seen.add(row.name);
  }
  const lines = [];
  for (const row of rows) {
    const field = evidence.get(dvo.id).get(row.name).field;
    const notes = diffField(field, [{ table: table.table, ...row }]).map(
      (d) => `${d.attribute}=${JSON.stringify(d.guide)}`,
    );
    lines.push(
      `    ${row.name.padEnd(32)} ${printedType(row).padEnd(34)} length=${row.length ?? "-"} required=${row.required ?? (row.flagMissing ? "(blank)" : "-")}${row.printedAs && row.printedAs !== row.name ? `  printed as ${row.printedAs}` : ""}${notes.length ? `  <- ${notes.join(", ")}` : ""}`,
    );
  }
  const notRead = dvo.fields
    .filter((f) => !seen.has(f.name))
    .map((f) => f.name);
  prints.push(
    `${table.table} ${dvo.id} (s.${table.page}, ${order}, ${seen.size}/${dvo.fields.length} read)${notRead.length ? `  not read: ${notRead.join(", ")}` : ""}`,
    ...lines,
  );
}
// A field counts as read when at least one of its tables yielded its row.
let read = 0;
for (const perDvo of evidence.values()) {
  for (const { rows } of perDvo.values()) {
    if (rows.length > 0) read += 1;
  }
}

const findings = [];
const explained = [];
const weak = [];
const reviewed = [];
for (const [dvoId, perDvo] of evidence) {
  for (const [name, { field, rows }] of perDvo) {
    for (const diff of diffField(field, rows)) {
      const where = `[${diff.tables.join(", ")}]`;
      const guide =
        diff.attribute === "type"
          ? diff.guide.join("|")
          : JSON.stringify(diff.guide);
      const line = `${dvoId}.${name}  ${diff.attribute.padEnd(9)} guide=${guide} registry=${JSON.stringify(diff.registry)} ${where}`;
      const reason = REVIEWED.get(`${dvoId}.${name} ${diff.attribute}`);
      if (reason) reviewed.push(`${line}\n      left as is: ${reason}`);
      else if (diff.weak) weak.push(line);
      else if (diff.explained) explained.push(line);
      else findings.push(line);
    }
  }
}

const pct = Math.round((read / fields) * 100);
console.log(`tables with a registry DVO: ${registered}`);
console.log(
  `fields read: ${read} of ${fields} registered fields (${pct}%), ${rewrapped} wrapped names rejoined`,
);
console.log(
  `findings: ${findings.length}; explained: ${explained.length}; blank flag cells (informational): ${weak.length}; reviewed and left as is: ${reviewed.length}`,
);
console.log("\n== findings (review each against the cited page)");
console.log(findings.join("\n") || "(none)");
console.log(
  "\n== explained (conditional in the registry, or the guide disagrees between its own tables)",
);
console.log(explained.join("\n") || "(none)");
console.log(
  "\n== blank flag cells where the registry says required (informational)",
);
console.log(weak.join("\n") || "(none)");
if (all || only) {
  console.log("\n== reviewed and left as is");
  console.log(reviewed.join("\n") || "(none)");
  console.log("\n== tables");
  console.log(prints.join("\n"));
}
