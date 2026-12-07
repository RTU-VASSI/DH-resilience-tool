// Ievaddatu saglabāšana un ielāde CSV failā.
// Formāts: atdalītājs „;”, decimālkomats (atveras Excel ar Latvijas iestatījumiem), UTF-8 ar BOM.
//   1. rinda: CSA noturības rīka ievaddati;<modulis>;<versija>
//   2. rinda: sadaļa;lauks;vērtība;apraksts
//   tālāk pa vienai vērtībai rindā. Aile „apraksts” ir tikai lasītājam, ielādējot to neņem vērā.
export const FILE_TITLE = 'CSA noturības rīka ievaddati';
const HEADER = ['sadaļa', 'lauks', 'vērtība', 'apraksts'];

function cell(v) {
  if (v === null || v === undefined || (typeof v === 'number' && !isFinite(v))) return '';
  let s = typeof v === 'number' ? String(v).replace('.', ',') : String(v);
  if (/[;"\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}

// rows: [{ section, key, value, note }]
export function toInputCsv(module, version, rows) {
  const lines = [[FILE_TITLE, module, version], HEADER].concat(rows.map((r) => [r.section, r.key, r.value, r.note]));
  return '\uFEFF' + lines.map((l) => l.map(cell).join(';')).join('\r\n') + '\r\n';
}

function detectDelimiter(firstLine) {
  if (firstLine.includes(';')) return ';';
  if (firstLine.includes('\t')) return '\t';
  return ',';
}

// Sadala tekstu rindās un šūnās, ievērojot pēdiņas.
export function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(text.split(/\r?\n/, 1)[0]);
  const rows = [];
  let row = [],
    value = '',
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        value += '"';
        i++;
      } else if (c === '"') quoted = false;
      else value += c;
    } else if (c === '"' && value === '') quoted = true;
    else if (c === delimiter) {
      row.push(value);
      value = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(value);
      rows.push(row);
      row = [];
      value = '';
    } else value += c;
  }
  if (value !== '' || row.length) {
    row.push(value);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim() !== ''));
}

// Atgriež { module, version, rows: [{ section, key, value }] }; nederīgam failam met kļūdu ar paskaidrojumu.
export function parseInputCsv(text) {
  const lines = parseCsv(text);
  if (!lines.length || lines[0][0].trim() !== FILE_TITLE) {
    throw new Error(
      'Šis nav rīka ievaddatu fails. Izmantojiet failu, kas saglabāts ar pogu „Saglabāt ievaddatus CSV”.',
    );
  }
  const module = (lines[0][1] || '').trim();
  const version = (lines[0][2] || '').trim();
  const body = lines.slice(1).filter((l) => l[0].trim() !== HEADER[0]);
  const rows = body.map((l) => ({
    section: (l[0] || '').trim(),
    key: (l[1] || '').trim(),
    value: (l[2] || '').trim(),
  }));
  return { module, version, rows };
}

// Skaitlis no CSV šūnas: pieņem gan decimālkomatu, gan punktu, kā arī atstarpes tūkstošos. Tukšs vai nederīgs → NaN.
export function toNumber(s) {
  const t = String(s ?? '')
    .replace(/[\s\u00A0\u202F]/g, '')
    .replace(',', '.');
  return t === '' || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? NaN : parseFloat(t);
}

// Sagrupē rindas pa sadaļām, saglabājot secību: [{ section, values: { key: value } }]
export function bySection(rows) {
  const out = [];
  rows.forEach((r) => {
    let s = out.find((x) => x.section === r.section);
    if (!s) out.push((s = { section: r.section, values: {} }));
    s.values[r.key] = r.value;
  });
  return out;
}

// Baitu atkodēšana: UTF-8, bet Excel Latvijas Windows vidē mēdz saglabāt Windows-1257.
export function decodeCsvBytes(buffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('windows-1257').decode(buffer);
  }
}
