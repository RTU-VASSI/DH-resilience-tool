import { CFG } from '../data/config.js';

export const DMG_MONTHS = [
  'Janvāris',
  'Februāris',
  'Marts',
  'Aprīlis',
  'Maijs',
  'Jūnijs',
  'Jūlijs',
  'Augusts',
  'Septembris',
  'Oktobris',
  'Novembris',
  'Decembris',
];
export const DMG_PERIODS = {
  year: {
    label: 'Visa gada vidējā slodze',
    months: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  },
  autumn: { label: 'Rudens (sep.–nov.)', months: [8, 9, 10] },
  winter: { label: 'Ziema (dec.–feb.)', months: [11, 0, 1] },
  spring: { label: 'Pavasaris (mar.–mai.)', months: [2, 3, 4] },
  summer: { label: 'Vasara (jūn.–aug.)', months: [5, 6, 7] },
};
const DMG_W12_SEASONAL = 0.5; // 12. rādītāja svars sezonālajā vērtējumā; pārējiem 12 rādītājiem kopā (1 − 0,5), vienādās daļās
export const DMG_INDICATORS = [
  {
    n: 1,
    cat: 'Tehniskā',
    name: 'Katla preventīvās apkopes izpildes īpatsvars',
    desc: 'Laikā veikto apkopju attiecība pret plānoto apkopju skaitu.',
  },
  {
    n: 2,
    cat: 'Tehniskā',
    name: 'Katla vecums',
    desc: 'Katla faktiskā vecuma attiecība pret kritisko vecumu (jo jaunāks katls, jo augstāka vērtība).',
  },
  {
    n: 3,
    cat: 'Tehniskā',
    name: 'Katla automatizācijas sistēmas pieejamība',
    desc: 'Automatizētas katla darbības vadības pieejamība.',
  },
  {
    n: 4,
    cat: 'Tehniskā',
    name: 'Katla attālinātās uzraudzības pieejamība',
    desc: 'Iespēja attālināti uzraudzīt katla darbības parametrus.',
  },
  {
    n: 5,
    cat: 'Tehniskā',
    name: 'Laiks līdz katla bojājuma konstatēšanai',
    desc: 'Raksturo, cik ātri bojājumu konstatē sistēma ar attālinātu uzraudzības sistēmu vai trauksmi.',
  },
  {
    n: 6,
    cat: 'Sociālā',
    name: 'Patērētāju informēšana par katla bojājumu',
    desc: 'Vai patērētāji tiks informēti par konstatēto bojājumu (jā = 1, nē = 0).',
  },
  {
    n: 7,
    cat: 'Ekonomiskā',
    name: 'Kopējās katla remonta un darbības atjaunošanas izmaksas',
    desc: 'Kopējie izdevumi bojājuma novēršanai un katla darbības atjaunošanai.',
  },
  {
    n: 8,
    cat: 'Tehniskā',
    name: 'Laiks līdz bojātā katla pilnīgai darbības atjaunošanai',
    desc: 'Laiks no bojājuma līdz pilnīgai katla darbības atjaunošanai, salīdzinot ar kritisko atjaunošanas laiku.',
  },
  {
    n: 9,
    cat: 'Tehniskā',
    name: 'Sistēmā pieejamās siltuma ražošanas jaudas īpatsvars pēc katla bojājuma',
    desc: 'Pēc katla bojājuma darbspējīgās siltuma ražošanas jaudas attiecība pret sistēmas kopējo uzstādīto jaudu.',
  },
  {
    n: 10,
    cat: 'Sociālā',
    name: 'Skarto patērētāju skaits',
    desc: 'Patērētāju skaits, kuriem bojājuma dēļ pārtraukta siltumapgāde (pieslēgto patērētāju skaits mīnus to patērētāju skaits, kuriem siltumapgāde tiek saglabāta).',
  },
  {
    n: 11,
    cat: 'Tehniskā',
    name: 'Maksimālās siltumslodzes nodrošinājuma koeficients pēc katla bojājuma',
    desc: 'Pēc bojājuma pieejamās siltuma ražošanas jaudas attiecība pret esošo maksimālo siltumslodzi (bezdimensionāls koeficients; normalizētā vērtība ierobežota ar 1).',
  },
  {
    n: 12,
    cat: 'Tehniskā',
    name: 'Pieejamās siltuma ražošanas jaudas rezerves īpatsvars pēc katla bojājuma',
    desc: 'Pēc bojājuma pieejamās jaudas un nepieciešamās siltumslodzes attiecība: (pieejamā jauda − vidējā siltumslodze) / pieejamā jauda. Parāda atlikušās jaudas rezerves īpatsvaru un sezonālo slodzes izmaiņu ietekmi (vidējā slodze – izvēlētajai sezonai vai visam gadam).',
  },
  {
    n: 13,
    cat: 'Ekonomiskā',
    name: 'Finanšu līdzekļu pieejamība avārijas seku novēršanai',
    desc: 'Pieejamo finanšu līdzekļu attiecība pret avārijas seku novēršanas izmaksām.',
  },
];
function dmgClamp01(x) {
  return Math.max(0, Math.min(1, x));
}
function dmgDaysInMonth(year, m) {
  return new Date(year, m + 1, 0).getDate();
}
export function dmgBand(r) {
  for (const b of CFG.bands) {
    if (r >= b.min) return { key: b.key, label: b.label };
  }
  return { key: 'bad', label: '-' };
}
/* sys: {year,qPeak,totalCap,consumers,funds,pc,period,monthly[12]}
   boilers: ievadītie katli [{cap, analyze, year, ageLimit, planned, done, auto, remote, detect, inform, restore, critDetect, critRestore, svc, replace, credit, label}]
   params: {t, tCrit, critDetect, critRestore} – critDetect/critRestore ir noklusējums, ja katlam tie nav norādīti */
export function dmgCompute(sys, boilers, params) {
  const hours = [];
  for (let m = 0; m < 12; m++) hours.push(dmgDaysInMonth(sys.year, m) * 24);
  const qMonth = sys.monthly.map((mwh, m) => mwh / hours[m]);
  const qMaxM = Math.max(...qMonth),
    qMinM = Math.min(...qMonth);
  const idx = DMG_PERIODS[sys.period].months;
  const qPeriod = idx.reduce((s, m) => s + qMonth[m], 0) / idx.length;
  const totalCap = sys.totalCap > 0 ? sys.totalCap : boilers.reduce((s, b) => s + b.cap, 0); // kopējā uzstādītā jauda – atsevišķs ievades parametrs

  /* rādītāju svari: visa gada vērtējumā vienādi (1/13); sezonālajā – 12. rādītājam 0,5, pārējiem 0,5/12 */
  let weights = DMG_INDICATORS.map((ind) =>
    sys.period === 'year' ? 1 / 13 : ind.n === 12 ? DMG_W12_SEASONAL : (1 - DMG_W12_SEASONAL) / 12,
  );
  const wc = params.w ? (sys.period === 'year' ? params.w.year : params.w.season) : null; // lietotāja svari (neobligāti), normalizēti uz 1
  if (wc && wc.length === 13) {
    const ws = wc.reduce((s, x) => s + x, 0);
    if (ws > 0) weights = wc.map((x) => x / ws);
  }

  const icMax = sys.qPeak * params.t * sys.pc;
  const icCrit = sys.qPeak * sys.pc * params.tCrit;

  const scenarios = boilers
    .filter((b) => b.analyze)
    .map((b) => {
      const avail = totalCap - b.cap;
      const raw = [],
        T = [];
      const add = (r, t) => {
        raw.push(r);
        T.push(dmgClamp01(t));
      };

      // 1. preventīvās apkopes izpilde
      const r1 = b.planned === 0 ? 0 : b.done / b.planned;
      add(r1, r1);
      // 2. vecums
      const age = sys.year - b.year;
      add(age, 1 - age / b.ageLimit);
      // 3., 4. automatizācija un attālinātā uzraudzība (1/0)
      add(b.auto, b.auto);
      add(b.remote, b.remote);
      // 5., 6. laiki minūtēs pret kritisko laiku
      const cD = b.critDetect > 0 ? b.critDetect : params.critDetect; // kritiskais laiks – katram katlam atsevišķi
      const cR = b.critRestore > 0 ? b.critRestore : params.critRestore;
      add(b.detect, 1 - b.detect / cD);
      add(b.inform, b.inform); // 6. rādītājs: patērētāju informēšana (1 = ir, 0 = nav)
      // 7. remonta izmaksas. Starpaprēķins: katla gada ekspluatācijas un apkopes izmaksas = jauda × apkalpošanas izmaksas (gadā);
      //    remonta koeficients = apkalpošanas izmaksas / šīs gada izmaksas; remonta izmaksas = gada izmaksas × koeficients
      const annualOM = b.svc * b.cap;
      const coef = annualOM === 0 ? 0 : b.svc / annualOM;
      const repair = annualOM * coef;
      add(repair, sys.funds > 0 ? (sys.funds - repair) / sys.funds : 0);
      // 8. atjaunošanas laiks (h)
      add(b.restore, 1 - b.restore / cR);
      // 9. pieejamās jaudas īpatsvars
      const r9 = totalCap > 0 ? avail / totalCap : 0;
      add(r9, r9);
      // 10. skartie patērētāji
      const affected = isFinite(b.affected) ? Math.min(b.affected, sys.consumers) : 0; // ievadīts: skarto patērētāju skaits
      add(affected, sys.consumers === 0 ? 0 : 1 - affected / sys.consumers);
      // 11. rezerves jaudas nodrošinājums
      const r11 = avail / sys.qPeak;
      add(r11, Math.min(1, r11));
      // 12. pieejamās siltuma ražošanas jaudas rezerves īpatsvars pēc bojājuma: (pieejamā jauda − vidējā siltumslodze) / pieejamā jauda
      const p12 = avail > 0 ? (avail - qPeriod) / avail : 0;
      add(p12, p12);
      // 13. finanšu līdzekļu pieejamība
      const replace = isFinite(b.replace) ? b.replace : b.cap * CFG.damage.replaceCostPerMW;
      const credit = isFinite(b.credit) ? b.credit : 0;
      const r13 = replace > 0 ? (sys.funds + credit) / replace : 0;
      add(r13, r13);

      const F = T.reduce((s, x, i) => s + x * weights[i], 0);
      const E = 1 - F;
      const IC = E * icMax;
      const R = Math.max(0, F * (1 - params.t / params.tCrit));
      return {
        label: b.label,
        house: b.house,
        cap: b.cap,
        avail,
        raw,
        T,
        F,
        E,
        IC,
        R,
        band: dmgBand(R),
        replaceUsed: replace,
        annualOM,
        repairCoef: coef,
      };
    });
  return {
    qMonth,
    qMaxM,
    qMinM,
    qPeriod,
    totalCap,
    weights,
    icMax,
    icCrit,
    scenarios,
    hours,
  };
}

export function dmgDefaultWeights(season) {
  return DMG_INDICATORS.map((ind) =>
    !season ? 1 / 13 : ind.n === 12 ? DMG_W12_SEASONAL : (1 - DMG_W12_SEASONAL) / 12,
  );
}
