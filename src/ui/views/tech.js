// 2. modulis: bāzes situācijas un tehnoloģiju scenāriju salīdzinājums.
import { SS_SOURCES, SCN_DEFAULTS, scnScenario, scnIndex } from '../../calc/scenarios.js';
import { YEARS, LATEST, dataForYearIndex } from '../../data/history.js';
import {
  SHARED_FIELDS,
  TECH_FIELDS,
  RISK_FIELDS,
  SCN_IND,
  CAT_CLASS,
  CAT_NAMES,
  catsOrder,
} from '../../data/indicators.js';
import { bySection, toNumber } from '../../io/inputCsv.js';
import { CUSTOM_YEARS } from './history.js';
import {
  groupedFieldsHTML,
  riskFieldsHTML,
  buildIndicatorToggles,
  buildWeightSliders,
  readRisks,
  setRisks,
  readIncluded,
  readWeights,
} from '../fields.js';
import { fuelSelSync, fuelUnitInit, fuelSelInit } from '../fuel.js';
import { drnInit } from '../tax.js';
import { popInit } from '../population.js';
import { esc, numberField, selectField, checkbox } from '../html.js';
import { fmt, num, numMax } from '../format.js';
import { EXPORT, exportBarHTML } from '../csv.js';
import { makeChart } from '../charts.js';
import { clearErrors, showErrors, fieldError, infoMessage } from '../validation.js';

const SS_FIELDS = [
  { k: 'type', label: 'Siltumsūkņa veids (avots)', type: 'select' },
  { k: 'pipe', label: 'Vai nepieciešams izbūvēt jaunu siltumtrasi siltumsūknim?', type: 'yesno' },
  { k: 'pipeLen', label: 'Jaunās siltumtrases aptuvenais garums (trases garums)', unit: 'm', ph: '500' },
  { k: 'inMode', label: 'Ko norādīt siltumsūknim?', type: 'inmode', tech: 'ss' },
  { k: 'inVal', label: 'Saražotā siltuma daļa', unit: '%', ph: '25', val: 25 },
  { k: 'mode', label: 'Siltumsūknis aizstāj katla jaudu vai papildina sistēmu?', type: 'mode' },
  {
    k: 'replaced',
    label: 'Nomaināmā katla jauda (ja aizstāj); tukšs = vienāda ar siltumsūkņa jaudu',
    unit: 'MW',
    ph: 'automātiski',
  },
];
const SS_PARAMS = [
  {
    k: 'pipeLoss',
    label: 'Jaunas DN100 siltumtrases (turpgaita + atgaita) vidējie siltuma zudumi uz trases metru',
    unit: 'W/m',
    val: 20,
  },
  {
    k: 'pipeCapex',
    label: 'Jaunas DN100 siltumtrases izbūves izmaksas (turpgaita + atgaita, kopā ar zemes darbiem)',
    unit: 'EUR/m',
    val: 1000,
  },
  { k: 'pipeLife', label: 'Siltumtrases kalpošanas laiks', unit: 'gadi', val: 40 },
  { k: 'pipeOm', label: 'Siltumtrases O&M izmaksas', unit: '% no CAPEX gadā', val: 1 },
  { k: 'scop', label: 'Sezonālais veiktspējas koeficients (SCOP)', unit: '-' },
  { k: 'hours', label: 'Darbināšanas laiks pilnas slodzes režīmā', unit: 'h/gadā' },
  { k: 'capex', label: 'Siltumsūkņa CAPEX', unit: 'EUR/kW' },
  { k: 'om', label: 'O&M izmaksas', unit: '% no CAPEX gadā' },
  { k: 'life', label: 'Kalpošanas laiks', unit: 'gadi', val: 25 },
  { k: 'disc', label: 'Diskonta likme', unit: '%', val: 5 },
  { k: 'elPrice', label: 'Elektroenerģijas cena siltumsūknim', unit: 'EUR/MWh', val: 209.9 },
  { k: 'elCO2', label: 'Elektroenerģijas CO₂ emisiju faktors', unit: 'tCO2/MWh', val: 0.082 },
  { k: 'resEl', label: 'Atjaunojamo energoresursu daļa elektroenerģijā', unit: '%', val: 55 },
];
const GAS_FIELDS = [
  { k: 'inMode', label: 'Ko norādīt dabasgāzes katlam?', type: 'inmode', tech: 'gas' },
  { k: 'inVal', label: 'Saražotā siltuma daļa', unit: '%', val: 10 },
  {
    k: 'hours',
    label: 'Dabasgāzes katla darbināšanas laiks pilnas slodzes režīmā (nosaka sakaru starp jaudu un saražoto siltumu)',
    unit: 'h/gadā',
    val: 3000,
  },
  { k: 'mode', label: 'Dabasgāzes katls aizstāj katla jaudu vai papildina sistēmu?', type: 'mode' },
  {
    k: 'replaced',
    label: 'Nomaināmā katla jauda (ja aizstāj); tukšs = vienāda ar dabasgāzes katla jaudu',
    unit: 'MW',
    ph: 'automātiski',
  },
];
const BIO_FIELDS = [
  { k: 'inMode', label: 'Ko norādīt šķeldas katlam?', type: 'inmode', tech: 'bio' },
  { k: 'inVal', label: 'Saražotā siltuma daļa', unit: '%', val: 10 },
  {
    k: 'hours',
    label: 'Šķeldas katla darbināšanas laiks pilnas slodzes režīmā (nosaka sakaru starp jaudu un saražoto siltumu)',
    unit: 'h/gadā',
    val: 3000,
  },
  { k: 'mode', label: 'Šķeldas katls aizstāj katla jaudu vai papildina sistēmu?', type: 'mode' },
  {
    k: 'replaced',
    label: 'Nomaināmā katla jauda (ja aizstāj); tukšs = vienāda ar šķeldas katla jaudu',
    unit: 'MW',
    ph: 'automātiski',
  },
];
const BIO_PARAMS = [
  { k: 'chipPrice', label: 'Šķeldas cena (noklusējums – bāzes vidējā kurināmā cena)', unit: 'EUR/MWh', val: 23.5 },
  { k: 'eff', label: 'Katla lietderība (pēc zemākā sadegšanas siltuma)', unit: '%', val: 85 },
  { k: 'capex', label: 'Šķeldas katla CAPEX (iekārta, ēka, uzstādīšana; pieņēmums)', unit: 'EUR/kW', val: 450 },
  { k: 'om', label: 'O&M izmaksas', unit: '% no CAPEX gadā', val: 3 },
  { k: 'life', label: 'Kalpošanas laiks', unit: 'gadi', val: 25 },
  { k: 'disc', label: 'Diskonta likme', unit: '%', val: 5 },
  { k: 'pm', label: 'Šķeldas cieto daļiņu emisiju faktors', unit: 'mg/MJ', val: 406 },
  {
    k: 'taxPerMWh',
    label: 'Dabas resursu nodoklis (noklusējums – bāzes vidējais)',
    unit: 'EUR/MWh kurināmā',
    val: 0.2,
  },
];
const GAS_PARAMS = [
  { k: 'gasPrice', label: 'Dabasgāzes cena', unit: 'EUR/MWh', val: 60 },
  { k: 'eff', label: 'Katla lietderība (pēc zemākā sadegšanas siltuma)', unit: '%', val: 95 },
  { k: 'capex', label: 'Katla CAPEX (iekārta + uzstādīšana)', unit: 'EUR/kW', val: 100 },
  { k: 'om', label: 'O&M izmaksas', unit: '% no CAPEX gadā', val: 1 },
  { k: 'life', label: 'Kalpošanas laiks', unit: 'gadi', val: 25 },
  { k: 'disc', label: 'Diskonta likme', unit: '%', val: 5 },
  { k: 'co2', label: 'Dabasgāzes CO₂ emisiju faktors', unit: 'tCO2/MWh', val: 0.202 },
  { k: 'pm', label: 'Dabasgāzes cieto daļiņu emisiju faktors', unit: 'mg/MJ', val: 0 },
  {
    k: 'taxPerMWh',
    label: 'Dabas resursu nodoklis par dabasgāzes sadedzināšanu (ja piemērojams)',
    unit: 'EUR/MWh kurināmā',
    val: 0,
  },
];
const ACC_FIELDS = [
  { k: 'inMode', label: 'Ko norādīt akumulācijai?', type: 'inmode', tech: 'acc' },
  { k: 'inVal', label: 'Akumulācijas tvertnes tilpums', unit: 'm³', ph: '2000' },
  { k: 'mode', label: 'Akumulācija aizstāj katla jaudu vai papildina sistēmu?', type: 'mode' },
  {
    k: 'peakRed',
    label:
      'Maksimālās slodzes (uzstādītās jaudas) samazinājums, ja aizstāj; tukšs = akumulācijas ietilpība / izlādes ilgums',
    unit: 'MW',
    ph: 'automātiski',
  },
];
const ACC_PARAMS = [
  {
    k: 'dischHours',
    label: 'Akumulācijas izlādes ilgums (pieņēmums jaudas aprēķinam; precizējams pēc sistēmas slodzes datiem)',
    unit: 'h',
    val: 24,
  },
  { k: 'dT', label: 'Temperatūru starpība tvertnē', unit: 'K', val: 55 },
  { k: 'cycles', label: 'Ekvivalentie pilnie cikli gadā', unit: 'cikli/gadā', val: 70 },
  { k: 'loss', label: 'Zudumi uz cikla caurplūdi', unit: '%', val: 2 },
  { k: 'dieselRed', label: 'Dīzeļdegvielas patēriņa samazinājums', unit: '%', val: 50 },
  { k: 'capexPerM3', label: 'Investīcijas (CAPEX) uz tvertnes tilpuma vienību', unit: 'EUR/m³', val: 502.502325 },
  { k: 'support', label: 'Investīciju atbalsts (daļa no CAPEX)', unit: '%', val: 10 },
  { k: 'life', label: 'Kalpošanas laiks', unit: 'gadi', val: 40 },
  { k: 'disc', label: 'Diskonta likme', unit: '%', val: 5 },
  { k: 'om', label: 'Ikgadējās uzturēšanas izmaksas (O&M)', unit: '% no CAPEX', val: 1 },
];
function scnFieldHTML(pre, f) {
  const id = `${pre}_${f.k}`;
  const select = (options) => selectField({ id, label: f.label, unit: f.unit, options });
  if (f.type === 'select') return select(Object.keys(SS_SOURCES).map((k) => ({ value: k, text: k })));
  if (f.type === 'inmode')
    return select(Object.keys(INMODE[f.tech]).map((k) => ({ value: k, text: INMODE[f.tech][k][2] })));
  if (f.type === 'yesno')
    return select([
      { value: 'no', text: 'Nē' },
      { value: 'yes', text: 'Jā' },
    ]);
  if (f.type === 'mode')
    return select([
      { value: 'replace', text: 'Aizstāj katla jaudu' },
      { value: 'add', text: 'Papildina sistēmu' },
    ]);
  return numberField({ id, label: f.label, unit: f.unit, value: f.val, placeholder: f.ph });
}
// Ievades veidi katrai tehnoloģijai: [lauka nosaukums, mērvienība, izvēlnes teksts]
const INMODE = {
  ss: {
    share: ['Saražotā siltuma daļa', '%', 'Saražotā siltuma daļa, %'],
    heat: ['Siltumsūkņa saražotā siltumenerģija', 'MWh/gadā', 'Saražotā siltumenerģija, MWh/gadā'],
    cap: ['Uzstādītā siltumsūkņa siltuma jauda', 'MW', 'Uzstādītā siltumsūkņa jauda, MW'],
  },
  gas: {
    share: ['Saražotā siltuma daļa', '%', 'Saražotā siltuma daļa, %'],
    heat: ['Dabasgāzes katla saražotā siltumenerģija', 'MWh/gadā', 'Saražotā siltumenerģija, MWh/gadā'],
    cap: ['Uzstādītā dabasgāzes katla jauda', 'MW', 'Uzstādītā katla jauda, MW'],
  },
  bio: {
    share: ['Saražotā siltuma daļa', '%', 'Saražotā siltuma daļa, %'],
    heat: ['Šķeldas katla saražotā siltumenerģija', 'MWh/gadā', 'Saražotā siltumenerģija, MWh/gadā'],
    cap: ['Uzstādītā šķeldas katla jauda', 'MW', 'Uzstādītā katla jauda, MW'],
  },
  acc: {
    volume: ['Akumulācijas tvertnes tilpums', 'm³', 'Tvertnes tilpums, m³'],
    cap: ['Akumulācijas ietilpība', 'MWh', 'Akumulācijas ietilpība, MWh'],
    power: [
      'Akumulācijas aizstājamā (atslogotā) jauda',
      'MW',
      'Aizstājamā jauda, MW (ietilpība = jauda × izlādes ilgums)',
    ],
  },
};
function ssApplySource(pre) {
  const src = SS_SOURCES[document.getElementById(pre + '_type').value];
  document.getElementById(pre + '_scop').value = src.scop;
  document.getElementById(pre + '_hours').value = src.hours;
  document.getElementById(pre + '_capex').value = src.capex;
  document.getElementById(pre + '_om').value = src.om * 100;
}
const BASE_COLOR = '#007a61';
const SCN_COLORS = ['#2682c2', '#f5ba29', '#575195', '#cc2626', '#2b9e38', '#f25c05', '#a67d52'];
const BIO_NOTE =
  '<p class="small text-body-secondary">Šķeldas cena un resursu nodoklis – bāzes datu vidējie rādītāji (kurināmā izmaksas / kurināmā enerģija); daļiņu faktors 406 mg/MJ – kā esošajiem biomasas katliem rīkā; lietderība 85 %, CAPEX 450 EUR/kW (iekārta, ēka, uzstādīšana), O&amp;M 3 %, kalpošanas laiks 25 gadi – pieņēmumi tipiskam automātiskam šķeldas katlam, precizējami pēc piegādātāja piedāvājuma vai <a href="https://ens.dk/en/analyses-and-statistics/technology-data-energy-plants-electricity-and-district-heating" target="_blank" rel="noopener">Danish Energy Agency tehnoloģiju datu</a> biomasas katla lapas. Biomasas CO₂ netiek skaitīts (biogēns), kā arī esošajiem katliem.</p>';
const GAS_SOURCES_NOTE =
  '<p class="small text-body-secondary">Avoti: dabasgāzes cena ap 60 EUR/MWh – <a href="https://lvportals.lv/dienaskartiba/393166-j-vitenbergs-centralizetas-siltumapgades-nozare-apliecina-gatavibu-apkures-sezonai-2026" target="_blank" rel="noopener">KEM, 13.08.2026</a>; CO₂ faktors 0,202 tCO₂/MWh – <a href="https://likumi.lv/ta/id/296651-siltumnicefekta-gazu-emisiju-aprekina-metodika" target="_blank" rel="noopener">SEG emisiju aprēķina metodika</a>; daļiņu faktors dabasgāzei nav normēts (=0) – <a href="https://likumi.lv/ta/id/320182-noteikumi-par-gaisa-piesarnojuma-ierobezosanu-no-sadedzinasanas-iekartam" target="_blank" rel="noopener">MK noteikumi par gaisa piesārņojuma ierobežošanu</a>; katla CAPEX (aprīkojums 10–55 EUR/kW), O&amp;M ≈1 % no CAPEX un kalpošanas laiks 20–40 gadi – Danish Energy Agency / TNO tehnoloģiju lapa; CAPEX 100 EUR/kW un lietderība 95 % ir pieņēmumi (aprīkojums + uzstādīšana un pieslēgumi) – precizējiet ar piegādātāja piedāvājumu.</p>';
const PIPE_NOTE =
  '<p class="small text-body-secondary">Siltumtrases pieņēmumi (DN100, turpgaita + atgaita): zudumi ap 20 W/m – novērtējums pēc <a href="https://vicus-software.com/en/knowledge/network-design/heat-loss-calculation/" target="_blank" rel="noopener">VICUS</a> (DN100 15–20 W/m vienai caurulei pie 80 °C, atkarībā no izolācijas sērijas) un <a href="https://caldum.com/en/market-and-context/heat-network-or-own-installation/" target="_blank" rel="noopener">Caldum</a> (10–17 W/m vienai caurulei pie 60–90 °C), ņemot vērā zemāku atgaitas temperatūru un gada vidējo režīmu; izmaksas ap 1000 EUR/m (DN100, ieskaitot zemes darbus) – diapazons 860–1220 EUR/m pēc <a href="https://www.npro.energy/main/en/help/technology-costs" target="_blank" rel="noopener">nPro</a> tehnoloģiju izmaksu pārskata; Latvijas cenas var būt zemākas – precizējiet pēc vietējiem iepirkumiem un ražotāja tabulām.</p>';
const scnState = { seq: 0, ids: [] };
const TECHS = ['ss', 'acc', 'gas', 'bio'];
const TECH_FORM = {
  ss: {
    use: 'useSS',
    title: 'Siltumsūkņa parametri',
    fields: SS_FIELDS,
    params: SS_PARAMS,
    paramsTitle: 'Papildu pieņēmumi (noklusējums pēc siltumsūkņa veida)',
    note: PIPE_NOTE,
  },
  acc: {
    use: 'useAcc',
    title: 'Siltuma akumulācijas parametri',
    fields: ACC_FIELDS,
    params: ACC_PARAMS,
    paramsTitle: 'Papildu pieņēmumi',
    note: '',
  },
  gas: {
    use: 'useGas',
    title: 'Dabasgāzes katla parametri',
    fields: GAS_FIELDS,
    params: GAS_PARAMS,
    paramsTitle: 'Papildu pieņēmumi un avoti',
    note: GAS_SOURCES_NOTE,
  },
  bio: {
    use: 'useBio',
    title: 'Šķeldas katla parametri',
    fields: BIO_FIELDS,
    params: BIO_PARAMS,
    paramsTitle: 'Papildu pieņēmumi',
    note: BIO_NOTE,
  },
};
const TECH_LABEL = {
  useSS: 'Siltumsūknis',
  useAcc: 'Siltuma akumulācija',
  useGas: 'Dabasgāzes katls',
  useBio: 'Šķeldas (biomasas) katls',
};

const byId = (id) => document.getElementById(id);

// 1. solis: bāzes situācija
function scnBaseSources() {
  const out = [];
  Object.keys(CUSTOM_YEARS).forEach((id) =>
    out.push({
      key: id,
      year: CUSTOM_YEARS[id].label,
      label: CUSTOM_YEARS[id].label + ' (pievienots 1. modulī)',
      data: CUSTOM_YEARS[id].data,
    }),
  );
  YEARS.forEach((y, i) =>
    out.push({ key: 'h' + i, year: y + ' (piemērs)', label: y + ' (piemērs)', data: dataForYearIndex(i) }),
  );
  return out;
}
export function scnRefreshBaseSources() {
  const sel = byId('base_src');
  const prev = sel.value;
  sel.innerHTML = scnBaseSources()
    .map((o) => `<option value="${o.key}">${esc(o.label)}</option>`)
    .join('');
  if (prev && [...sel.options].some((o) => o.value === prev)) sel.value = prev;
  else sel.value = Object.keys(CUSTOM_YEARS).length ? sel.options[0].value : 'h' + LATEST;
}
export function scnLoadBase() {
  const src = scnBaseSources().find((o) => o.key === byId('base_src').value);
  if (!src) return;
  byId('a_gads').value = src.year;
  SHARED_FIELDS.forEach((f) => (byId('sh_' + f.key).value = src.data[f.key]));
  TECH_FIELDS.forEach((f) => (byId('a_' + f.key).value = src.data[f.key]));
  setRisks('a', src.data.risks);
  fuelSelSync('a');
  clearErrors(byId('baseCard'));
  infoMessage(byId('baseMsg'), `Ielādēti dati: ${esc(src.label)}. Pārbaudiet vērtības un apstipriniet bāzi.`);
}
function readFields(prefix) {
  fuelSelSync(prefix);
  const d = {};
  d.risks = readRisks(prefix); // drošības riski nav obligāti (null, ja nav novērtēti)
  SHARED_FIELDS.forEach((f) => (d[f.key] = parseFloat(byId('sh_' + f.key).value)));
  TECH_FIELDS.forEach((f) => (d[f.key] = parseFloat(byId(prefix + '_' + f.key).value)));
  return d;
}
function baseErrors(base) {
  const empty = (f, id) =>
    isNaN(base[f.key]) ? [fieldError(id, `Bāze: nav aizpildīts lauks „${f.label}”`, 'Lauks nav aizpildīts')] : [];
  return SHARED_FIELDS.flatMap((f) => empty(f, 'sh_' + f.key)).concat(
    TECH_FIELDS.flatMap((f) => empty(f, 'a_' + f.key)),
  );
}
export function scnConfirmBase() {
  clearErrors(byId('baseCard'));
  const errors = baseErrors(readFields('a'));
  if (errors.length) {
    showErrors(byId('baseMsg'), errors);
    return;
  }
  infoMessage(byId('baseMsg'), 'Bāze apstiprināta. Pievienojiet scenārijus.');
  byId('scnSection').hidden = false;
  if (scnState.ids.length === 0) scnAddScenario();
  byId('scnSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// 2. solis: scenāriji
function scnCardHTML(id, n) {
  const pre = 'sc' + id;
  const grid = (fields, tech) => fields.map((f) => scnFieldHTML(`${pre}_${tech}`, f)).join('');
  const boxes = TECHS.map((t) => {
    const form = TECH_FORM[t];
    return `<div class="border-top pt-2 mt-2" id="${pre}_${t}Box" hidden>
      <h4>${form.title}</h4>
      <div class="field-grid">${grid(form.fields, t)}</div>
      <p class="small mt-2 mb-1" id="${pre}_${t}Info"></p>
      <details class="mt-2">
        <summary>${form.paramsTitle}</summary>
        <div class="field-grid mt-2">${grid(form.params, t)}</div>
        ${form.note}
      </details>
    </div>`;
  }).join('');
  return `<div class="card card-body mb-3 unit-card scenario" id="${pre}_card">
    <div class="d-flex flex-wrap gap-2 align-items-center mb-2">
      <input type="text" class="form-control form-control-sm fw-semibold flex-grow-1 w-auto" id="${pre}_name" placeholder="Scenārijs ${n}" aria-label="Scenārija nosaukums">
      <button type="button" class="btn btn-sm btn-outline-danger" data-action="scnRemove" data-args="[${id}]">Dzēst scenāriju</button>
    </div>
    <div>${TECHS.map((t) => checkbox({ id: `${pre}_${TECH_FORM[t].use}`, label: TECH_LABEL[TECH_FORM[t].use] })).join('')}</div>
    ${boxes}
  </div>`;
}
function scnUpdateBoxes(pre) {
  TECHS.forEach((t) => (byId(`${pre}_${t}Box`).hidden = !byId(`${pre}_${TECH_FORM[t].use}`).checked));
}
export function scnAddScenario(opts = {}) {
  const id = ++scnState.seq;
  scnState.ids.push(id);
  const pre = 'sc' + id;
  byId('scnList').insertAdjacentHTML('beforeend', scnCardHTML(id, scnState.ids.length));
  TECHS.forEach((t) => {
    byId(`${pre}_${TECH_FORM[t].use}`).addEventListener('change', () => scnUpdateBoxes(pre));
    byId(`${pre}_${t}_inMode`).addEventListener('change', () => inModeUpdate(pre, t));
  });
  ssApplySource(pre + '_ss');
  byId(pre + '_ss_pipe').addEventListener('change', () => pipeToggle(pre));
  byId(pre + '_ss_type').addEventListener('change', () => ssApplySource(pre + '_ss'));
  pipeToggle(pre);
  byId(pre + '_card').addEventListener('input', () => techInfoUpdate(pre));
  byId(pre + '_card').addEventListener('change', () => techInfoUpdate(pre));
  if (opts.name) byId(pre + '_name').value = opts.name;
  byId(pre + '_useSS').checked = !!opts.ss;
  byId(pre + '_useAcc').checked = !!opts.acc;
  byId(pre + '_useGas').checked = !!opts.gas;
  byId(pre + '_useBio').checked = !!opts.bio;
  scnUpdateBoxes(pre);
  return id;
}
function pipeToggle(pre) {
  byId(pre + '_ss_pipeLen').closest('.field').hidden = byId(pre + '_ss_pipe').value !== 'yes';
}
function inModeUpdate(pre, tech) {
  const t = INMODE[tech][byId(`${pre}_${tech}_inMode`).value];
  document.querySelector(`label[for="${pre}_${tech}_inVal"]`).innerHTML = `${t[0]} <span class="unit">(${t[1]})</span>`;
}
// Zem katras tehnoloģijas parāda, ko rīks aprēķinājis no ievadītā (siltums, jauda, aizstājamā jauda).
function techInfoUpdate(pre) {
  const put = (tech, html) => (byId(`${pre}_${tech}Info`).innerHTML = html);
  TECHS.forEach((t) => put(t, ''));
  const base = readFields('a');
  if (baseErrors(base).length) return;
  const r = scnReadParams(+pre.slice(2), '');
  const broken = (name) => r.errors.some((e) => e.message.includes(name));
  let res;
  try {
    res = scnScenario(base, r.p, r.useSS, r.useAcc, r.useGas, r.useBio);
  } catch {
    return; // nepilnīga ievade: kopsavilkumu nerāda, kļūdas parādās pie aprēķina
  }
  const share = (heat) => `${numMax((heat / res.produced) * 100, 1)} % no saražotā`;
  const replaced = (p, own) =>
    p.mode === 'replace'
      ? `, aizstājamā katla jauda <b>${numMax(p.replaced != null ? p.replaced : own, 2)} MW</b>`
      : '';
  const over = (cond) => (cond ? ' <span class="text-danger">Pārsniedz kopējo saražoto siltumu.</span>' : '');
  if (r.useSS && !broken('Siltumsūknis')) {
    const pipe = r.p.ss.pipe
      ? `; jaunās siltumtrases zudumi <b>${numMax(res.pipeLoss, 0)} MWh/gadā</b>, trases izmaksas <b>${numMax(res.pipeAnnual, 0)} EUR/gadā</b>`
      : '';
    put(
      'ss',
      `Aprēķināts: siltumsūkņa siltums <b>${numMax(res.ssHeat, 0)} MWh/gadā</b> (${share(res.ssHeat)}), siltuma jauda <b>${numMax(res.ssCap, 2)} MW</b>${replaced(r.p.ss, res.ssCap)}${pipe}.${over(res.ssHeat > res.produced)}`,
    );
  }
  if (r.useGas && !broken('Dabasgāzes')) {
    put(
      'gas',
      `Aprēķināts: dabasgāzes katla siltums <b>${numMax(res.gasHeat, 0)} MWh/gadā</b> (${share(res.gasHeat)}), katla jauda <b>${numMax(res.gasCap, 2)} MW</b>${replaced(r.p.gas, res.gasCap)}.${over(res.gasHeat > res.produced)}`,
    );
  }
  if (r.useBio && !broken('Šķeldas')) {
    put(
      'bio',
      `Aprēķināts: šķeldas katla siltums <b>${numMax(res.bioHeat, 0)} MWh/gadā</b> (${share(res.bioHeat)}), katla jauda <b>${numMax(res.bioCap, 2)} MW</b>${replaced(r.p.bio, res.bioCap)}.${over(res.boilerHeat < 0)}`,
    );
  }
  if (r.useAcc && !broken('Akumulācija')) {
    const peak =
      r.p.acc.mode === 'replace'
        ? `, aizstājamā katla jauda <b>${numMax(r.p.acc.peakRed != null ? r.p.acc.peakRed : res.accCap / r.p.acc.dischHours, 2)} MW</b>`
        : '';
    put(
      'acc',
      `Aprēķināts: tvertnes tilpums <b>${numMax(res.accVol, 0)} m³</b>, akumulācijas ietilpība <b>${numMax(res.accCap, 1)} MWh</b>${peak}.`,
    );
  }
}
export function scnRemove(id) {
  byId(`sc${id}_card`)?.remove();
  scnState.ids = scnState.ids.filter((x) => x !== id);
}
function scnClearScenarios() {
  [...scnState.ids].forEach(scnRemove);
}

export function initTechView() {
  byId('sharedFields').innerHTML = groupedFieldsHTML(SHARED_FIELDS, 'sh');
  byId('techFieldsA').innerHTML = groupedFieldsHTML(TECH_FIELDS, 'a') + riskFieldsHTML('a');
  fuelUnitInit('a');
  fuelSelInit('a');
  drnInit('a');
  popInit('a', 'sharedFields');
  scnRefreshBaseSources();
  buildIndicatorToggles('tech_indicatorToggles', 'tech', SCN_IND);
  buildWeightSliders('tech_weightSliders', 'tech');
  byId('techResultsArea').innerHTML =
    '<p class="small text-body-secondary">Lai redzētu rezultātus, definējiet bāzi, pievienojiet scenārijus un nospiediet „Aprēķināt noturības indeksu”.</p>';
}

// Nolasa viena scenārija tehnoloģiju parametrus no formas; atgriež { p, errors, useSS, useAcc, useGas, useBio }.
function scnReadParams(id, label) {
  const pre = 'sc' + id;
  const useSS = byId(pre + '_useSS').checked,
    useAcc = byId(pre + '_useAcc').checked,
    useGas = byId(pre + '_useGas').checked,
    useBio = byId(pre + '_useBio').checked;
  const errors = [];
  if (!useSS && !useAcc && !useGas && !useBio)
    errors.push(
      fieldError(
        pre + '_useSS',
        `${label}: izvēlieties vismaz vienu tehnoloģiju`,
        'Izvēlieties vismaz vienu tehnoloģiju',
      ),
    );
  const num = (fid) => {
    const v = byId(fid).value;
    return v === '' ? NaN : parseFloat(v);
  };
  const need = (fid, l, min, strict) => {
    const v = num(fid);
    if (isNaN(v)) errors.push(fieldError(fid, `${label}: nav aizpildīts lauks „${l}”`, 'Lauks nav aizpildīts'));
    else if (strict ? v <= min : v < min)
      errors.push(
        fieldError(
          fid,
          `${label}: „${l}” jābūt ${strict ? 'lielākam par' : 'vismaz'} ${min}`,
          `Jābūt ${strict ? 'lielākam par' : 'vismaz'} ${min}`,
        ),
      );
    return v;
  };
  const p = {
    ss: Object.assign({}, SCN_DEFAULTS.ss, SS_SOURCES['Notekūdeņi'], { replaced: 0 }),
    acc: Object.assign({}, SCN_DEFAULTS.acc, { volume: 0 }),
    gas: Object.assign({}, SCN_DEFAULTS.gas, { cap: 0 }),
    bio: Object.assign({}, SCN_DEFAULTS.bio),
  };
  if (useSS) {
    const g = (k, l, min, strict) => need(`${pre}_ss_${k}`, 'Siltumsūknis: ' + l, min, strict);
    p.ss = {
      type: byId(pre + '_ss_type').value,
      mode: byId(pre + '_ss_mode').value,
      inMode: byId(pre + '_ss_inMode').value,
      inVal: g('inVal', 'ievadītā vērtība', 0, true),
      scop: g('scop', 'SCOP', 0, true),
      hours: g('hours', 'darbināšanas laiks', 0, true),
      capex: g('capex', 'CAPEX', 0, false),
      om: g('om', 'O&M', 0, false) / 100,
      life: g('life', 'kalpošanas laiks', 0, true),
      disc: g('disc', 'diskonta likme', 0, false) / 100,
      elPrice: g('elPrice', 'elektroenerģijas cena', 0, false),
      elCO2: g('elCO2', 'CO₂ faktors', 0, false),
      resEl: g('resEl', 'AER daļa elektroenerģijā', 0, false) / 100,
    };
    p.ss.pipeLoss = g('pipeLoss', 'siltumtrases zudumi', 0, false);
    p.ss.pipeCapex = g('pipeCapex', 'siltumtrases izmaksas', 0, false);
    p.ss.pipeLife = g('pipeLife', 'siltumtrases kalpošanas laiks', 0, true);
    p.ss.pipeOm = g('pipeOm', 'siltumtrases O&M', 0, false) / 100;
    p.ss.pipe = byId(pre + '_ss_pipe').value === 'yes';
    p.ss.pipeLen = p.ss.pipe ? g('pipeLen', 'siltumtrases garums', 0, true) : 0;
    p.ss.share = p.ss.inMode === 'share' ? p.ss.inVal / 100 : 0;
    if (p.ss.inMode === 'share' && p.ss.share > 1)
      errors.push(
        fieldError(
          `${pre}_ss_inVal`,
          `${label}: siltumsūkņa saražotā daļa nevar pārsniegt 100 %`,
          'Nevar pārsniegt 100 %',
        ),
      );
    const rv = byId(pre + '_ss_replaced').value;
    p.ss.replaced =
      p.ss.mode === 'replace' && rv !== ''
        ? need(`${pre}_ss_replaced`, 'Siltumsūknis: nomaināmā katla jauda', 0, false)
        : null;
  }
  if (useGas) {
    const g = (k, l, min, strict) => need(`${pre}_gas_${k}`, 'Dabasgāzes katls: ' + l, min, strict);
    p.gas = {
      mode: byId(pre + '_gas_mode').value,
      inMode: byId(pre + '_gas_inMode').value,
      inVal: g('inVal', 'ievadītā vērtība', 0, true),
      hours: g('hours', 'darbināšanas laiks', 0, true),
      gasPrice: g('gasPrice', 'gāzes cena', 0, false),
      eff: g('eff', 'lietderība', 0, true) / 100,
      capex: g('capex', 'CAPEX', 0, false),
      om: g('om', 'O&M', 0, false) / 100,
      life: g('life', 'kalpošanas laiks', 0, true),
      disc: g('disc', 'diskonta likme', 0, false) / 100,
      co2: g('co2', 'CO₂ faktors', 0, false),
      pm: g('pm', 'daļiņu faktors', 0, false),
      taxPerMWh: g('taxPerMWh', 'nodoklis', 0, false),
    };
    p.gas.share = p.gas.inMode === 'share' ? p.gas.inVal / 100 : 0;
    if (p.gas.inMode === 'share' && p.gas.share > 1)
      errors.push(
        fieldError(
          `${pre}_gas_inVal`,
          `${label}: dabasgāzes katla saražotā daļa nevar pārsniegt 100 %`,
          'Nevar pārsniegt 100 %',
        ),
      );
    const grv = byId(pre + '_gas_replaced').value;
    p.gas.replaced =
      p.gas.mode === 'replace' && grv !== ''
        ? need(`${pre}_gas_replaced`, 'Dabasgāzes katls: nomaināmā katla jauda', 0, false)
        : null;
  }
  if (useBio) {
    const g = (k, l, min, strict) => need(`${pre}_bio_${k}`, 'Šķeldas katls: ' + l, min, strict);
    p.bio = {
      mode: byId(pre + '_bio_mode').value,
      inMode: byId(pre + '_bio_inMode').value,
      inVal: g('inVal', 'ievadītā vērtība', 0, true),
      hours: g('hours', 'darbināšanas laiks', 0, true),
      chipPrice: g('chipPrice', 'šķeldas cena', 0, false),
      eff: g('eff', 'lietderība', 0, true) / 100,
      capex: g('capex', 'CAPEX', 0, false),
      om: g('om', 'O&M', 0, false) / 100,
      life: g('life', 'kalpošanas laiks', 0, true),
      disc: g('disc', 'diskonta likme', 0, false) / 100,
      pm: g('pm', 'daļiņu faktors', 0, false),
      taxPerMWh: g('taxPerMWh', 'nodoklis', 0, false),
    };
    p.bio.share = p.bio.inMode === 'share' ? p.bio.inVal / 100 : 0;
    if (p.bio.inMode === 'share' && p.bio.share > 1)
      errors.push(
        fieldError(
          `${pre}_bio_inVal`,
          `${label}: šķeldas katla saražotā daļa nevar pārsniegt 100 %`,
          'Nevar pārsniegt 100 %',
        ),
      );
    const brv = byId(pre + '_bio_replaced').value;
    p.bio.replaced =
      p.bio.mode === 'replace' && brv !== ''
        ? need(`${pre}_bio_replaced`, 'Šķeldas katls: nomaināmā katla jauda', 0, false)
        : null;
  }
  if (useAcc) {
    const g = (k, l, min, strict) => need(`${pre}_acc_${k}`, 'Akumulācija: ' + l, min, strict);
    p.acc = {
      mode: byId(pre + '_acc_mode').value,
      inMode: byId(pre + '_acc_inMode').value,
      inVal: g('inVal', 'ievadītā vērtība', 0, true),
      dischHours: g('dischHours', 'izlādes ilgums', 0, true),
      dT: g('dT', 'temperatūru starpība', 0, true),
      cycles: g('cycles', 'cikli', 0, false),
      loss: g('loss', 'zudumi', 0, false) / 100,
      dieselRed: g('dieselRed', 'dīzeļdegvielas samazinājums', 0, false) / 100,
      capexPerM3: g('capexPerM3', 'CAPEX', 0, false),
      support: g('support', 'atbalsts', 0, false) / 100,
      life: g('life', 'kalpošanas laiks', 0, true),
      disc: g('disc', 'diskonta likme', 0, false) / 100,
      om: g('om', 'O&M', 0, false) / 100,
    };
    p.acc.volume = p.acc.inMode === 'volume' ? p.acc.inVal : 0;
    const prv = byId(pre + '_acc_peakRed').value;
    p.acc.peakRed =
      p.acc.mode === 'replace' && prv !== ''
        ? need(`${pre}_acc_peakRed`, 'Akumulācija: jaudas samazinājums', 0, false)
        : p.acc.mode === 'replace'
          ? null
          : 0;
  }
  return { p, errors, useSS, useAcc, useGas, useBio };
}
const RESULT_NOTES = `<details class="small mt-2"><summary>Piezīmes par aprēķinu</summary><ol class="mt-2 mb-0">
  <li>Normalizācija (min–max) tiek veikta tikai starp bāzi un pievienotajiem scenārijiem un nav saistīta ar 1. moduļa vēsturiskajiem datiem: katram indikatoram sliktākā vērtība salīdzinājumā ir 0, labākā – 1 (ja visiem scenārijiem vērtība vienāda, tā ir 0,5). Tāpēc indeksi ir salīdzināmi tikai šī salīdzinājuma ietvaros un mainās, pievienojot vai dzēšot scenāriju; indeksa vērtības nav salīdzināmas ar 1. moduļa rezultātiem.</li>
  <li>Rādītājs T6 (akumulācijas patstāvīgums = akumulācijas ietilpība / nepieciešamā jauda) tiek iekļauts tikai tad, ja salīdzinājumā ir scenārijs ar akumulāciju.</li>
  <li>Tarifs tiek pārrēķināts tā, lai segtu izmaksu izmaiņu, tāpēc ieņēmumi (E1) nemainās, bet izmaksu ietekme atspoguļojas S3, E2 un E3.</li>
  <li>Pārvades zudumu indikatorā (T1) tiek ņemti vērā jaunās siltumtrases zudumi (aprēķināti kā W/m × trases garums × 8760 h), bet akumulācijas zudumi netiek ņemti vērā, jo tie nav pārvades zudumi (tie tomēr palielina nepieciešamo saražoto siltumu un izmaksas). Jaunās siltumtrases izmaksas (anuitāte + O&M) ir iekļautas pastāvīgajās izmaksās (E3).</li>
  <li>Dīzeļdegvielas patēriņa samazinājums tiek piemērots visiem scenārijiem ar akumulāciju.</li>
  <li>Jaunā šķeldas katla siltums aizstāj esošo katlu siltumu; šķeldas izmaksas, CAPEX un O&amp;M ietekmē E2, E3, E4 un tarifu, daļiņu emisijas – Env2, biomasas CO₂ netiek skaitīts.</li>
  <li>Ja bāzē jau izmanto dabasgāzi, esošo gāzes katlu patēriņš mainās proporcionāli pārējo esošo katlu slodzei; tā CO₂ (0,202 tCO₂/MWh) tiek ņemts vērā Env1, un diversifikācijas indeksā (T5) esošo un jaunā gāzes katla siltums ir viens kurināmais.</li>
  <li>Dabasgāzes katla scenārijā gāzes katls saražo norādīto siltuma daļu, esošo katlu slodze samazinās proporcionāli; dabasgāzes izmaksas, CAPEX un O&amp;M ietekmē E2, E3 un tarifu, bet CO₂ un AER rādītājus – Env1 un Env3.</li>
</ol></details>`;

export function techLoadExample() {
  byId('base_src').value = 'h' + LATEST;
  scnLoadBase();
  scnConfirmBase();
  scnClearScenarios();
  const set = (id, value) => {
    byId(id).value = value;
    byId(id).dispatchEvent(new Event('change', { bubbles: true }));
  };
  const a = scnAddScenario({ name: 'Siltumsūknis', ss: true });
  set(`sc${a}_ss_replaced`, 2);
  const b = scnAddScenario({ name: 'Akumulācija', acc: true });
  set(`sc${b}_acc_inVal`, 2000);
  set(`sc${b}_acc_peakRed`, 1);
  const c = scnAddScenario({ name: 'Siltumsūknis + akumulācija', ss: true, acc: true });
  set(`sc${c}_ss_replaced`, 2);
  set(`sc${c}_acc_inVal`, 2000);
  set(`sc${c}_acc_peakRed`, 1);
  const d = scnAddScenario({ name: 'Dabasgāzes katls', gas: true });
  set(`sc${d}_gas_inMode`, 'cap');
  set(`sc${d}_gas_inVal`, 3);
  set(`sc${d}_gas_replaced`, 2);
  const e = scnAddScenario({ name: 'Šķeldas katls', bio: true });
  set(`sc${e}_bio_inMode`, 'cap');
  set(`sc${e}_bio_inVal`, 3);
  byId('techResultsArea').innerHTML =
    '<p class="small text-body-secondary">Ielādēti piemēra dati: 2024. gads un pieci scenāriji (siltumsūknis 2 MW, akumulācija 2000 m³, abi kopā, dabasgāzes katls 3 MW, šķeldas katls 3 MW). Nospiediet „Aprēķināt noturības indeksu”.</p>';
}

// Ievaddatu saglabāšana un ielāde (CSV): bāze un visi scenāriji ar formā redzamajām vērtībām.
const BASE_SECTION = 'bāze';
const SCENARIO_SECTION = /^scenārijs\b/i;
function formValue(el) {
  const n = el.type === 'number' ? parseFloat(el.value) : NaN;
  return el.type === 'number' ? (isNaN(n) ? '' : n) : el.value;
}
export const techInputs = {
  messageId: 'techMsg',
  collect() {
    const rows = [];
    const add = (section, key, value, note) => rows.push({ section, key, value, note });
    add(BASE_SECTION, 'gads', byId('a_gads').value, 'Bāzes gads');
    SHARED_FIELDS.forEach((f) => add(BASE_SECTION, f.key, formValue(byId('sh_' + f.key)), `${f.label} (${f.unit})`));
    TECH_FIELDS.forEach((f) => add(BASE_SECTION, f.key, formValue(byId('a_' + f.key)), `${f.label} (${f.unit})`));
    RISK_FIELDS.forEach((r) => add(BASE_SECTION, r.ind, byId(`a_${r.key}`).value, `${r.name} (1–3)`));
    scnState.ids.forEach((id, i) => {
      const pre = 'sc' + id,
        section = `scenārijs ${i + 1}`;
      add(section, 'name', byId(pre + '_name').value, 'Scenārija nosaukums');
      TECHS.forEach((t) =>
        add(
          section,
          TECH_FORM[t].use,
          byId(`${pre}_${TECH_FORM[t].use}`).checked ? 1 : 0,
          TECH_LABEL[TECH_FORM[t].use],
        ),
      );
      TECHS.filter((t) => byId(`${pre}_${TECH_FORM[t].use}`).checked).forEach((t) =>
        TECH_FORM[t].fields
          .concat(TECH_FORM[t].params)
          .forEach((f) => add(section, `${t}.${f.k}`, formValue(byId(`${pre}_${t}_${f.k}`)), f.label)),
      );
    });
    return rows;
  },
  apply(rows) {
    const errors = [];
    const put = (el, raw) => {
      if (el.type !== 'number') el.value = raw;
      else el.value = raw === '' || isNaN(toNumber(raw)) ? '' : String(toNumber(raw));
    };
    const sections = bySection(rows);
    const base = sections.find((s) => s.section === BASE_SECTION);
    if (base) {
      Object.entries(base.values).forEach(([key, raw]) => {
        const risk = RISK_FIELDS.find((r) => r.ind === key);
        const el = risk ? byId(`a_${risk.key}`) : byId('sh_' + key) || byId('a_' + key);
        if (el) put(el, raw);
        else errors.push(`bāze: nezināms lauks „${key}”`);
      });
      TECH_FIELDS.filter((f) => f.optional && !(f.key in base.values)).forEach((f) => (byId('a_' + f.key).value = '0')); // vecākos failos jaunā lauka nav
      fuelSelSync('a');
    }
    scnClearScenarios();
    const scenarios = sections.filter((s) => SCENARIO_SECTION.test(s.section));
    scenarios.forEach(({ section, values }) => {
      const on = (k) => toNumber(values[k]) === 1;
      const id = scnAddScenario({
        name: values.name,
        ss: on('useSS'),
        acc: on('useAcc'),
        gas: on('useGas'),
        bio: on('useBio'),
      });
      const pre = 'sc' + id;
      // vispirms siltumsūkņa veids: tas ieliek noklusējumus, kurus pēc tam pārraksta faila vērtības
      if (values['ss.type'] && values['ss.type'] in SS_SOURCES) {
        byId(pre + '_ss_type').value = values['ss.type'];
        ssApplySource(pre + '_ss');
      }
      Object.entries(values).forEach(([key, raw]) => {
        if (key === 'name' || key in TECH_LABEL || key === 'ss.type') return;
        const el = byId(`${pre}_${key.replace('.', '_')}`);
        if (el) put(el, raw);
        else errors.push(`${section}: nezināms lauks „${key}”`);
      });
      TECHS.forEach((t) => inModeUpdate(pre, t));
      pipeToggle(pre);
      techInfoUpdate(pre);
    });
    byId('scnSection').hidden = !scenarios.length && baseErrors(readFields('a')).length > 0;
    clearErrors(byId('techView'));
    const loaded =
      base || scenarios.length ? `Ielādēta bāze${scenarios.length ? ` un scenāriji: ${scenarios.length}` : ''}.` : '';
    if (!loaded) errors.push('Failā nav ne bāzes, ne scenāriju datu.');
    return { loaded, errors };
  },
};

let techChart = null;
export function renderTechResults() {
  const area = byId('techResultsArea');
  if (techChart) techChart.destroy();
  techChart = null;
  clearErrors(byId('techView'));
  const included = readIncluded('tech', SCN_IND);
  const weights = readWeights('tech');
  const base = readFields('a');
  const errors = baseErrors(base);
  if (scnState.ids.length === 0) errors.push({ message: 'Pievienojiet vismaz vienu scenāriju (2. solis).' });
  const baseYear = byId('a_gads').value.trim();
  const defs = [{ name: baseYear ? `1. Bāze, ${baseYear}` : '1. Bāze', color: BASE_COLOR, techs: '–' }];
  scnState.ids.forEach((id, i) => {
    const label = byId(`sc${id}_name`).value.trim() || `Scenārijs ${i + 1}`;
    const r = scnReadParams(id, label);
    errors.push(...r.errors);
    const techs = [r.useSS && 'SS', r.useAcc && 'A', r.useGas && 'gāzes katls', r.useBio && 'šķeldas katls']
      .filter(Boolean)
      .join(' + ');
    defs.push({
      id,
      name: `${i + 2}. ${label}`,
      color: SCN_COLORS[i % SCN_COLORS.length],
      techs,
      ss: r.useSS,
      acc: r.useAcc,
      gas: r.useGas,
      bio: r.useBio,
      p: r.p,
    });
  });
  if (errors.length) {
    showErrors(area, errors);
    return;
  }
  const scens = defs.map((d, i) => ({
    def: d,
    res:
      i === 0 ? scnScenario(base, defs[1].p, false, false, false) : scnScenario(base, d.p, d.ss, d.acc, d.gas, d.bio),
  }));
  // jauno iekārtu siltums nedrīkst pārsniegt kopējo saražoto siltumu
  const tooMuch = scens.filter(
    (s) =>
      (s.res.useSS && s.res.ssHeat > s.res.produced) ||
      (s.res.useGas && s.res.gasHeat > s.res.produced) ||
      s.res.boilerHeat < -1e-9 ||
      (s.res.useSS && s.res.useGas && s.res.ssHeat + s.res.gasHeat > s.res.produced),
  );
  if (tooMuch.length) {
    showErrors(
      area,
      tooMuch.map((s) => {
        const tech = s.res.useSS ? 'ss' : s.res.useGas ? 'gas' : 'bio';
        const added = s.res.ssHeat + s.res.gasHeat + s.res.bioHeat;
        return fieldError(
          `sc${s.def.id}_${tech}_inVal`,
          `${s.def.name}: jauno iekārtu siltums kopā (${num(added)} MWh) pārsniedz kopējo saražoto siltumu (${num(s.res.produced)} MWh)`,
          'Pārsniedz kopējo saražoto siltumu',
        );
      }),
    );
    return;
  }
  const useAcc = defs.some((d) => d.acc);
  const idx = scnIndex(scens, included, weights);
  const baseTotal = idx[0].total;
  const signed = (x, digits) => (x >= 0 ? '+' : '−') + num(Math.abs(x), digits);
  const dash = '–';

  let html = '<div class="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3 mb-3">';
  scens.forEach((s, i) => {
    html += `<div class="col"><div class="card card-body score h-100" style="border-left-color:${s.def.color}">
      <div class="small">${esc(s.def.name)}</div>
      <div class="value">${idx[i].total.toFixed(3)}</div>
      <div class="small text-body-secondary">${i === 0 ? 'Atsauces scenārijs (bāze)' : `Starpība pret bāzi: ${signed(idx[i].total - baseTotal, 3)}`}</div>
    </div></div>`;
  });
  html += '</div><div class="chart-box"><canvas id="techCatChart"></canvas></div>';

  const table = (head, body) =>
    `<div class="table-responsive"><table class="table table-sm table-bordered table-striped align-middle"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  const scenarioHeads = scens.map((s) => `<th>${esc(s.def.name)}</th>`).join('');
  const lines = [
    ['Tehnoloģijas', (s) => esc(s.def.techs)],
    ['Kopējais saražotais siltums, MWh', (s) => num(s.res.produced)],
    ['Siltumsūkņa saražotais siltums, MWh', (s) => (s.res.useSS ? num(s.res.ssHeat) : dash)],
    ['Jaunās siltumtrases zudumi (siltumsūknim), MWh/gadā', (s) => (s.res.pipeLoss > 0 ? num(s.res.pipeLoss) : dash)],
    [
      'Jaunās siltumtrases gada izmaksas (anuitāte + O&M), EUR/gadā',
      (s) => (s.res.pipeAnnual > 0 ? num(s.res.pipeAnnual) : dash),
    ],
    ['Siltumsūkņa elektroenerģijas patēriņš, MWh', (s) => (s.res.useSS ? num(s.res.ssEl) : dash)],
    ['Dabasgāzes katla saražotais siltums, MWh', (s) => (s.res.useGas ? num(s.res.gasHeat) : dash)],
    ['Dabasgāzes patēriņš, MWh', (s) => (s.res.useGas ? num(s.res.gasFuel) : dash)],
    ['Jaunā šķeldas katla saražotais siltums, MWh', (s) => (s.res.useBio ? num(s.res.bioHeat) : dash)],
    ['Jaunā šķeldas katla šķeldas patēriņš, MWh', (s) => (s.res.useBio ? num(s.res.bioFuel) : dash)],
    ['Esošo katlu kurināmā patēriņš, MWh', (s) => num(s.res.fuelTotal)],
    ['Akumulācijas ietilpība, MWh', (s) => (s.res.useAcc ? num(s.res.accCap) : dash)],
    ['Uzstādītā siltuma jauda, MW', (s) => num(s.res.installed, 2)],
    ['Nepieciešamā siltuma jauda, MW', (s) => num(s.res.needed, 2)],
    [
      'Jaudas pārbaude',
      (s) =>
        s.res.capOK
          ? '<span class="badge band-high">Pietiek</span>'
          : '<span class="badge band-bad">Trūkst jaudas</span>',
    ],
    ['Kopējās izmaksas, EUR/gadā', (s) => num(s.res.cost.total)],
    [
      'Izmaksu izmaiņa pret bāzi, EUR/gadā',
      (s, i) => (i === 0 ? dash : signed(s.res.cost.total - scens[0].res.cost.total, 0)),
    ],
    ['Tarifs izmaksu izmaiņas segšanai, EUR/MWh', (s) => num(s.res.tariff, 2)],
  ];
  html += '<h3>Scenāriju ekonomiskie un tehniskie rādītāji</h3>';
  html += table(
    `<th>Rādītājs</th>${scenarioHeads}`,
    lines
      .map(
        ([name, value]) =>
          `<tr><td>${name}</td>${scens.map((s, i) => `<td class="text-end">${value(s, i)}</td>`).join('')}</tr>`,
      )
      .join(''),
  );

  const dShown = scens.every((s) => s.res.raw.D1 !== undefined);
  const metaShown = SCN_IND.filter((m) => (m.key !== 'T6' || useAcc) && (m.cat !== 'D' || dShown));
  html +=
    '<h3>Indikatori pa scenārijiem</h3><p class="small text-body-secondary">Katrā šūnā: vērtība un zem tās normalizētā vērtība (0–1).</p>';
  html += table(
    `<th>Kods</th><th>Indikators</th><th>Mērv.</th><th>Ietekme</th>${scenarioHeads}`,
    metaShown
      .map(
        (
          m,
        ) => `<tr class="${included[m.key] ? '' : 'excluded'}"><td class="fw-bold ${CAT_CLASS[m.cat]}">${m.key}</td><td>${m.name}</td><td>${m.unit}</td>
          <td><span class="badge text-bg-light border">${m.dir === '+' ? '+' : '−'}</span></td>
          ${scens.map((s, i) => `<td class="text-end">${fmt(s.res.raw[m.key])}<span class="d-block small text-body-secondary">${idx[i].norm[m.key].toFixed(3)}</span></td>`).join('')}</tr>`,
      )
      .join('') +
      `<tr class="total-row"><td></td><td colspan="3">Noturības kompleksais indekss</td>${idx.map((x) => `<td class="text-end">${x.total.toFixed(3)}</td>`).join('')}</tr>`,
  );
  html += RESULT_NOTES;
  EXPORT.tech = {
    title: '2. Siltumapgādes tehnoloģiju noturības salīdzināšana',
    weights,
    included,
    metaKeys: metaShown.map((m) => m.key),
    base,
    scens,
    idx,
  };
  area.innerHTML = html + exportBarHTML('tech');

  const catsShown = catsOrder.filter((c) => c !== 'D' || dShown);
  techChart = makeChart('techCatChart', {
    type: 'bar',
    data: {
      labels: catsShown.map((c) => CAT_NAMES[c]),
      datasets: scens.map((s, i) => ({
        label: s.def.name,
        data: catsShown.map((c) => (idx[i].subIndex[c] !== null ? idx[i].subIndex[c] : 0)),
        backgroundColor: s.def.color,
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, suggestedMax: 1, title: { display: true, text: 'Kategorijas apakšindekss (0–1)' } },
      },
      plugins: {
        legend: { display: true },
        title: { display: true, text: 'Noturības apakšindeksi pa kategorijām un scenārijiem' },
      },
    },
  });
}
