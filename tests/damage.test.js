import { describe } from 'vitest';
import {
  dmgCompute,
  dmgBand,
  dmgDefaultWeights,
  dmgAffectedAuto,
  dmgComputeScenario,
  DMG_INDICATORS,
} from '../src/calc/damage.js';
import { check, dmgExampleBoilers, params, sysY, DMG_REF_DATA } from './fixtures.js';
import { REF } from './reference.js';
import { DMG_EXAMPLE } from '../src/data/examples.js';

describe('Katla bojājums: kontrolvērtības', () => {
  ['winter', 'year'].forEach((period) => {
    const res = dmgCompute(Object.assign({}, DMG_REF_DATA.sys, { period }), dmgExampleBoilers(false), params);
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

describe('Skarto patērētāju automātisks aprēķins', () => {
  check('Jauda pietiek → 0', 0, dmgAffectedAuto(30, 3, 3.2));
  check('Trūkst 1 no 4 MW, 40 patērētāji → 10', 10, dmgAffectedAuto(40, 4, 3));
  check('Noapaļo līdz veselam (2,8/11,3 × 56 = 13,9 → 14)', 14, dmgAffectedAuto(56, 11.3, 8.5));
  check('Nav jaudas → visi patērētāji', 40, dmgAffectedAuto(40, 4, 0));
  const bi = dmgExampleBoilers(false).map((b) => ({ ...b, affected: NaN }));
  const sys = { ...sysY, qPeak: 4, consumers: 40 }; // pēc 1,8 MW katla bojājuma pieejami 3,2 MW
  const s = dmgCompute(sys, bi, params).scenarios[0];
  check('Tukšs lauks → aprēķina automātiski', true, s.affectedAuto);
  check('Automātiskais skaits: 40 × 0,8 / 4 = 8', 8, s.affected);
  check('10. rādītājs no automātiskā skaita', 1 - 8 / 40, s.T[9]);
  bi[0].affected = 5;
  const m = dmgCompute(sys, bi, params).scenarios[0];
  check('Ievadīta vērtība → izmanto to', 5, m.affected);
  check('Ievadīta vērtība → nav automātiska', false, m.affectedAuto);
});

describe('Sistēmas scenāriji: savienoti un atsevišķi tīkli', () => {
  // izdomāti dati: divas katlu mājas
  const months = (k) => DMG_REF_DATA.sys.monthly.map((x) => x * k);
  const loadA = { qPeak: 3, totalCap: 5, consumers: 30, monthly: months(1) };
  const loadB = { qPeak: 1, totalCap: 1.6, consumers: 10, monthly: months(0.3) };
  const shared = { year: 2022, funds: 66500, pc: 80 };
  const boilersA = dmgExampleBoilers(false).map((b) => ({ ...b, house: 'A', affected: NaN }));
  const boilersB = [
    { ...boilersA[0], label: 'B1', house: 'B', cap: 0.8 },
    { ...boilersA[1], label: 'B2', house: 'B', cap: 0.8 },
  ];
  const houses = [
    { name: 'A', load: loadA, boilers: boilersA },
    { name: 'B', load: loadB, boilers: boilersB },
  ];
  const periods = ['winter', 'year'];
  const sep = dmgComputeScenario({ name: 'Atsevišķi', connected: false, load: null, houses }, shared, params, periods);
  check('Atsevišķi: divi tīkli', 2, sep.nets.length);
  const aloneA = dmgCompute({ ...shared, ...loadA, period: 'year' }, boilersA, params);
  const aloneB = dmgCompute({ ...shared, ...loadB, period: 'year' }, boilersB, params);
  check(
    'Atsevišķi: A tīkls = A aprēķināts viens pats',
    aloneA.scenarios[1].R,
    sep.nets[0].results[1].res.scenarios[1].R,
  );
  check('Atsevišķi: B katla bojājumu sedz tikai B katli (0,8 MW)', 0.8, sep.nets[1].results[1].res.scenarios[0].avail);
  check('Atsevišķi: B skartie patērētāji 10 × 0,2 / 1 = 2', 2, sep.nets[1].results[1].res.scenarios[0].affected);
  const allR = [...aloneA.scenarios, ...aloneB.scenarios].map((s) => s.R);
  check('Atsevišķi: zemākā R visa gada slodzei', Math.min(...allR), sep.summary.year.min);
  check('Atsevišķi: augstākā R visa gada slodzei', Math.max(...allR), sep.summary.year.max);
  check('Atsevišķi: bojājumu skaits', 5, sep.summary.year.count);
  check('Atsevišķi: kopējā jauda = tīklu summa', 6.6, sep.totalCap, 1e-12);
  check('Atsevišķi: maksimālā slodze = tīklu summa', 4, sep.qPeak);

  const loadAB = {
    qPeak: 4,
    totalCap: 6.6,
    consumers: 40,
    monthly: loadA.monthly.map((x, i) => x + loadB.monthly[i]),
  };
  const con = dmgComputeScenario({ name: 'Savienoti', connected: true, load: loadAB, houses }, shared, params, periods);
  check('Savienoti: viens tīkls', 1, con.nets.length);
  check(
    'Savienoti: B katla bojājumu sedz visi katli (6,6 − 0,8)',
    5.8,
    con.nets[0].results[1].res.scenarios[3].avail,
    1e-12,
  );
  check('Savienoti: B katla bojājums neskar patērētājus', 0, con.nets[0].results[1].res.scenarios[3].affected);
  check('Savienoti: visi 5 bojājumi', 5, con.summary.year.count);
});

describe('3. moduļa piemērs rīkā', () => {
  const nan = (v) => (v == null ? NaN : v);
  const toCalc = (b) => ({
    ...b,
    label: b.name,
    affected: nan(b.affected),
    replace: nan(b.replace),
    credit: nan(b.credit),
    critDetect: b.critDetect || DMG_EXAMPLE.params.critDetect,
    critRestore: b.critRestore || DMG_EXAMPLE.params.critRestore,
  });
  const p = { ...params, ...DMG_EXAMPLE.params };
  const res = DMG_EXAMPLE.scenarios.map((s) =>
    dmgComputeScenario(
      { ...s, houses: s.houses.map((h) => ({ ...h, boilers: h.boilers.map(toCalc) })) },
      DMG_EXAMPLE.shared,
      p,
      ['winter', 'year'],
    ),
  );
  check('Divi scenāriji', 2, res.length);
  check('Atsevišķi: divi tīkli', 2, res[0].nets.length);
  check('Savienoti: viens tīkls', 1, res[1].nets.length);
  check('Abos scenārijos 6 bojājuma gadījumi', 12, res[0].summary.year.count + res[1].summary.year.count);
  check(
    'Relatīvā noturība ir skaitlis 0–1',
    true,
    res.every((r) => r.summary.year.min >= 0 && r.summary.year.max <= 1),
  );
});

describe('Scenāriju kopsavilkums: funkcionalitātes un ekonomiskie zaudējumi', () => {
  const periods = ['year'];
  const res = DMG_EXAMPLE.scenarios.map((s) => dmgComputeScenario(s, DMG_EXAMPLE.shared, DMG_EXAMPLE.params, periods));
  res.forEach((r, i) => {
    const sc = r.nets.flatMap((n) => n.results[0].res.scenarios);
    const m = r.summary.year;
    check(`Scenārijs ${i + 1}: lielākie funkcionalitātes zudumi`, Math.max(...sc.map((s) => s.E)), m.eMax);
    check(`Scenārijs ${i + 1}: mazākie funkcionalitātes zudumi`, Math.min(...sc.map((s) => s.E)), m.eMin);
    check(`Scenārijs ${i + 1}: lielākie ekonomiskie zaudējumi`, Math.max(...sc.map((s) => s.IC)), m.icMax);
    check(`Scenārijs ${i + 1}: mazākie ekonomiskie zaudējumi`, Math.min(...sc.map((s) => s.IC)), m.icMin);
  });
});
