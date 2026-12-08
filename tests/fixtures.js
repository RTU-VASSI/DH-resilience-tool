import { CFG } from '../src/data/config.js';
import { HIST, LATEST, YEARS, dataForYearIndex } from '../src/data/history.js';
import { IND_META, SCN_IND } from '../src/data/indicators.js';
import { SS_SOURCES, SCN_DEFAULTS, scnScenario } from '../src/calc/scenarios.js';
import { boundsFrom, computeIndicators } from '../src/calc/index.js';
import { test, expect } from 'vitest';

// 3. moduļa kontroldati (izmainīti, neatbilst konkrētai sistēmai); pret tiem ir kontrolvērtības tests/reference.js.
export const DMG_REF_DATA = {
  sys: {
    year: 2022,
    qPeak: 3,
    totalCap: 5,
    consumers: 30,
    funds: 66500,
    pc: 80,
    period: 'seasons',
    monthly: [970, 1030, 789, 531, 159, 40, 35, 34, 139, 493, 678, 1140],
  },
  boilers: [
    {
      name: '1. katls',
      cap: 1.8,
      year: 2020,
      ageLimit: 30,
      planned: 2,
      done: 2,
      auto: 1,
      remote: 0,
      detect: 5,
      inform: 0,
      affected: null,
      restore: 5,
      svc: 19000,
      replace: 755000,
      credit: null,
      analyze: true,
    },
    {
      name: '2. katls',
      cap: 1.6,
      year: 2018,
      ageLimit: 40,
      planned: 3,
      done: 1,
      auto: 1,
      remote: 0,
      detect: 15,
      inform: 0,
      affected: null,
      restore: 7,
      svc: 13000,
      replace: null,
      credit: null,
      analyze: true,
    },
    {
      name: '3. katls',
      cap: 0.7,
      year: 2015,
      ageLimit: 25,
      planned: 2,
      done: 1,
      auto: 1,
      remote: 0,
      detect: 20,
      inform: 0,
      affected: null,
      restore: 8,
      svc: 11500,
      replace: null,
      credit: null,
      analyze: true,
    },
  ],
};

// Viens tests: skaitļiem pieļaujamā novirze tol, pārējam precīza sakritība.
export function check(name, expected, actual, tol = 1e-9) {
  test(name, () => {
    if (typeof expected === 'number') expect(Math.abs(expected - actual)).toBeLessThanOrEqual(tol);
    else expect(actual).toBe(expected);
  });
}

export function dmgExampleBoilers(onlyFirst) {
  return DMG_REF_DATA.boilers.map((b, i) => ({
    label: b.name,
    house: 'Katlu māja 1',
    cap: b.cap,
    analyze: onlyFirst ? i === 0 : b.analyze,
    year: b.year,
    ageLimit: b.ageLimit,
    planned: b.planned,
    done: b.done,
    auto: b.auto,
    remote: b.remote,
    detect: b.detect,
    inform: b.inform,
    affected: b.affected,
    restore: b.restore,
    svc: b.svc,
    replace: b.replace == null ? NaN : b.replace,
    credit: b.credit == null ? NaN : b.credit,
  }));
}

export const exampleBounds = boundsFrom(YEARS.map((_, i) => computeIndicators(dataForYearIndex(i))));
export const allOn = {};
IND_META.forEach((m) => (allOn[m.key] = true));
export const eqW = { S: 0.25, E: 0.25, T: 0.25, V: 0.25 };
export const params = Object.assign({}, CFG.damage.defaults);
export const sysY = Object.assign({}, DMG_REF_DATA.sys, { period: 'year' });

// Scenāriju kontrolvērtību ievade: 2024. gada dati; siltumsūknis (notekūdeņi) 25 %, nomaināmais katls 2 MW; akumulācija 2000 m3.
export const base = {};
Object.keys(HIST).forEach((k) => (base[k] = HIST[k][LATEST]));
const sp = SS_SOURCES['Notekūdeņi'];
export const pp = {
  ss: Object.assign({}, SCN_DEFAULTS.ss, {
    scop: sp.scop,
    hours: sp.hours,
    capex: sp.capex,
    om: sp.om,
    replaced: 2,
  }),
  acc: Object.assign({}, SCN_DEFAULTS.acc, { volume: 2000, lossInT1: true }),
};
export const SCN_DEFS = [
  { name: '1. Bāze', ss: false, acc: false },
  { name: '2. Bāze + SS', ss: true, acc: false },
  { name: '3. Bāze + akumulācija', ss: false, acc: true },
  { name: '4. Bāze + SS + akumulācija', ss: true, acc: true },
];
export const scn = SCN_DEFS.map((d) => ({
  def: d,
  res: scnScenario(base, pp, d.ss, d.acc),
}));
export const allT = {};
SCN_IND.forEach((m) => (allT[m.key] = true));
