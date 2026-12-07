import { describe } from 'vitest';
import { YEARS, dataForYearIndex } from '../src/data/history.js';
import { boundsFrom, referenceBounds, computeIndex, computeIndicators, normalize } from '../src/calc/index.js';
import { check, allOn, eqW, exampleBounds } from './fixtures.js';
import { REF, BOUNDS_REF } from './reference.js';

describe('Vēsturiskais noturības indekss 2014.–2024.', () => {
  YEARS.forEach((y, i) =>
    check(
      `Noturības indekss ${y}`,
      REF.history[i],
      computeIndex(computeIndicators(dataForYearIndex(i)), allOn, eqW, exampleBounds).total,
    ),
  );
});

describe('Normalizācija starp ievadītajiem gadiem', () => {
  const raw = [0, 5, 10].map((i) => computeIndicators(dataForYearIndex(i)));
  const own = boundsFrom(raw);
  const res = raw.map((r) => computeIndex(r, allOn, eqW, own));
  check('E1: labākais no ievadītajiem gadiem = 1', 1, Math.max(...res.map((r) => r.norm.E1)));
  check('E1: sliktākais no ievadītajiem gadiem = 0', 0, Math.min(...res.map((r) => r.norm.E1)));
  const same = boundsFrom([raw[0], raw[0]]);
  check('Vienādi gadi → indekss 0,5', 0.5, computeIndex(raw[0], allOn, eqW, same).total);
  check('normalize(E2, ļoti liela) = 0', 0, normalize('E2', 1e9, own));
});

describe('Normalizācijas robežas no vēsturiskajiem datiem', () => {
  Object.entries(BOUNDS_REF).forEach(([key, [min, max]]) => {
    check(`${key}: mazākā vērtība`, min, exampleBounds[key].min, 1e-6);
    check(`${key}: lielākā vērtība`, max, exampleBounds[key].max, 1e-6);
  });
});

describe('Viena gada indekss pret atsauces skalu', () => {
  const raw = computeIndicators(dataForYearIndex(10));
  const ref = referenceBounds();
  const one = computeIndex(raw, allOn, eqW, ref);
  check('Indekss ir robežās 0–1', true, one.total > 0 && one.total < 1);
  check('T1: zudumi pret skalu 5–30 %', 1 - (raw.T1 - 5) / 25, one.norm.T1);
  Object.keys(BOUNDS_REF).forEach((k) => check(`${k}: skala ir definēta`, true, ref[k].max > ref[k].min));
});
