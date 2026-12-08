import { checkbox } from './html.js';

const FUEL_SEL = [
  { k: 'skelda', lab: 'Šķelda' },
  { k: 'malka', lab: 'Malka' },
  { k: 'granulas', lab: 'Koksnes granulas' },
  { k: 'dizelis', lab: 'Dīzeļdegviela' },
  { k: 'dabasgaze', lab: 'Dabasgāze' },
  { k: 'solarSilt', lab: 'Saules kolektori' },
  { k: 'elSilt', lab: 'Elektrība (elektrokatli / siltumsūkņi)' },
  { k: 'elCOP', follow: 'elSilt' },
  { k: 'akumTilp', lab: 'Siltuma akumulācijas sistēma', only: 'hy' },
];
function fuelSelWrap(p, k) {
  const i = document.getElementById(`${p}_${k}`);
  return i ? i.closest('.field') : null;
}
export function fuelSelSync(p) {
  fuelUnitSync(p);
  FUEL_SEL.filter((o) => !o.only || o.only === p).forEach((o) => {
    const i = document.getElementById(`${p}_${o.k}`),
      c = document.getElementById(`fs_${p}_${o.follow || o.k}`),
      w = fuelSelWrap(p, o.k);
    if (!i || !c || !w) return;
    if (o.follow) {
      // COP lauks seko elektrības izvēlei; elektrokatliem noklusējums ir 1
      w.style.display = c.checked ? '' : 'none';
      if (!c.checked || i.value.trim() === '') i.value = '1';
      return;
    }
    const v = i.value.trim(),
      nz = v !== '' && parseFloat(v) !== 0;
    if (nz) c.checked = true;
    w.style.display = c.checked ? '' : 'none';
    if (!c.checked) i.value = '0';
  });
}
export function fuelSelSyncAll() {
  ['a', 'hy'].forEach((p) => {
    if (document.getElementById(`fs_${p}`)) fuelSelSync(p);
  });
}

// Kurināmo var ievadīt MWh vai fiziskajās vienībās; n – MWh uz vienu vienību (zemākais sadegšanas siltums).
const FUEL_UNITS = {
  skelda: { u: 'ber.m³', n: 0.906 },
  malka: { u: 'cieš.m³', n: 2.14 },
  granulas: { u: 't', n: 4.87 },
  dizelis: { u: 'm³', n: 10.0 },
  dabasgaze: { u: 'tūkst. nm³', n: 9.31 },
};
function fuelUnitApply(p, k) {
  const sel = document.getElementById(`fu_${p}_${k}`),
    q = document.getElementById(`fq_${p}_${k}`),
    m = document.getElementById(`${p}_${k}`);
  const phys = sel.value === 'phys';
  q.style.display = phys ? '' : 'none';
  m.readOnly = phys;
  m.classList.toggle('bg-body-secondary', phys);
  if (phys) {
    const x = parseFloat(q.value);
    m.value = isFinite(x) ? String(Math.round(x * FUEL_UNITS[k].n * 100) / 100) : '';
    m.dataset.auto = m.value;
  }
  m.dispatchEvent(new Event('input', { bubbles: true }));
}
function fuelUnitSync(p) {
  // ja vērtība laukā mainīta citādi (piemēram, ielādēti dati), atgriežas pie MWh ievades
  Object.keys(FUEL_UNITS).forEach((k) => {
    const sel = document.getElementById(`fu_${p}_${k}`),
      m = document.getElementById(`${p}_${k}`);
    if (sel && m && sel.value === 'phys' && m.value !== (m.dataset.auto || '')) {
      sel.value = 'mwh';
      fuelUnitApply(p, k);
    }
  });
}
export function fuelUnitInit(p) {
  Object.keys(FUEL_UNITS).forEach((k) => {
    const m = document.getElementById(`${p}_${k}`);
    if (!m || document.getElementById(`fu_${p}_${k}`)) return;
    m.insertAdjacentHTML(
      'beforebegin',
      `<div class="input-group input-group-sm mb-1">
        <select class="form-select" id="fu_${p}_${k}" aria-label="Ievades vienība">
          <option value="mwh">Ievadīt MWh</option><option value="phys">Ievadīt ${FUEL_UNITS[k].u}</option>
        </select>
        <input type="number" step="any" class="form-control" id="fq_${p}_${k}" placeholder="${FUEL_UNITS[k].u}" aria-label="Daudzums, ${FUEL_UNITS[k].u}" style="display:none">
      </div>`,
    );
    document.getElementById(`fu_${p}_${k}`).addEventListener('change', () => fuelUnitApply(p, k));
    document.getElementById(`fq_${p}_${k}`).addEventListener('input', () => fuelUnitApply(p, k));
  });
}
export function fuelSelInit(p) {
  if (document.getElementById('fs_' + p)) return;
  const first = fuelSelWrap(p, FUEL_SEL[0].k);
  if (!first) return;
  const boxes = FUEL_SEL.filter((o) => (!o.only || o.only === p) && !o.follow)
    .map((o) => checkbox({ id: `fs_${p}_${o.k}`, label: o.lab }))
    .join('');
  first.insertAdjacentHTML(
    'beforebegin',
    `<div class="full border rounded p-2 bg-body-tertiary" id="fs_${p}">
      <div class="fw-bold mb-1">Izmantotie kurināmie un siltuma avoti</div>
      <div class="small text-body-secondary mb-1">Atzīmējiet izmantotos, un parādīsies attiecīgais patēriņa lauks.</div>
      ${boxes}
    </div>`,
  );
  FUEL_SEL.filter((o) => (!o.only || o.only === p) && !o.follow).forEach((o) => {
    document.getElementById(`fs_${p}_${o.k}`).addEventListener('change', (e) => {
      const i = document.getElementById(`${p}_${o.k}`);
      if (e.target.checked) {
        if (i.value.trim() === '0') i.value = '';
      } else {
        i.value = '0';
        i.dispatchEvent(new Event('input', { bubbles: true }));
      }
      fuelSelSync(p);
    });
  });
  fuelSelSync(p);
}
