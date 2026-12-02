// RFC 4180 CSV parser with the cases real exports hit: BOM, CRLF or LF or CR,
// quoted commas, "" escapes, newlines inside quotes, blank trailing lines.
// From certificate-md (https://github.com/isatimur/certificate-md), MIT licence.

/** Parse CSV text into an array of rows (arrays of strings). */
export function parseCsv(input) {
  let text = String(input ?? '');
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let wasQuoted = false;
  let line = 1;
  let quoteLine = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        if (c === '\n') line++;
        field += c;
      }
      continue;
    }
    if (c === '"' && field === '' && !wasQuoted) {
      quoted = true;
      wasQuoted = true;
      quoteLine = line;
    } else if (c === ',') {
      row.push(field);
      field = '';
      wasQuoted = false;
    } else if (c === '\r' || c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      wasQuoted = false;
      if (c === '\r' && text[i + 1] === '\n') i++;
      line++;
    } else {
      field += c;
    }
  }
  if (quoted) throw new Error(`CSV: quoted field that starts on line ${quoteLine} has no closing quote`);
  if (field !== '' || wasQuoted || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  // Drop blank lines (a row with one empty, unquoted cell).
  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
}

/** Normalise a header cell: "First Name" -> "first_name". */
export function headerKey(cell) {
  return cell.trim().toLowerCase().replace(/[^\p{L}\p{N}_.-]+/gu, '_').replace(/^_+|_+$/g, '');
}

/**
 * Turn CSV text into recipient objects. The first row is the header and must
 * have a `name` column. Other columns become {{fields}}.
 */
export function csvToRecipients(text) {
  const rows = parseCsv(text);
  if (rows.length === 0) throw new Error('CSV: the file is empty. Add a header row with a "name" column, then one row per person.');
  const header = rows[0].map(headerKey);
  if (!header.includes('name')) {
    throw new Error(`CSV: the header row needs a "name" column (found: ${rows[0].join(', ')})`);
  }
  const recipients = [];
  rows.slice(1).forEach((cells, i) => {
    const rec = {};
    header.forEach((key, col) => {
      if (key) rec[key] = (cells[col] ?? '').trim();
    });
    const extra = cells.slice(header.length).filter((c) => c.trim() !== '');
    if (extra.length > 0) {
      throw new Error(`CSV: data row ${i + 1} has more cells than the header. Quote values that contain commas.`);
    }
    recipients.push(rec);
  });
  return recipients;
}
