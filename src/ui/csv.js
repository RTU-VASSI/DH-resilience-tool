import {
  catsOrder,
  CAT_NAMES,
  HY_FIELDS,
  RISK_FIELDS,
  SHARED_FIELDS,
  TECH_FIELDS,
  SCN_IND,
} from '../data/indicators.js';
import { DMG_MONTHS, DMG_INDICATORS, DMG_PERIODS } from '../calc/damage.js';

const RESULTS_EMAIL = 'ieva.pakere@rtu.lv';
export const EXPORT = {};
function csvVal(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return isFinite(v) ? String(v).replace('.', ',') : '';
  if (typeof v === 'boolean') return v ? 'Jā' : 'Nē';
  let s = String(v).replace(/<[^>]*>/g, '');
  if (/[;"\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}
function csvRow(a) {
  return a.map(csvVal).join(';');
}
function csvFlat(o, pre, out) {
  Object.keys(o || {}).forEach((k) => {
    const v = o[k];
    if (v && typeof v === 'object') csvFlat(v, pre + k + '.', out);
    else if (v !== undefined) out.push([pre + k, v]);
  });
  return out;
}
function exportMeta(title) {
  const terr =
    (document.getElementById('pop_hy_terr') || {}).value || (document.getElementById('pop_a_terr') || {}).value || '';
  return [
    ['Rīks', 'Centralizētās siltumapgādes noturības novērtēšanas rīks'],
    ['Rīka versija', __APP_VERSION__],
    ['Eksporta datums', new Date().toISOString().slice(0, 10)],
    ['Modulis', title],
    ['Teritorija (CSP izvēle, ja norādīta)', terr],
  ];
}
function buildCsv(mod) {
  const E = EXPORT[mod];
  if (!E) return '';
  if (mod === 'hist' && !E.rows.length) return '';
  const L = [];
  exportMeta(E.title).forEach((r) => L.push(csvRow(r)));
  L.push('');
  if (mod === 'hist') {
    L.push(csvRow(['Normalizācija', E.scale]));
    L.push(csvRow(['Kategoriju svari'].concat(catsOrder.map((c) => CAT_NAMES[c] + ' ' + E.weights[c]))));
    L.push(csvRow(['Iekļautie indikatori'].concat(E.metaKeys.filter((k) => E.included[k]))));
    L.push('');
    const head = ['Gads'].concat(
      HY_FIELDS.map((f) => `${f.label} (${f.unit})`),
      RISK_FIELDS.map((r) => `${r.name} (1-3)`),
      E.metaKeys.map((k) => k + ' vērtība'),
      E.metaKeys.map((k) => k + ' normalizētā'),
      catsOrder.map((c) => 'Apakšindekss ' + CAT_NAMES[c]),
      ['Kopējais noturības indekss'],
    );
    L.push(csvRow(head));
    E.rows.forEach((r) => {
      L.push(
        csvRow(
          [r.label].concat(
            HY_FIELDS.map((f) => r.data[f.key]),
            RISK_FIELDS.map((x) => (r.data.risks ? r.data.risks[x.ind] : '')),
            E.metaKeys.map((k) => r.raw[k]),
            E.metaKeys.map((k) => r.res.norm[k]),
            catsOrder.map((c) => r.res.subIndex[c]),
            [r.res.total],
          ),
        ),
      );
    });
  } else if (mod === 'tech') {
    L.push(csvRow(['Kategoriju svari'].concat(catsOrder.map((c) => CAT_NAMES[c] + ' ' + E.weights[c]))));
    L.push(csvRow(['Iekļautie indikatori'].concat(E.metaKeys.filter((k) => E.included[k]))));
    L.push('');
    L.push('Bāzes ievaddati');
    L.push(csvRow(['Lauks', 'Vērtība', 'Mērvienība']));
    [...SHARED_FIELDS, ...TECH_FIELDS].forEach((f) => L.push(csvRow([f.label, E.base[f.key], f.unit])));
    RISK_FIELDS.forEach((r) => L.push(csvRow([r.name, E.base.risks ? E.base.risks[r.ind] : '', 'skala 1-3'])));
    L.push('');
    L.push('Scenāriju parametri');
    L.push(csvRow(['Scenārijs', 'Tehnoloģijas', 'Parametrs', 'Vērtība']));
    E.scens.forEach((s) => {
      if (s.def.p) csvFlat(s.def.p, '', []).forEach((kv) => L.push(csvRow([s.def.name, s.def.techs, kv[0], kv[1]])));
      else L.push(csvRow([s.def.name, s.def.techs, '', '']));
    });
    L.push('');
    L.push('Rezultāti');
    L.push(
      csvRow(
        ['Kods', 'Rādītājs', 'Mērvienība'].concat(
          ...E.scens.map((s) => [s.def.name + ' – vērtība', s.def.name + ' – normalizētā']),
        ),
      ),
    );
    E.metaKeys.forEach((k) => {
      const m = SCN_IND.find((x) => x.key === k);
      L.push(csvRow([k, m.name, m.unit].concat(...E.scens.map((s, i) => [s.res.raw[k], E.idx[i].norm[k]]))));
    });
    catsOrder.forEach((c) =>
      L.push(
        csvRow(['', 'Apakšindekss ' + CAT_NAMES[c], ''].concat(...E.scens.map((s, i) => ['', E.idx[i].subIndex[c]]))),
      ),
    );
    L.push(csvRow(['', 'Kopējais noturības indekss', ''].concat(...E.scens.map((s, i) => ['', E.idx[i].total]))));
    [
      ['Saražotais siltums', 'MWh', (s) => s.res.produced],
      ['Kopējās izmaksas', 'EUR/gadā', (s) => s.res.cost.total],
      ['Tarifs izmaksu izmaiņas segšanai', 'EUR/MWh', (s) => s.res.tariff],
      ['Uzstādītā siltuma jauda', 'MW', (s) => s.res.installed],
      ['Nepieciešamā siltuma jauda', 'MW', (s) => s.res.needed],
    ].forEach(([n, u, f]) => L.push(csvRow(['', n, u].concat(...E.scens.map((s) => [f(s), ''])))));
  } else if (mod === 'dmg') {
    L.push('Kopīgie dati');
    L.push(csvRow(['Lauks', 'Vērtība']));
    const S = E.col.shared;
    [
      ['Novērtējuma gads', S.year],
      ['Līdzekļi avārijas seku novēršanai, EUR', S.funds],
      ['Siltuma ražošanas tarifs, EUR/MWh', S.pc],
      ['Vērtēšanas periods', S.period],
    ].forEach((r) => L.push(csvRow(r)));
    L.push('');
    L.push('Parametri');
    L.push(csvRow(['Parametrs', 'Vērtība']));
    csvFlat(E.col.params, '', []).forEach((kv) => L.push(csvRow(kv)));
    L.push('');
    L.push('Tīkli');
    L.push(
      csvRow(
        [
          'Scenārijs',
          'Apraksts',
          'Tīkli savienoti',
          'Tīkls',
          'Maksimālā slodze, MW',
          'Kopējā uzstādītā jauda, MW',
          'Patērētāju skaits',
        ].concat(DMG_MONTHS.map((n) => n + ', MWh')),
      ),
    );
    E.comp.forEach((c) =>
      c.nets.forEach((n) =>
        L.push(
          csvRow(
            [
              c.def.name,
              c.def.desc,
              c.def.connected ? 1 : 0,
              n.name,
              n.load.qPeak,
              n.results[0].res.totalCap,
              n.load.consumers,
            ].concat(n.load.monthly),
          ),
        ),
      ),
    );
    L.push('');
    L.push('Katli');
    const bk = [
      'house',
      'label',
      'cap',
      'analyze',
      'year',
      'ageLimit',
      'planned',
      'done',
      'auto',
      'remote',
      'detect',
      'inform',
      'affected',
      'restore',
      'critDetect',
      'critRestore',
      'svc',
      'replace',
      'credit',
    ];
    L.push(csvRow(['scenario'].concat(bk)));
    E.col.scenarios.forEach((sc) =>
      sc.houses.forEach((h) => h.boilers.forEach((b) => L.push(csvRow([sc.name].concat(bk.map((k) => b[k])))))),
    );
    L.push('');
    L.push('Scenāriju kopsavilkums');
    L.push(
      csvRow(
        ['Scenārijs', 'Uzstādītā jauda, MW', 'Maksimālā slodze, MW'].concat(
          ...E.periods.map((p) =>
            [
              'mazākie funkcionalitātes zudumi (0–1)',
              'lielākie funkcionalitātes zudumi (0–1)',
              'mazākie ekonomiskie zaudējumi, EUR',
              'lielākie ekonomiskie zaudējumi, EUR',
              'zemākā relatīvā noturība',
              'augstākā relatīvā noturība',
            ].map((t) => DMG_PERIODS[p].label + ': ' + t),
          ),
        ),
      ),
    );
    E.comp.forEach((c) =>
      L.push(
        csvRow(
          [c.def.name, c.totalCap, c.qPeak].concat(
            ...E.periods.map((p) => {
              const m = c.summary[p];
              return m ? [m.eMin, m.eMax, m.icMin, m.icMax, m.min, m.max] : Array(6).fill('');
            }),
          ),
        ),
      ),
    );
    L.push('');
    L.push('Rezultāti');
    L.push(
      csvRow(
        [
          'Scenārijs',
          'Tīkls',
          'Periods',
          'Bojātais katls',
          'Pieejamā jauda, MW',
          'Skartie patērētāji',
          'Skartie aprēķināti automātiski',
          'Funkcionalitātes zudumi E',
          'Ekonomiskie zaudējumi, EUR',
          'Relatīvā noturība',
          'Nozīme',
          'Funkcionalitāte F',
        ].concat(
          DMG_INDICATORS.map((i) => i.n + '. normalizētā'),
          DMG_INDICATORS.map((i) => i.n + '. vērtība'),
        ),
      ),
    );
    E.comp.forEach((c) =>
      c.nets.forEach((n) =>
        n.results.forEach((r) =>
          r.res.scenarios.forEach((s) =>
            L.push(
              csvRow(
                [
                  c.def.name,
                  n.name,
                  DMG_PERIODS[r.p].label,
                  s.label,
                  s.avail,
                  s.affected,
                  s.affectedAuto ? 1 : 0,
                  s.E,
                  s.IC,
                  s.R,
                  s.band.label,
                  s.F,
                ].concat(s.T, s.raw),
              ),
            ),
          ),
        ),
      ),
    );
  }
  return '\uFEFF' + L.join('\r\n');
}
function exportFileName(mod) {
  return `CSA_noturiba_${mod}_${new Date().toISOString().slice(0, 10)}.csv`;
}
export function downloadCsv(csv, fileName) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function exportDownload(mod) {
  const csv = buildCsv(mod);
  const msg = document.getElementById(`export_${mod}_msg`);
  if (!csv) {
    if (msg) msg.textContent = 'Nav ko eksportēt: pievienojiet savus datus. Piemēra dati eksportā netiek iekļauti.';
    return;
  }
  if (msg) msg.textContent = '';
  downloadCsv(csv, exportFileName(mod));
}
export function exportBarHTML(mod) {
  const subject = encodeURIComponent('CSA noturības rīka rezultāti');
  const body = encodeURIComponent(
    `Labdien!\n\nPielikumā CSA noturības rīka rezultātu fails (${exportFileName(mod)}).\n\n`,
  );
  return `<div class="alert alert-info mt-4">
    <b>Rezultātu iesniegšana pētniecībai</b>
    <p class="mb-2">Jūsu aprēķinātie noturības rādītāji noderētu mūsu pētījumā. Ja esat gatavi ar tiem dalīties, lejupielādējiet rezultātu failu un nosūtiet uz ${RESULTS_EMAIL}. Failā ir visi ievadītie dati un aprēķinātie rezultāti. Tas tiek izveidots tikai jūsu pārlūkā un nekur netiek nosūtīts.</p>
    <div class="d-flex flex-wrap gap-2">
      <button type="button" class="btn btn-sm btn-outline-primary" data-action="exportDownload" data-args='["${mod}"]'>Lejupielādēt rezultātus (CSV)</button>
      <a class="btn btn-sm btn-outline-primary" href="mailto:${RESULTS_EMAIL}?subject=${subject}&body=${body}">Sagatavot e-pastu</a>
    </div>
    <div class="small mt-2">E-pasta poga atver jūsu e-pasta programmu; fails jāpievieno pašam.</div>
    <div class="small text-danger mt-1" id="export_${mod}_msg" role="status"></div>
  </div>`;
}
