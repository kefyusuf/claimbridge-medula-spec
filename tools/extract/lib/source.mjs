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

/** The registry DVO a caption's table was registered as, or null. */
export function resolveDvo(byId, table) {
  const ids = RENAMED[table.dvo] ?? [table.dvo];
  return (
    ids
      .map((id) => byId.get(id))
      .find(
        (d) => d && JSON.stringify(d.sourceRefs ?? []).includes(table.table),
      ) ??
    ids.map((id) => byId.get(id)).find(Boolean) ??
    null
  );
}
