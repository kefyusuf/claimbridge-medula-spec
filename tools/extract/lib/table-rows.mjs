/**
 * Pure readers for the parameter tables of the MEDULA guide text (Group 66).
 * Shared by the field audit and the attribute audit: nothing here reads or
 * writes a file - the callers hand over the line stream and take back rows.
 *
 * Heuristic by design. The PDF text wraps cells across lines, so a row is
 * only read when its first token is a registered field name of the table's
 * DVO; everything else (code lists, notes, wrapped description cells) is
 * skipped. Every hit of an audit built on this is a candidate for review
 * against the cited page, not a finding.
 */

// A caption closes a table's title line: "Tablo – 4.1.1.a: ProvizyonGirisDVO".
export const CAPTION =
  /Tablo\s*[–-]+\s*([0-9]+(?:\.[0-9a-z]+)+)\s*[:：]?\s*([A-Za-z][A-Za-z0-9 ]*DVO)\s*$/;
// A section heading or the method header row ends the table before it.
export const SECTION = /^\d+(?:\.\d+)+\s+\S/;

// Lowercasing a Turkish dotted İ is lossy, so keyword matches run on a
// normalized token.
const normalize = (token) =>
  token
    .normalize("NFC")
    .replace(/İ/g, "I")
    .replace(/\u0307/g, "");

const SCALAR =
  /^(string|integer|intager|int|double|decimal|float|boolean|byte|long|array)(\[\])?$/i;
const DVO_NAME = /^[A-Z][A-Za-z0-9]*DVO$/;
const BRACKET_PIECE = /^[\[\]()]+$/;
const stripBrackets = (token) => token.replace(/[\[\]()]+$/, "");
const tokensOf = (text) => text.split(/\s+/).filter(Boolean);
const baseOf = (token) => normalize(stripBrackets(token));

const isTypeToken = (token) =>
  SCALAR.test(normalize(token)) || DVO_NAME.test(baseOf(token));

// camelCase with a capital or a digit after the first letter, a PascalCase
// name, or a registered name the guide prints in plain lowercase ("tarih").
const looksLikeName = (token, names) =>
  names.has(token) ||
  (/^[a-z][A-Za-z0-9]*$/.test(token) && /[A-Z0-9]/.test(token.slice(1))) ||
  (/^[A-Z][a-z0-9]+(?:[A-Z][A-Za-z0-9]*)+$/.test(token) && !isTypeToken(token));

// "Evet", "Evet *", "Evet." → true; "Hayır" → false; anything else is text.
const flagOf = (token) => {
  if (token === undefined) return undefined;
  if (/^Evet\*?\.?$/.test(token)) return true;
  if (/^Hay[ıi]r\*?\.?$/.test(token)) return false;
  return undefined;
};

/**
 * Column order of a table header: where the required column stands relative
 * to the description column (the guide prints both orders, plus tables that
 * have only one of the two).
 */
export function columnOrderOf(headerText) {
  const words = tokensOf(headerText).map((w) => normalize(w).toLowerCase());
  const required = words.findIndex((w) => /^gere/.test(w));
  if (required < 0) return "none";
  const description = words.findIndex((w) => /^açıklama/.test(w));
  if (description < 0) return "required-only";
  return required < description ? "required-first" : "required-last";
}

/**
 * Splits a flat line stream ({ text, page }) into caption-titled tables.
 * Header lines are kept apart from the rows: a "Parametre ..." line and the
 * short, type-less lines that continue it ("Uzunl" / "uk mi?").
 */
export function segmentTables(lines) {
  const tables = [];
  let current = null;
  let inHeader = false;
  for (const line of lines) {
    const caption = CAPTION.test(line.text) ? line.text.match(CAPTION) : null;
    if (caption) {
      current = {
        table: caption[1],
        dvo: caption[2].replace(/\s+/g, ""),
        page: line.page,
        header: [],
        rows: [],
      };
      tables.push(current);
      inHeader = true;
      continue;
    }
    if (!current) continue;
    if (SECTION.test(line.text) || /^Metot Adı/.test(line.text)) {
      current = null;
      continue;
    }
    const tokens = tokensOf(line.text);
    if (/^Parametre\b/.test(line.text)) {
      current.header.push(line.text);
    } else if (inHeader && tokens.length <= 4 && !tokens.some(isTypeToken)) {
      current.header.push(line.text);
    } else {
      inHeader = false;
      current.rows.push(line);
    }
  }
  return tables;
}

/**
 * Reads one parameter row: name, type, length (number | null for an explicit
 * N/A | undefined when the guide prints none) and the required flag
 * (undefined when the table has no such column or the row is not readable).
 * Returns null for lines that are not parameter rows.
 */
export function parseAttributeRow(
  text,
  order = "required-first",
  names = new Set(),
) {
  const tokens = tokensOf(text);
  const name = tokens[0];
  if (!name || !looksLikeName(name, names)) return null;
  // The type cell follows the name and the plain-language column.
  const offset = tokens.slice(1, 10).findIndex(isTypeToken);
  if (offset < 0) return null;

  // The PDF splits a type across tokens: "DisBilgisiDVO[ ]", "byte []",
  // "String [] array". Read the whole run before the length cell.
  const run = [];
  for (let i = 1 + offset; i < tokens.length; i++) {
    const token = tokens[i];
    const continues =
      BRACKET_PIECE.test(token) ||
      /^array$/i.test(baseOf(token)) ||
      DVO_NAME.test(baseOf(token)) ||
      SCALAR.test(baseOf(token));
    if (!continues) break;
    run.push(token);
  }
  let i = 1 + offset + run.length;

  const dvoToken = run.find((t) => DVO_NAME.test(baseOf(t)));
  const scalarToken = run.find((t) => SCALAR.test(baseOf(t)));
  const keyword = run.some((t) => /^array$/i.test(baseOf(t)));
  const bracket = run.some((t) => t.includes("["));
  const row = { name };
  if (dvoToken) {
    row.type = keyword ? "array" : stripBrackets(dvoToken);
    row.family = keyword || bracket ? "array" : "object";
    if (keyword) row.itemType = stripBrackets(dvoToken);
  } else if (scalarToken) {
    row.type = stripBrackets(scalarToken);
    row.family = {
      string: bracket ? "string[]" : "string",
      integer: bracket ? "integer[]" : "integer",
      int: bracket ? "integer[]" : "integer",
      intager: bracket ? "integer[]" : "integer",
      long: bracket ? "integer[]" : "integer",
      double: "decimal",
      decimal: "decimal",
      float: "decimal",
      boolean: "boolean",
      byte: "binary",
    }[baseOf(scalarToken).toLowerCase()];
  } else {
    row.type = "array";
    row.family = "array";
  }

  // The length cell: N/A (printed as "no length"), or a number. A number is
  // a length for every String column; after another type it is one only
  // when the required flag follows - otherwise it is description text
  // ("1 ise zorunlu").
  row.length = undefined;
  const cell = tokens[i];
  const isLengthCell =
    cell !== undefined &&
    (/^N\/?A$/i.test(cell) ||
      (/^\d+$/.test(cell) &&
        (row.family === "string" ||
          (order !== "none" && flagOf(tokens[i + 1]) !== undefined))));
  if (isLengthCell) {
    row.length = /^\d+$/.test(cell) ? Number(cell) : null;
    i += 1;
  }

  // The required flag, when the table has the column: right after the
  // length, or - where the guide prints the description first - as the
  // row's last word.
  row.required = undefined;
  if (order === "required-first" || order === "required-only") {
    row.required = flagOf(tokens[i]);
  } else if (order === "required-last") {
    row.required = flagOf(tokens[i]) ?? flagOf(tokens.at(-1));
  }
  return row;
}

/**
 * Reads every row of one table that names a registered field, rejoins a
 * parameter name the PDF wrapped onto the next line, and - in tables that
 * print the description before the required column - takes the flag from
 * the wrapped description line.
 */
export function tableAttributes(table, names) {
  const order = columnOrderOf((table.header ?? []).join(" "));
  const lines = table.rows;
  const rows = [];
  let rewrapped = 0;
  for (let i = 0; i < lines.length; i++) {
    const page = lines[i].page;
    const tokens = tokensOf(lines[i].text);
    const first = tokens[0];
    if (!first || !/^[A-Za-z][A-Za-z0-9]*$/.test(first)) continue;
    let name = null;
    let wrapped = 0;
    if (names.has(first)) {
      name = first;
    } else {
      const rest = tokensOf(lines[i + 1]?.text ?? "");
      const tail = rest[0] ?? "";
      if (/^[a-z]{1,6}$/.test(tail)) {
        // "...EdilenBra" / "ns Kodu" wraps once more before a capital.
        if (rest[1] && names.has(`${first}${tail}${rest[1]}`)) {
          name = `${first}${tail}${rest[1]}`;
          wrapped = 1;
        } else if (names.has(`${first}${tail}`)) {
          name = `${first}${tail}`;
          wrapped = 1;
        }
      }
    }
    if (!name) continue;
    const parsed = parseAttributeRow(lines[i].text, order, names);
    if (!parsed) continue;
    i += wrapped;
    if (wrapped) rewrapped += 1;
    if (order === "required-last" && parsed.required === undefined) {
      const next = lines[i + 1];
      if (next && parseAttributeRow(next.text, "none", names) === null) {
        const flag = flagOf(tokensOf(next.text).at(-1));
        if (flag !== undefined) {
          parsed.required = flag;
          i += 1;
        }
      }
    }
    rows.push({ ...parsed, name, page });
  }
  return { order, rewrapped, rows };
}

// Registry types that carry what the guide prints for a type family. A
// null entry is model-dependent (binary columns) and never judged.
const ACCEPTED_TYPES = {
  string: ["string", "date", "enum"],
  "string[]": ["array"],
  integer: ["integer", "enum"],
  "integer[]": ["array"],
  decimal: ["decimal"],
  boolean: ["boolean"],
  binary: null,
  object: ["object"],
  array: ["array"],
};
const TEXT_TYPES = ["string", "date", "enum"];

/**
 * Compares one registry field with the row read for it. Returns the
 * differing attributes ({ attribute, guide, registry, explained? }); a
 * required column the registry models as conditional is marked explained,
 * not wrong. What the guide did not print is not judged.
 */
export function diffAttributes(field, row) {
  const diffs = [];
  const accepted = ACCEPTED_TYPES[row.family];
  if (accepted && !accepted.includes(field.type)) {
    diffs.push({ attribute: "type", guide: row.type, registry: field.type });
  }
  if (
    row.family === "string" &&
    row.length !== undefined &&
    TEXT_TYPES.includes(field.type)
  ) {
    if (
      row.length === null ? field.length != null : field.length !== row.length
    ) {
      diffs.push({
        attribute: "length",
        guide: row.length === null ? "N/A" : row.length,
        registry: field.length ?? null,
      });
    }
  }
  const required = field.required === true;
  if (row.required !== undefined && row.required !== required) {
    const diff = {
      attribute: "required",
      guide: row.required,
      registry: required,
    };
    if (row.required === true && (field.conditionalRequired?.length ?? 0) > 0) {
      diff.explained = true;
    }
    diffs.push(diff);
  }
  return diffs;
}
