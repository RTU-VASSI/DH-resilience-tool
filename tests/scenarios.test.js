import { describe } from 'vitest';
import { SCN_IND } from '../src/data/indicators.js';
import { SCN_DEFAULTS, scnScenario, scnIndex, scnCRF } from '../src/calc/scenarios.js';
import { check, base, pp, scn, allT, eqW, exampleBounds } from './fixtures.js';
import { REF } from './reference.js';

const sIdx = scnIndex(scn, allT, eqW, { extraBounds: exampleBounds });
const nIdx = scnIndex(scn, allT, eqW);

describe('Siltumsūkņa un akumulācijas scenāriji: kontrolvērtības', () => {
  scn.forEach((s, i) => {
    check(`${s.def.name}: kompleksais indekss`, REF.scenarios[i], sIdx[i].total);
    check(`${s.def.name}: kopējās izmaksas, EUR`, REF.scenarioCost[i], s.res.cost.total, 1e-5);
    check(`${s.def.name}: tarifs izmaksu segšanai, EUR/MWh`, REF.scenarioTariff[i], s.res.tariff, 1e-9);
  });
});

describe('Dabasgāzes katls', () => {
  const pg = Object.assign({}, pp, {
    gas: Object.assign({}, SCN_DEFAULTS.gas, { cap: 3, replaced: 2 }),
  });
  const g5 = scnScenario(base, pg, false, false, true);
  check('Gāzes patēriņš = saražotais siltums / lietderība, MWh', (base.sarazots * 0.1) / 0.95, g5.gasFuel, 1e-6);
  check('Kopējās izmaksas, EUR', 2126311.368768716, g5.cost.total, 1e-3);
  check('Uzstādītā jauda = bāze + 3 − 2, MW', base.jaudaUzst + 1, g5.installed, 1e-9);
  const g0 = scnScenario(
    base,
    { ss: pg.ss, acc: pg.acc, gas: Object.assign({}, pg.gas, { share: 0 }) },
    false,
    false,
    true,
  );
  const b0 = scn[0].res;
  ['S3', 'E2', 'E3', 'T2', 'T5', 'Env1', 'Env3'].forEach((k) =>
    check(`Daļa 0 % → ${k} kā bāzei`, b0.raw[k], g0.raw[k], 1e-9),
  );
});

describe('Šķeldas katls', () => {
  const pb = {
    ss: pp.ss,
    acc: pp.acc,
    gas: SCN_DEFAULTS.gas,
    bio: Object.assign({}, SCN_DEFAULTS.bio, { share: 0.1 }),
  };
  const b1 = scnScenario(base, pb, false, false, false, true);
  check('Šķeldas patēriņš = siltums / lietderība, MWh', (base.sarazots * 0.1) / 0.85, b1.bioFuel, 1e-9);
  check('Šķeldas izmaksas = patēriņš × cena, EUR', ((base.sarazots * 0.1) / 0.85) * 23.5, b1.cost.bio, 1e-9);
  check('Katla jauda = siltums / 3000 h, MW', (base.sarazots * 0.1) / 3000, b1.bioCap, 1e-9);
  check('Gada izmaksas CAPEX+O&M, EUR', b1.bioCap * 1000 * 450 * (scnCRF(0.05, 25) + 0.03), b1.bioAnnual, 1e-9);
  const bz = scnScenario(
    base,
    {
      ss: pp.ss,
      acc: pp.acc,
      gas: SCN_DEFAULTS.gas,
      bio: Object.assign({}, SCN_DEFAULTS.bio, { share: 0 }),
    },
    false,
    false,
    false,
    true,
  );
  ['S3', 'E2', 'E3', 'T2', 'T5', 'Env1', 'Env3'].forEach((k) =>
    check(`Daļa 0 % → ${k} kā bāzei`, scn[0].res.raw[k], bz.raw[k], 1e-9),
  );
});

describe('Drošības dimensija', () => {
  const rk = { D1: 3, D2: 1, D3: 3, D4: 2, D5: 2, D6: 1 };
  const scnR = scn.map((x) => ({
    def: x.def,
    res: Object.assign({}, x.res, { raw: Object.assign({}, x.res.raw, rk) }),
  }));
  const incR = Object.assign({}, allT, {
    D1: true,
    D2: true,
    D3: true,
    D4: true,
    D5: true,
    D6: true,
  });
  const nR = scnIndex(scnR, incR, { S: 0.2, E: 0.2, T: 0.2, V: 0.2, D: 0.2 });
  check('Riski 3/1/3/2/2/1 → apakšindekss D', 0.5, nR[0].subIndex.D, 1e-12);
  check('Kopējais indekss ar 5 kategorijām (bāze)', (nIdx[0].total * 4 + 0.5) / 5, nR[0].total, 1e-9);
  check('Bez riskiem Drošības apakšindekss nav aprēķināts', null, nIdx[0].subIndex.D);
});

describe('Normalizācija starp scenārijiem', () => {
  SCN_IND.filter((mm) => mm.key !== 'T6' && mm.cat !== 'D').forEach((mm) => {
    const v = scn.map((x) => x.res.raw[mm.key]),
      mn = Math.min(...v),
      mx = Math.max(...v);
    const nv = nIdx.map((x) => x.norm[mm.key]);
    if (mx === mn) {
      check(`${mm.key}: visi vienādi → 0,5`, 0.5, nv[0], 1e-12);
    } else {
      check(`${mm.key}: labākais scenārijs = 1`, 1, Math.max(...nv), 1e-12);
      check(`${mm.key}: sliktākais scenārijs = 0`, 0, Math.min(...nv), 1e-12);
    }
  });
});

describe('Jaunā siltumtrase un akumulācijas zudumi', () => {
  const pPipe = {
    ss: Object.assign({}, pp.ss, { pipe: true, pipeLen: 1000, pipeLoss: 20 }),
    acc: pp.acc,
    gas: SCN_DEFAULTS.gas,
  };
  const sp1 = scnScenario(
    base,
    {
      ss: pPipe.ss,
      acc: Object.assign({}, pp.acc, { lossInT1: false }),
      gas: SCN_DEFAULTS.gas,
    },
    true,
    false,
    false,
  );
  check('Trases zudumi = 1000 m × 20 W/m × 8760 h, MWh', 175.2, sp1.pipeLoss, 1e-9);
  check('Saražotais siltums = bāze + trases zudumi, MWh', base.sarazots + 175.2, sp1.produced, 1e-9);
  check(
    'T1 ar jauno trasi (rokas aprēķins), %',
    ((base.sarazots + 175.2 - base.piegadats) / (base.sarazots + 175.2)) * 100,
    sp1.raw.T1,
    1e-9,
  );
  const crfP = scnCRF(0.05, 40) + 0.01;
  check('Trases gada izmaksas = 1000 m × 1000 EUR/m × (CRF + O&M), EUR', 1000 * 1000 * crfP, sp1.pipeAnnual, 1e-9);
  const sp0 = scnScenario(
    base,
    {
      ss: Object.assign({}, pp.ss, { pipe: false }),
      acc: Object.assign({}, pp.acc, { lossInT1: false }),
      gas: SCN_DEFAULTS.gas,
    },
    true,
    false,
    false,
  );
  check('Nav jaunas trases → zudumi 0', 0, sp0.pipeLoss, 1e-12);
  const ac1 = scnScenario(
    base,
    {
      ss: pp.ss,
      acc: Object.assign({}, pp.acc, { lossInT1: false }),
      gas: SCN_DEFAULTS.gas,
    },
    false,
    true,
    false,
  );
  check('T1 neietver akumulācijas zudumus (= bāzes T1), %', scn[0].res.raw.T1, ac1.raw.T1, 1e-9);
});
