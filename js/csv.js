// CSV reader (quoted values, commas and line breaks inside quotes).
export function readCsv(text) {
  const rows = [];
  let row = [], value = '', quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') value += c;
      else if (src[i + 1] === '"') { value += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(value); value = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(value);
      rows.push(row);
      row = []; value = '';
    } else value += c;
  }
  if (value || row.length) rows.push([...row, value]);
  return rows.filter(r => r.some(v => v.trim()));
}
