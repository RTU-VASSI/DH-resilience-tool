import { TIPS } from '../data/tips.js';

function tipKeyFor(label) {
  let el = label.htmlFor ? document.getElementById(label.htmlFor) : null;
  if (!el) {
    const f = label.closest('.field');
    el = f && f.querySelector('input,select');
  }
  if (!el) return null;
  if (el.dataset && el.dataset.f) return el.dataset.f; // 3. moduļa katla lauki
  const id = el.id || '';
  let m;
  if (TIPS[id]) return id;
  if ((m = id.match(/^(?:sh|a|hy)_(.+)$/))) return m[1]; // bāzes lauki
  if ((m = id.match(/^sc\d+_(ss|gas|bio|acc)_(.+)$/))) return TIPS[m[1] + '.' + m[2]] ? m[1] + '.' + m[2] : '*.' + m[2];
  if (/^dmg_m\d+$/.test(id)) return 'dmg_m';
  return id;
}
function addTips(root) {
  (root || document).querySelectorAll('.field > label').forEach((l) => {
    if (l.querySelector('.tip')) return;
    const k = tipKeyFor(l);
    if (k && TIPS[k]) {
      const t = document.createElement('span');
      t.className = 'tip';
      t.tabIndex = 0;
      t.textContent = 'i';
      t.dataset.tip = TIPS[k];
      t.setAttribute('aria-label', TIPS[k]);
      l.appendChild(t);
    }
  });
}
export function initTips() {
  const box = document.createElement('div');
  box.id = 'tipBox';
  document.body.appendChild(box);
  const show = (el) => {
    box.textContent = el.dataset.tip;
    box.style.display = 'block';
    const r = el.getBoundingClientRect(),
      bw = box.offsetWidth,
      bh = box.offsetHeight;
    let x = Math.min(Math.max(8, r.left + r.width / 2 - bw / 2), window.innerWidth - bw - 8);
    let y = r.bottom + 8;
    if (y + bh > window.innerHeight - 8) y = r.top - bh - 8;
    box.style.left = x + 'px';
    box.style.top = y + 'px';
  };
  const hide = () => {
    box.style.display = 'none';
  };
  document.addEventListener('mouseover', (e) => {
    const t = e.target.closest && e.target.closest('.tip');
    if (t) show(t);
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest && e.target.closest('.tip')) hide();
  });
  document.addEventListener('focusin', (e) => {
    if (e.target.classList && e.target.classList.contains('tip')) show(e.target);
  });
  document.addEventListener('focusout', hide);
  let pend = false;
  const run = () => {
    pend = false;
    addTips(document);
  };
  new MutationObserver(() => {
    if (!pend) {
      pend = true;
      setTimeout(run, 0);
    }
  }).observe(document.body, { childList: true, subtree: true });
  addTips(document);
}
