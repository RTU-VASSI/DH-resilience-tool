// Dabasgāze kā esošais kurināmais (1. modulis un 2. moduļa bāze).
import { describe } from 'vitest';
import { computeIndicators, shannon } from '../src/calc/index.js';
import { SCN_DEFAULTS, scnScenario } from '../src/calc/scenarios.js';
import { resourceTax } from '../src/calc/tax.js';
import { yearsFromRows, rowsFromYears } from '../src/io/historyInputs.js';
import { base, pp, check } from './fixtures.js';

// 2024. gada piemērs, kur 5000 MWh šķeldas aizstāti ar dabasgāzi
const gasBase = Object.assign({}, base, { skelda: base.skelda - 5000, dabasgaze: 5000 });
const fuel = gasBase.skelda + gasBase.malka + gasBase.granulas + gasBase.dizelis + 5000;

describe('1. modulis: dabasgāze bāzes datos', () => {
  const noGas = computeIndicators(base);
  const old = computeIndicators(Object.assign({}, base, { dabasgaze: undefined }));
  check('Bez lauka „dabasgaze” rezultāts tāds pats kā ar 0 (Env1)', noGas.Env1, old.Env1);
  check('Bez lauka „dabasgaze” rezultāts tāds pats kā ar 0 (T5)', noGas.T5, old.T5);

  const r = computeIndicators(gasBase);
  check('Env1: 5000 MWh × 0,202 t → kg uz saražoto MWh', (5000 * 0.202 * 1000) / base.sarazots, r.Env1);
  check('T2: dabasgāze ietilpst kurināmā patēriņā', ((base.sarazots + base.elektro) / fuel) * 100, r.T2);
  check('Env3: dabasgāze nav AER', ((gasBase.skelda + gasBase.malka + gasBase.granulas) / fuel) * 100, r.Env3);
  check(
    'T5: dabasgāze ir atsevišķs kurināmais',
    shannon([gasBase.skelda, gasBase.malka, gasBase.granulas, gasBase.dizelis, 5000].map((x) => x / fuel)),
    r.T5,
  );
  check(
    'Env2: dabasgāzei daļiņu nav',
    noGas.Env2 * ((base.skelda - 5000 + base.granulas) / (base.skelda + base.granulas)),
    r.Env2,
    1e-12,
  );
});

describe('2. modulis: dabasgāze bāzē', () => {
  const p = Object.assign({}, pp, { gas: Object.assign({}, SCN_DEFAULTS.gas, { inMode: 'heat', inVal: 2000 }) });
  const b0 = scnScenario(gasBase, p, false, false, false);
  check('Bāze: Env1 kā 1. modulī', computeIndicators(gasBase).Env1, b0.raw.Env1);
  check('Bāze: T5 kā 1. modulī', computeIndicators(gasBase).T5, b0.raw.T5);
  check('Bāze: E2 kā 1. modulī', computeIndicators(gasBase).E2, b0.raw.E2);
  check('Bāze: Env3 kā 1. modulī', computeIndicators(gasBase).Env3, b0.raw.Env3);

  const s = scnScenario(gasBase, p, false, false, true);
  check('Esošo gāzes katlu patēriņš mainās ar slodzi', 5000 * s.lf, s.fuel.dabasgaze);
  check('Env1: esošā un jaunā gāzes katla CO₂', ((5000 * s.lf + s.gasFuel) * 0.202 * 1000) / s.produced, s.raw.Env1);
  const share = (x) => (s.boilerHeat / s.produced) * (x / s.fuelTotal);
  check(
    'T5: esošais un jaunais gāzes katls – viens kurināmais',
    shannon([
      share(s.fuel.skelda),
      share(s.fuel.malka),
      share(s.fuel.granulas),
      share(s.fuel.dizelis),
      share(s.fuel.dabasgaze) + s.gasHeat / s.produced,
    ]),
    s.raw.T5,
  );
});

describe('Dabas resursu nodoklis: dabasgāze', () => {
  // 1000 MWh, katls 3 MW: CO₂ 202 t × 15 = 3030; NOx+SOx 0,14508 t × 160 = 23,21; CO 0,108 t × 7,83 = 0,85 → 3054 EUR
  check(
    'Dabasgāze 1000 MWh, 3 MW katls',
    3054,
    resourceTax({ biomass: 0, diesel: 0, gas: 1000, mwBio: 3, mwDiesel: 3, mwGas: 3 }),
  );
  check(
    'Dabasgāze kā „cits fosilais” dod to pašu',
    resourceTax({ biomass: 0, diesel: 0, other: 1000, otherKind: 'gas', mwBio: 3, mwDiesel: 3, mwOther: 3 }),
    resourceTax({ biomass: 0, diesel: 0, gas: 1000, mwBio: 3, mwDiesel: 3, mwGas: 3 }),
  );
});

describe('CSV: dabasgāzes lauks', () => {
  const rows = rowsFromYears([{ label: '2025', data: Object.assign({}, gasBase, { risks: null }) }]);
  check('Saglabātajā failā ir dabasgāze', 5000, yearsFromRows(rows).years[0].data.dabasgaze);
  const older = rows.filter((r) => r.key !== 'dabasgaze');
  const res = yearsFromRows(older);
  check('Vecāks fails bez dabasgāzes ielādējas bez kļūdām', 0, res.errors.length);
  check('Vecākā failā dabasgāze = 0', 0, res.years[0].data.dabasgaze);
});
