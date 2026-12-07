// Ievades kļūdu attēlošana: lauks tiek iezīmēts, zem tā parādās īss paziņojums,
// un kopsavilkumā augšā ir saites uz kļūdainajiem laukiem.
// Kļūda: { message, target?, hint? }; target – lauka CSS selektors, hint – īsais teksts zem lauka.
import { esc } from './html.js';

const MAX_LISTED = 12;

export function fieldError(id, message, hint) {
  return { target: '#' + CSS.escape(id), message, hint };
}

function clearField(el) {
  el.classList.remove('is-invalid');
  el.removeAttribute('aria-invalid');
  const holder = el.closest('.field') || el.parentElement;
  holder?.querySelectorAll(':scope > .invalid-feedback').forEach((n) => n.remove());
}

export function clearErrors(root = document) {
  root.querySelectorAll('.is-invalid').forEach(clearField);
}

function markField(el, hint) {
  // lauks var būt paslēptā izvēršamā sadaļā
  for (let d = el.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true;
  el.classList.add('is-invalid');
  el.setAttribute('aria-invalid', 'true');
  const holder = el.closest('.field') || el.parentElement;
  if (holder && !holder.querySelector(':scope > .invalid-feedback')) {
    const note = document.createElement('div');
    note.className = 'invalid-feedback d-block';
    note.textContent = hint;
    holder.appendChild(note);
  }
}

// Parāda kļūdas: iezīmē laukus, ieraksta kopsavilkumu elementā `area` un pārceļ fokusu uz pirmo kļūdaino lauku.
export function showErrors(area, errors, { focus = true } = {}) {
  let first = null;
  const items = errors.map((e) => {
    const el = e.target ? document.querySelector(e.target) : null;
    if (el) {
      markField(el, e.hint || 'Pārbaudiet šo lauku');
      first = first || el;
      return `<li><a href="#" class="alert-link" data-goto="${esc(e.target)}">${esc(e.message)}</a></li>`;
    }
    return `<li>${esc(e.message)}</li>`;
  });
  const more =
    items.length > MAX_LISTED
      ? `<p class="mb-0 mt-2">Vēl ${items.length - MAX_LISTED} lauki ir iezīmēti formā.</p>`
      : '';
  area.innerHTML = `<div class="alert alert-danger" role="alert">
    <b>Lūdzu, pārbaudiet ievadi</b>
    <ul class="mb-0 mt-1">${items.slice(0, MAX_LISTED).join('')}</ul>${more}
  </div>`;
  if (focus && first) goTo(first);
}

function goTo(el) {
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.focus({ preventScroll: true });
}

export function infoMessage(area, text) {
  area.innerHTML = `<div class="alert alert-info py-2 mb-2">${text}</div>`;
}

export function initValidation() {
  // labojot lauku, kļūdas iezīme pazūd
  const onEdit = (event) => {
    if (event.target.classList?.contains('is-invalid')) clearField(event.target);
  };
  document.addEventListener('input', onEdit);
  document.addEventListener('change', onEdit);
  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-goto]');
    if (!link) return;
    event.preventDefault();
    const el = document.querySelector(link.dataset.goto);
    if (el) goTo(el);
  });
}
