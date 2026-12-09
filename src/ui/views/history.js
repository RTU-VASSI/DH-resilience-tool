// 1. modulis: noturības indekss vairāku gadu griezumā.
import { YEARS, dataForYearIndex, risksForYearIndex } from '../../data/history.js';
import { HY_FIELDS, RISK_FIELDS, SCN_IND, CAT_NAMES, CAT_CLASS, catsOrder } from '../../data/indicators.js';
import { boundsFrom, referenceBounds, computeIndex, computeIndicators } from '../../calc/index.js';
import { rowsFromYears, yearsFromRows } from '../../io/historyInputs.js';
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
import { fuelUnitInit, fuelSelInit, fuelSelSync } from '../fuel.js';
import { drnInit } from '../tax.js';
import { popInit } from '../population.js';
import { esc } from '../html.js';
import { fmt3 } from '../format.js';
import { EXPORT, exportBarHTML } from '../csv.js';
import { makeChart, CAT_COLORS } from '../charts.js';
import { clearErrors, showErrors, fieldError, infoMessage } from '../validation.js';

export const CUSTOM_YEARS = {}; // id → { label, data }
let customSeq = 0;
let showExample = false;
let lineChart = null;
let barChart = null;

const byId = (id) => document.getElementById(id);

export function initHistoryView() {
  byId('hy_fields').innerHTML = groupedFieldsHTML(HY_FIELDS, 'hy') + riskFieldsHTML('hy');
  fuelUnitInit('hy');
  fuelSelInit('hy');
  drnInit('hy');
  popInit('hy', 'hy_fields');
  renderYearChips();
  buildIndicatorToggles('hist_indicatorToggles', 'hist', SCN_IND);
  buildWeightSliders('hist_weightSliders', 'hist');
  renderYearComparison();
}

function renderYearChips() {
  byId('yearChips').innerHTML = Object.keys(CUSTOM_YEARS)
    .map(
      (id) => `<span class="chip badge text-bg-light border fw-normal d-inline-flex align-items-center gap-2">
        ${esc(CUSTOM_YEARS[id].label)}
        <button type="button" class="btn-close" aria-label="Noņemt ${esc(CUSTOM_YEARS[id].label)}" data-action="removeCustomYear" data-args='["${id}"]'></button>
      </span>`,
    )
    .join('');
}

// 1. moduļa piemēra gads ar novērtētiem drošības riskiem
function exampleYear(i) {
  return { ...dataForYearIndex(i), risks: risksForYearIndex(i) };
}

function selectedEntryIds() {
  // Piemēru un lietotāja gadus nerāda kopā, lai viens uzņēmums neietekmētu otra normalizāciju.
  return showExample ? YEARS.map((_, i) => 'hist_' + i) : Object.keys(CUSTOM_YEARS);
}
function dataForEntryId(id) {
  return id.startsWith('hist_') ? exampleYear(parseInt(id.split('_')[1])) : CUSTOM_YEARS[id].data;
}
function labelForEntryId(id) {
  return id.startsWith('hist_') ? String(YEARS[parseInt(id.split('_')[1])]) : CUSTOM_YEARS[id].label;
}

function addYear(label, data) {
  setExample(false);
  CUSTOM_YEARS['custom_' + ++customSeq] = { label, data };
}

// Piemēra vērtības: visus piemēra gadus pievieno salīdzinājumam kā lietotāja gadus, lai tos var mainīt vai noņemt.
export function hyLoadExample() {
  Object.keys(CUSTOM_YEARS).forEach((id) => CUSTOM_YEARS[id].example && delete CUSTOM_YEARS[id]);
  YEARS.forEach((y, i) => {
    addYear(String(y), exampleYear(i));
    CUSTOM_YEARS['custom_' + customSeq].example = true;
  });
  byId('hy_label').value = '';
  HY_FIELDS.forEach((f) => (byId('hy_' + f.key).value = ''));
  setRisks('hy', null);
  fuelSelSync('hy');
  clearErrors(byId('historyView'));
  infoMessage(
    byId('hyMsg'),
    `Pievienoti piemēra gadi ${YEARS[0]}–${YEARS[YEARS.length - 1]} (${YEARS.length}). Tos var noņemt ar ✕ vai papildināt ar saviem gadiem.`,
  );
  renderYearChips();
  renderYearComparison();
}

export function addCustomYear() {
  const view = byId('historyView');
  clearErrors(view);
  const errors = [];
  const label = byId('hy_label').value.trim();
  if (!label) errors.push(fieldError('hy_label', 'Ievadiet gada nosaukumu vai numuru', 'Ievadiet gadu'));
  const data = {};
  HY_FIELDS.forEach((f) => {
    data[f.key] = parseFloat(byId('hy_' + f.key).value);
    if (isNaN(data[f.key]))
      errors.push(fieldError('hy_' + f.key, `Nav aizpildīts lauks „${f.label}”`, 'Lauks nav aizpildīts'));
  });
  const emptyRisks = RISK_FIELDS.filter((r) => byId(`hy_${r.key}`).value === '');
  if (emptyRisks.length && emptyRisks.length < RISK_FIELDS.length) {
    emptyRisks.forEach((r) =>
      errors.push(
        fieldError(
          `hy_${r.key}`,
          `Drošības riski jānovērtē visi seši vai neviens: „${r.name}”`,
          'Novērtējiet arī šo risku',
        ),
      ),
    );
  }
  if (errors.length) {
    showErrors(byId('hyMsg'), errors);
    return;
  }
  data.risks = readRisks('hy');
  addYear(label, data);

  byId('hy_label').value = '';
  HY_FIELDS.forEach((f) => (byId('hy_' + f.key).value = ''));
  setRisks('hy', null);
  fuelSelSync('hy');
  infoMessage(byId('hyMsg'), `Gads „${esc(label)}” pievienots salīdzinājumam.`);
  renderYearChips();
  renderYearComparison();
}

export function removeCustomYear(id) {
  delete CUSTOM_YEARS[id];
  renderYearChips();
  renderYearComparison();
}

function setExample(on) {
  showExample = on;
  byId('exampleBtn').textContent = on ? 'Paslēpt novērtējuma piemēru' : 'Rādīt novērtējuma piemēru';
}
export function toggleExample() {
  setExample(!showExample);
  renderYearComparison();
}

// Ievaddatu saglabāšana un ielāde (CSV): visi pievienotie gadi.
export const historyInputs = {
  messageId: 'hyMsg',
  collect() {
    return rowsFromYears(Object.values(CUSTOM_YEARS));
  },
  emptyText: 'Nav ko saglabāt: vispirms pievienojiet vismaz vienu gadu.',
  apply(rows) {
    const { years, errors } = yearsFromRows(rows);
    years.forEach((y) => addYear(y.label, y.data));
    renderYearChips();
    renderYearComparison();
    return {
      loaded: years.length ? `Ielādēti gadi: ${years.map((y) => esc(y.label)).join(', ')}.` : '',
      errors,
    };
  },
};

// Viena gada indeksam nav citu gadu, ar ko salīdzināt, tāpēc izmanto fiksētu atsauces skalu.
function singleYearHTML(raw, res, meta, bounds, included) {
  const outside = meta.filter(
    (m) => included[m.key] && (raw[m.key] < bounds[m.key].min || raw[m.key] > bounds[m.key].max),
  );
  const row = (m) => `<tr><td>${m.key} ${m.name}</td><td>${m.unit}</td><td class="text-end">${fmt3(raw[m.key])}</td>
    <td class="text-end">${bounds[m.key].min} – ${bounds[m.key].max}</td><td class="text-end">${included[m.key] ? fmt3(res.norm[m.key]) : 'nav iekļauts'}</td></tr>`;
  return `<div class="alert alert-info">Viena gada indekss aprēķināts pret provizorisku atsauces skalu Latvijas CSA sistēmām (sk. tabulu). Pievienojot vēl kādu gadu, gadi tiks salīdzināti savā starpā, tāpēc indeksa vērtība mainīsies un nebūs salīdzināma ar šo.</div>
    ${outside.length ? `<div class="alert alert-warning"><b>Vērtības ārpus atsauces skalas:</b> ${outside.map((m) => m.key).join(', ')}. Tām normalizētā vērtība ir ierobežota ar 0 vai 1. Pārbaudiet ievadi un mērvienības (piemēram, ienākumi jānorāda mēnesī, nevis gadā).</div>` : ''}
    <div class="table-responsive"><table class="table table-sm table-bordered table-striped align-middle">
    <thead><tr><th>Rādītājs</th><th>Mērvienība</th><th>Vērtība</th><th>Atsauces skala</th><th>Normalizētā vērtība</th></tr></thead>
    <tbody>${meta.map(row).join('')}</tbody></table></div>`;
}

export function renderYearComparison() {
  const included = readIncluded('hist', SCN_IND);
  const weights = readWeights('hist');
  const selected = selectedEntryIds();
  const area = byId('yearResultsArea');
  [lineChart, barChart].forEach((c) => c && c.destroy());
  lineChart = barChart = null;
  if (selected.length === 0) {
    area.innerHTML =
      '<p class="small text-body-secondary">Lai redzētu rezultātus, pievienojiet savu gadu vai nospiediet „Rādīt novērtējuma piemēru”.</p>';
    return;
  }

  // T6 iekļauj tikai tad, ja kādā gadā ir akumulācija; drošības dimensiju – ja riski novērtēti visiem gadiem
  const t6on = selected.some((id) => (dataForEntryId(id).akumTilp || 0) > 0);
  const dOn = selected.every((id) => !!dataForEntryId(id).risks);
  const meta = SCN_IND.filter((m) => (m.key !== 'T6' || t6on) && (m.cat !== 'D' || dOn));
  const cats = catsOrder.filter((c) => c !== 'D' || dOn);
  const raws = selected.map((id) => computeIndicators(dataForEntryId(id)));
  const single = selected.length === 1;
  const bounds = single ? referenceBounds() : boundsFrom(raws);
  const results = selected.map((id, i) => ({
    year: labelForEntryId(id),
    res: computeIndex(raws[i], included, weights, bounds, meta),
  }));

  let html = `<h3>${showExample ? 'Novērtējuma piemērs' : single ? 'Viena gada noturības indekss' : 'Gadu salīdzinājums'}${single ? '' : ` (${results.length})`}</h3>`;
  if (showExample) {
    html += `<p class="small text-body-secondary">Rādīti izmainīti piemēra dati, nevis konkrēts uzņēmums.${Object.keys(CUSTOM_YEARS).length ? ' Jūsu pievienotie gadi ir saglabāti; lai tos redzētu, nospiediet „Paslēpt novērtējuma piemēru”.' : ''}</p>`;
  } else if (results.length === 2) {
    html += `<div class="alert alert-warning">Salīdzināti tikai divi gadi, tāpēc katrs rādītājs, kas atšķiras, vienā gadā ir 0 un otrā 1. Ticamākam rezultātam pievienojiet vismaz 3–5 gadus.</div>`;
  }
  if (!single)
    html += `<p class="small text-body-secondary">Normalizācija notiek tikai starp šeit salīdzinātajiem gadiem: katram rādītājam sliktākais gads ir 0, labākais – 1 (ja visos gados vērtība vienāda – 0,5). Drošības riskiem un akumulācijai (T6) skala ir fiksēta. Indekss rāda viena uzņēmuma attīstību; dažādu uzņēmumu indeksi nav savstarpēji salīdzināmi, un tie mainās, pievienojot vai noņemot gadu.</p>`;
  if (!single) html += '<div class="chart-box"><canvas id="yearLineChart"></canvas></div>';
  html += '<div class="chart-box"><canvas id="yearBarChart"></canvas></div>';
  html += `<div class="table-responsive"><table class="table table-sm table-bordered table-striped align-middle">
    <thead><tr><th>Gads</th>${cats.map((c) => `<th class="${CAT_CLASS[c]}">${CAT_NAMES[c]}</th>`).join('')}<th>Kopējais noturības indekss</th></tr></thead>
    <tbody>${results
      .map(
        (r) =>
          `<tr><td>${esc(r.year)}</td>${cats.map((c) => `<td class="text-end">${fmt3(r.res.subIndex[c])}</td>`).join('')}<td class="text-end fw-bold">${r.res.total.toFixed(3)}</td></tr>`,
      )
      .join('')}</tbody></table></div>`;
  if (single) html += singleYearHTML(raws[0], results[0].res, meta, bounds, included);

  // piemēra dati eksportā netiek iekļauti
  EXPORT.hist = {
    title: '1. Vēsturiskā noturības attīstība',
    scale: single ? 'fiksēta atsauces skala (viens gads)' : 'starp ievadītajiem gadiem',
    weights,
    included,
    metaKeys: meta.map((m) => m.key),
    rows: selected
      .map((id, i) => ({
        label: results[i].year,
        example: id.startsWith('hist_'),
        data: dataForEntryId(id),
        raw: raws[i],
        res: results[i].res,
      }))
      .filter((r) => !r.example),
  };
  area.innerHTML = html + (showExample ? '' : exportBarHTML('hist'));

  const labels = results.map((r) => r.year);
  const axis = (text) => ({
    y: { suggestedMin: 0, suggestedMax: 1, title: { display: true, text } },
  });
  if (!single)
    lineChart = makeChart('yearLineChart', {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Kopējais noturības indekss',
            data: results.map((r) => r.res.total),
            borderColor: CAT_COLORS.T,
            backgroundColor: CAT_COLORS.T + '33',
            fill: true,
            tension: 0.25,
            pointRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: axis('Noturības indekss (0–1)'),
        plugins: {
          legend: { display: false },
          title: { display: true, text: 'Noturības indekss laika gaitā' },
        },
      },
    });
  barChart = makeChart('yearBarChart', {
    type: 'bar',
    data: {
      labels,
      datasets: cats.map((c) => ({
        label: CAT_NAMES[c],
        data: results.map((r) => r.res.subIndex[c] ?? 0),
        backgroundColor: CAT_COLORS[c],
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: axis('Kategorijas apakšindekss (0–1)'),
      plugins: {
        legend: { display: true },
        title: { display: true, text: 'Apakšindeksi pa kategorijām un gadiem' },
      },
    },
  });
}
