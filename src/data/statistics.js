import POP_DB from './population.json';
import INC_DB from './income.json';

export { POP_DB };

/* Ģeopolitiskā riska orientējošs iedalījums pēc teritorijas (attālums līdz Latvijas Austrumu robežai): 3 – pierobeža, 2 – vidēji tālu, 1 – tālu */
const GEO_HIGH = [
  'Augšdaugavas novads',
  'Krāslavas novads',
  'Ludzas novads',
  'Balvu novads',
  'Alūksnes novads',
  'Daugavpils',
];
const GEO_MID = [
  'Rēzekne',
  'Rēzeknes novads',
  'Preiļu novads',
  'Līvānu novads',
  'Varakļānu novads',
  'Gulbenes novads',
  'Madonas novads',
  'Jēkabpils',
  'Jēkabpils novads',
  'Valkas novads',
  'Smiltenes novads',
];
export function geoRiskFor(label) {
  const i = POP_LABELS.indexOf(label);
  if (i < 0) return null;
  const r = POP_DB.rows[i];
  if (r[1] === 'lv') return null;
  const name = r[1] === 'town' ? r[2] : r[0];
  return GEO_HIGH.includes(name) ? 3 : GEO_MID.includes(name) ? 2 : 1;
}

export const POP_LABELS = POP_DB.rows.map((r) =>
  r[1] === 'town' ? `${r[0]} (${r[2]})` : r[1] === 'lv' ? 'Latvija kopā' : r[0],
);
export function popValue(label, year) {
  const i = POP_LABELS.indexOf(label),
    y = POP_DB.years.indexOf(year);
  return i < 0 || y < 0 ? null : POP_DB.rows[i][3][y];
}

export function incValue(label, year) {
  const i = POP_LABELS.indexOf(label);
  if (i < 0) return null;
  const r = POP_DB.rows[i];
  let name = r[1] === 'lv' ? 'Latvija' : r[1] === 'town' ? r[2] : r[0];
  let key = Object.keys(INC_DB.med).find((n) => n === name || n.indexOf(name + ' (') === 0);
  if (!key) return null;
  const yy = Math.min(2024, Math.max(2022, year)),
    j = INC_DB.years.indexOf(yy);
  return { value: Math.round(INC_DB.med[key][j] * INC_DB.k[yy]), year: yy, src: key };
}
