// Ievaddatu saglabāšana un ielāde CSV failā visiem trim moduļiem.
// Katrs modulis nodod objektu { messageId, collect(), apply(rows) → { loaded, errors }, emptyText? }.
import { decodeCsvBytes, parseInputCsv, toInputCsv } from '../io/inputCsv.js';
import { downloadCsv } from './csv.js';
import { esc } from './html.js';

const MODULE_NAMES = {
  hist: '1. Vēsturiskā noturības attīstība',
  tech: '2. Tehnoloģiju scenāriji',
  dmg: '3. Noturība pie siltuma avota bojājuma',
};
const modules = {};
let pending = null; // modulis, kuram lietotājs izvēlas failu

const byId = (id) => document.getElementById(id);

function message(mod, kind, html) {
  byId(modules[mod].messageId).innerHTML = `<div class="alert alert-${kind} py-2 mb-2" role="status">${html}</div>`;
}

export function exportInputs(mod) {
  const rows = modules[mod].collect();
  if (!rows.length) {
    message(mod, 'warning', esc(modules[mod].emptyText || 'Nav ko saglabāt: ievades lauki ir tukši.'));
    return;
  }
  const date = new Date().toISOString().slice(0, 10);
  downloadCsv(toInputCsv(mod, __APP_VERSION__, rows), `CSA_ievaddati_${mod}_${date}.csv`);
  message(mod, 'info', 'Ievaddati saglabāti CSV failā. To var atvērt un labot Excel un vēlāk ielādēt atpakaļ.');
}

export function importInputs(mod) {
  pending = mod;
  const input = byId('csvFile');
  input.value = '';
  input.click();
}

function load(mod, text) {
  let file;
  try {
    file = parseInputCsv(text);
  } catch (e) {
    message(mod, 'danger', esc(e.message));
    return;
  }
  if (file.module !== mod) {
    const other = MODULE_NAMES[file.module];
    message(
      mod,
      'danger',
      other
        ? `Šis fails ir saglabāts modulī „${esc(other)}”. Atveriet to attiecīgajā modulī.`
        : `Failā norādīts nezināms modulis „${esc(file.module)}”.`,
    );
    return;
  }
  const { loaded, errors } = modules[mod].apply(file.rows);
  const list = errors.length
    ? `<div class="mt-1">Failā atrastas neatbilstības:</div><ul class="mb-0">${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>`
    : '';
  message(mod, !loaded ? 'danger' : errors.length ? 'warning' : 'info', (loaded || 'Dati nav ielādēti.') + list);
}

export function initInputFiles(map) {
  Object.assign(modules, map);
  byId('csvFile').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    const mod = pending;
    pending = null;
    if (!file || !mod) return;
    load(mod, decodeCsvBytes(await file.arrayBuffer()));
  });
}
