import { CFG } from '../data/config.js';
import { REFERENCE_SCALE } from '../data/referenceScale.js';
import { SCN_IND, IND_META, RISK_META, catsOrder } from '../data/indicators.js';

// Normalizācijas robežas (min/max) no salīdzināmo gadu rādītājiem: katru uzņēmumu vērtē tikai pret paša ievadītajiem gadiem.
// Drošības riskiem skala ir 1–3. T6 (akumulācijas patstāvīgums, h): 0 – nav akumulācijas,
// 24 – pīķa slodze segta pilnu diennakti. Šīs divas skalas ir fiksētas un nav ņemtas no uzņēmumu datiem.
export function boundsFrom(rows) {
  return withFixedScales((key) => {
    const values = rows.map((r) => r[key]);
    return [Math.min(...values), Math.max(...values)];
  });
}
// Robežas viena gada indeksam: fiksēta atsauces skala.
export function referenceBounds() {
  return withFixedScales((key) => REFERENCE_SCALE[key]);
}
function withFixedScales(range) {
  const bounds = {};
  IND_META.forEach((m) => {
    const [min, max] = range(m.key);
    bounds[m.key] = { min, max };
  });
  RISK_META.forEach((m) => (bounds[m.key] = { min: 1, max: 3 }));
  bounds.T6 = { min: 0, max: 24 };
  return bounds;
}

export function shannon(shares) {
  return -shares.reduce((s, p) => s + (p > 0 ? p * Math.log(p) : 0), 0);
}
export function computeIndicators(d) {
  const gas = d.dabasgaze || 0; // dabasgāze, MWh (vecākos datos lauka nav)
  const totalFuel = d.skelda + d.malka + d.granulas + d.dizelis + gas;
  const sol = d.solarSilt || 0,
    elh = d.elSilt || 0; // saules un elektrībā saražotais siltums, MWh
  const cop = d.elCOP > 0 ? d.elCOP : 1,
    elE = elh / cop,
    amb0 = elh - elE; // elektroenerģijas patēriņš un apkārtējās vides siltums (siltumsūkņiem)
  const bioSum = d.skelda + d.malka + d.granulas;
  const out = {};
  out.S1 = d.piegadats / d.iedzivotaji;
  out.S2 = d.piegadats / d.platiba;
  out.S3 = (d.tarifs / d.majienak) * 100;
  out.E1 = d.uznemIenak / d.piegadats;
  out.E2 = d.kurinIzmaksas / d.sarazots;
  out.E3 = d.pastavIzmaksas / d.sarazots;
  out.E4 = d.resursuNodoklis / d.sarazots;
  out.T1 = ((d.sarazots - d.piegadats) / d.sarazots) * 100;
  out.T2 = ((d.sarazots + d.elektro) / (totalFuel + elE)) * 100;
  out.T3 = d.sarazots / d.jaudaUzst;
  out.T4 = (d.jaudaVajadz / d.jaudaUzst) * 100;
  const bh = d.sarazots - sol - elh; // siltums no kurināmā katliem
  out.T5 = shannon(
    [d.skelda, d.malka, d.granulas, d.dizelis, gas]
      .map((x) => (totalFuel > 0 ? (bh / d.sarazots) * (x / totalFuel) : 0))
      .concat([sol / d.sarazots, elh / d.sarazots]),
  );
  out.Env1 =
    ((d.dizelis * CFG.emission.dieselCO2_tCO2perMWh + gas * CFG.emission.gasCO2_tCO2perMWh + elE * 0.082) * 1000) /
    d.sarazots; // elektrības CO₂ faktors 0,082 tCO₂/MWh (kā scenārijos)
  out.Env2 =
    (bioSum * CFG.emission.MJ_per_MWh * CFG.emission.pmBiomass_mgPerMJ * 1e-6 +
      d.dizelis * CFG.emission.MJ_per_MWh * CFG.emission.pmDiesel_mgPerMJ * 1e-6 +
      gas * CFG.emission.MJ_per_MWh * CFG.emission.pmGas_mgPerMJ * 1e-6) /
    d.sarazots;
  out.Env3 = ((bioSum + sol + amb0 + elE * 0.55) / (totalFuel + sol + elE + amb0)) * 100; // AER daļa elektroenerģijā 0,55 (kā scenārijos)
  out.T6 = (d.akumTilp || 0) / d.jaudaVajadz;
  if (d.risks) Object.assign(out, d.risks); // drošības riski (D1–D6), skala 1–3                              // akumulācijas patstāvīgums pīķa slodzei, h
  return out;
}
// Normalizētā vērtība 0–1; ja visos gados vērtība vienāda, tā ir neitrāla (0,5), tāpat kā 2. modulī.
export function normalize(key, value, bounds) {
  const b = bounds[key];
  if (b.max === b.min) return 0.5;
  const x = (value - b.min) / (b.max - b.min);
  const dir = SCN_IND.find((m) => m.key === key).dir;
  return Math.max(0, Math.min(1, dir === '+' ? x : 1 - x));
}
export function computeIndex(rawIndicators, included, weights, bounds, meta) {
  meta = meta || IND_META;
  const norm = {};
  meta.forEach((m) => (norm[m.key] = normalize(m.key, rawIndicators[m.key], bounds)));
  const catSums = { S: 0, E: 0, T: 0, V: 0, D: 0 },
    catCounts = { S: 0, E: 0, T: 0, V: 0, D: 0 };
  meta.forEach((m) => {
    if (included[m.key]) {
      catSums[m.cat] += norm[m.key];
      catCounts[m.cat] += 1;
    }
  });
  const subIndex = {};
  catsOrder.forEach((c) => (subIndex[c] = catCounts[c] > 0 ? catSums[c] / catCounts[c] : null));
  const activeCats = catsOrder.filter((c) => subIndex[c] !== null);
  const wSum = activeCats.reduce((s, c) => s + weights[c], 0) || 1;
  let total = 0;
  activeCats.forEach((c) => (total += subIndex[c] * (weights[c] / wSum)));
  return { norm, subIndex, total };
}
