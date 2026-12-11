/**
 * G62 table-caption index builder — scans the guide text extraction for
 * every "Tablo – x.y.z: <Name>DVO" caption in the detail sections (pages
 * 100+) and writes sources/guide-table-index.json. The index is the
 * completeness baseline of the caption audit: every caption must resolve to
 * a registry DVO or be tracked as a known gap. Tables the guide re-publishes
 * in several sections keep every occurrence.
 * One-off extraction tool — rerun when a new guide edition is fetched.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const guide = JSON.parse(
  readFileSync(resolve(ROOT, "local-guide", "guide-text.json"), "utf8"),
);

const CAPTION =
  /Tablo\s*[–-]+\s*([0-9]+(?:\.[0-9a-z]+)+)\s*[:：]?\s*([A-Za-z][A-Za-z0-9 ]*DVO)\s*$/;

const tables = [];
for (const page of guide.data.pages) {
  if (page.page < 100) continue;
  for (const line of page.text.split("\n")) {
    const match = line.trim().match(CAPTION);
    if (match) {
      tables.push([match[1], match[2].replace(/\s+/g, ""), page.page]);
    }
  }
}

const index = {
  guideId: "medula-hastane-guide-3-1-1-2026-10-19",
  guideVersion: "3.1.1",
  note: "Every 'Tablo – x.y.z: <Name>DVO' caption of the PDF text extraction (detail sections, pages 100+). Each entry is [table, dvo, page]; a DVO the guide re-publishes in several sections has one entry per occurrence.",
  tables,
};

writeFileSync(
  resolve(ROOT, "sources", "guide-table-index.json"),
  `${JSON.stringify(index, null, 2)}\n`,
);

const distinct = new Set(tables.map((table) => table[1])).size;
console.log(
  `table-index: ${tables.length} captions, ${distinct} distinct DVO names`,
);
