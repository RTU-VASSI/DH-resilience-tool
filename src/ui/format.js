// Skaitļu attēlošana rezultātos (latviešu pieraksts: decimālkomats, tūkstošu atstarpe).
export function fmt(x) {
  if (!isFinite(x)) return '–';
  return Math.abs(x) >= 100 ? x.toFixed(1) : x.toFixed(3);
}
export function fmt3(x) {
  return x === null || x === undefined ? '–' : x.toFixed(3);
}
export function num(x, digits = 0) {
  return x.toLocaleString('lv-LV', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
export function numMax(x, digits = 0) {
  return x.toLocaleString('lv-LV', { maximumFractionDigits: digits });
}
