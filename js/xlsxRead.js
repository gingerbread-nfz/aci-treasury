// Small .xlsx reader: returns every non-empty sheet as rows of text.
const decoder = new TextDecoder();

async function unzip(buffer) {
  const view = new DataView(buffer), bytes = new Uint8Array(buffer);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('This is not a valid .xlsx file.');
  const files = new Map();
  let at = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i--) {
    const method = view.getUint16(at + 10, true), size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true), local = view.getUint32(at + 42, true);
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    files.set(name, { method, data: bytes.subarray(start, start + size) });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return async name => {
    const file = files.get(name);
    if (!file) return null;
    const text = file.method === 0 ? decoder.decode(file.data)
      : await new Response(new Blob([file.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    return new DOMParser().parseFromString(text, 'application/xml');
  };
}

const all = (node, tag) => node ? [...node.getElementsByTagNameNS('*', tag)] : [];
const textOf = node => all(node, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');

// Which cell styles are dates.
function dateStyles(styles) {
  const custom = new Map(all(styles, 'numFmt').map(f => [f.getAttribute('numFmtId'), f.getAttribute('formatCode')]));
  return all(all(styles, 'cellXfs')[0], 'xf').map(xf => {
    const id = Number(xf.getAttribute('numFmtId'));
    const code = (custom.get(String(id)) || '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, '');
    return (id >= 14 && id <= 22) || (id >= 45 && id <= 47) || /[ydhs]/i.test(code);
  });
}

const column = ref => [...ref.match(/^[A-Z]+/)[0]].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
const serialDate = (n, offset) => new Date(Math.round((n + offset - 25569) * 86400) * 1000)
  .toISOString().slice(0, 19).replace('T', ' ');

export async function readXlsx(buffer) {
  const read = await unzip(buffer);
  const book = await read('xl/workbook.xml');
  if (!book) throw new Error('This is not a valid .xlsx file.');
  const links = new Map(all(await read('xl/_rels/workbook.xml.rels'), 'Relationship')
    .map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
  const shared = all(await read('xl/sharedStrings.xml'), 'si').map(textOf);
  const isDate = dateStyles(await read('xl/styles.xml'));
  const offset = ['1', 'true'].includes(all(book, 'workbookPr')[0]?.getAttribute('date1904')) ? 1462 : 0;

  const sheets = [];
  for (const sheet of all(book, 'sheet')) {
    const id = sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const target = links.get(id) || '';
    const doc = await read(target.startsWith('/') ? target.slice(1) : 'xl/' + target);
    const rows = all(doc, 'row').map(row => {
      const cells = [];
      let next = 0;
      for (const c of all(row, 'c')) {
        const at = c.getAttribute('r') ? column(c.getAttribute('r')) : next;
        next = at + 1;
        const type = c.getAttribute('t'), raw = all(c, 'v')[0]?.textContent ?? '';
        let value = raw;
        if (type === 's') value = shared[Number(raw)] ?? '';
        else if (type === 'inlineStr') value = textOf(c);
        else if (raw !== '' && (!type || type === 'n')) {
          value = isDate[Number(c.getAttribute('s') || 0)] ? serialDate(Number(raw), offset) : String(Number(raw));
        }
        cells[at] = value;
      }
      return Array.from(cells, v => v ?? '');
    }).filter(cells => cells.some(v => v.trim()));
    if (rows.length) sheets.push({ name: sheet.getAttribute('name'), rows });
  }
  return sheets;
}
