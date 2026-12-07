// 3. modulis: noturība, ja bojāts kāds no katliem.
import { CFG } from '../../data/config.js';
import { DMG_EXAMPLE } from '../../data/examples.js';
import { CAT_CLASS, CAT_NAMES } from '../../data/indicators.js';
import { DMG_INDICATORS, DMG_MONTHS, DMG_PERIODS, dmgCompute, dmgDefaultWeights } from '../../calc/damage.js';
import { bySection, toNumber } from '../../io/inputCsv.js';
import { esc, numberField, selectField, YES_NO } from '../html.js';
import { num } from '../format.js';
import { weightSliderHTML, weightSumText } from '../fields.js';
import { checkbox } from '../html.js';
import { EXPORT, exportBarHTML } from '../csv.js';
import { makeChart } from '../charts.js';
import { clearErrors, showErrors, fieldError } from '../validation.js';

const byId = (id) => document.getElementById(id);

// min: mazākā pieļaujamā vērtība; strict: jābūt lielākam par min
const SYS_FIELDS = [
  { key: 'year', id: 'dmg_year', label: 'Novērtējuma gads', unit: 'gads', ph: 2022, min: 1900, strict: true },
  { key: 'qPeak', id: 'dmg_qpeak', label: 'Esošā maksimālā siltumslodze', unit: 'MW', ph: 3, min: 0, strict: true },
  {
    key: 'totalCap',
    id: 'dmg_totcap',
    label: 'Kopējā uzstādītā siltuma ražošanas jauda (visi sistēmas katli)',
    unit: 'MW',
    ph: 5,
    min: 0,
    strict: true,
  },
  { key: 'consumers', id: 'dmg_n', label: 'CSA pieslēgto patērētāju skaits', unit: 'skaits', ph: 30, min: 0 },
  {
    key: 'funds',
    id: 'dmg_funds',
    label: 'Uzņēmuma līdzekļi katla avārijas seku novēršanai',
    unit: 'EUR',
    ph: 66500,
    min: 0,
  },
  { key: 'pc', id: 'dmg_pc', label: 'Siltuma ražošanas tarifs', unit: 'EUR/MWh', ph: 80, min: 0, strict: true },
];
const PARAM_FIELDS = [
  { key: 't', id: 'dmg_t', label: 'Pieņemtais pārtraukuma ilgums t (ekonomiskajiem zaudējumiem)', unit: 'h' },
  { key: 'tCrit', id: 'dmg_tcrit', label: 'Kritiskais pārtraukuma ilgums t_krit (relatīvajai noturībai)', unit: 'h' },
  {
    key: 'critDetect',
    id: 'dmg_critDetect',
    label: 'Noklusējuma kritiskais laiks bojājuma konstatēšanai',
    unit: 'min',
  },
  {
    key: 'critRestore',
    id: 'dmg_critRestore',
    label: 'Noklusējuma kritiskais laiks pilnīgai darbības atjaunošanai',
    unit: 'h',
  },
];
const MONTH_EXAMPLE = [970, 1030, 789, 531, 159, 40, 35, 34, 139, 493, 678, 1140];
const monthId = (i) => 'dmg_m' + i;

// Katla lauki. min norādīts obligātajiem laukiem; pārējie ir neobligāti.
const BOILER_FIELDS = [
  { f: 'year', label: 'Uzstādīšanas gads', unit: 'gads', ph: '2020', min: 1900 },
  { f: 'ageLimit', label: 'Katla vecuma kritiskā robežvērtība', unit: 'gadi', ph: '30', min: 0.0001 },
  { f: 'planned', label: 'Plānotās preventīvās apkopes', unit: 'reizes/gadā', ph: '2', min: 0 },
  { f: 'done', label: 'Laikā izpildītās preventīvās apkopes', unit: 'reizes/gadā', ph: '2', min: 0 },
  { f: 'auto', label: 'Automatizācijas sistēma vai attālināti nolasāma uzskaite', type: 'yn', min: 0 },
  { f: 'remote', label: 'Automātiska bojājumu noteikšana un attālināta trauksme', type: 'yn', min: 0 },
  { f: 'detect', label: 'Automātiskas bojājuma konstatēšanas laiks', unit: 'min', ph: '5', min: 0 },
  { f: 'inform', label: 'Patērētāju informēšana par bojājumu', type: 'yn', min: 0 },
  { f: 'affected', label: 'Skarto patērētāju skaits', unit: 'skaits', ph: '0', min: 0 },
  { f: 'restore', label: 'Laiks līdz pilnīgai darbības atjaunošanai', unit: 'h', ph: '5', min: 0 },
  { f: 'critDetect', label: 'Kritiskais laiks bojājuma konstatēšanai', unit: 'min', ph: 'noklusējums' },
  { f: 'critRestore', label: 'Kritiskais laiks pilnīgai darbības atjaunošanai', unit: 'h', ph: 'noklusējums' },
  { f: 'svc', label: 'Iekārtu apkalpošanas izmaksas', unit: 'EUR/MW gadā', ph: '19000', min: 0 },
  {
    f: 'replace',
    label: 'Katla aizstāšanas vai pārbūves izmaksas',
    unit: 'EUR',
    ph: `jauda × ${CFG.damage.replaceCostPerMW}`,
  },
  { f: 'credit', label: 'Pieejamā kredītlīnija avārijas seku novēršanai', unit: 'EUR', ph: '0' },
];
const BOILER_KEYS = ['name', 'cap', 'analyze'].concat(BOILER_FIELDS.map((x) => x.f));

const dmgState = { houses: [], seq: 0 };
function newBoiler(values = {}) {
  const b = { id: 'b' + ++dmgState.seq, name: '', cap: '', analyze: true };
  BOILER_FIELDS.forEach((x) => (b[x.f] = ''));
  return Object.assign(b, values);
}
function newHouse(name = '', boilers = [newBoiler()]) {
  return { id: 'h' + ++dmgState.seq, name, boilers };
}
const findHouse = (hid) => dmgState.houses.find((h) => h.id === hid);
const boilerSelector = (b, f) => `[data-b="${b.id}"][data-f="${f}"]`;

// Rādītāju izvēle un kategoriju svari
const DMG_CATS = [
  { c: 'Sociālā', k: 'S' },
  { c: 'Ekonomiskā', k: 'E' },
  { c: 'Tehniskā', k: 'T' },
];
const INDICATOR_SHORT = {
  1: 'Preventīvās apkopes izpildes īpatsvars',
  2: 'Katla vecums',
  3: 'Automatizācijas sistēmas pieejamība',
  4: 'Attālinātās uzraudzības pieejamība',
  5: 'Laiks līdz bojājuma konstatēšanai',
  6: 'Patērētāju informēšana par bojājumu',
  7: 'Remonta un darbības atjaunošanas izmaksas',
  8: 'Laiks līdz pilnīgai darbības atjaunošanai',
  9: 'Pieejamās ražošanas jaudas īpatsvars',
  10: 'Skarto patērētāju skaits',
  11: 'Maksimālās slodzes nodrošinājuma koeficients',
  12: 'Pieejamās jaudas rezerves īpatsvars',
  13: 'Finanšu līdzekļu pieejamība avārijas seku novēršanai',
};
// noklusējumā kategorijas svars ir proporcionāls tās rādītāju skaitam, tātad visi rādītāji ir vienādi svarīgi
function catDefault(c) {
  return DMG_INDICATORS.filter((i) => i.cat === c).length / DMG_INDICATORS.length;
}
function buildSelection() {
  byId('dmgIndToggles').innerHTML = DMG_CATS.map((g) => {
    const items = DMG_INDICATORS.filter((i) => i.cat === g.c)
      .map((i) => checkbox({ id: `dmg_chk_${i.n}`, label: INDICATOR_SHORT[i.n], checked: true, inline: false }))
      .join('');
    return `<div class="border rounded p-2 bg-white"><h4 class="${CAT_CLASS[g.k]}">${CAT_NAMES[g.k]}</h4>${items}</div>`;
  }).join('');
  byId('dmgWeightSliders').innerHTML = DMG_CATS.map((g) =>
    weightSliderHTML({
      id: `dmg_w_${g.k}`,
      valueId: `dmg_wval_${g.k}`,
      label: CAT_NAMES[g.k],
      cssClass: CAT_CLASS[g.k],
      value: catDefault(g.c),
      step: 'any',
    }),
  ).join('');
  DMG_CATS.forEach((g) =>
    byId('dmg_w_' + g.k).addEventListener('input', (e) => {
      byId('dmg_wval_' + g.k).textContent = parseFloat(e.target.value).toFixed(2);
      updateWeightSum();
    }),
  );
  updateWeightSum();
}
function updateWeightSum() {
  const sum = DMG_CATS.reduce((s, g) => s + parseFloat(byId('dmg_w_' + g.k).value), 0);
  byId('dmg_wsum').textContent = weightSumText(sum);
}
// Rādītāju svari no izvēles; ja nekas nav mainīts, metodikas noklusējuma svari.
function readWeights(errors) {
  const inc = DMG_INDICATORS.map((i) => byId('dmg_chk_' + i.n).checked);
  const cw = {};
  DMG_CATS.forEach((g) => (cw[g.c] = parseFloat(byId('dmg_w_' + g.k).value)));
  const defaults = () => ({ year: dmgDefaultWeights(false), season: dmgDefaultWeights(true) });
  if (inc.every(Boolean) && DMG_CATS.every((g) => Math.abs(cw[g.c] - catDefault(g.c)) < 0.006)) return defaults();
  if (!inc.some(Boolean)) {
    errors.push(
      fieldError(
        'dmg_chk_1',
        'Atzīmējiet vismaz vienu rādītāju, ko iekļaut aprēķinā',
        'Atzīmējiet vismaz vienu rādītāju',
      ),
    );
    return defaults();
  }
  const nInc = {};
  DMG_INDICATORS.forEach((i, k) => {
    if (inc[k]) nInc[i.cat] = (nInc[i.cat] || 0) + 1;
  });
  const tot = DMG_CATS.reduce((s, g) => s + (nInc[g.c] ? cw[g.c] : 0), 0);
  if (!(tot > 0)) {
    errors.push({ message: 'Kategoriju svari: iekļauto rādītāju kategorijām svaru summai jābūt lielākai par 0' });
    return defaults();
  }
  // kategorijas svars dalās vienādi starp tās iekļautajiem rādītājiem
  const w = DMG_INDICATORS.map((i, k) => (inc[k] ? cw[i.cat] / tot / nInc[i.cat] : 0));
  return { year: w, season: w.slice() };
}

export function initDamageView() {
  byId('dmgSysFields').innerHTML = SYS_FIELDS.map((f) =>
    numberField({ id: f.id, label: f.label, unit: f.unit, placeholder: f.ph }),
  ).join('');
  byId('dmgMonthly').innerHTML = DMG_MONTHS.map((name, i) =>
    numberField({ id: monthId(i), label: name, unit: 'MWh', placeholder: MONTH_EXAMPLE[i] }),
  ).join('');
  byId('dmgParams').innerHTML = PARAM_FIELDS.map((f) =>
    numberField({ id: f.id, label: f.label, unit: f.unit, value: CFG.damage.defaults[f.key] }),
  ).join('');
  buildSelection();
  byId('dmgSysFields').addEventListener('input', updateSummary);
  dmgState.houses = [newHouse('', [newBoiler(), newBoiler()])];

  // katlu lauki tiek pārzīmēti, tāpēc vērtības glabājas stāvoklī, nevis formā
  const onEdit = (e) => {
    const t = e.target,
      f = t.dataset.f;
    const h = f && findHouse(t.dataset.h);
    if (!h) return;
    if (f === 'hname') {
      h.name = t.value;
      return;
    }
    const b = h.boilers.find((x) => x.id === t.dataset.b);
    if (!b) return;
    if (f === 'analyze') {
      if (e.type !== 'change') return;
      b.analyze = t.checked;
      renderHouses();
      return;
    }
    b[f] = t.value;
    if (f === 'cap') updateSummary();
  };
  byId('dmgHouses').addEventListener('input', onEdit);
  byId('dmgHouses').addEventListener('change', onEdit);
  renderHouses();
}

function boilerHTML(h, b, bi) {
  const data = (f) => ({ 'data-h': h.id, 'data-b': b.id, 'data-f': f });
  const at = (f) => `data-h="${h.id}" data-b="${b.id}" data-f="${f}"`;
  const fields = !b.analyze
    ? ''
    : '<div class="field-grid mt-2">' +
      BOILER_FIELDS.map((x) =>
        x.type === 'yn'
          ? selectField({ id: `${b.id}_${x.f}`, label: x.label, options: YES_NO, selected: b[x.f], extra: data(x.f) })
          : numberField({
              id: `${b.id}_${x.f}`,
              label: x.label,
              unit: x.unit,
              value: b[x.f],
              placeholder: x.ph,
              extra: data(x.f),
            }),
      ).join('') +
      '</div>';
  return `<div class="border rounded p-2 mb-2 bg-body-tertiary${b.analyze ? '' : ' opacity-75'}">
    <div class="d-flex flex-wrap gap-2 align-items-start">
      <div class="form-check mt-1">
        <input type="checkbox" class="form-check-input" id="${b.id}_analyze" ${at('analyze')} ${b.analyze ? 'checked' : ''}>
        <label class="form-check-label fw-semibold" for="${b.id}_analyze">Analizēt bojājumu</label>
      </div>
      <input type="text" class="form-control form-control-sm flex-grow-1 w-auto" ${at('name')} value="${esc(b.name)}" placeholder="Katls ${bi + 1}" aria-label="Katla nosaukums vai numurs">
      <div class="field cap-input">
        <div class="input-group input-group-sm">
          <input type="number" step="any" class="form-control" ${at('cap')} value="${esc(b.cap)}" placeholder="Jauda" aria-label="Katla jauda, MW">
          <span class="input-group-text">MW</span>
        </div>
      </div>
      <button type="button" class="btn btn-sm btn-outline-primary" data-action="dmgDupBoiler" data-args='["${h.id}","${b.id}"]'>Kopēt</button>
      <button type="button" class="btn btn-sm btn-outline-danger" data-action="dmgRemoveBoiler" data-args='["${h.id}","${b.id}"]'>Dzēst</button>
    </div>
    ${fields}
  </div>`;
}
function renderHouses() {
  byId('dmgHouses').innerHTML =
    dmgState.houses
      .map(
        (h, hi) => `<div class="card card-body mb-3 unit-card">
      <div class="d-flex flex-wrap gap-2 align-items-center mb-2">
        <input type="text" class="form-control form-control-sm fw-semibold flex-grow-1 w-auto" data-h="${h.id}" data-f="hname" value="${esc(h.name)}" placeholder="Katlu māja ${hi + 1}" aria-label="Katlu mājas nosaukums">
        <button type="button" class="btn btn-sm btn-outline-primary" data-action="dmgToggleHouse" data-args='["${h.id}",true]'>Analizēt visus</button>
        <button type="button" class="btn btn-sm btn-outline-primary" data-action="dmgToggleHouse" data-args='["${h.id}",false]'>Neanalizēt nevienu</button>
        <button type="button" class="btn btn-sm btn-outline-danger" data-action="dmgRemoveHouse" data-args='["${h.id}"]'>Dzēst katlu māju</button>
      </div>
      ${h.boilers.map((b, bi) => boilerHTML(h, b, bi)).join('')}
      <div><button type="button" class="btn btn-sm btn-outline-primary" data-action="dmgAddBoiler" data-args='["${h.id}"]'>Pievienot katlu</button></div>
    </div>`,
      )
      .join('') || '<p class="small text-body-secondary">Nav pievienota neviena katlu māja.</p>';
  updateSummary();
}
function updateSummary() {
  const all = dmgState.houses.flatMap((h) => h.boilers);
  const cap = all.reduce((s, b) => s + (parseFloat(b.cap) || 0), 0);
  const total = parseFloat(byId('dmg_totcap').value);
  byId('dmgSummary').textContent =
    `Katlu mājas: ${dmgState.houses.length} · Katli: ${all.length} · Analizējamie bojājuma scenāriji: ${all.filter((b) => b.analyze).length} · Ievadīto katlu jaudu summa: ${cap.toFixed(2)} MW` +
    (isNaN(total) ? '' : ` · Sistēmas kopējā uzstādītā jauda: ${total.toFixed(2)} MW`);
}

export function dmgAddHouse() {
  dmgState.houses.push(newHouse());
  renderHouses();
}
export function dmgRemoveHouse(hid) {
  dmgState.houses = dmgState.houses.filter((h) => h.id !== hid);
  renderHouses();
}
export function dmgAddBoiler(hid) {
  findHouse(hid).boilers.push(newBoiler());
  renderHouses();
}
export function dmgRemoveBoiler(hid, bid) {
  const h = findHouse(hid);
  h.boilers = h.boilers.filter((b) => b.id !== bid);
  renderHouses();
}
export function dmgDupBoiler(hid, bid) {
  const h = findHouse(hid);
  const i = h.boilers.findIndex((b) => b.id === bid);
  const src = h.boilers[i];
  h.boilers.splice(i + 1, 0, newBoiler({ ...src, id: undefined, name: src.name ? src.name + ' (kopija)' : '' }));
  h.boilers[i + 1].id = 'b' + ++dmgState.seq;
  renderHouses();
}
export function dmgToggleHouse(hid, value) {
  findHouse(hid).boilers.forEach((b) => (b.analyze = value));
  renderHouses();
}
export function dmgToggleAll(value) {
  dmgState.houses.forEach((h) => h.boilers.forEach((b) => (b.analyze = value)));
  renderHouses();
}

// Nolasa un pārbauda ievadi; atgriež { errors, sys, params, boilers }.
function collect() {
  const errors = [];
  const read = (id) => (byId(id).value === '' ? NaN : parseFloat(byId(id).value));
  const need = (id, label, min, strict) => {
    const v = read(id);
    if (isNaN(v)) errors.push(fieldError(id, `Sistēmas dati: nav aizpildīts lauks „${label}”`, 'Lauks nav aizpildīts'));
    else if (strict ? v <= min : v < min) {
      const rule = `jābūt ${strict ? 'lielākam par' : 'vismaz'} ${min}`;
      errors.push(fieldError(id, `Sistēmas dati: „${label}” ${rule}`, rule[0].toUpperCase() + rule.slice(1)));
    }
    return v;
  };
  const sys = { period: byId('dmg_period').value };
  SYS_FIELDS.forEach((f) => (sys[f.key] = need(f.id, f.label, f.min, !!f.strict)));
  sys.monthly = DMG_MONTHS.map((name, i) =>
    need(monthId(i), 'Siltumenerģijas patēriņš, ' + name.toLowerCase(), 0, true),
  );
  const params = {};
  PARAM_FIELDS.forEach((f) => (params[f.key] = need(f.id, f.label, 0, true)));
  params.w = readWeights(errors);

  const parse = (v) => (v === '' || v == null ? NaN : parseFloat(v));
  const boilers = [];
  dmgState.houses.forEach((h, hi) => {
    const house = h.name || `Katlu māja ${hi + 1}`;
    h.boilers.forEach((b, bi) => {
      const name = b.name || `Katls ${bi + 1}`;
      const where = `${house} / ${name}`;
      const fail = (f, message, hint) =>
        errors.push({ target: boilerSelector(b, f), message: `${where}: ${message}`, hint });
      const o = { house, label: `${name} (${house})`, analyze: b.analyze, cap: parse(b.cap) };
      if (isNaN(o.cap) || o.cap <= 0) fail('cap', 'norādiet jaudu (MW), lielāku par 0', 'Norādiet jaudu');
      if (b.analyze) {
        BOILER_FIELDS.forEach((x) => {
          o[x.f] = parse(b[x.f]);
          if (x.min == null) return;
          if (isNaN(o[x.f]))
            fail(
              x.f,
              `nav aizpildīts „${x.label}”`,
              x.type === 'yn' ? 'Izvēlieties Jā vai Nē' : 'Lauks nav aizpildīts',
            );
          else if (o[x.f] < x.min)
            fail(x.f, `„${x.label}” nevar būt mazāks par ${x.min}`, `Nevar būt mazāks par ${x.min}`);
        });
        if (isFinite(o.affected) && o.affected > sys.consumers) {
          fail(
            'affected',
            `skarto patērētāju skaits nevar pārsniegt pieslēgto patērētāju skaitu (${sys.consumers})`,
            `Nevar pārsniegt ${sys.consumers}`,
          );
        }
        if (!(o.critDetect > 0)) o.critDetect = params.critDetect;
        if (!(o.critRestore > 0)) o.critRestore = params.critRestore;
      }
      boilers.push(o);
    });
  });
  const capSum = boilers.reduce((s, b) => s + (isNaN(b.cap) ? 0 : b.cap), 0);
  if (sys.totalCap > 0 && capSum > sys.totalCap + 1e-9) {
    errors.push(
      fieldError(
        'dmg_totcap',
        `Ievadīto katlu jaudu summa (${capSum.toFixed(2)} MW) pārsniedz sistēmas kopējo uzstādīto jaudu (${sys.totalCap} MW)`,
        'Mazāka par katlu jaudu summu',
      ),
    );
  }
  if (boilers.length === 0) errors.push({ message: 'Pievienojiet vismaz vienu katlu māju ar katliem.' });
  else if (!boilers.some((b) => b.analyze))
    errors.push({ message: 'Atzīmējiet vismaz vienu katlu, kura bojājumu analizēt.' });
  return { errors, sys, params, boilers };
}

function formatRaw(n, raw) {
  const pct = (x, digits) => (x * 100).toFixed(digits) + ' %';
  switch (n) {
    case 1:
      return pct(raw, 0);
    case 2:
      return raw + ' g.';
    case 3:
    case 4:
    case 6:
      return raw === 1 ? 'Jā' : 'Nē';
    case 5:
      return raw + ' min';
    case 7:
      return Math.round(raw).toLocaleString('lv-LV') + ' EUR';
    case 8:
      return raw + ' h';
    case 9:
    case 12:
    case 13:
      return pct(raw, 1);
    case 10:
      return raw.toFixed(1);
    case 11:
      return raw.toFixed(2);
  }
  return String(raw);
}

const SEASON_ORDER = ['winter', 'spring', 'summer', 'autumn'];
const SEASON_COLOR = { winter: '#2682c2', spring: '#2b9e38', summer: '#f5ba29', autumn: '#a67d52', year: '#575195' };
const BAND_COLOR = { high: '#2b9e38', mid: '#f5ba29', low: '#c94a00', bad: '#cc2626' };
const TABLE = 'table table-sm table-bordered table-striped align-middle';
const RESULT_NOTES = `<details class="small mt-2"><summary>Piezīmes par aprēķinu</summary><ol class="mt-2 mb-0">
  <li>Kopējā uzstādītā jauda ir atsevišķs ievades parametrs, tāpēc rezultāts nav atkarīgs no tā, cik katlu bojājumi izvēlēti analīzei.</li>
  <li>Pieejamās jaudas rezerves īpatsvars ir (pieejamā jauda − vidējā siltumslodze) / pieejamā jauda. Maksimālās siltumslodzes nodrošinājuma koeficients ir pieejamā jauda / maksimālā siltumslodze, ierobežots ar 1.</li>
  <li>Normalizētās vērtības ir ierobežotas diapazonā 0–1.</li>
  <li>Mēneša stundu skaits ņemts pēc novērtējuma gada kalendāra.</li>
  <li>Katla gada ekspluatācijas un apkopes izmaksas (jauda × apkalpošanas izmaksas gadā) ir starpaprēķins; remonta koeficients ir apkalpošanas izmaksas / šīs gada izmaksas.</li>
  <li>Kritiskie laiki katram katlam ņemti no tā ievades; ja lauks tukšs, no metodiskajiem parametriem.</li>
</ol></details>`;

let charts = [];
export function dmgRender() {
  const area = byId('dmgResults');
  charts.forEach((c) => c.destroy());
  charts = [];
  clearErrors(byId('damageView'));
  const col = collect();
  if (col.errors.length) {
    showErrors(area, col.errors);
    return;
  }
  const seasonal = col.sys.period === 'seasons';
  const periods = seasonal ? SEASON_ORDER : ['year'];
  const results = periods.map((p) => ({ p, res: dmgCompute({ ...col.sys, period: p }, col.boilers, col.params) }));
  const res0 = results[0].res;
  const sc0 = res0.scenarios;
  const periodLabel = (p) => DMG_PERIODS[p].label;
  const band = (s, text) => `<span class="badge band-${s.band.key}">${text}</span>`;

  let html = `<div class="alert alert-info">
    <b>Sistēmas kopsavilkums.</b> Kopējā uzstādītā jauda ${num(res0.totalCap, 2)} MW · maksimālā slodze ${num(col.sys.qPeak, 3)} MW ·
    mēneša vidējā slodze ${num(res0.qMinM, 3)}–${num(res0.qMaxM, 3)} MW ·
    vidējā slodze: ${results.map((r) => `${periodLabel(r.p)} ${num(r.res.qPeriod, 3)} MW`).join('; ')} ·
    IC<sub>max</sub> = Q<sub>max</sub>·t·tarifs = ${num(res0.icMax)} EUR · IC<sub>krit</sub> = ${num(res0.icCrit)} EUR (t = ${col.params.t} h, t<sub>krit</sub> = ${col.params.tCrit} h)
  </div>`;

  html += `<h3>Rezultāti pa bojājuma scenārijiem (${sc0.length})</h3><div class="table-responsive"><table class="${TABLE}"><thead>`;
  const scenarioCell = (s) =>
    `<td>${esc(s.label)}<span class="d-block small text-body-secondary">${num(s.cap, 2)} MW</span></td>`;
  if (seasonal) {
    html += `<tr><th rowspan="2">Bojātais katls</th><th rowspan="2">Pieejamā jauda pēc bojājuma, MW</th>
      ${periods.map((p) => `<th colspan="3" class="text-center" style="border-bottom:3px solid ${SEASON_COLOR[p]}">${periodLabel(p)}</th>`).join('')}</tr>
      <tr>${periods.map(() => '<th>1. Zudumi</th><th>2. IC, EUR</th><th>3. Noturība R</th>').join('')}</tr></thead><tbody>
      ${sc0
        .map(
          (s0, i) => `<tr>${scenarioCell(s0)}<td class="text-end">${num(s0.avail, 2)}</td>
        ${results
          .map((r) => {
            const s = r.res.scenarios[i];
            return `<td class="text-end">${num(s.E, 3)}</td><td class="text-end">${num(s.IC)}</td><td class="text-end">${band(s, num(s.R, 3))}</td>`;
          })
          .join('')}</tr>`,
        )
        .join('')}`;
  } else {
    html += `<tr><th>Bojātais katls</th><th>Pieejamā jauda pēc bojājuma, MW</th><th>1. Funkcionalitātes zudumi (0–1)</th>
      <th>2. Ekonomiskie zaudējumi IC, EUR</th><th>3. Relatīvā noturība (0–1)</th><th>Nozīme</th></tr></thead><tbody>
      ${sc0
        .map(
          (
            s,
          ) => `<tr>${scenarioCell(s)}<td class="text-end">${num(s.avail, 2)}</td><td class="text-end">${num(s.E, 3)}</td>
        <td class="text-end">${num(s.IC)}</td><td class="text-end fw-bold">${num(s.R, 3)}</td><td>${band(s, s.band.label)}</td></tr>`,
        )
        .join('')}`;
  }
  html += '</tbody></table></div>';

  html += `<div class="chart-row my-3">
    <div class="chart-box"><canvas id="dmgChartE"></canvas></div>
    <div class="chart-box"><canvas id="dmgChartIC"></canvas></div>
    <div class="chart-box"><canvas id="dmgChartR"></canvas></div>
  </div>
  <p class="small text-body-secondary">Raustītās līnijas diagrammā „3. Relatīvā noturība” ir noturības līmeņu robežas (0,4; 0,6; 0,8).</p>`;

  const bandRows = CFG.bands
    .map((b, i) => {
      const low = isFinite(b.min) ? b.min : 0;
      const high = i === 0 ? 1 : CFG.bands[i - 1].min - 0.01;
      return `<tr><td>${low.toFixed(2)}–${high.toFixed(2)}</td><td><span class="badge band-${b.key}">${b.label}</span></td></tr>`;
    })
    .join('');
  html += `<h3>Interpretācija</h3>
    <table class="${TABLE} w-auto"><thead><tr><th>Relatīvā noturība</th><th>Nozīme</th></tr></thead><tbody>${bandRows}</tbody></table>`;

  html += `<h3>Rādītāji pa scenārijiem</h3>
    <p class="small text-body-secondary">Katrā šūnā: normalizētā vērtība (0–1) un zem tās ievadītā vai aprēķinātā vērtība. Noklusējumā visa gada vērtējumā rādītāju svari ir vienādi (1/13), sezonālajā jaudas rezerves īpatsvaram 0,5 un pārējiem 0,5/12.</p>`;
  results.forEach((r, ri) => {
    const sc = r.res.scenarios;
    const table = `<div class="table-responsive"><table class="${TABLE}"><thead><tr><th>Nr.</th><th>Rādītājs</th><th>Kategorija</th><th>Svars</th>${sc.map((s) => `<th>${esc(s.label)}</th>`).join('')}</tr></thead><tbody>
      ${DMG_INDICATORS.map(
        (ind, i) => `<tr class="${r.res.weights[i] === 0 ? 'excluded' : ''}"><td>${ind.n}</td>
          <td>${ind.name}<span class="d-block small text-body-secondary">${ind.desc}</span></td><td>${ind.cat}</td>
          <td class="text-end">${num(r.res.weights[i], 4)}</td>
          ${sc.map((s) => `<td class="text-end">${num(s.T[i], 3)}<span class="d-block small text-body-secondary">${formatRaw(ind.n, s.raw[i])}</span></td>`).join('')}</tr>`,
      ).join('')}
      <tr class="total-row"><td></td><td>Funkcionalitāte F (svērtā summa)</td><td></td><td></td>${sc.map((s) => `<td class="text-end">${num(s.F, 3)}</td>`).join('')}</tr>
    </tbody></table></div>`;
    html += seasonal
      ? `<details class="my-2" ${ri === 0 ? 'open' : ''}><summary>${periodLabel(r.p)}</summary>${table}</details>`
      : table;
  });
  html += RESULT_NOTES;
  EXPORT.dmg = { title: '3. Noturība pie siltuma avota bojājuma', col, results };
  area.innerHTML = html + exportBarHTML('dmg');

  // sezonālajā skatā katram scenārijam ir četras kolonnas, pa vienai katrai sezonai
  const labels = sc0.map((s) => (s.label.length > 26 ? s.label.slice(0, 25) + '…' : s.label));
  const options = (title, yTitle, max, legend) => ({
    responsive: true,
    maintainAspectRatio: false,
    scales: { y: { beginAtZero: true, ...(max ? { max } : {}), title: { display: true, text: yTitle } } },
    plugins: {
      legend: { display: legend, labels: { boxWidth: 12, filter: (item) => !!item.text } },
      title: { display: true, text: title },
    },
  });
  const bars = (field, color) =>
    results.map((r) => ({
      type: 'bar',
      label: seasonal ? periodLabel(r.p) : '',
      data: r.res.scenarios.map((s) => s[field]),
      backgroundColor: color || SEASON_COLOR[r.p],
    }));
  const chart = (id, cfg) => {
    const c = makeChart(id, cfg);
    if (c) charts.push(c);
  };
  chart('dmgChartE', {
    type: 'bar',
    data: { labels, datasets: bars('E', seasonal ? null : BAND_COLOR.bad) },
    options: options('1. Funkcionalitātes zudumi', 'indekss (0–1)', 1, seasonal),
  });
  chart('dmgChartIC', {
    type: 'bar',
    data: { labels, datasets: bars('IC', seasonal ? null : '#f25c05') },
    options: options('2. Ekonomiskie zaudējumi', 'EUR', null, true),
  });
  const resilience = results.map((r) => ({
    type: 'bar',
    label: seasonal ? periodLabel(r.p) : '',
    data: r.res.scenarios.map((s) => s.R),
    backgroundColor: seasonal ? SEASON_COLOR[r.p] : r.res.scenarios.map((s) => BAND_COLOR[s.band.key]),
  }));
  const limits = [0.4, 0.6, 0.8].map((v, k) => ({
    type: 'line',
    label: k === 0 ? 'Noturības līmeņu robežas (0,4 / 0,6 / 0,8)' : '',
    data: sc0.map(() => v),
    borderColor: '#9e9e9e',
    borderDash: [3, 3],
    pointRadius: 0,
    borderWidth: 1,
  }));
  chart('dmgChartR', {
    type: 'bar',
    data: { labels, datasets: [...resilience, ...limits] },
    options: options('3. Relatīvā noturība', 'indekss (0–1)', 1, true),
  });
}

function setSystem(values) {
  SYS_FIELDS.forEach((f) => (byId(f.id).value = values[f.key] ?? ''));
  (values.monthly || []).forEach((v, i) => (byId(monthId(i)).value = v ?? ''));
  if (values.period) byId('dmg_period').value = values.period;
}

export function dmgLoadExample() {
  const text = (v) => (v == null ? '' : String(v));
  clearErrors(byId('damageView'));
  setSystem(DMG_EXAMPLE.sys);
  const boilers = DMG_EXAMPLE.boilers.map((b) => {
    const values = { name: b.name, cap: text(b.cap), analyze: b.analyze };
    BOILER_FIELDS.forEach((x) => (values[x.f] = text(b[x.f])));
    return newBoiler(values);
  });
  dmgState.houses = [newHouse('Katlu māja 1', boilers)];
  renderHouses();
  byId('dmgResults').innerHTML =
    '<p class="small text-body-secondary">Piemēra dati ielādēti. Nospiediet „Aprēķināt noturību”. 2. sadaļā var izvēlēties rezultātus pa sezonām vai pēc visa gada vidējās slodzes.</p>';
}

// Ievaddatu saglabāšana un ielāde (CSV): sistēmas dati, parametri, katlu mājas un katli.
const SYSTEM_SECTION = 'sistēma';
const HOUSE_SECTION = /^katlu māja (\d+)$/i;
const BOILER_SECTION = /^katlu māja (\d+), katls (\d+)$/i;
const monthKey = (i) => 'm' + (i + 1);
export const damageInputs = {
  messageId: 'dmgMsg',
  collect() {
    const rows = [];
    const add = (section, key, value, note) => rows.push({ section, key, value, note });
    const number = (v) => (v === '' || isNaN(parseFloat(v)) ? '' : parseFloat(v));
    SYS_FIELDS.forEach((f) => add(SYSTEM_SECTION, f.key, number(byId(f.id).value), `${f.label} (${f.unit})`));
    add(SYSTEM_SECTION, 'period', byId('dmg_period').value, 'Vidējās slodzes periods: seasons vai year');
    DMG_MONTHS.forEach((name, i) =>
      add(
        SYSTEM_SECTION,
        monthKey(i),
        number(byId(monthId(i)).value),
        `Siltumenerģijas patēriņš, ${name.toLowerCase()} (MWh)`,
      ),
    );
    PARAM_FIELDS.forEach((f) => add(SYSTEM_SECTION, f.key, number(byId(f.id).value), `${f.label} (${f.unit})`));
    dmgState.houses.forEach((h, hi) => {
      add(`katlu māja ${hi + 1}`, 'name', h.name, 'Katlu mājas nosaukums');
      h.boilers.forEach((b, bi) => {
        const section = `katlu māja ${hi + 1}, katls ${bi + 1}`;
        add(section, 'name', b.name, 'Katla nosaukums');
        add(section, 'cap', number(b.cap), 'Katla jauda (MW)');
        add(section, 'analyze', b.analyze ? 1 : 0, 'Analizēt bojājumu: 1 – jā, 0 – nē');
        BOILER_FIELDS.forEach((x) =>
          add(section, x.f, number(b[x.f]), x.label + (x.unit ? ` (${x.unit})` : ': 1 – jā, 0 – nē')),
        );
      });
    });
    return rows;
  },
  apply(rows) {
    const errors = [];
    const text = (raw) => (raw === '' || raw == null || isNaN(toNumber(raw)) ? '' : String(toNumber(raw)));
    const houses = new Map(); // numurs → katlu māja
    const house = (n) => {
      if (!houses.has(n)) houses.set(n, newHouse('', []));
      return houses.get(n);
    };
    let system = false;
    bySection(rows).forEach(({ section, values }) => {
      if (section === SYSTEM_SECTION) {
        system = true;
        Object.entries(values).forEach(([key, raw]) => {
          const field = SYS_FIELDS.concat(PARAM_FIELDS).find((f) => f.key === key);
          const month = /^m(\d+)$/.exec(key);
          if (field) byId(field.id).value = text(raw);
          else if (month && +month[1] >= 1 && +month[1] <= 12) byId(monthId(+month[1] - 1)).value = text(raw);
          else if (key === 'period' && (raw === 'seasons' || raw === 'year')) byId('dmg_period').value = raw;
          else errors.push(`sistēma: nezināms lauks vai vērtība „${key}”`);
        });
      } else if (HOUSE_SECTION.test(section)) {
        house(+HOUSE_SECTION.exec(section)[1]).name = values.name || '';
      } else if (BOILER_SECTION.test(section)) {
        const [, hn, bn] = BOILER_SECTION.exec(section);
        const b = { name: values.name || '', cap: text(values.cap), analyze: toNumber(values.analyze) !== 0 };
        Object.keys(values)
          .filter((k) => !BOILER_KEYS.includes(k))
          .forEach((k) => errors.push(`${section}: nezināms lauks „${k}”`));
        BOILER_FIELDS.forEach((x) => (b[x.f] = text(values[x.f])));
        house(+hn).boilers[+bn - 1] = newBoiler(b);
      } else errors.push(`nezināma sadaļa „${section}”`);
    });
    if (houses.size) {
      dmgState.houses = [...houses.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([, h]) => ({ ...h, boilers: h.boilers.filter(Boolean) }));
    }
    renderHouses();
    clearErrors(byId('damageView'));
    const loaded = system || houses.size ? `Ielādēti sistēmas dati un katlu mājas: ${dmgState.houses.length}.` : '';
    if (!loaded) errors.push('Failā nav ne sistēmas, ne katlu datu.');
    return { loaded, errors };
  },
};
