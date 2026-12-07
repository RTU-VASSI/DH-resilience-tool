// Pogu darbības: elements ar data-action="nosaukums" (un pēc izvēles data-args='[...]') izsauc reģistrēto funkciju.
const actions = {};

export function registerActions(map) {
  Object.assign(actions, map);
}

export function initActions(root = document) {
  root.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el) return;
    const action = actions[el.dataset.action];
    if (!action) return;
    const args = el.dataset.args ? JSON.parse(el.dataset.args) : [];
    action(...args);
  });
}
