import { selectField } from './html.js';
import { POP_DB, POP_LABELS, popValue, geoRiskFor, incValue } from '../data/statistics.js';

function popPickerHTML(p) {
  const kinds = ['city', 'novads', 'town', 'lv'];
  const dl = kinds
    .map((k) =>
      POP_DB.rows
        .map((r, i) => (r[1] === k ? `<option value="${POP_LABELS[i].replace(/"/g, '&quot;')}"></option>` : ''))
        .join(''),
    )
    .join('');
  return `<details class="mb-3" id="pop_${p}" open>
    <summary>Iedzīvotāju skaits un ienākumi no CSP statistikas</summary>
    <div class="small text-body-secondary mt-1">Nav obligāti; vērtības var ievadīt arī pašrocīgi.</div>
    <div class="field-grid mt-2">
      <div class="field">
        <label class="form-label" for="pop_${p}_terr">Teritorija (novads, valstspilsēta vai pilsēta)</label>
        <input type="text" class="form-control form-control-sm" id="pop_${p}_terr" list="pop_${p}_dl" placeholder="Ogres novads">
        <datalist id="pop_${p}_dl">${dl}</datalist>
      </div>
      ${
        p === 'hy'
          ? ''
          : selectField({
              id: `pop_${p}_year`,
              label: 'Iedzīvotāju skaita gads (gada sākumā)',
              options: POP_DB.years
                .slice()
                .reverse()
                .map((y) => ({ value: y, text: y })),
            })
      }
    </div>
    <p class="small text-body-secondary mt-1 mb-0" id="pop_${p}_msg"></p>
  </details>`;
}
function popApply(p) {
  const terr = document.getElementById(`pop_${p}_terr`).value.trim();
  const msg = document.getElementById(`pop_${p}_msg`);
  const yEl = document.getElementById(`pop_${p}_year`);
  // 1. modulī gadu ņem no lauka „Gada nosaukums vai numurs”
  const y = yEl ? parseInt(yEl.value) : parseInt((document.getElementById('hy_label').value || '').trim());
  if (!terr) {
    msg.textContent = '';
    return;
  }
  if (!isFinite(y)) {
    msg.textContent =
      'Lai ievietotu iedzīvotāju skaitu, laukā „Gada nosaukums vai numurs” ierakstiet gadu, piemēram, 2025.';
    return;
  }
  if (POP_LABELS.indexOf(terr) < 0) {
    msg.textContent = 'Teritorija nav atrasta sarakstā. Izvēlieties no piedāvātajiem nosaukumiem.';
    return;
  }
  const v = popValue(terr, y);
  if (v == null) {
    msg.textContent = `Par ${terr} ${y}. gada sākumā datu nav. Norādiet citu gadu.`;
    return;
  }
  const t = document.getElementById(`${p === 'a' ? 'sh' : p}_iedzivotaji`);
  t.value = v;
  t.dispatchEvent(new Event('input', { bubbles: true }));
  msg.innerHTML = `${terr}: ${v.toLocaleString('lv-LV')} iedzīvotāji (${y}. gada sākumā) ievietoti laukā „Iedzīvotāju skaits”.`;
  const gr = geoRiskFor(terr);
  if (gr) {
    const ge = document.getElementById(`${p === 'a' ? 'a' : 'hy'}_rGeo`);
    if (ge) {
      ge.value = String(gr);
      msg.innerHTML += ` Ģeopolitiskais risks (ieteikums pēc teritorijas): ${gr}.`;
    }
  }
  const iv = incValue(terr, y);
  if (iv) {
    const t2 = document.getElementById(`${p === 'a' ? 'sh' : p}_majienak`);
    if (t2) {
      t2.value = iv.value;
      t2.dispatchEvent(new Event('input', { bubbles: true }));
      msg.innerHTML += ` Mājsaimniecības vidējie ienākumi: ${iv.value.toLocaleString('lv-LV')} EUR/mēnesī (${iv.year}. g.).`;
    }
  }
}
export function popInit(p, beforeId) {
  const host = document.getElementById(beforeId);
  if (!host || document.getElementById('pop_' + p)) return;
  host.insertAdjacentHTML('beforebegin', popPickerHTML(p));
  document.getElementById(`pop_${p}_terr`).addEventListener('input', () => popApply(p));
  document.getElementById(`pop_${p}_terr`).addEventListener('change', () => popApply(p));
  const yEl = document.getElementById(`pop_${p}_year`);
  if (yEl) {
    yEl.value = '2025';
    yEl.addEventListener('change', () => popApply(p));
  }
  if (p === 'hy') {
    const lab = document.getElementById('hy_label');
    if (lab)
      lab.addEventListener('input', () => {
        if (document.getElementById('pop_hy_terr').value.trim()) popApply('hy');
      });
  }
}
