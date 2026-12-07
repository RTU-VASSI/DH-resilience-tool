import { describe } from 'vitest';
import { DMG_EXAMPLE } from '../src/data/examples.js';
import { dmgCompute, dmgBand, dmgDefaultWeights, DMG_INDICATORS } from '../src/calc/damage.js';
import { check, dmgExampleBoilers, params, sysY } from './fixtures.js';
import { REF } from './reference.js';

describe('Katla bojājums: kontrolvērtības', () => {
  ['winter', 'year'].forEach((period) => {
    const res = dmgCompute(Object.assign({}, DMG_EXAMPLE.sys, { period }), dmgExampleBoilers(false), params);
    check(`${period}: scenāriju skaits`, 3, res.scenarios.length);
    res.scenarios.forEach((s, i) => {
      check(`${period}, ${s.label}: funkcionalitātes zudumi`, REF.damage[period].E[i], s.E);
      check(`${period}, ${s.label}: ekonomiskie zaudējumi IC, EUR`, REF.damage[period].IC[i], s.IC, 1e-6);
      check(`${period}, ${s.label}: relatīvā noturība R`, REF.damage[period].R[i], s.R);
    });
  });
});

describe('Katla bojājums: aprēķina īpašības', () => {
  const full = dmgCompute(sysY, dmgExampleBoilers(false), params).scenarios[0];
  const one = dmgCompute(sysY, dmgExampleBoilers(true), params).scenarios;
  check('Izvēlēts tikai 1. katls: viens scenārijs', 1, one.length);
  check('Izvēlēts tikai 1. katls: R nemainās', full.R, one[0].R);
  const bi = dmgExampleBoilers(false);
  bi[0].inform = 1;
  bi[0].affected = 15;
  const r1 = dmgCompute(sysY, bi, params).scenarios[0];
  check('6. rādītājs: informēšana = jā → 1', 1, r1.T[5]);
  check('10. rādītājs: 15 no 30 patērētājiem saglabājas → 0,5', 0.5, r1.T[9]);
  const pw = Object.assign({}, params, {
    w: {
      year: DMG_INDICATORS.map((i) => (i.n === 7 ? 1 : 0)),
      season: dmgDefaultWeights(true),
    },
  });
  const r2 = dmgCompute(sysY, dmgExampleBoilers(false), pw).scenarios[0];
  check('Svari: tikai 7. rādītājs → F = 7. rādītāja vērtība', r2.T[6], r2.F);
  const pw2 = Object.assign({}, params, {
    w: { year: DMG_INDICATORS.map(() => 5), season: dmgDefaultWeights(true) },
  });
  check(
    'Svari tiek normalizēti (visi 5 = vienādi svari)',
    full.F,
    dmgCompute(sysY, dmgExampleBoilers(false), pw2).scenarios[0].F,
  );
  const alt = dmgCompute(Object.assign({}, sysY, { totalCap: sysY.totalCap + 1 }), dmgExampleBoilers(false), params)
    .scenarios[0];
  check('Kopējā jauda +1 MW → pieejamā jauda +1 MW', full.avail + 1, alt.avail);
});

describe('Noturības joslas', () => {
  [
    [0.8, 'high'],
    [0.7999, 'mid'],
    [0.6, 'mid'],
    [0.5999, 'low'],
    [0.4, 'low'],
    [0.3999, 'bad'],
    [0, 'bad'],
  ].forEach(([r, k]) => check(`R = ${r} → ${k}`, k, dmgBand(r).key));
});
