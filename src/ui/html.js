// Kopīgie HTML veidotāji ievades laukiem, lai visos moduļos lauki izskatītos un uzvestos vienādi.

export function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function unitHTML(unit) {
  return unit ? ` <span class="unit">(${unit})</span>` : '';
}

function attrs(obj) {
  return Object.entries(obj)
    .filter(([, v]) => v != null && v !== false)
    .map(([k, v]) => (v === true ? k : `${k}="${esc(v)}"`))
    .join(' ');
}

// extra: papildu atribūti ievades elementam (piem., data-*); wrap: papildu atribūti lauka ietvaram.
export function numberField({ id, label, unit, value, placeholder, extra = {}, wrap = {} }) {
  return `<div ${attrs({ class: 'field', ...wrap })}>
    <label class="form-label" ${attrs({ for: id })}>${label}${unitHTML(unit)}</label>
    <input type="number" step="any" class="form-control form-control-sm" ${attrs({ id, value, placeholder, ...extra })}>
  </div>`;
}

// options: [{ value, text }]; selected: pašreizējā vērtība
export function selectField({ id, label, unit, options, selected, extra = {}, wrap = {} }) {
  const opts = options
    .map(
      (o) =>
        `<option value="${esc(o.value)}"${String(o.value) === String(selected) ? ' selected' : ''}>${o.text}</option>`,
    )
    .join('');
  return `<div ${attrs({ class: 'field', ...wrap })}>
    <label class="form-label" ${attrs({ for: id })}>${label}${unitHTML(unit)}</label>
    <select class="form-select form-select-sm" ${attrs({ id, ...extra })}>${opts}</select>
  </div>`;
}

export function checkbox({ id, label, checked = false, extra = {}, inline = true }) {
  return `<div class="form-check${inline ? ' form-check-inline' : ''}">
    <input type="checkbox" class="form-check-input" ${attrs({ id, checked, ...extra })}>
    <label class="form-check-label" ${attrs({ for: id })}>${label}</label>
  </div>`;
}

export function groupTitle(text) {
  return `<div class="field-group-title">${text}</div>`;
}

export const YES_NO = [
  { value: '', text: '– izvēlieties –' },
  { value: '1', text: 'Jā' },
  { value: '0', text: 'Nē' },
];

export function show(el, visible) {
  if (el) el.hidden = !visible;
}
