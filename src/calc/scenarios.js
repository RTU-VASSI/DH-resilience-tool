import { shannon } from './index.js';
import { CFG } from '../data/config.js';
import { SCN_IND, catsOrder } from '../data/indicators.js';

export const SS_SOURCES = {
  Notekūdeņi: { scop: 3, hours: 7000, capex: 1250, om: 0.03 },
  Gaiss: { scop: 2.5, hours: 4000, capex: 1436, om: 0.01 },
  Grunts: { scop: 3, hours: 3400, capex: 4409, om: 0.01 },
  'Cits (manuāli)': { scop: 3, hours: 7000, capex: 1250, om: 0.03 },
};
export const SCN_DEFAULTS = {
  ss: {
    pipe: false,
    pipeLen: 0,
    pipeLoss: 20,
    pipeCapex: 1000,
    pipeLife: 40,
    pipeOm: 0.01,
    type: 'Notekūdeņi',
    share: 0.25,
    life: 25,
    disc: 0.05,
    elPrice: 209.9,
    elCO2: 0.082,
    resEl: 0.55,
    mode: 'replace',
  },
  gas: {
    share: 0.1,
    hours: 3000,
    eff: 0.95,
    capex: 100,
    om: 0.01,
    life: 25,
    disc: 0.05,
    gasPrice: 60,
    co2: 0.202,
    pm: 0,
    taxPerMWh: 0,
    mode: 'replace',
  },
  bio: {
    share: 0.1,
    hours: 3000,
    eff: 0.85,
    capex: 450,
    om: 0.03,
    life: 25,
    disc: 0.05,
    chipPrice: 23.5,
    pm: 406,
    taxPerMWh: 0.2,
    mode: 'replace',
  },
  acc: {
    dischHours: 24,
    dT: 55,
    cycles: 70,
    loss: 0.02,
    dieselRed: 0.5,
    peakRed: 1,
    capexPerM3: 9045041.85 / (18 * 1000),
    support: 0.1,
    life: 40,
    disc: 0.05,
    om: 0.01,
    mode: 'replace',
  },
};

function scnMROUND(x, m) {
  return Math.round(x / m) * m;
}
export function scnCRF(r, n) {
  return (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}
function scnAnnuity(r, n) {
  return r === 0 ? 1 / n : r / (1 - Math.pow(1 + r, -n));
}

/* base: bāzes lauki (kā vēstures datos); p: {ss:{...}, acc:{...}} (daļas kā daļskaitļi, 0.25 = 25 %) */
export function scnScenario(base, p, useSS, useAcc, useGas, useBio) {
  useGas = !!useGas;
  useBio = !!useBio;
  const ss = p.ss,
    ac = p.acc,
    gs = p.gas || SCN_DEFAULTS.gas,
    bs = p.bio || SCN_DEFAULTS.bio;
  const aMode = ac.inMode || 'volume'; // ievade: volume (m3) / cap (MWh) / power (MW)
  const accCap = !useAcc
    ? 0
    : aMode === 'cap'
      ? ac.inVal
      : aMode === 'power'
        ? ac.inVal * ac.dischHours
        : scnMROUND(((ac.volume * ac.dT) / 860) * 0.9, 5); // MWh
  const accVol = !useAcc ? 0 : aMode === 'volume' ? ac.volume : (accCap * 860) / (0.9 * ac.dT); // m3
  const accLoss = accCap * ac.cycles * ac.loss; // MWh/gadā
  const pipeLoss = useSS && ss.pipe ? (ss.pipeLen * ss.pipeLoss * 8760) / 1e6 : 0; // jaunās siltumtrases zudumi, MWh/gadā (W/m × m × 8760 h)
  const produced = base.sarazots + accLoss + pipeLoss;
  const ssMode = ss.inMode || 'share'; // ievades veids: share (% no saražotā) / heat (MWh/gadā) / cap (MW)
  const ssHeat = useSS
    ? ssMode === 'heat'
      ? ss.inVal
      : ssMode === 'cap'
        ? ss.inVal * ss.hours
        : produced * ss.share
    : 0;
  const ssEl = useSS && ssHeat > 0 ? ssHeat / ss.scop : 0;
  const ambient = ssHeat - ssEl;
  const gMode = gs.inMode; // ievade: share / heat (MWh) / cap (MW); nav norādīts = vecais režīms (share + cap)
  const gasHeat = !useGas
    ? 0
    : gMode === 'heat'
      ? gs.inVal
      : gMode === 'cap'
        ? gs.inVal * gs.hours
        : produced * gs.share;
  const gasFuel = useGas ? gasHeat / gs.eff : 0; // dabasgāzes enerģija, MWh
  const bMode = bs.inMode; // jaunais šķeldas katls: share / heat (MWh) / cap (MW)
  const bioHeat = !useBio
    ? 0
    : bMode === 'heat'
      ? bs.inVal
      : bMode === 'cap'
        ? bs.inVal * bs.hours
        : produced * bs.share;
  const bioFuel = useBio ? bioHeat / bs.eff : 0; // jaunā katla šķeldas enerģija, MWh
  const baseSol = base.solarSilt || 0,
    baseEl = base.elSilt || 0; // bāzes saules un elektrībā saražotais siltums (paliek nemainīgs)
  const baseCop = base.elCOP > 0 ? base.elCOP : 1,
    baseElE = baseEl / baseCop,
    baseAmb = baseEl - baseElE; // elektroenerģijas patēriņš un apkārtējās vides siltums
  const boilerHeat = produced - ssHeat - gasHeat - bioHeat - baseSol - baseEl;
  const lf = boilerHeat / (base.sarazots - baseSol - baseEl);
  const f = {
    skelda: base.skelda * lf,
    malka: base.malka * lf,
    granulas: base.granulas * lf,
    dizelis: base.dizelis * lf * (useAcc ? 1 - ac.dieselRed : 1),
    dabasgaze: (base.dabasgaze || 0) * lf, // esošie dabasgāzes katli
  };
  const fuelTotal = f.skelda + f.malka + f.granulas + f.dizelis + f.dabasgaze;
  const fuel0 = base.skelda + base.malka + base.granulas + base.dizelis + (base.dabasgaze || 0);
  const bio = f.skelda + f.malka + f.granulas;
  const cogen = base.elektro * lf;
  const energyIn = fuelTotal + ssEl + gasFuel + bioFuel + baseElE;
  const ssCap = ssHeat > 0 ? ssHeat / ss.hours : 0; // MW
  const ssAnnual = ssCap * 1000 * ss.capex * (scnCRF(ss.disc, ss.life) + ss.om);
  const pipeAnnual = useSS && ss.pipe ? ss.pipeLen * ss.pipeCapex * (scnCRF(ss.disc, ss.pipeLife) + ss.pipeOm) : 0; // jaunās siltumtrases gada izmaksas (anuitāte + O&M)
  const accCapex = useAcc ? ac.capexPerM3 * accVol : 0;
  const accAnnual = useAcc ? accCapex * (1 - ac.support) * scnAnnuity(ac.disc, ac.life) + accCapex * ac.om : 0;
  const gasCap =
    useGas && gasHeat > 0 ? (gMode ? (gMode === 'cap' ? gs.inVal : gasHeat / gs.hours) : gs.cap > 0 ? gs.cap : 0) : 0; // uzstādāmā dabasgāzes katla jauda, MW
  const gasAnnual = gasCap * 1000 * gs.capex * (scnCRF(gs.disc, gs.life) + gs.om);
  const bioCap = useBio && bioHeat > 0 ? (bMode === 'cap' ? bs.inVal : bioHeat / bs.hours) : 0; // uzstādāmā šķeldas katla jauda, MW
  const bioAnnual = bioCap * 1000 * bs.capex * (scnCRF(bs.disc, bs.life) + bs.om);
  const cost = {
    fuel: fuel0 === 0 ? 0 : (base.kurinIzmaksas * fuelTotal) / fuel0,
    ssEl: ssEl * ss.elPrice,
    gas: gasFuel * gs.gasPrice,
    bio: bioFuel * bs.chipPrice,
    fixed: base.pastavIzmaksas + ssAnnual + pipeAnnual + accAnnual + gasAnnual + bioAnnual,
    tax:
      (fuel0 === 0 ? 0 : (base.resursuNodoklis * fuelTotal) / fuel0) + gasFuel * gs.taxPerMWh + bioFuel * bs.taxPerMWh,
  };
  cost.total = cost.fuel + cost.ssEl + cost.gas + cost.bio + cost.fixed + cost.tax;
  const baseTotal = base.kurinIzmaksas + base.pastavIzmaksas + base.resursuNodoklis;
  const tariff = base.tarifs + (cost.total - baseTotal) / base.piegadats; // tarifs, lai segtu izmaksu izmaiņu
  const income = base.uznemIenak + base.piegadats * (tariff - base.tarifs) - (cost.total - baseTotal);
  const repl = Math.min(
    (useSS && ss.mode === 'replace' ? (ss.replaced != null ? ss.replaced : ssCap) : 0) +
      (useAcc && ac.mode === 'replace' ? (ac.peakRed != null ? ac.peakRed : accCap / ac.dischHours) : 0) +
      (useGas && gs.mode === 'replace' ? (gs.replaced != null ? gs.replaced : gasCap) : 0) +
      (useBio && bs.mode === 'replace' ? (bs.replaced != null ? bs.replaced : bioCap) : 0),
    base.jaudaUzst,
  );
  const installed = ssCap + gasCap + bioCap + base.jaudaUzst - repl;
  const needed = base.jaudaVajadz;
  const shares = [f.skelda, f.malka, f.granulas, f.dizelis, f.dabasgaze]
    .map((x) => (fuelTotal > 0 ? (boilerHeat / produced) * (x / fuelTotal) : 0))
    .concat([ssHeat / produced, baseSol / produced, baseEl / produced]);
  shares[0] += bioHeat / produced; // jaunā šķeldas katla siltums – tas pats kurināmais (šķelda)
  shares[4] += gasHeat / produced; // jaunā dabasgāzes katla siltums – tas pats kurināmais kā esošajiem gāzes katliem
  const raw = {};
  raw.S1 = base.piegadats / base.iedzivotaji;
  raw.S2 = base.piegadats / base.platiba;
  raw.S3 = (tariff / base.majienak) * 100;
  raw.E1 = income / base.piegadats;
  raw.E2 = (cost.fuel + cost.ssEl + cost.gas + cost.bio) / produced;
  raw.E3 = cost.fixed / produced;
  raw.E4 = cost.tax / produced;
  const netProd = produced - (ac.lossInT1 ? 0 : accLoss); // pārvades zudumu indikatoram akumulācijas zudumus neņem vērā (tie nav pārvades zudumi)
  raw.T1 = ((netProd - base.piegadats) / netProd) * 100;
  raw.T2 = ((produced + cogen) / energyIn) * 100;
  raw.T3 = produced / installed;
  raw.T4 = (needed / installed) * 100;
  raw.T5 = shannon(shares);
  raw.Env1 =
    ((f.dizelis * 0.267 +
      f.dabasgaze * CFG.emission.gasCO2_tCO2perMWh +
      (ssEl + baseElE) * ss.elCO2 +
      gasFuel * gs.co2) *
      1000) /
    produced; // biomasas CO₂ – biogēns, neņem vērā
  raw.Env2 =
    (bio * 3600 * 406 * 1e-6 +
      f.dizelis * 3600 * 14 * 1e-6 +
      f.dabasgaze * 3600 * CFG.emission.pmGas_mgPerMJ * 1e-6 +
      gasFuel * 3600 * gs.pm * 1e-6 +
      bioFuel * 3600 * bs.pm * 1e-6) /
    produced;
  const den = fuelTotal + ssEl + ambient + gasFuel + bioFuel + baseSol + baseElE + baseAmb;
  raw.Env3 = den === 0 ? 0 : ((bio + bioFuel + ambient + baseSol + baseAmb + (ssEl + baseElE) * ss.resEl) / den) * 100;
  raw.T6 = useAcc ? accCap / needed : 0;
  if (base.risks) Object.assign(raw, base.risks); // drošības riski no bāzes (skala 1–3)
  return {
    useSS,
    useAcc,
    useGas,
    useBio,
    bioHeat,
    bioFuel,
    bioCap,
    bioAnnual,
    gasHeat,
    gasFuel,
    gasCap,
    gasAnnual,
    produced,
    ssHeat,
    ssEl,
    ambient,
    boilerHeat,
    lf,
    fuel: f,
    fuelTotal,
    cogen,
    energyIn,
    ssCap,
    ssAnnual,
    accCap,
    accVol,
    accLoss,
    pipeLoss,
    pipeAnnual,
    accCapex,
    accAnnual,
    cost,
    baseTotal,
    tariff,
    income,
    installed,
    needed,
    capOK: installed >= needed,
    raw,
  };
}
/* scenarios: izvēlēto scenāriju saraksts [{def, res}]; normalizācija: robežas = tikai bāzes un izvēlēto scenāriju vērtības (bez vēstures) */
export function scnIndex(scens, included, weights, opts) {
  const extra = opts && opts.extraBounds; // papildu robežas – tikai kontrolvērtību salīdzināšanai testos
  const t6on = scens.some((s) => s.res.useAcc);
  const dOn = scens.every((s) => s.res.raw.D1 !== undefined);
  const meta = SCN_IND.filter((m) => (m.key !== 'T6' || t6on) && (m.cat !== 'D' || dOn));
  const bounds = {};
  meta.forEach((m) => {
    const vals = scens.map((s) => s.res.raw[m.key]);
    const hb = extra && m.key !== 'T6' ? extra[m.key] : null; // T6 vēsturisko robežu nav
    bounds[m.key] =
      m.cat === 'D'
        ? { min: 1, max: 3 }
        : {
            min: Math.min(...vals, hb ? hb.min : Infinity),
            max: Math.max(...vals, hb ? hb.max : -Infinity),
          }; // riski – fiksēta skala 1–3
  });
  return scens.map((s) => {
    const norm = {};
    meta.forEach((m) => {
      const b = bounds[m.key],
        v = s.res.raw[m.key];
      const x = b.max === b.min ? 0.5 : (v - b.min) / (b.max - b.min); // visiem vienāds → neitrāla vērtība 0,5
      norm[m.key] = m.dir === '+' ? x : 1 - x;
    });
    const sums = { S: 0, E: 0, T: 0, V: 0, D: 0 },
      cnt = { S: 0, E: 0, T: 0, V: 0, D: 0 };
    meta.forEach((m) => {
      if (included[m.key]) {
        sums[m.cat] += norm[m.key];
        cnt[m.cat]++;
      }
    });
    const subIndex = {};
    catsOrder.forEach((c) => (subIndex[c] = cnt[c] > 0 ? sums[c] / cnt[c] : null));
    const act = catsOrder.filter((c) => subIndex[c] !== null);
    const wSum = act.reduce((a, c) => a + weights[c], 0) || 1;
    let total = 0;
    act.forEach((c) => (total += (subIndex[c] * weights[c]) / wSum));
    return { norm, subIndex, total, bounds };
  });
}
