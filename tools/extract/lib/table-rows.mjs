/**
 * Pure readers for the parameter tables of the MEDULA guide text (Group 66).
 * Shared by the field audit and the attribute audit: nothing here reads or
 * writes a file - the callers hand over the line stream and take back rows.
 *
 * Heuristic by design. The PDF text wraps and scrambles cells across lines,
 * so a row is only read when its first token is a registered field name of
 * the table's DVO; everything else (code lists, notes, wrapped description
 * cells) is skipped. Every hit of an audit built on this is a candidate for
 * review against the cited page, not a finding.
 */

// A caption closes a table's title line: "Tablo – 4.1.1.a: ProvizyonGirisDVO".
export const CAPTION =
  /Tablo\s*[–-]+\s*([0-9]+(?:\.[0-9a-z]+)+)\s*[:：]?\s*([A-Za-z][A-Za-z0-9 ]*DVO)\s*$/;
// A section heading ("4.2.1.15 ...") or the method header row ends the table
// before it. A description line that starts with a date ("01.10.2014 ve
// sonrası kodsuz malzeme") does not: a date carries a four-digit part.
export const SECTION = /^\d{1,2}(?:\.\d{1,3})+\s+\S/;

// Lowercasing a Turkish dotted İ is lossy, so keyword matches run on a
// normalized token.
const normalize = (token) =>
  token
    .normalize("NFC")
    .replace(/İ/g, "I")
    .replace(/\u0307/g, "");
const letters = (token) => normalize(token).toLowerCase();

// The guide's type words, with its own slips ("Strign", "İntager").
const KEYWORDS = [
  "string",
  "strign",
  "integer",
  "intager",
  "int",
  "double",
  "decimal",
  "float",
  "boolean",
  "byte",
  "long",
  "date",
  "array",
];
const SCALAR = new RegExp(`^(?:${KEYWORDS.join("|")})(\\[\\])?$`, "i");
const DVO_NAME = /^[A-Z][A-Za-z0-9]*DVO$/;
// A composite type the PDF cut before its DVO suffix ("TakipFormuDoktorBilgisi"
// / "DVO[ ]"): at least three capitals, and long enough not to be a
// plain-language word ("TcKimlikNo").
const CUT_DVO = /^[A-Z][a-z0-9]+(?:[A-Z][A-Za-z0-9]*){2,}[A-Za-z0-9]*$/;
const MIN_CUT_LENGTH = 14;
const BRACKET_PIECE = /^[\[\]()]+$/;
const stripBrackets = (token) => token.replace(/[\[\]()]+$/, "");
const tokensOf = (text) => text.split(/\s+/).filter(Boolean);
const baseOf = (token) => normalize(stripBrackets(token));
const NO_NAMES = new Set();

// The type keyword a token carries - alone ("String"), bracketed ("byte[]")
// or run into the end of the plain-language cell ("taString") - else null.
const keywordOf = (token) => {
  const t = letters(stripBrackets(token));
  if (SCALAR.test(t)) return t.replace(/\[\]$/, "");
  return (
    KEYWORDS.find(
      (k) => t.endsWith(k) && /^[a-zçğıöşü]+$/.test(t.slice(0, -k.length)),
    ) ?? null
  );
};

// `names` holds lowercased field names of the table's DVO.
const isTypeToken = (token, names = NO_NAMES) =>
  keywordOf(token) !== null ||
  DVO_NAME.test(baseOf(token)) ||
  (CUT_DVO.test(token) &&
    token.length >= MIN_CUT_LENGTH &&
    !names.has(letters(token)));

const FAMILY = {
  string: "string",
  strign: "string",
  date: "string",
  integer: "integer",
  intager: "integer",
  int: "integer",
  long: "integer",
  double: "decimal",
  decimal: "decimal",
  float: "decimal",
  boolean: "boolean",
  byte: "binary",
};

// camelCase with a capital, a digit or an underscore after the first letter,
// a PascalCase name, or a registered name the guide prints in plain
// lowercase ("tarih").
const looksLikeName = (token, names) =>
  names.has(letters(token)) ||
  (/^[a-z][A-Za-z0-9_]*$/.test(token) && /[A-Z0-9_]/.test(token.slice(1))) ||
  (/^[A-Z][a-z0-9]+(?:[A-Z][A-Za-z0-9_]*)+$/.test(token) &&
    !isTypeToken(token, names));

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
  const words = tokensOf(headerText).map((w) => letters(w));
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
    } else if (
      inHeader &&
      tokens.length <= 4 &&
      !tokens.some((t) => isTypeToken(t))
    ) {
      current.header.push(line.text);
    } else {
      inHeader = false;
      current.rows.push(line);
    }
  }
  return tables;
}

// A row whose type cell the guide left empty (the e-signature result
// tables): the flag column still stands after the plain-language column, the
// length column right before it. Returns where those cells start, or -1.
const blankTypeStart = (cells, order) => {
  if (order === "none") return -1;
  for (let j = 0; j < 4 && j < cells.length; j++) {
    if (flagOf(cells[j]) === undefined) continue;
    return j > 0 && /^N\/?A$|^\d+$/i.test(cells[j - 1]) ? j - 1 : j;
  }
  return -1;
};

/**
 * Reads the cells of one parameter row after its name: type, family,
 * itemType?, length (number | null for an explicit N/A | undefined when the
 * guide prints none) and the required flag (undefined when the table has no
 * such column or the row is not readable). Returns null when the line is not
 * a parameter row.
 */
export function readAttributeCells(
  cells,
  order = "required-first",
  names = NO_NAMES,
) {
  const row = {};
  let i;
  // The type cell follows the name and the plain-language column.
  const offset = cells.slice(0, 9).findIndex((t) => isTypeToken(t, names));
  if (offset < 0) {
    i = blankTypeStart(cells, order);
    if (i < 0) return null;
    row.type = undefined;
    row.family = undefined;
  } else {
    // The PDF splits a type across tokens: "DisBilgisiDVO[ ]", "byte []",
    // "String [] array". Read the whole run before the length cell.
    const run = [];
    for (let k = offset; k < cells.length; k++) {
      if (!BRACKET_PIECE.test(cells[k]) && !isTypeToken(cells[k], names)) {
        break;
      }
      run.push(cells[k]);
    }
    i = offset + run.length;

    const dvoToken = run.find((t) => DVO_NAME.test(baseOf(t)));
    const arrayWord = run.find((t) => /^array$/i.test(keywordOf(t) ?? ""));
    const scalarToken = run.find((t) => {
      const k = keywordOf(t);
      return k !== null && k !== "array";
    });
    // "TakipFormuDoktorBilgisi" / "DVO[ ]": no complete DVO token survived.
    const cutToken = run.find(
      (t) => !DVO_NAME.test(baseOf(t)) && isTypeToken(t, names),
    );
    const bracket = run.some((t) => t.includes("["));
    if (dvoToken) {
      row.type = arrayWord ? "array" : stripBrackets(dvoToken);
      row.family = arrayWord || bracket ? "array" : "object";
      if (arrayWord) row.itemType = stripBrackets(dvoToken);
    } else if (scalarToken) {
      const k = keywordOf(scalarToken);
      const bare = stripBrackets(scalarToken);
      row.type = bare.slice(bare.length - k.length);
      row.family = bracket
        ? FAMILY[k] === "string"
          ? "string[]"
          : FAMILY[k] === "integer"
            ? "integer[]"
            : FAMILY[k]
        : FAMILY[k];
    } else {
      row.type = cutToken ?? "array";
      row.family = bracket || !cutToken ? "array" : "object";
    }
  }

  // The length cell: N/A (printed as "no length"), or a number. A number is
  // a length for every String column; after another type it is one only
  // when the required flag follows - otherwise it is description text
  // ("1 ise zorunlu").
  row.length = undefined;
  const cell = cells[i];
  const isLengthCell =
    cell !== undefined &&
    (/^N\/?A$/i.test(cell) ||
      (/^\d+$/.test(cell) &&
        (row.family === "string" ||
          (order !== "none" && flagOf(cells[i + 1]) !== undefined))));
  if (isLengthCell) {
    row.length = /^\d+$/.test(cell) ? Number(cell) : null;
    i += 1;
  }

  // The required flag, when the table has the column: right after the
  // length, or - where the guide prints the description first - as the
  // row's last word.
  row.required = undefined;
  if (order === "required-first" || order === "required-only") {
    row.required = flagOf(cells[i]);
  } else if (order === "required-last") {
    row.required = flagOf(cells[i]) ?? flagOf(cells.at(-1));
  }
  return row;
}

/**
 * Reads one parameter row ({ name, type, family, itemType?, length,
 * required }), or null for lines that are not parameter rows. `names` holds
 * the field names of the table's DVO, lowercased.
 */
export function parseAttributeRow(
  text,
  order = "required-first",
  names = NO_NAMES,
) {
  const tokens = tokensOf(text);
  const name = tokens[0];
  if (!name || !looksLikeName(name, names)) return null;
  const cells = readAttributeCells(tokens.slice(1), order, names);
  return cells ? { name, ...cells } : null;
}

// A wrapped parameter name: its tail opens the next line ("...EdilenTak" /
// "ipTipi", "...EdilenBra" / "ns Kodu"), whatever the case of the tail.
const TAIL = /^[\p{Lu}\p{Ll}]{1,16}$/u;

/**
 * Reads every row of one table that names a registered field of
 * `fieldNames`, rejoins a parameter name the PDF wrapped onto the next
 * line (printedAs carries the rejoined print when its case differs from
 * the registry name), and - in tables that print the description before
 * the required column - takes the flag from the wrapped description line.
 */
export function tableAttributes(table, fieldNames) {
  const order = columnOrderOf((table.header ?? []).join(" "));
  const registryName = new Map([...fieldNames].map((f) => [letters(f), f]));
  const lines = table.rows;
  const rows = [];
  let rewrapped = 0;
  for (let i = 0; i < lines.length; i++) {
    const page = lines[i].page;
    const tokens = tokensOf(lines[i].text);
    const first = tokens[0];
    if (!first || !/^[A-Za-z][A-Za-z0-9_]*$/.test(first)) continue;
    let printed = registryName.has(letters(first)) ? first : null;
    let wrapped = 0;
    if (!printed) {
      const rest = tokensOf(lines[i + 1]?.text ?? "");
      const tail = rest[0] ?? "";
      if (TAIL.test(tail)) {
        const two = `${first}${tail}`;
        const three = rest[1] && TAIL.test(rest[1]) ? `${two}${rest[1]}` : null;
        printed =
          [two, three].find(
            (c) => c !== null && registryName.has(letters(c)),
          ) ?? null;
        if (printed) wrapped = 1;
      }
    }
    if (!printed) continue;
    const cells = readAttributeCells(tokens.slice(1), order, registryName);
    if (!cells) continue;
    i += wrapped;
    if (wrapped) rewrapped += 1;
    if (order === "required-last" && cells.required === undefined) {
      const next = lines[i + 1];
      if (next && parseAttributeRow(next.text, "none", registryName) === null) {
        const flag = flagOf(tokensOf(next.text).at(-1));
        if (flag !== undefined) {
          cells.required = flag;
          i += 1;
        }
      }
    }
    const name = registryName.get(letters(printed));
    rows.push({
      ...cells,
      name,
      ...(printed === name ? {} : { printedAs: printed }),
      page,
    });
  }
  return { order, rewrapped, rows };
}

// Registry types that carry what the guide prints for a type family. A
// bare DVO print ("takipler TakipDVO") leaves the cardinality open, and a
// binary column is model-dependent: neither is judged.
const ACCEPTED_TYPES = {
  string: ["string", "date", "enum"],
  "string[]": ["array"],
  integer: ["integer", "enum"],
  "integer[]": ["array"],
  decimal: ["decimal"],
  boolean: ["boolean"],
  binary: null,
  object: ["object", "array"],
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
