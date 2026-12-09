// 3. modulis: noturība, ja bojāts kāds no katliem.
import { CFG } from '../../data/config.js';
import { DMG_EXAMPLE } from '../../data/examples.js';
import { CAT_CLASS, CAT_NAMES } from '../../data/indicators.js';
import {
  DMG_INDICATORS,
  DMG_MONTHS,
  DMG_PERIODS,
  dmgBand,
  dmgComputeScenario,
  dmgDefaultWeights,
} from '../../calc/damage.js';
import { bySection, toNumber } from '../../io/inputCsv.js';
import { esc, numberField, selectField, YES_NO } from '../html.js';
import { num } from '../format.js';
import { weightSliderHTML, weightSumText } from '../fields.js';
import { checkbox } from '../html.js';
import { EXPORT, exportBarHTML } from '../csv.js';
import { makeChart } from '../charts.js';
import { clearErrors, showErrors, fieldError } from '../validation.js';

const byId = (id) => document.getElementById(id);

// Kopīgie dati visiem scenārijiem. min: mazākā pieļaujamā vērtība; strict: jābūt lielākam par min
const SYS_FIELDS = [
  { key: 'year', id: 'dmg_year', label: 'Novērtējuma gads', unit: 'gads', ph: 2022, min: 1900, strict: true },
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
// Tīkla slodze: scenārijam (savienots tīkls) vai katlu mājai (nesavienots tīkls). tip – skaidrojuma atslēga.
const LOAD_FIELDS = [
  { key: 'qPeak', tip: 'dmg_qpeak', label: 'Esošā maksimālā siltumslodze', unit: 'MW', ph: 3, min: 0, strict: true },
  {
    key: 'totalCap',
    tip: 'dmg_totcap',
    label: 'Kopējā uzstādītā siltuma ražošanas jauda',
    unit: 'MW',
    ph: 'katlu jaudu summa',
    optional: true,
  },
  { key: 'consumers', tip: 'dmg_n', label: 'Pieslēgto patērētāju skaits', unit: 'skaits', ph: 30, min: 0 },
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

// Katla lauki. min norādīts obligātajiem laukiem; pārējie ir neobligāti.
const BOILER_FIELDS = [
  { f: 'year', label: 'Uzstādīšanas gads', unit: 'gads', ph: '2020', min: 1900 },
  { f: 'ageLimit', label: 'Katla vecuma kritiskā robežvērtība', unit: 'gadi', ph: '30', min: 0.0001 },
  { f: 'planned', label: 'Plānotās preventīvās apkopes', unit: 'reizes/gadā', ph: '2', min: 0 },
  { f: 'done', label: 'Laikā izpildītās preventīvās apkopes', unit: 'reizes/gadā', ph: '2', min: 0 },
  { f: 'auto', label: 'Automatizācijas sistēma vai attālināti nolasāma uzskaite', type: 'yn', min: 0 },
  { f: 'remote', label: 'Automātiska bojājumu noteikšana un attālināta trauksme', type: 'yn', min: 0 },
  { f: 'detect', label: 'Vidējais bojājuma konstatēšanas laiks', unit: 'min', ph: '5', min: 0 },
  { f: 'inform', label: 'Patērētāju informēšana par bojājumu', type: 'yn', min: 0 },
  { f: 'affected', label: 'Skarto patērētāju skaits', unit: 'skaits', ph: 'aprēķina automātiski', def: true },
  { f: 'restore', label: 'Laiks līdz pilnīgai darbības atjaunošanai', unit: 'h', ph: '5', min: 0 },
  {
    f: 'critDetect',
    label: 'Kritiskais laiks bojājuma konstatēšanai',
    unit: 'min',
    ph: 'no metodiskajiem parametriem',
    def: true,
  },
  {
    f: 'critRestore',
    label: 'Kritiskais laiks pilnīgai darbības atjaunošanai',
    unit: 'h',
    ph: 'no metodiskajiem parametriem',
    def: true,
  },
  { f: 'svc', label: 'Iekārtu apkalpošanas izmaksas', unit: 'EUR/MW gadā', ph: '19000', min: 0 },
  {
    f: 'replace',
    label: 'Katla aizstāšanas vai pārbūves izmaksas',
    unit: 'EUR',
    ph: `jauda × ${CFG.damage.replaceCostPerMW}`,
    def: true,
  },
  { f: 'credit', label: 'Pieejamā kredītlīnija avārijas seku novēršanai', unit: 'EUR', ph: '0', def: true },
];
const BOILER_KEYS = ['name', 'cap', 'analyze'].concat(BOILER_FIELDS.map((x) => x.f));
const LOAD_KEYS = LOAD_FIELDS.map((f) => f.key).concat(DMG_MONTHS.map((_, i) => 'm' + (i + 1)));

// Stāvoklis: scenāriji → katlu mājas → katli. Formas lauki tiek pārzīmēti, tāpēc vērtības glabājas šeit (kā teksts).
const dmgState = { scenarios: [], seq: 0 };
const nextId = (p) => p + ++dmgState.seq;
function newLoad(values = {}) {
  const l = { monthly: Array(12).fill('') };
  LOAD_FIELDS.forEach((f) => (l[f.key] = ''));
  return Object.assign(l, values, { monthly: (values.monthly || l.monthly).slice() });
}
function newBoiler(values = {}) {
  const b = { name: '', cap: '', analyze: true };
  BOILER_FIELDS.forEach((x) => (b[x.f] = ''));
  return Object.assign(b, values, { id: nextId('b') });
}
function newHouse(name = '', boilers = [newBoiler()], load = newLoad()) {
  return { id: nextId('h'), name, boilers, load };
}
function newScenario({ name = '', desc = '', connected = true, load = newLoad(), houses = [newHouse()] } = {}) {
  return { id: nextId('s'), name, desc, connected, load, houses };
}
function cloneScenario(s) {
  return newScenario({
    name: s.name ? s.name + ' (kopija)' : '',
    desc: s.desc,
    connected: s.connected,
    load: newLoad(s.load),
    houses: s.houses.map((h) =>
      newHouse(
        h.name,
        h.boilers.map((b) => newBoiler({ ...b })),
        newLoad(h.load),
      ),
    ),
  });
}
const findScn = (sid) => dmgState.scenarios.find((s) => s.id === sid);
const findHouse = (sid, hid) => findScn(sid)?.houses.find((h) => h.id === hid);
const boilerSelector = (b, f) => `[data-b="${b.id}"][data-f="${f}"]`;
const loadId = (owner, key) => `${owner.id}_${key}`;
const scnName = (s, si) => s.name || `Scenārijs ${si + 1}`;
const houseName = (h, hi) => h.name || `Katlu māja ${hi + 1}`;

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
function setCatWeights(valueOf) {
  DMG_CATS.forEach((g) => {
    const v = valueOf(g);
    byId('dmg_w_' + g.k).value = v;
    byId('dmg_wval_' + g.k).textContent = v.toFixed(2);
  });
  updateWeightSum();
}
// Vienādi kategoriju svari (katrai kategorijai 1/3)
export function dmgEqualWeights() {
  setCatWeights(() => 1 / DMG_CATS.length);
}
// Metodikas noklusējums: katram rādītājam vienāds svars (kategorijas svars ∝ rādītāju skaitam)
export function dmgDefaultCatWeights() {
  setCatWeights((g) => catDefault(g.c));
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
  byId('dmgParams').innerHTML = PARAM_FIELDS.map((f) =>
    numberField({ id: f.id, label: f.label, unit: f.unit, value: CFG.damage.defaults[f.key] }),
  ).join('');
  buildSelection();
  dmgState.scenarios = [newScenario({ houses: [newHouse('', [newBoiler(), newBoiler()])] })];

  const onEdit = (e) => {
    const t = e.target,
      d = t.dataset;
    const s = d.s && findScn(d.s);
    if (!s) return;
    const h = d.h ? s.houses.find((x) => x.id === d.h) : null;
    if (d.l) {
      const load = (h || s).load,
        m = /^m(\d+)$/.exec(d.l);
      if (m) load.monthly[+m[1] - 1] = t.value;
      else load[d.l] = t.value;
      return;
    }
    if (d.f === 'sname') s.name = t.value;
    else if (d.f === 'sdesc') s.desc = t.value;
    else if (d.f === 'dmg_conn') {
      if (e.type !== 'change') return;
      s.connected = t.value === '1';
      // vienai katlu mājai slodze ir tā pati, kas tīklam: pārnes, lai nav jāievada vēlreiz
      if (s.houses.length === 1) {
        const [from, to] = s.connected ? [s.houses[0], s] : [s, s.houses[0]];
        if (loadEmpty(to.load)) to.load = newLoad(from.load);
      }
      renderScenarios();
    } else if (d.f === 'hname' && h) h.name = t.value;
    else if (h && d.b) {
      const b = h.boilers.find((x) => x.id === d.b);
      if (!b) return;
      if (d.f === 'analyze') {
        if (e.type !== 'change') return;
        b.analyze = t.checked;
        renderScenarios();
        return;
      }
      b[d.f] = t.value;
      if (d.f === 'cap') updateSummary(s);
    }
  };
  byId('dmgScenarios').addEventListener('input', onEdit);
  byId('dmgScenarios').addEventListener('change', onEdit);
  // noklusējuma sadaļas atvēršana saglabājas, pārzīmējot formu („toggle” neizplatās, tāpēc capture)
  byId('dmgScenarios').addEventListener(
    'toggle',
    (e) => {
      const id = e.target.dataset?.defs;
      if (!id) return;
      for (const s of dmgState.scenarios)
        for (const h of s.houses) for (const b of h.boilers) if (b.id === id) b.defOpen = e.target.open;
    },
    true,
  );
  renderScenarios();
}

// Slodzes lauki: data-l – lauka atslēga stāvoklī, data-f – skaidrojuma atslēga.
function loadHTML(s, owner) {
  const data = (key, tip) => ({
    'data-s': s.id,
    'data-h': owner === s ? null : owner.id,
    'data-l': key,
    'data-f': tip,
  });
  const fields = LOAD_FIELDS.map((f) =>
    numberField({
      id: loadId(owner, f.key),
      label: f.label,
      unit: f.unit,
      value: owner.load[f.key],
      placeholder: f.ph,
      extra: data(f.key, f.tip),
    }),
  ).join('');
  const months = DMG_MONTHS.map((name, i) =>
    numberField({
      id: loadId(owner, 'm' + (i + 1)),
      label: name,
      unit: 'MWh',
      value: owner.load.monthly[i],
      placeholder: MONTH_EXAMPLE[i],
      extra: data('m' + (i + 1), 'dmg_m'),
    }),
  ).join('');
  return `<div class="field-grid">${fields}</div>
    <div class="fw-semibold small mt-2 mb-1">Siltumenerģijas gala patēriņš pa mēnešiem (MWh)</div>
    <div class="field-grid narrow">${months}</div>`;
}

function boilerHTML(s, h, b, bi) {
  const data = (f) => ({ 'data-s': s.id, 'data-h': h.id, 'data-b': b.id, 'data-f': f });
  const at = (f) => `data-s="${s.id}" data-h="${h.id}" data-b="${b.id}" data-f="${f}"`;
  const args = (...a) => esc(JSON.stringify(a));
  const field = (x) =>
    x.type === 'yn'
      ? selectField({ id: `${b.id}_${x.f}`, label: x.label, options: YES_NO, selected: b[x.f], extra: data(x.f) })
      : numberField({
          id: `${b.id}_${x.f}`,
          label: x.label,
          unit: x.unit,
          value: b[x.f],
          placeholder: x.ph,
          extra: data(x.f),
        });
  // lauki ar noklusējuma vērtību ir atsevišķā izvēršamā sadaļā; tā ir atvērta, ja kāds no tiem aizpildīts
  const defs = BOILER_FIELDS.filter((x) => x.def);
  const changed = defs.filter((x) => String(b[x.f] ?? '') !== '').length;
  const fields = !b.analyze
    ? ''
    : `<div class="field-grid mt-2">${BOILER_FIELDS.filter((x) => !x.def)
        .map(field)
        .join('')}</div>
      <details class="mt-2" data-defs="${b.id}" ${changed || b.defOpen ? 'open' : ''}>
        <summary class="small">Noklusējuma vērtības${changed ? ` (mainītas: ${changed})` : ''}</summary>
        <p class="small text-body-secondary mt-1 mb-1">Ja lauks atstāts tukšs, rīks izmanto noklusējuma vērtību vai aprēķina to pats. Mainiet tikai tad, ja zināt precīzāku vērtību šim katlam.</p>
        <div class="field-grid">${defs.map(field).join('')}</div>
      </details>`;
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
      <button type="button" class="btn btn-sm btn-outline-primary" data-action="dmgDupBoiler" data-args="${args(s.id, h.id, b.id)}">Kopēt</button>
      <button type="button" class="btn btn-sm btn-outline-danger" data-action="dmgRemoveBoiler" data-args="${args(s.id, h.id, b.id)}">Dzēst</button>
    </div>
    ${fields}
  </div>`;
}
function houseHTML(s, h, hi) {
  const args = (...a) => esc(JSON.stringify(a));
  return `<div class="card card-body mb-3 unit-card">
    <div class="d-flex flex-wrap gap-2 align-items-center mb-2">
      <input type="text" class="form-control form-control-sm fw-semibold flex-grow-1 w-auto" data-s="${s.id}" data-h="${h.id}" data-f="hname" value="${esc(h.name)}" placeholder="Katlu māja ${hi + 1}" aria-label="Katlu mājas nosaukums">
      <button type="button" class="btn btn-sm btn-outline-primary" data-action="dmgToggleHouse" data-args="${args(s.id, h.id, true)}">Analizēt visus</button>
      <button type="button" class="btn btn-sm btn-outline-primary" data-action="dmgToggleHouse" data-args="${args(s.id, h.id, false)}">Neanalizēt nevienu</button>
      <button type="button" class="btn btn-sm btn-outline-danger" data-action="dmgRemoveHouse" data-args="${args(s.id, h.id)}">Dzēst katlu māju</button>
    </div>
    ${
      s.connected
        ? ''
        : `<div class="border rounded p-2 mb-2 bg-white"><div class="fw-semibold mb-1">Katlu mājas tīkla slodze un patērētāji</div>${loadHTML(s, h)}</div>`
    }
    ${h.boilers.map((b, bi) => boilerHTML(s, h, b, bi)).join('')}
    <div><button type="button" class="btn btn-sm btn-outline-primary" data-action="dmgAddBoiler" data-args="${args(s.id, h.id)}">Pievienot katlu</button></div>
  </div>`;
}
function scenarioHTML(s, si) {
  const args = (...a) => esc(JSON.stringify(a));
  const one = dmgState.scenarios.length === 1;
  return `<div class="card card-body mb-3 unit-card scenario" id="${s.id}_card">
    <div class="d-flex flex-wrap gap-2 align-items-center mb-2">
      <input type="text" class="form-control fw-semibold flex-grow-1 w-auto" data-s="${s.id}" data-f="sname" value="${esc(s.name)}" placeholder="Scenārijs ${si + 1}" aria-label="Scenārija nosaukums">
      <button type="button" class="btn btn-sm btn-outline-primary" data-action="dmgDupScenario" data-args="${args(s.id)}">Kopēt scenāriju</button>
      ${one ? '' : `<button type="button" class="btn btn-sm btn-outline-danger" data-action="dmgRemoveScenario" data-args="${args(s.id)}">Dzēst scenāriju</button>`}
    </div>
    <input type="text" class="form-control form-control-sm mb-2" data-s="${s.id}" data-f="sdesc" value="${esc(s.desc)}" placeholder="Apraksts (neobligāti), piemēram, „tīkli savienoti, gāzes katls likvidēts”" aria-label="Scenārija apraksts">
    <div class="field-grid">
      ${selectField({
        id: `${s.id}_conn`,
        label: 'Vai katlu mājas ir savienotas vienā siltumtīklā?',
        options: [
          { value: '1', text: 'Jā – viens tīkls, kopēja siltumslodze' },
          { value: '0', text: 'Nē – katrai katlu mājai savs tīkls un sava siltumslodze' },
        ],
        selected: s.connected ? '1' : '0',
        extra: { 'data-s': s.id, 'data-f': 'dmg_conn' },
        wrap: { class: 'field full' },
      })}
    </div>
    ${
      s.connected
        ? `<div class="border rounded p-2 my-2 bg-white"><div class="fw-semibold mb-1">Tīkla slodze un patērētāji</div>${loadHTML(s, s)}</div>`
        : '<p class="small text-body-secondary my-2">Katla bojājumu sedz tikai tās pašas katlu mājas katli. Slodzi un patērētājus ievadiet pie katras katlu mājas.</p>'
    }
    <h4 class="mt-2">Katlu mājas un katli</h4>
    ${s.houses.map((h, hi) => houseHTML(s, h, hi)).join('') || '<p class="small text-body-secondary">Nav pievienota neviena katlu māja.</p>'}
    <div class="d-flex flex-wrap gap-2">
      <button type="button" class="btn btn-sm btn-outline-primary" data-action="dmgAddHouse" data-args="${args(s.id)}">Pievienot katlu māju</button>
      <button type="button" class="btn btn-sm btn-outline-primary" data-action="dmgToggleScenario" data-args="${args(s.id, true)}">Analizēt visus katlus</button>
      <button type="button" class="btn btn-sm btn-outline-primary" data-action="dmgToggleScenario" data-args="${args(s.id, false)}">Neanalizēt nevienu</button>
    </div>
    <div class="small text-body-secondary mt-2" id="${s.id}_sum"></div>
  </div>`;
}
function renderScenarios() {
  byId('dmgScenarios').innerHTML = dmgState.scenarios.map(scenarioHTML).join('');
  dmgState.scenarios.forEach(updateSummary);
}
function updateSummary(s) {
  const all = s.houses.flatMap((h) => h.boilers);
  const cap = all.reduce((t, b) => t + (parseFloat(b.cap) || 0), 0);
  const el = byId(s.id + '_sum');
  if (el)
    el.textContent = `Katlu mājas: ${s.houses.length} · Katli: ${all.length} · Analizējamie bojājumi: ${all.filter((b) => b.analyze).length} · Ievadīto katlu jaudu summa: ${cap.toFixed(2)} MW`;
}

export function dmgAddScenario() {
  dmgState.scenarios.push(newScenario());
  renderScenarios();
}
export function dmgDupScenario(sid) {
  const i = dmgState.scenarios.findIndex((s) => s.id === sid);
  const copy = cloneScenario(dmgState.scenarios[i]);
  dmgState.scenarios.splice(i + 1, 0, copy);
  renderScenarios();
  byId(copy.id + '_card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
export function dmgRemoveScenario(sid) {
  dmgState.scenarios = dmgState.scenarios.filter((s) => s.id !== sid);
  if (!dmgState.scenarios.length) dmgState.scenarios.push(newScenario());
  renderScenarios();
}
export function dmgAddHouse(sid) {
  findScn(sid).houses.push(newHouse());
  renderScenarios();
}
export function dmgRemoveHouse(sid, hid) {
  const s = findScn(sid);
  s.houses = s.houses.filter((h) => h.id !== hid);
  renderScenarios();
}
export function dmgAddBoiler(sid, hid) {
  findHouse(sid, hid).boilers.push(newBoiler());
  renderScenarios();
}
export function dmgRemoveBoiler(sid, hid, bid) {
  const h = findHouse(sid, hid);
  h.boilers = h.boilers.filter((b) => b.id !== bid);
  renderScenarios();
}
export function dmgDupBoiler(sid, hid, bid) {
  const h = findHouse(sid, hid);
  const i = h.boilers.findIndex((b) => b.id === bid);
  const src = h.boilers[i];
  h.boilers.splice(i + 1, 0, newBoiler({ ...src, name: src.name ? src.name + ' (kopija)' : '' }));
  renderScenarios();
}
export function dmgToggleHouse(sid, hid, value) {
  findHouse(sid, hid).boilers.forEach((b) => (b.analyze = value));
  renderScenarios();
}
export function dmgToggleScenario(sid, value) {
  findScn(sid).houses.forEach((h) => h.boilers.forEach((b) => (b.analyze = value)));
  renderScenarios();
}
export function dmgToggleAll(value) {
  dmgState.scenarios.forEach((s) => s.houses.forEach((h) => h.boilers.forEach((b) => (b.analyze = value))));
  renderScenarios();
}

// Nolasa un pārbauda ievadi; atgriež { errors, shared, params, scenarios } (scenāriji ar skaitļiem, kā dmgComputeScenario).
function collect() {
  const errors = [];
  const parse = (v) => (v === '' || v == null ? NaN : parseFloat(v));
  const rule = (min, strict) => `jābūt ${strict ? 'lielākam par' : 'vismaz'} ${min}`;
  const check = (v, label, min, strict, target, where) => {
    const fail = (message, hint) => errors.push({ target, message: `${where}: ${message}`, hint });
    if (isNaN(v)) fail(`nav aizpildīts lauks „${label}”`, 'Lauks nav aizpildīts');
    else if (strict ? v <= min : v < min) {
      const r = rule(min, strict);
      fail(`„${label}” ${r}`, r[0].toUpperCase() + r.slice(1));
    }
    return v;
  };
  const shared = { period: byId('dmg_period').value };
  SYS_FIELDS.forEach(
    (f) => (shared[f.key] = check(parse(byId(f.id).value), f.label, f.min, !!f.strict, '#' + f.id, 'Kopīgie dati')),
  );
  const params = {};
  PARAM_FIELDS.forEach(
    (f) => (params[f.key] = check(parse(byId(f.id).value), f.label, 0, true, '#' + f.id, 'Metodiskie parametri')),
  );
  params.w = readWeights(errors);

  const readLoad = (owner, where) => {
    const sel = (key) => '#' + CSS.escape(loadId(owner, key));
    const l = {};
    LOAD_FIELDS.forEach((f) => {
      const v = parse(owner.load[f.key]);
      l[f.key] = f.optional ? (v > 0 ? v : NaN) : check(v, f.label, f.min, !!f.strict, sel(f.key), where);
      if (f.optional && !isNaN(v) && v <= 0)
        errors.push({ target: sel(f.key), message: `${where}: „${f.label}” jābūt lielākam par 0`, hint: 'Jābūt > 0' });
    });
    l.monthly = DMG_MONTHS.map((name, i) =>
      check(
        parse(owner.load.monthly[i]),
        'Siltumenerģijas patēriņš, ' + name.toLowerCase(),
        0,
        true,
        sel('m' + (i + 1)),
        where,
      ),
    );
    return l;
  };
  const readBoiler = (b, bi, house, where0, consumers) => {
    const name = b.name || `Katls ${bi + 1}`;
    const where = `${where0} / ${name}`;
    const fail = (f, message, hint) =>
      errors.push({ target: boilerSelector(b, f), message: `${where}: ${message}`, hint });
    const o = { house, label: `${name} (${house})`, analyze: b.analyze, cap: parse(b.cap) };
    if (isNaN(o.cap) || o.cap <= 0) fail('cap', 'norādiet jaudu (MW), lielāku par 0', 'Norādiet jaudu');
    if (b.analyze) {
      BOILER_FIELDS.forEach((x) => {
        o[x.f] = parse(b[x.f]);
        if (x.min == null) return;
        if (isNaN(o[x.f]))
          fail(x.f, `nav aizpildīts „${x.label}”`, x.type === 'yn' ? 'Izvēlieties Jā vai Nē' : 'Lauks nav aizpildīts');
        else if (o[x.f] < x.min)
          fail(x.f, `„${x.label}” nevar būt mazāks par ${x.min}`, `Nevar būt mazāks par ${x.min}`);
      });
      if (o.affected < 0) fail('affected', 'skarto patērētāju skaits nevar būt negatīvs', 'Nevar būt negatīvs');
      else if (o.affected > consumers)
        fail(
          'affected',
          `skarto patērētāju skaits nevar pārsniegt pieslēgto patērētāju skaitu (${consumers})`,
          `Nevar pārsniegt ${consumers}`,
        );
      if (!(o.critDetect > 0)) o.critDetect = params.critDetect;
      if (!(o.critRestore > 0)) o.critRestore = params.critRestore;
    }
    return o;
  };

  const scenarios = dmgState.scenarios.map((s, si) => {
    const sn = scnName(s, si);
    const load = s.connected ? readLoad(s, sn) : null;
    const houses = s.houses.map((h, hi) => {
      const hn = houseName(h, hi);
      const hl = s.connected ? null : readLoad(h, `${sn} / ${hn}`);
      const consumers = (hl || load).consumers;
      return {
        name: hn,
        load: hl,
        boilers: h.boilers.map((b, bi) => readBoiler(b, bi, hn, `${sn} / ${hn}`, consumers)),
      };
    });
    const out = { name: sn, desc: s.desc, connected: s.connected, load, houses };
    // katlu jaudu summa nedrīkst pārsniegt tīkla kopējo uzstādīto jaudu
    const capCheck = (owner, l, boilers, where) => {
      const sum = boilers.reduce((t, b) => t + (isNaN(b.cap) ? 0 : b.cap), 0);
      if (l.totalCap > 0 && sum > l.totalCap + 1e-9)
        errors.push(
          fieldError(
            loadId(owner, 'totalCap'),
            `${where}: ievadīto katlu jaudu summa (${sum.toFixed(2)} MW) pārsniedz kopējo uzstādīto jaudu (${l.totalCap} MW)`,
            'Mazāka par katlu jaudu summu',
          ),
        );
    };
    if (s.connected)
      capCheck(
        s,
        load,
        houses.flatMap((h) => h.boilers),
        sn,
      );
    else s.houses.forEach((h, hi) => capCheck(h, houses[hi].load, houses[hi].boilers, `${sn} / ${houses[hi].name}`));
    const all = houses.flatMap((h) => h.boilers);
    if (!all.length) errors.push({ message: `${sn}: pievienojiet vismaz vienu katlu māju ar katliem.` });
    else if (!all.some((b) => b.analyze))
      errors.push({ message: `${sn}: atzīmējiet vismaz vienu katlu, kura bojājumu analizēt.` });
    return out;
  });
  return { errors, shared, params, scenarios };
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
      return String(Math.round(raw));
    case 11:
      return raw.toFixed(2);
  }
  return String(raw);
}

const SEASON_ORDER = ['winter', 'spring', 'summer', 'autumn'];
const SEASON_COLOR = { winter: '#2682c2', spring: '#2b9e38', summer: '#f5ba29', autumn: '#a67d52', year: '#575195' };
const BAND_COLOR = { high: '#2b9e38', mid: '#f5ba29', low: '#c94a00', bad: '#cc2626' };
const SCN_COLORS = ['#2682c2', '#c94a00', '#2b9e38', '#575195', '#a67d52', '#cc2626', '#f5ba29', '#4d4d4d'];
const TABLE = 'table table-sm table-bordered table-striped align-middle';
const RESULT_NOTES = `<details class="small mt-2"><summary>Piezīmes par aprēķinu</summary><ol class="mt-2 mb-0">
  <li>Katrs sistēmas scenārijs tiek aprēķināts atsevišķi; bojājuma gadījums ir viena katla bojājums. Kopsavilkumā parādīta zemākā un augstākā relatīvā noturība starp visiem scenārija bojājuma gadījumiem.</li>
  <li>Ja katlu mājas ir savienotas vienā tīklā, katla bojājumu sedz visi tīkla katli, un izmanto scenārija kopējo slodzi. Ja nav savienotas, katrai katlu mājai ir sava slodze un bojājumu sedz tikai tās pašas katlu mājas katli.</li>
  <li>Kopējā uzstādītā jauda ir atsevišķs ievades parametrs (ja tukšs – tīkla katlu jaudu summa), tāpēc rezultāts nav atkarīgs no tā, cik katlu bojājumi izvēlēti analīzei.</li>
  <li>Ja skarto patērētāju skaits nav ievadīts, to aprēķina: pieslēgtie patērētāji × (maksimālā slodze − pieejamā jauda) / maksimālā slodze, noapaļots līdz veselam skaitlim; ja pieejamā jauda sedz maksimālo slodzi, skarto patērētāju nav.</li>
  <li>Pieejamās jaudas rezerves īpatsvars ir (pieejamā jauda − vidējā siltumslodze) / pieejamā jauda. Maksimālās siltumslodzes nodrošinājuma koeficients ir pieejamā jauda / maksimālā siltumslodze, ierobežots ar 1.</li>
  <li>Normalizētās vērtības ir ierobežotas diapazonā 0–1. Mēneša stundu skaits ņemts pēc novērtējuma gada kalendāra.</li>
  <li>Katla gada ekspluatācijas un apkopes izmaksas (jauda × apkalpošanas izmaksas gadā) ir starpaprēķins; remonta koeficients ir apkalpošanas izmaksas / šīs gada izmaksas.</li>
  <li>Kritiskie laiki katram katlam ņemti no tā ievades; ja lauks tukšs, no metodiskajiem parametriem.</li>
</ol></details>`;
const periodLabel = (p) => DMG_PERIODS[p].label;
const bandBadge = (r) => `<span class="badge band-${dmgBand(r).key}">${num(r, 3)}</span>`;
const limitLines = (n) =>
  [0.4, 0.6, 0.8].map((v, k) => ({
    type: 'line',
    label: k === 0 ? 'Noturības līmeņu robežas (0,4 / 0,6 / 0,8)' : '',
    data: Array(n).fill(v),
    borderColor: '#9e9e9e',
    borderDash: [3, 3],
    pointRadius: 0,
    borderWidth: 1,
  }));
const chartOptions = (title, yTitle, max, legend) => ({
  responsive: true,
  maintainAspectRatio: false,
  scales: { y: { beginAtZero: true, ...(max ? { max } : {}), title: { display: true, text: yTitle } } },
  plugins: {
    legend: { display: legend, labels: { boxWidth: 12, filter: (item) => !!item.text } },
    title: { display: true, text: title },
  },
});
const short = (t, n = 26) => (t.length > n ? t.slice(0, n - 1) + '…' : t);

// Viena tīkla rezultāti: kopsavilkums, bojājuma gadījumu tabula, diagrammas un rādītāju tabulas.
function networkHTML(net, key, seasonal, params, jobs) {
  const results = net.results;
  const res0 = results[0].res;
  const sc0 = res0.scenarios;
  const band = (s, text) => `<span class="badge band-${s.band.key}">${text}</span>`;
  let html = `<div class="alert alert-light border small">
    Kopējā uzstādītā jauda ${num(res0.totalCap, 2)} MW · maksimālā slodze ${num(net.load.qPeak, 3)} MW · patērētāji ${num(net.load.consumers)} ·
    mēneša vidējā slodze ${num(res0.qMinM, 3)}–${num(res0.qMaxM, 3)} MW ·
    vidējā slodze: ${results.map((r) => `${periodLabel(r.p)} ${num(r.res.qPeriod, 3)} MW`).join('; ')} ·
    maksimālie ekonomiskie zaudējumi (maksimālā slodze × t × tarifs) ${num(res0.icMax)} EUR · kritiskie ekonomiskie zaudējumi ${num(res0.icCrit)} EUR (t = ${params.t} h, t<sub>krit</sub> = ${params.tCrit} h)
  </div>`;
  if (!sc0.length) return html + '<p class="small text-body-secondary">Šajā tīklā nav analizējamu katlu.</p>';
  const scenarioCell = (s) =>
    `<td>${esc(s.label)}<span class="d-block small text-body-secondary">${num(s.cap, 2)} MW</span></td>`;
  const affectedCell = (s) =>
    `<td class="text-end">${num(s.affected)}${s.affectedAuto ? '' : ' <span class="small text-body-secondary">(ievadīts)</span>'}</td>`;
  html += `<div class="table-responsive"><table class="${TABLE}"><thead>`;
  if (seasonal) {
    html += `<tr><th rowspan="2">Bojātais katls</th><th rowspan="2">Pieejamā jauda pēc bojājuma, MW</th><th rowspan="2">Skartie patērētāji</th>
      ${results.map((r) => `<th colspan="3" class="text-center" style="border-bottom:3px solid ${SEASON_COLOR[r.p]}">${periodLabel(r.p)}</th>`).join('')}</tr>
      <tr>${results.map(() => '<th>1. Funkcionalitātes zudumi (0–1)</th><th>2. Ekonomiskie zaudējumi, EUR</th><th>3. Relatīvā noturība (0–1)</th>').join('')}</tr></thead><tbody>
      ${sc0
        .map(
          (s0, i) => `<tr>${scenarioCell(s0)}<td class="text-end">${num(s0.avail, 2)}</td>${affectedCell(s0)}
        ${results
          .map((r) => {
            const s = r.res.scenarios[i];
            return `<td class="text-end">${num(s.E, 3)}</td><td class="text-end">${num(s.IC)}</td><td class="text-end">${band(s, num(s.R, 3))}</td>`;
          })
          .join('')}</tr>`,
        )
        .join('')}`;
  } else {
    html += `<tr><th>Bojātais katls</th><th>Pieejamā jauda pēc bojājuma, MW</th><th>Skartie patērētāji</th><th>1. Funkcionalitātes zudumi (0–1)</th>
      <th>2. Ekonomiskie zaudējumi, EUR</th><th>3. Relatīvā noturība (0–1)</th><th>Nozīme</th></tr></thead><tbody>
      ${sc0
        .map(
          (
            s,
          ) => `<tr>${scenarioCell(s)}<td class="text-end">${num(s.avail, 2)}</td>${affectedCell(s)}<td class="text-end">${num(s.E, 3)}</td>
        <td class="text-end">${num(s.IC)}</td><td class="text-end fw-bold">${num(s.R, 3)}</td><td>${band(s, s.band.label)}</td></tr>`,
        )
        .join('')}`;
  }
  html += '</tbody></table></div>';
  html += `<div class="chart-row my-3">
    <div class="chart-box"><canvas id="${key}_E"></canvas></div>
    <div class="chart-box"><canvas id="${key}_IC"></canvas></div>
    <div class="chart-box"><canvas id="${key}_R"></canvas></div>
  </div>`;
  results.forEach((r) => {
    const sc = r.res.scenarios;
    html += `<details class="my-2"><summary>Rādītāji: ${periodLabel(r.p)}</summary><div class="table-responsive"><table class="${TABLE}"><thead><tr><th>Nr.</th><th>Rādītājs</th><th>Kategorija</th><th>Svars</th>${sc.map((s) => `<th>${esc(s.label)}</th>`).join('')}</tr></thead><tbody>
      ${DMG_INDICATORS.map(
        (ind, i) => `<tr class="${r.res.weights[i] === 0 ? 'excluded' : ''}"><td>${ind.n}</td>
          <td>${ind.name}<span class="d-block small text-body-secondary">${ind.desc}</span></td><td>${ind.cat}</td>
          <td class="text-end">${num(r.res.weights[i], 4)}</td>
          ${sc.map((s) => `<td class="text-end">${num(s.T[i], 3)}<span class="d-block small text-body-secondary">${formatRaw(ind.n, s.raw[i])}</span></td>`).join('')}</tr>`,
      ).join('')}
      <tr class="total-row"><td></td><td>Funkcionalitāte F (svērtā summa)</td><td></td><td></td>${sc.map((s) => `<td class="text-end">${num(s.F, 3)}</td>`).join('')}</tr>
    </tbody></table></div></details>`;
  });

  const labels = sc0.map((s) => short(s.label));
  const bars = (field, color) =>
    results.map((r) => ({
      type: 'bar',
      label: seasonal ? periodLabel(r.p) : '',
      data: r.res.scenarios.map((s) => s[field]),
      backgroundColor: color || SEASON_COLOR[r.p],
    }));
  jobs.push([
    `${key}_E`,
    {
      type: 'bar',
      data: { labels, datasets: bars('E', seasonal ? null : BAND_COLOR.bad) },
      options: chartOptions('1. Funkcionalitātes zudumi', 'indekss (0–1)', 1, seasonal),
    },
  ]);
  jobs.push([
    `${key}_IC`,
    {
      type: 'bar',
      data: { labels, datasets: bars('IC', seasonal ? null : '#f25c05') },
      options: chartOptions('2. Ekonomiskie zaudējumi', 'EUR', null, true),
    },
  ]);
  const resilience = results.map((r) => ({
    type: 'bar',
    label: seasonal ? periodLabel(r.p) : '',
    data: r.res.scenarios.map((s) => s.R),
    backgroundColor: seasonal ? SEASON_COLOR[r.p] : r.res.scenarios.map((s) => BAND_COLOR[s.band.key]),
  }));
  jobs.push([
    `${key}_R`,
    {
      type: 'bar',
      data: { labels, datasets: [...resilience, ...limitLines(sc0.length)] },
      options: chartOptions('3. Relatīvā noturība', 'indekss (0–1)', 1, true),
    },
  ]);
  return html;
}

// Kopsavilkuma šūnas: diapazons mazākā – lielākā vērtība starp scenārija bojājuma gadījumiem
const range = (a, b, f) => (a === b ? f(a) : `${f(a)} – ${f(b)}`);
function summaryCells(m) {
  if (!m) return '<td>–</td><td>–</td><td>–</td>';
  return `<td class="text-end text-nowrap">${range(m.eMin, m.eMax, (v) => num(v, 3))}</td>
    <td class="text-end text-nowrap">${range(m.icMin, m.icMax, (v) => num(v))}</td>
    <td class="text-end text-nowrap">${range(m.min, m.max, bandBadge)}</td>`;
}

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
  const seasonal = col.shared.period === 'seasons';
  const periods = seasonal ? [...SEASON_ORDER, 'year'] : ['year'];
  const shared = { year: col.shared.year, funds: col.shared.funds, pc: col.shared.pc };
  const comp = col.scenarios.map((s) => ({ def: s, ...dmgComputeScenario(s, shared, col.params, periods) }));
  const jobs = [];

  // 1. Scenāriju kopsavilkums
  let html = `<h3>Scenāriju kopsavilkums (${comp.length})</h3>
    <p class="small text-body-secondary">Visu scenārija katlu bojājumu gadījumu diapazons (mazākā – lielākā vērtība): 1. funkcionalitātes zudumi (0–1), 2. ekonomiskie zaudējumi (EUR) un 3. relatīvā noturība (0–1). Sīkāk par katru bojājuma gadījumu – sadaļā „Rezultāti pa scenārijiem”.</p>
    <div class="table-responsive"><table class="${TABLE}"><thead>
    <tr><th rowspan="2">Scenārijs</th><th rowspan="2">Tīkls</th><th rowspan="2">Uzstādītā jauda, MW</th><th rowspan="2">Maksimālā slodze, MW</th><th rowspan="2">Bojājumi</th>
      ${periods.map((p) => `<th colspan="3" class="text-center" style="border-bottom:3px solid ${SEASON_COLOR[p]}">${periodLabel(p)}</th>`).join('')}</tr>
    <tr>${periods.map(() => '<th>1. Funkcionalitātes zudumi (0–1)</th><th>2. Ekonomiskie zaudējumi, EUR</th><th>3. Relatīvā noturība (0–1)</th>').join('')}</tr></thead><tbody>
    ${comp
      .map(
        (
          c,
          ci,
        ) => `<tr><td><a href="#dmg_res_${ci}" class="fw-semibold">${esc(c.def.name)}</a>${c.def.desc ? `<span class="d-block small text-body-secondary">${esc(c.def.desc)}</span>` : ''}</td>
        <td>${c.def.connected ? 'savienots' : `atsevišķi (${c.nets.length})`}</td>
        <td class="text-end">${num(c.totalCap, 2)}</td><td class="text-end">${num(c.qPeak, 2)}</td>
        <td class="text-end">${c.summary[periods[0]] ? c.summary[periods[0]].count : 0}</td>
        ${periods.map((p) => summaryCells(c.summary[p])).join('')}</tr>`,
      )
      .join('')}
    </tbody></table></div>
    <div class="chart-box my-3"><canvas id="dmgChartE"></canvas></div>
    <div class="chart-box my-3"><canvas id="dmgChartIC"></canvas></div>
    <div class="chart-box my-3"><canvas id="dmgChartScn"></canvas></div>`;
  const bandRows = CFG.bands
    .map((b, i) => {
      const low = isFinite(b.min) ? b.min : 0;
      const high = i === 0 ? 1 : CFG.bands[i - 1].min - 0.01;
      return `<tr><td>${low.toFixed(2)}–${high.toFixed(2)}</td><td><span class="badge band-${b.key}">${b.label}</span></td></tr>`;
    })
    .join('');
  html += `<details class="mb-3"><summary>Relatīvās noturības līmeņi</summary>
    <table class="${TABLE} w-auto mt-2"><thead><tr><th>Relatīvā noturība</th><th>Nozīme</th></tr></thead><tbody>${bandRows}</tbody></table></details>`;
  const worstChart = (id, key, what, title, yTitle, max) =>
    jobs.push([
      id,
      {
        type: 'bar',
        data: {
          labels: comp.map((c) => short(c.def.name, 30)),
          datasets: periods.map((p) => ({
            label: `${periodLabel(p)}: ${what}`,
            data: comp.map((c) => (c.summary[p] ? c.summary[p][key] : null)),
            backgroundColor: SEASON_COLOR[p],
          })),
        },
        options: chartOptions(title, yTitle, max, true),
      },
    ]);
  worstChart(
    'dmgChartE',
    'eMax',
    'lielākie funkcionalitātes zudumi',
    '1. Lielākie funkcionalitātes zudumi pa scenārijiem',
    'indekss (0–1)',
    1,
  );
  worstChart(
    'dmgChartIC',
    'icMax',
    'lielākie ekonomiskie zaudējumi',
    '2. Lielākie ekonomiskie zaudējumi pa scenārijiem',
    'EUR',
    null,
  );
  jobs.push([
    'dmgChartScn',
    {
      type: 'bar',
      data: {
        labels: comp.map((c) => short(c.def.name, 30)),
        datasets: [
          ...periods.map((p) => ({
            type: 'bar',
            label: `${periodLabel(p)}: zemākā relatīvā noturība`,
            data: comp.map((c) => (c.summary[p] ? c.summary[p].min : null)),
            backgroundColor: SEASON_COLOR[p],
          })),
          ...limitLines(comp.length),
        ],
      },
      options: chartOptions('3. Zemākā relatīvā noturība pa scenārijiem', 'indekss (0–1)', 1, true),
    },
  ]);

  // 2. Rezultāti pa scenārijiem un tīkliem
  html += `<h3>Rezultāti pa scenārijiem un bojājuma gadījumiem</h3>
    <p class="small text-body-secondary">Noklusējumā visa gada vērtējumā rādītāju svari ir vienādi (1/13), sezonālajā jaudas rezerves īpatsvaram 0,5 un pārējiem 0,5/12.</p>`;
  comp.forEach((c, ci) => {
    const color = SCN_COLORS[ci % SCN_COLORS.length];
    const lowest = c.summary.year || c.summary[periods[0]];
    html += `<details class="card card-body mb-3 unit-card scenario" style="border-left-color:${color}" id="dmg_res_${ci}" ${comp.length === 1 ? 'open' : ''}>
      <summary class="fw-semibold">${esc(c.def.name)}${lowest ? ` · zemākā relatīvā noturība (visa gada slodze) ${num(lowest.min, 3)}` : ''}</summary>
      ${c.def.desc ? `<p class="small text-body-secondary mt-2 mb-1">${esc(c.def.desc)}</p>` : ''}
      ${c.nets
        .map(
          (n, ni) =>
            (c.def.connected ? '' : `<h4 class="mt-3">Tīkls: ${esc(n.name)}</h4>`) +
            networkHTML(n, `dmg_c${ci}_${ni}`, seasonal, col.params, jobs),
        )
        .join('')}
    </details>`;
  });
  html += RESULT_NOTES;
  EXPORT.dmg = { title: '3. Noturība pie siltuma avota bojājuma', col, comp, periods };
  area.innerHTML = html + exportBarHTML('dmg');
  area
    .querySelectorAll('a[href^="#dmg_res_"]')
    .forEach((a) => a.addEventListener('click', () => (byId(a.getAttribute('href').slice(1)).open = true)));
  // aizvērtās sadaļās diagrammas zīmē tikai tad, kad sadaļa atvērta (citādi Chart.js nezina izmēru)
  const draw = ([id, cfg]) => {
    const c = makeChart(id, cfg);
    if (c) charts.push(c);
  };
  jobs.forEach((job) => {
    const box = byId(job[0])?.closest('details');
    if (!box || box.open) draw(job);
    else
      box.addEventListener('toggle', () => {
        if (box.open && !charts.some((c) => c.canvas.id === job[0])) draw(job);
      });
  });
}

const text = (v) => (v == null ? '' : String(v));

export function dmgLoadExample() {
  clearErrors(byId('damageView'));
  const e = DMG_EXAMPLE;
  SYS_FIELDS.forEach((f) => (byId(f.id).value = text(e.shared[f.key])));
  PARAM_FIELDS.forEach((f) => (byId(f.id).value = text(e.params[f.key] ?? CFG.damage.defaults[f.key])));
  byId('dmg_period').value = e.shared.period;
  const load = (l) =>
    l
      ? newLoad({
          ...Object.fromEntries(LOAD_FIELDS.map((f) => [f.key, text(l[f.key])])),
          monthly: l.monthly.map(text),
        })
      : newLoad();
  const boiler = (b) => {
    const values = { name: b.name, cap: text(b.cap), analyze: b.analyze };
    BOILER_FIELDS.forEach((x) => (values[x.f] = text(b[x.f])));
    return newBoiler(values);
  };
  dmgState.scenarios = e.scenarios.map((sc) =>
    newScenario({
      name: sc.name,
      desc: sc.desc,
      connected: sc.connected,
      load: load(sc.load),
      houses: sc.houses.map((h) => newHouse(h.name, h.boilers.map(boiler), load(h.load))),
    }),
  );
  renderScenarios();
  byId('dmgResults').innerHTML =
    '<p class="small text-body-secondary">Piemēra dati ielādēti: divas katlu mājas atsevišķos tīklos un tās pašas katlu mājas, savienotas vienā tīklā. Nospiediet „Aprēķināt noturību”.</p>';
}

// Ievaddatu saglabāšana un ielāde (CSV). Sadaļas: „sistēma” (kopīgie dati un parametri), „scenārijs N”,
// „scenārijs N, katlu māja M”, „scenārijs N, katlu māja M, katls K”. Vecāka formāta faili (bez scenārijiem,
// slodze sadaļā „sistēma”, sadaļas „katlu māja M” un „katlu māja M, katls K”) ielādējas kā viens scenārijs.
const SYSTEM_SECTION = 'sistēma';
const SCN_SECTION = /^scenārijs (\d+)$/i;
const SCN_HOUSE_SECTION = /^scenārijs (\d+), katlu māja (\d+)$/i;
const SCN_BOILER_SECTION = /^scenārijs (\d+), katlu māja (\d+), katls (\d+)$/i;
const OLD_HOUSE_SECTION = /^katlu māja (\d+)$/i;
const OLD_BOILER_SECTION = /^katlu māja (\d+), katls (\d+)$/i;
const LOAD_NOTE = Object.fromEntries(
  LOAD_FIELDS.map((f) => [f.key, `${f.label} (${f.unit})`]).concat(
    DMG_MONTHS.map((name, i) => ['m' + (i + 1), `Siltumenerģijas patēriņš, ${name.toLowerCase()} (MWh)`]),
  ),
);
const loadGet = (l, key) => (/^m\d+$/.test(key) ? l.monthly[+key.slice(1) - 1] : l[key]);
const loadSet = (l, key, v) => (/^m\d+$/.test(key) ? (l.monthly[+key.slice(1) - 1] = v) : (l[key] = v));
const loadEmpty = (l) => LOAD_KEYS.every((k) => text(loadGet(l, k)) === '');

export const damageInputs = {
  messageId: 'dmgMsg',
  collect() {
    const rows = [];
    const add = (section, key, value, note) => rows.push({ section, key, value, note });
    const number = (v) => (v === '' || v == null || isNaN(parseFloat(v)) ? '' : parseFloat(v));
    SYS_FIELDS.forEach((f) => add(SYSTEM_SECTION, f.key, number(byId(f.id).value), `${f.label} (${f.unit})`));
    add(SYSTEM_SECTION, 'period', byId('dmg_period').value, 'Vidējās slodzes periods: seasons vai year');
    PARAM_FIELDS.forEach((f) => add(SYSTEM_SECTION, f.key, number(byId(f.id).value), `${f.label} (${f.unit})`));
    const addLoad = (section, l) => LOAD_KEYS.forEach((k) => add(section, k, number(loadGet(l, k)), LOAD_NOTE[k]));
    dmgState.scenarios.forEach((s, si) => {
      const sec = `scenārijs ${si + 1}`;
      add(sec, 'name', s.name, 'Scenārija nosaukums');
      add(sec, 'desc', s.desc, 'Scenārija apraksts');
      add(sec, 'connected', s.connected ? 1 : 0, 'Katlu mājas savienotas vienā tīklā: 1 – jā, 0 – nē');
      if (s.connected || !loadEmpty(s.load)) addLoad(sec, s.load);
      s.houses.forEach((h, hi) => {
        const hs = `${sec}, katlu māja ${hi + 1}`;
        add(hs, 'name', h.name, 'Katlu mājas nosaukums');
        if (!s.connected || !loadEmpty(h.load)) addLoad(hs, h.load);
        h.boilers.forEach((b, bi) => {
          const bs = `${hs}, katls ${bi + 1}`;
          add(bs, 'name', b.name, 'Katla nosaukums');
          add(bs, 'cap', number(b.cap), 'Katla jauda (MW)');
          add(bs, 'analyze', b.analyze ? 1 : 0, 'Analizēt bojājumu: 1 – jā, 0 – nē');
          BOILER_FIELDS.forEach((x) =>
            add(bs, x.f, number(b[x.f]), x.label + (x.unit ? ` (${x.unit})` : ': 1 – jā, 0 – nē')),
          );
        });
      });
    });
    return rows;
  },
  apply(rows) {
    const errors = [];
    const num = (raw) => (raw === '' || raw == null || isNaN(toNumber(raw)) ? '' : String(toNumber(raw)));
    const scns = new Map(); // numurs → scenārijs
    const scn = (n) => {
      if (!scns.has(n)) scns.set(n, newScenario({ houses: [] }));
      return scns.get(n);
    };
    const house = (s, n) => {
      s._h = s._h || new Map();
      if (!s._h.has(n)) s._h.set(n, newHouse('', []));
      return s._h.get(n);
    };
    const setLoad = (l, key, raw) => (LOAD_KEYS.includes(key) ? (loadSet(l, key, num(raw)), true) : false);
    const boiler = (h, n, values, section) => {
      const b = { name: values.name || '', cap: num(values.cap), analyze: toNumber(values.analyze) !== 0 };
      Object.keys(values)
        .filter((k) => !BOILER_KEYS.includes(k))
        .forEach((k) => errors.push(`${section}: nezināms lauks „${k}”`));
      BOILER_FIELDS.forEach((x) => (b[x.f] = num(values[x.f])));
      h.boilers[n - 1] = newBoiler(b);
    };
    let system = false;
    bySection(rows).forEach(({ section, values }) => {
      let m;
      if (section === SYSTEM_SECTION) {
        system = true;
        Object.entries(values).forEach(([key, raw]) => {
          const field = SYS_FIELDS.concat(PARAM_FIELDS).find((f) => f.key === key);
          if (field) byId(field.id).value = num(raw);
          else if (key === 'period' && (raw === 'seasons' || raw === 'year')) byId('dmg_period').value = raw;
          else if (!setLoad(scn(1).load, key, raw)) errors.push(`sistēma: nezināms lauks vai vērtība „${key}”`); // vecais formāts
        });
      } else if ((m = SCN_SECTION.exec(section))) {
        const s = scn(+m[1]);
        Object.entries(values).forEach(([key, raw]) => {
          if (key === 'name') s.name = raw;
          else if (key === 'desc') s.desc = raw;
          else if (key === 'connected') s.connected = toNumber(raw) !== 0;
          else if (!setLoad(s.load, key, raw)) errors.push(`${section}: nezināms lauks „${key}”`);
        });
      } else if ((m = SCN_HOUSE_SECTION.exec(section))) {
        const h = house(scn(+m[1]), +m[2]);
        Object.entries(values).forEach(([key, raw]) => {
          if (key === 'name') h.name = raw;
          else if (!setLoad(h.load, key, raw)) errors.push(`${section}: nezināms lauks „${key}”`);
        });
      } else if ((m = SCN_BOILER_SECTION.exec(section))) {
        boiler(house(scn(+m[1]), +m[2]), +m[3], values, section);
      } else if ((m = OLD_HOUSE_SECTION.exec(section))) {
        house(scn(1), +m[1]).name = values.name || '';
      } else if ((m = OLD_BOILER_SECTION.exec(section))) {
        boiler(house(scn(1), +m[1]), +m[2], values, section);
      } else errors.push(`nezināma sadaļa „${section}”`);
    });
    const loadedScns = [...scns.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([, s]) => {
        s.houses = s._h
          ? [...s._h.entries()]
              .sort((a, b) => a[0] - b[0])
              .map(([, h]) => ({ ...h, boilers: h.boilers.filter(Boolean) }))
          : [];
        delete s._h;
        return s;
      });
    const withHouses = loadedScns.some((s) => s.houses.length);
    if (withHouses) dmgState.scenarios = loadedScns;
    else if (loadedScns.length) dmgState.scenarios[0].load = loadedScns[0].load; // failā tikai sistēmas dati
    renderScenarios();
    clearErrors(byId('damageView'));
    const loaded =
      system || withHouses
        ? `Ielādēti kopīgie dati${withHouses ? ` un scenāriji: ${dmgState.scenarios.length}` : ''}.`
        : '';
    if (!loaded) errors.push('Failā nav ne sistēmas, ne katlu datu.');
    return { loaded, errors };
  },
};
