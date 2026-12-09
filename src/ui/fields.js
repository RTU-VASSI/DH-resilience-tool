import { baseline } from '../data/history.js';
import { numberField, selectField, checkbox, groupTitle } from './html.js';
import { RISK_FIELDS, IND_META, catsOrder, CAT_CLASS, CAT_NAMES } from '../data/indicators.js';

export function riskFieldsHTML(p) {
  return (
    groupTitle('Drošības riski') +
    '<p class="small text-body-secondary full mb-0">Novērtējiet katru risku skalā 1–3 (1 – zems, 3 – augsts).</p>' +
    RISK_FIELDS.map((r) =>
      selectField({
        id: `${p}_${r.key}`,
        label: r.lab,
        options: [{ value: '', text: '– nav novērtēts –' }].concat(
          r.o.map((t, i) => ({ value: i + 1, text: `${i + 1} – ${t}` })),
        ),
      }),
    ).join('')
  );
}
export function readRisks(p) {
  // visi seši riski izvēlēti → objekts {D1..D6}, citādi null
  const out = {};
  for (const r of RISK_FIELDS) {
    const e = document.getElementById(`${p}_${r.key}`);
    const v = e ? parseInt(e.value) : NaN;
    if (!isFinite(v)) return null;
    out[r.ind] = v;
  }
  return out;
}
export function riskPartial(p) {
  const n = RISK_FIELDS.filter((r) => {
    const e = document.getElementById(`${p}_${r.key}`);
    return e && e.value !== '';
  }).length;
  return n > 0 && n < RISK_FIELDS.length;
}
export function setRisks(p, risks) {
  RISK_FIELDS.forEach((r) => {
    const e = document.getElementById(`${p}_${r.key}`);
    if (e) e.value = risks ? String(risks[r.ind]) : '';
  });
}

function fieldHTML(f, idPrefix, example) {
  return numberField({ id: `${idPrefix}_${f.key}`, label: f.label, unit: f.unit, placeholder: example });
}

const FIELD_GROUPS = [
  { t: 'Teritorija un patērētāji', keys: ['iedzivotaji', 'platiba', 'majienak'] },
  { t: 'Siltuma ražošana un piegāde', keys: ['piegadats', 'sarazots', 'elektro'] },
  {
    t: 'Kurināmie un siltuma avoti',
    keys: ['skelda', 'malka', 'granulas', 'dizelis', 'dabasgaze', 'solarSilt', 'elSilt', 'elCOP'],
  },
  { t: 'Ekonomiskie rādītāji', keys: ['tarifs', 'uznemIenak', 'kurinIzmaksas', 'pastavIzmaksas', 'resursuNodoklis'] },
  { t: 'Jauda un akumulācija', keys: ['jaudaUzst', 'jaudaVajadz', 'akumTilp'] },
];
export function groupedFieldsHTML(fields, prefix) {
  return FIELD_GROUPS.map((g) => {
    const items = g.keys.map((k) => fields.find((f) => f.key === k)).filter(Boolean);
    if (!items.length) return '';
    return groupTitle(g.t) + items.map((f) => fieldHTML(f, prefix, baseline[f.key])).join('');
  }).join('');
}

// Indikatoru izvēle pa kategorijām; meta – rādītāju saraksts ar key, cat, name, dir.
export function buildIndicatorToggles(containerId, prefix, meta) {
  meta = meta || IND_META;
  document.getElementById(containerId).innerHTML = catsOrder
    .map((cat) => {
      const items = meta
        .filter((m) => m.cat === cat)
        .map((m) =>
          checkbox({
            id: `${prefix}_chk_${m.key}`,
            label: `<b>${m.key}</b> ${m.name} <span class="badge text-bg-light border" title="${m.dir === '+' ? 'Lielāka vērtība ir labāka' : 'Mazāka vērtība ir labāka'}">${m.dir === '+' ? '+' : '−'}</span>`,
            checked: true,
            inline: false,
          }),
        )
        .join('');
      return `<div class="border rounded p-2 bg-white"><h4 class="${CAT_CLASS[cat]}">${CAT_NAMES[cat]}</h4>${items}</div>`;
    })
    .join('');
}

// Viens svara slīdnis; izmanto visi trīs moduļi.
export function weightSliderHTML({ id, valueId, label, cssClass, value, step = 0.05 }) {
  return `<div class="col-6 col-md">
    <label class="form-label fw-bold ${cssClass}" for="${id}">${label}: <span id="${valueId}">${Number(value).toFixed(2)}</span></label>
    <input type="range" class="form-range" min="0" max="1" step="${step}" value="${value}" id="${id}">
  </div>`;
}

export function weightSumText(sum) {
  return (
    `Svaru summa: ${sum.toFixed(2)}` +
    (Math.abs(sum - 1) > 0.005 ? '. Aprēķinā svari tiek normalizēti, lai summa būtu 1.' : '')
  );
}

export function buildWeightSliders(containerId, prefix) {
  const start = (1 / catsOrder.length).toFixed(2);
  document.getElementById(containerId).innerHTML = catsOrder
    .map((cat) =>
      weightSliderHTML({
        id: `${prefix}_w_${cat}`,
        valueId: `${prefix}_wval_${cat}`,
        label: CAT_NAMES[cat],
        cssClass: CAT_CLASS[cat],
        value: start,
      }),
    )
    .join('');
  catsOrder.forEach((cat) => {
    document.getElementById(`${prefix}_w_${cat}`).addEventListener('input', (e) => {
      document.getElementById(`${prefix}_wval_${cat}`).textContent = parseFloat(e.target.value).toFixed(2);
      updateWeightSum(prefix);
    });
  });
  updateWeightSum(prefix);
}
// Visām kategorijām vienādi svari (tie ir arī noklusējuma svari 1. un 2. modulī).
export function resetWeights(prefix) {
  const v = 1 / catsOrder.length;
  catsOrder.forEach((cat) => {
    document.getElementById(`${prefix}_w_${cat}`).value = v;
    document.getElementById(`${prefix}_wval_${cat}`).textContent = v.toFixed(2);
  });
  updateWeightSum(prefix);
}
function updateWeightSum(prefix) {
  const sum = catsOrder.reduce((t, c) => t + parseFloat(document.getElementById(`${prefix}_w_${c}`).value), 0);
  document.getElementById(`${prefix}_wSum`).textContent = weightSumText(sum);
}
export function readIncluded(prefix, meta) {
  const inc = {};
  (meta || IND_META).forEach((m) => (inc[m.key] = document.getElementById(`${prefix}_chk_${m.key}`).checked));
  return inc;
}
export function readWeights(prefix) {
  const w = {};
  catsOrder.forEach((c) => (w[c] = parseFloat(document.getElementById(`${prefix}_w_${c}`).value)));
  return w;
}
