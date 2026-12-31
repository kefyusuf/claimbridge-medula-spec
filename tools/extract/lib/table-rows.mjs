/**
 * Pure readers for the parameter tables of the MEDULA guide text (Group 66).
 * Shared by the field audit and the attribute audit: nothing here reads or
 * writes a file - the callers hand over the line stream and take back rows.
 *
 * Heuristic by design. The PDF text wraps and scrambles cells across lines,
 * so a row is only read when its first token names a registered field of the
 * table's DVO; everything else (code lists, notes, wrapped description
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
// Matching a printed name to a registry name ignores case and folds the
// Turkish letters the guide prints in some names ("Üyeler" / "uyeler").
const TURKISH = { ü: "u", ö: "o", ş: "s", ı: "i", ğ: "g", ç: "c" };
const fold = (token) => letters(token).replace(/[üöşığç]/g, (c) => TURKISH[c]);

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

// `names` holds the folded field names of the table's DVO.
const isTypeToken = (token, names = NO_NAMES) =>
  keywordOf(token) !== null ||
  DVO_NAME.test(baseOf(token)) ||
  (CUT_DVO.test(token) &&
    token.length >= MIN_CUT_LENGTH &&
    !names.has(fold(token)));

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
// a PascalCase name, or a word the registry carries as a field name in any
// case - the guide prints some names with a capital first letter ("Adet",
// Tablo 4.2.1.j, s.227; "Euroscore", Tablo 4.2.1.c). `foldedNames` holds
// field names under foldName.
export const looksLikeFieldName = (token, foldedNames) =>
  foldedNames.has(fold(token)) ||
  (/^[a-z][A-Za-z0-9_]*$/.test(token) && /[A-Z0-9_]/.test(token.slice(1))) ||
  (/^[A-Z][a-z0-9]+(?:[A-Z][A-Za-z0-9_]*)+$/.test(token) &&
    !isTypeToken(token, foldedNames));

// The key a field name is matched under: lowercased, Turkish letters folded.
export const foldName = fold;

const looksLikeName = looksLikeFieldName;

// A lowercase plain word: what a wrapped plain-language cell continues with
// ("... islemler array olarak", Tablo 4.5.7.b, s.294).
const PROSE_WORD = /^[\p{Ll}]+$/u;

/**
 * Whether a line that carries a type word reads as a parameter row after
 * it: the type cell is followed by a length, a required flag, another type
 * token or bracket, or a description - or ends the line. A run of lowercase
 * plain words right after the type is prose that mentions a type word, not
 * a row. A line without a type word is left to the other gates.
 */
export const readsAsRowAfterType = (tokens) => {
  const offset = tokens.slice(1, 9).findIndex((t) => isTypeToken(t));
  if (offset < 0) return true;
  let i = 1 + offset;
  while (
    i < tokens.length &&
    (BRACKET_PIECE.test(tokens[i]) || isTypeToken(tokens[i]))
  ) {
    i += 1;
  }
  if (i >= tokens.length) return true;
  return !tokens.slice(i).every((t) => PROSE_WORD.test(t));
};

// "Evet", "Evet *", "Evet.", "evet", "Evet(02.07.2018)" → true; "Hayır",
// "hayır" → false; a cell printing both ("Evet/Hayır") or anything else is
// not a flag - the first two are text, the last leaves the question open.
const flagOf = (token) => {
  if (token === undefined) return undefined;
  if (/^evet(?![a-zçğıöşü])/i.test(token)) return true;
  if (/^hay[ıi]r(?![a-zçğıöşü])/i.test(token)) return false;
  return undefined;
};
const OPEN_FLAG = /^evet\s*\/\s*hay[ıi]r$/i;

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

// A name followed by nothing but a short plain-language column.
const plainOnly = (cells, order) =>
  order !== "none" &&
  cells.length > 0 &&
  cells.length <= 4 &&
  cells.every((c) => /^[\p{Lu}\p{Ll}.,;:’'“”()-]+$/u.test(c));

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
  name = "",
) {
  const row = {};
  let i;
  // The type cell follows the name and the plain-language column.
  const offset = cells.slice(0, 9).findIndex((t) => isTypeToken(t, names));
  if (offset < 0) {
    i = blankTypeStart(cells, order);
    if (i < 0) {
      // Neither a type nor a flag: the guide printed the row as its name
      // and plain-language column only ("uyariMesaji Uyarı Mesajı").
      return plainOnly(cells, order)
        ? {
            type: undefined,
            family: undefined,
            length: undefined,
            required: undefined,
            flagMissing: true,
          }
        : null;
    }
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
    // The description column can open with an echo of the name ("ICD10Kodu
    // Tanı Listesi TaniBilgisiDVO[] ICD10Kodu Evet").
    if (cells[i] === name) i += 1;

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
      // "String Array" is the guide's two-word print of an array.
      const plural = bracket || arrayWord !== undefined;
      row.type = bare.slice(bare.length - k.length);
      row.family = plural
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
  // In a table with the column, a typed row that carries no flag prints the
  // flag cell blank - unless the cell prints both answers, which leaves the
  // question open.
  if (
    row.type !== undefined &&
    row.required === undefined &&
    order !== "none" &&
    !OPEN_FLAG.test(cells[i] ?? "")
  ) {
    row.flagMissing = true;
  }
  return row;
}

/**
 * Reads one parameter row ({ name, type, family, itemType?, length,
 * required }), or null for lines that are not parameter rows. `names` holds
 * the folded field names of the table's DVO.
 */
export function parseAttributeRow(
  text,
  order = "required-first",
  names = NO_NAMES,
) {
  const tokens = tokensOf(text);
  const name = tokens[0];
  if (!name || !looksLikeName(name, names)) return null;
  const cells = readAttributeCells(tokens.slice(1), order, names, name);
  return cells ? { name, ...cells } : null;
}

// A wrapped parameter name: its tail opens the next line ("...EdilenTak" /
// "ipTipi", "...EdilenBra" / "ns Kodu"), whatever the case of the tail.
const TAIL = /^[\p{Lu}\p{Ll}]{1,16}[\[\]]*$/u;
// A parameter name cell: a letter, then letters, digits, underscores - and
// the semicolon one print carries after the name ("devammi;").
const NAME_CELL = /^\p{L}[\p{L}\p{N}_[\]]*[;,.:]?$/u;
const SPACED_NAME = /^[A-Z][a-zçğıöşü]+$/;
// The tail of a type cell the PDF cut before its DVO suffix and printed
// after the wrapped name's tail ("UTSKesinlestirmeKayitMalzeme" on the row
// line, "DVO[]" on the next: Tablo 4.2.4.a, s.246): a bare DVO token.
const TYPE_TAIL = /^DVO[\[\]()]*$/;
// A cell such a tail completes: a long ASCII word with inner capitals - a
// plain-language word ("Takip Numarası") is not.
const CUT_TYPE_HEAD = /^[A-Z][A-Za-z0-9]{13,}$/;
const innerCapitals = (token) => (token.slice(1).match(/[A-Z]/g) ?? []).length;

/**
 * Completes the type cell of a row whose name was wrapped onto the next
 * line: when that line goes on with a bare DVO tail and the row line
 * carries exactly one cell the tail turns into a DVO name, the two are
 * joined. The row's tokens are returned unchanged otherwise.
 */
const completeTypeTail = (tokens, cellsFrom, leftover) => {
  if (leftover.length === 0 || !TYPE_TAIL.test(leftover[0])) return tokens;
  const heads = [];
  for (let k = cellsFrom; k < tokens.length; k++) {
    if (
      CUT_TYPE_HEAD.test(tokens[k]) &&
      innerCapitals(tokens[k]) >= 2 &&
      !tokens[k].endsWith("DVO")
    ) {
      heads.push(k);
    }
  }
  if (heads.length !== 1) return tokens;
  const at = heads[0];
  return [
    ...tokens.slice(0, at),
    `${tokens[at]}${leftover[0]}`,
    ...tokens.slice(at + 1),
  ];
};
// A cell that can only be a type ("TakipBilgisiListDVO[]").
const DVO_CELL = /^[A-Z][A-Za-z0-9]*DVO[\[\]]*$/;
const NEAR_MIN_LENGTH = 8;
const PLAIN_WORD = /^[A-Z]?[a-zçğıöşü]{1,6}$/;

// Edit distance, for a printed name that is a near miss of a registry name.
const distance = (a, b) => {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const old = row[j];
      row[j] = Math.min(
        row[j] + 1,
        row[j - 1] + 1,
        previous + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      previous = old;
    }
  }
  return row[b.length];
};

/**
 * Matches a printed parameter name to the registered fields of a table:
 * exactly; else uniquely, ignoring case and Turkish letters; else as the
// tail of a name whose head the PDF lost ("no" → "raporNo"); else as a
 * near miss of one registry name. printedAs is set when the print differs
 * in spelling or case - a lost head is a print artifact, not a difference.
 */
export function createNameMatcher(fieldNames) {
  const fields = [...fieldNames];
  const exact = new Set(fields);
  const byFold = new Map();
  for (const field of fields) {
    byFold.set(fold(field), [...(byFold.get(fold(field)) ?? []), field]);
  }
  const unique = (candidates) =>
    candidates.length === 1 ? candidates[0] : null;
  return {
    fields,
    folded: byFold,
    match(printed) {
      const bare = stripBrackets(printed);
      if (exact.has(bare)) return { name: bare, printedAs: undefined };
      const folded = unique(byFold.get(fold(bare)) ?? []);
      if (folded) return { name: folded, printedAs: bare };
      // Only a plain short word can be a lost head ("no", "Turu"); a
      // camelCase token is another column ("islemKodu"). Two names can end
      // in the same head ("no" → raporNo, raporSiraNo): the shorter is meant.
      const heads = PLAIN_WORD.test(bare)
        ? fields
            .filter(
              (f) => f.length > bare.length && fold(f).endsWith(fold(bare)),
            )
            .sort((a, b) => a.length - b.length)
        : [];
      if (
        heads.length > 0 &&
        (heads.length === 1 || heads[0].length < heads[1].length)
      ) {
        return { name: heads[0], printedAs: undefined };
      }
      return null;
    },
    // A print one or two edits away from a single registry name ("grupEgitimiSayisi"
    // / "grupEgitimSayisi"); a fragment of a longer name is a wrap, not a miss.
    near(printed) {
      const bare = stripBrackets(printed);
      if (bare.length < NEAR_MIN_LENGTH) return null;
      const near = unique(
        fields.filter(
          (f) =>
            f.length >= NEAR_MIN_LENGTH &&
            !f.startsWith(bare) &&
            distance(bare, f) <=
              (Math.min(bare.length, f.length) <= 12 ? 1 : 2),
        ),
      );
      return near ? { name: near, printedAs: bare } : null;
    },
  };
}

/**
 * Resolves the name the row line `i` prints to a registered field. Returns
 * null when the line carries no name cell; otherwise the line's tokens
 * (with a type-first or spaced name cell put in reading order), where the
 * attribute cells start, whether the name's tail was wrapped onto the next
 * line, and the match ({ name, printedAs? }).
 */
export function resolveRowName(lines, i, matcher) {
  let tokens = tokensOf(lines[i].text);
  if (!tokens[0] || !NAME_CELL.test(tokens[0])) return null;
  tokens[0] = tokens[0].replace(/[;,.:]$/, "");
  // The type cell printed before the name cell ("TakipBilgisiListDVO[]"
  // "takipBilgisiListDVO Integer N/A").
  if (DVO_CELL.test(tokens[0]) && tokens[1] && matcher.match(tokens[1])) {
    tokens = [tokens[1], tokens[0], ...tokens.slice(2)];
  }
  const first = tokens[0];
  let hit = matcher.match(first);
  let cellsFrom = 1;
  let wrapped = 0;
  // A name the guide prints with a space: "Vaka Tarihi" → vakaTarihi, the
  // registry's one documented exception to guide-verbatim names.
  if (!hit && tokens[1] && SPACED_NAME.test(first)) {
    const spaced = matcher.match(
      `${first.charAt(0).toLowerCase()}${first.slice(1)}${tokens[1]}`,
    );
    if (spaced) {
      hit = spaced;
      cellsFrom = 2;
    }
  }
  if (!hit) {
    const rest = tokensOf(lines[i + 1]?.text ?? "");
    // The tail can carry the type's brackets and the next cell's first
    // word ("gileriDVO[]Bkz.").
    const tail = (rest[0] ?? "").replace(/\].*$/, "]");
    if (TAIL.test(tail)) {
      const two = `${first}${tail}`;
      const three = rest[1] && TAIL.test(rest[1]) ? `${two}${rest[1]}` : null;
      const joined = [two, three].find((c) => c !== null && matcher.match(c));
      hit = joined ? matcher.match(joined) : null;
      if (hit) {
        wrapped = 1;
        // The tail line can go on with the rest of the type cell.
        tokens = completeTypeTail(
          tokens,
          cellsFrom,
          rest.slice(joined === three ? 2 : 1),
        );
      }
    }
    if (!hit) hit = matcher.near(first);
  }
  return hit ? { tokens, cellsFrom, wrapped, hit } : null;
}

/**
 * Reads every row of one table that names a registered field of
 * `fieldNames`. Handles what the PDF text does to a name cell - wrapped
 * onto the next line, its head lost, printed after its type cell, printed
 * twice (the registry carries the second occurrence under a name that
 * extends the first) - and, in tables that print the description before
 * the required column, takes the flag from the wrapped description line.
 * printedAs carries the print when its spelling or case differs from the
 * registry name.
 */
export function tableAttributes(table, fieldNames) {
  const order = columnOrderOf((table.header ?? []).join(" "));
  const matcher = createNameMatcher(fieldNames);
  const names = matcher.folded;
  const lines = table.rows;
  const rows = [];
  const read = new Set();
  let rewrapped = 0;
  for (let i = 0; i < lines.length; i++) {
    const page = lines[i].page;
    const line = resolveRowName(lines, i, matcher);
    if (!line) continue;
    const { tokens, cellsFrom, wrapped } = line;
    let hit = line.hit;
    if (read.has(hit.name)) {
      // Printed twice: the registry carries the second occurrence under a
      // name that extends the first ("adres" / "adresDetay").
      const second = matcher.fields.filter(
        (f) => f !== hit.name && f.startsWith(hit.name),
      );
      if (second.length !== 1 || read.has(second[0])) continue;
      hit = { name: second[0], printedAs: undefined };
    }
    const cells = readAttributeCells(
      tokens.slice(cellsFrom),
      order,
      names,
      hit.name,
    );
    if (!cells) continue;
    read.add(hit.name);
    i += wrapped;
    if (wrapped) rewrapped += 1;
    if (order === "required-last" && cells.required === undefined) {
      const next = lines[i + 1];
      if (next && parseAttributeRow(next.text, "none", names) === null) {
        const flag = flagOf(tokensOf(next.text).at(-1));
        if (flag !== undefined) {
          cells.required = flag;
          cells.flagMissing = undefined;
          i += 1;
        }
      }
    }
    rows.push({
      ...cells,
      name: hit.name,
      ...(hit.printedAs === undefined ? {} : { printedAs: hit.printedAs }),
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
 * differing attributes ({ attribute, guide, registry, explained? }): the
 * printed name when it differs from the registry name, the type, the
 * length and the required flag. A required column the registry models as
 * conditional is marked explained, not wrong. What the guide did not print
 * is not judged.
 */
export function diffAttributes(field, row) {
  const diffs = [];
  if (row.printedAs !== undefined && row.printedAs !== row.name) {
    diffs.push({ attribute: "name", guide: row.printedAs, registry: row.name });
  }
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
  if (row.flagMissing && required) {
    diffs.push({ attribute: "required", guide: "(blank)", registry: true });
  }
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

/**
 * Compares one registry field with every row the guide prints for it - a
 * DVO can stand in several tables, and the guide is not consistent between
 * them. An explicit flag (Evet, Hayır) outranks a blank cell in another
 * table; sibling tables printing both answers leave the question open
 * (explained); blank cells alone make a weak report, never a finding. For
 * the type and the length, one table that agrees with the registry is
 * enough. Returns the differing attributes, each naming its tables
 * ({ attribute, guide, registry, tables, explained?, weak? }).
 */
export function diffField(field, rows) {
  const diffs = [];
  const tablesOf = (pick) => rows.filter(pick).map((r) => r.table);
  const distinct = (values) => [
    ...new Set(values.filter((v) => v !== undefined)),
  ];

  const renamed = rows.filter(
    (r) => r.printedAs !== undefined && r.printedAs !== field.name,
  );
  if (renamed.length > 0) {
    diffs.push({
      attribute: "name",
      guide: distinct(renamed.map((r) => r.printedAs)),
      registry: field.name,
      tables: renamed.map((r) => r.table),
    });
  }

  const typed = rows.filter((r) => r.family !== undefined);
  const families = distinct(typed.map((r) => r.family));
  const rejects = (family) =>
    ACCEPTED_TYPES[family] && !ACCEPTED_TYPES[family].includes(field.type);
  if (families.length > 0 && families.every(rejects)) {
    diffs.push({
      attribute: "type",
      guide: distinct(typed.map((r) => r.type)),
      registry: field.type,
      tables: tablesOf((r) => r.family !== undefined),
    });
  }

  const lengths = rows.filter(
    (r) => r.family === "string" && r.length !== undefined,
  );
  const registryLength = field.length ?? null;
  const agrees = (r) =>
    r.length === null ? registryLength === null : registryLength === r.length;
  if (lengths.length > 0 && !lengths.some(agrees)) {
    const printed = distinct(
      lengths.map((r) => (r.length === null ? "N/A" : r.length)),
    );
    diffs.push({
      attribute: "length",
      guide: printed,
      registry: registryLength,
      tables: lengths.map((r) => r.table),
      ...(printed.length > 1 ? { explained: true } : {}),
    });
  }

  const evet = tablesOf((r) => r.required === true);
  const hayir = tablesOf((r) => r.required === false);
  const blank = tablesOf((r) => r.required === undefined && r.flagMissing);
  const required = field.required === true;
  if (evet.length > 0 && hayir.length > 0) {
    diffs.push({
      attribute: "required",
      guide: "Evet/Hayır",
      registry: required,
      tables: [...evet, ...hayir],
      explained: true,
    });
  } else if (evet.length > 0 && !required) {
    diffs.push({
      attribute: "required",
      guide: true,
      registry: false,
      tables: evet,
      ...((field.conditionalRequired?.length ?? 0) > 0
        ? { explained: true }
        : {}),
    });
  } else if (hayir.length > 0 && required) {
    diffs.push({
      attribute: "required",
      guide: false,
      registry: true,
      tables: hayir,
    });
  } else if (
    evet.length === 0 &&
    hayir.length === 0 &&
    blank.length > 0 &&
    required
  ) {
    diffs.push({
      attribute: "required",
      guide: "(blank)",
      registry: true,
      tables: blank,
      weak: true,
    });
  }
  return diffs;
}
