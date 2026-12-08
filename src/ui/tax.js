import { DRN, resourceTax } from '../calc/tax.js';
import { numberField, selectField, checkbox } from './html.js';

function drnHTML(p) {
  const F = (id, label, unit, value) =>
    numberField({ id: `drn_${p}_${id}`, label, unit, value, wrap: { id: `drn_${p}_w_${id}` } });
  return `<details class="full" id="drn_${p}">
    <summary>Aprēķināt dabas resursu nodokli</summary>
    <div class="field-grid mt-2">
      ${selectField({
        id: `drn_${p}_mode`,
        label: 'Aprēķina veids',
        options: [
          { value: 'calc', text: 'Aprēķināt pēc katla jaudas un kurināmā' },
          { value: 'rate', text: 'Ievadīt nodokļa likmi (EUR/MWh kurināmā)' },
        ],
        wrap: { class: 'field full' },
      })}
      ${F('bioP', 'Biomasas katla jauda', 'MW; ja tukšs, uzstādītā jauda')}
      ${F('dizP', 'Dīzeļdegvielas katla jauda', 'MW; ja tukšs, uzstādītā jauda')}
      ${F('gasP', 'Dabasgāzes katla jauda', 'MW; ja tukšs, uzstādītā jauda')}
      ${selectField({
        id: `drn_${p}_othk`,
        label: 'Cits fosilais kurināmais',
        options: [{ value: '', text: '– nav –' }].concat(
          Object.keys(DRN.oth)
            .filter((k) => k !== 'gas') // dabasgāzi ievada laukā „Dabasgāzes patēriņš”
            .map((k) => ({ value: k, text: DRN.oth[k].name })),
        ),
        wrap: { id: `drn_${p}_w_othk` },
      })}
      ${F('oth', 'Cita fosilā kurināmā patēriņš', 'MWh', 0)}
      ${F('othP', 'Cita fosilā kurināmā katla jauda', 'MW')}
      <div class="field full" id="drn_${p}_w_ets">
        ${checkbox({ id: `drn_${p}_ets`, label: 'Iekārta ir ES emisijas kvotu tirdzniecības sistēmā (CO₂ nodoklis nav jāmaksā)', inline: false })}
      </div>
      ${F('rt', 'Nodokļa likme', 'EUR/MWh kurināmā')}
    </div>
    <p class="small mt-2 mb-1" id="drn_${p}_out"></p>
    <button type="button" class="btn btn-sm btn-outline-primary" id="drn_${p}_go">Ievietot laukā „Dabas resursu nodoklis”</button>
  </details>`;
}
function drnCalc(p) {
  const el = (id) => document.getElementById(`drn_${p}_${id}`);
  const v = (id) => parseFloat(el(id).value) || 0;
  const fld = (pre, k) => parseFloat((document.getElementById(`${pre}_${k}`) || {}).value) || 0;
  const pre = p === 'a' ? 'a' : 'hy';
  const diz = fld(pre, 'dizelis'),
    gas = fld(pre, 'dabasgaze'),
    bio = fld(pre, 'skelda') + fld(pre, 'malka') + fld(pre, 'granulas');
  const othK = el('othk').value,
    oth = othK ? v('oth') : 0;
  const rateMode = el('mode').value === 'rate';
  ['bioP', 'dizP', 'gasP', 'othk', 'oth', 'othP', 'ets'].forEach((id) => {
    const w = document.getElementById(`drn_${p}_w_${id}`);
    if (w) w.style.display = rateMode ? 'none' : '';
  });
  document.getElementById(`drn_${p}_w_rt`).style.display = rateMode ? '' : 'none';
  if (!rateMode) {
    document.getElementById(`drn_${p}_w_bioP`).style.display = bio > 0 ? '' : 'none';
    document.getElementById(`drn_${p}_w_dizP`).style.display = diz > 0 ? '' : 'none';
    document.getElementById(`drn_${p}_w_gasP`).style.display = gas > 0 ? '' : 'none';
    document.getElementById(`drn_${p}_w_oth`).style.display = othK ? '' : 'none';
    document.getElementById(`drn_${p}_w_othP`).style.display = othK ? '' : 'none';
  }
  let tax;
  if (rateMode) {
    tax = Math.round(v('rt') * (diz + gas + bio + oth));
  } else {
    const inst = fld(pre, 'jaudaUzst');
    tax = resourceTax({
      biomass: bio,
      diesel: diz,
      gas,
      other: oth,
      otherKind: othK,
      mwBio: v('bioP') || inst,
      mwDiesel: v('dizP') || inst,
      mwGas: v('gasP') || inst,
      mwOther: v('othP') || inst,
      ets: el('ets').checked,
    });
  }
  el('out').innerHTML = `Aprēķinātais dabas resursu nodoklis: <b>${tax.toLocaleString('lv-LV')} EUR gadā</b>.`;
  return tax;
}
// Ievieto nodokļa aprēķinu zem lauka „Dabas resursu nodoklis”.
export function drnInit(p) {
  if (document.getElementById('drn_' + p)) return;
  const pre = p === 'a' ? 'a' : 'hy';
  const host = document.getElementById(`${pre}_resursuNodoklis`)?.closest('.field');
  if (!host) return;
  host.insertAdjacentHTML('afterend', drnHTML(p));
  const el = (id) => document.getElementById(`drn_${p}_${id}`);
  const upd = () => drnCalc(p);
  document.getElementById('drn_' + p).addEventListener('input', upd);
  document.getElementById('drn_' + p).addEventListener('change', upd);
  document.getElementById('drn_' + p).addEventListener('toggle', upd);
  ['dizelis', 'dabasgaze', 'skelda', 'malka', 'granulas', 'jaudaUzst'].forEach((k) => {
    const e = document.getElementById(`${pre}_${k}`);
    if (e) e.addEventListener('input', upd);
  });
  el('go').addEventListener('click', () => {
    const t = document.getElementById(`${pre}_resursuNodoklis`);
    if (!t) return;
    t.value = drnCalc(p);
    t.dispatchEvent(new Event('input', { bubbles: true }));
  });
  upd();
}
