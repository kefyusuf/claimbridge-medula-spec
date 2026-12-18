/**
 * What the extraction audits read: the guide text (gitignored, never
 * committed - PRD §16.3) and the DVO part of the registry. Read-only.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

export const ROOT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);

// Detail sections start at page 100; page headers and footers are dropped.
export function loadGuideLines() {
  const guide = JSON.parse(
    readFileSync(resolve(ROOT, "local-guide", "guide-text.json"), "utf8"),
  );
  const lines = [];
  for (const page of guide.data.pages) {
    if (page.page < 100) continue;
    for (const raw of page.text.split("\n")) {
      const text = raw.trim();
      if (!text || /^M E D U L A/.test(text) || /^SYDB\//.test(text)) continue;
      lines.push({ text, page: page.page });
    }
  }
  return lines;
}

export function loadDvos() {
  const dvosDir = resolve(ROOT, "registry", "dvos");
  return readdirSync(dvosDir, { recursive: true })
    .filter((f) => String(f).endsWith(".yml"))
    .map((f) => parse(readFileSync(resolve(dvosDir, String(f)), "utf8")));
}

// Registry ids that stand in for a guide caption under another name.
const RENAMED = {
  DoktorBilgisiDVO: ["DoktorBilgisiDVO", "ImzaliDoktorBilgisiDVO"],
  RaporCevapDVO: ["RaporCevapDVO", "ImzaliRaporCevapDVO"],
  TaniBilgisiDVO: ["TaniBilgisiDVO", "ImzaliTaniBilgisiDVO"],
  HastaYatisBilgisiDVO: ["HastaYatisBilgisiDVO", "HastaYatisBilgisiRaporDVO"],
  MalzemeBilgisiDVO: ["MalzemeBilgisiDVO", "MalzemeBilgisiRaporDVO"],
};

const pagesOf = (dvo) =>
  (dvo.sourceRefs ?? [])
    .map((ref) => ref.page)
    .filter((p) => Number.isInteger(p));

/**
 * The registry DVO a caption's table was registered as, or null. A caption
 * printed under another name ("Tablo 4.9.1.b: RaporCevapDVO" is the signed
 * report response) resolves to the candidate that cites the table, else the
 * one registered from the page the caption stands on, else the nearest.
 */
export function resolveDvo(byId, table) {
  const ids = RENAMED[table.dvo] ?? [table.dvo];
  const candidates = ids.map((id) => byId.get(id)).filter(Boolean);
  const distance = (dvo) =>
    Math.min(...pagesOf(dvo).map((page) => Math.abs(page - table.page)));
  return (
    candidates.find((dvo) =>
      JSON.stringify(dvo.sourceRefs ?? []).includes(table.table),
    ) ??
    candidates.find((dvo) => pagesOf(dvo).includes(table.page)) ??
    [...candidates].sort((a, b) => distance(a) - distance(b))[0] ??
    null
  );
}
