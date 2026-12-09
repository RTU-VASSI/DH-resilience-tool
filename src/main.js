import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/theme.css';
import { registerActions, initActions } from './ui/actions.js';
import { initTips } from './ui/tooltip.js';
import { exportDownload } from './ui/csv.js';
import { initValidation } from './ui/validation.js';
import { exportInputs, importInputs, initInputFiles } from './ui/inputFiles.js';
import { resetWeights } from './ui/fields.js';
import faviconUrl from './assets/favicon.png';
import { SOURCES_HTML } from './data/sources.js';
import * as history from './ui/views/history.js';
import * as tech from './ui/views/tech.js';
import * as damage from './ui/views/damage.js';

const VIEWS = ['menuView', 'techView', 'historyView', 'damageView'];
const VIEW_OF = { hist: 'history', tech: 'tech', dmg: 'damage' };
const inited = { tech: false, history: false, damage: false };

function show(viewId) {
  VIEWS.forEach((id) => {
    document.getElementById(id).hidden = id !== viewId;
  });
}

function showView(name) {
  show(name + 'View');
  window.scrollTo(0, 0);
  if (!inited[name]) {
    ({ tech: tech.initTechView, history: history.initHistoryView, damage: damage.initDamageView })[name]();
    inited[name] = true;
  }
  if (name === 'tech') tech.scnRefreshBaseSources();
}

registerActions({
  showView,
  backToMenu: () => show('menuView'),
  exportDownload,
  importInputs: (mod) => {
    showView(VIEW_OF[mod]);
    importInputs(mod);
  },
  exportInputs,
  toggleExample: history.toggleExample,
  hyLoadExample: history.hyLoadExample,
  addCustomYear: history.addCustomYear,
  removeCustomYear: history.removeCustomYear,
  renderYearComparison: history.renderYearComparison,
  techLoadExample: tech.techLoadExample,
  scnLoadBase: tech.scnLoadBase,
  scnConfirmBase: tech.scnConfirmBase,
  scnAddScenario: () => tech.scnAddScenario(),
  scnRemove: tech.scnRemove,
  renderTechResults: tech.renderTechResults,
  dmgLoadExample: damage.dmgLoadExample,
  dmgToggleAll: damage.dmgToggleAll,
  dmgToggleHouse: damage.dmgToggleHouse,
  dmgToggleScenario: damage.dmgToggleScenario,
  dmgAddScenario: damage.dmgAddScenario,
  dmgDupScenario: damage.dmgDupScenario,
  dmgRemoveScenario: damage.dmgRemoveScenario,
  dmgAddHouse: damage.dmgAddHouse,
  dmgRemoveHouse: damage.dmgRemoveHouse,
  dmgAddBoiler: damage.dmgAddBoiler,
  dmgRemoveBoiler: damage.dmgRemoveBoiler,
  dmgDupBoiler: damage.dmgDupBoiler,
  dmgRender: damage.dmgRender,
  dmgEqualWeights: damage.dmgEqualWeights,
  dmgDefaultCatWeights: damage.dmgDefaultCatWeights,
  resetWeights,
});

document.querySelectorAll('[data-sources]').forEach((el) => (el.innerHTML = SOURCES_HTML));
document.getElementById('favicon').href = faviconUrl;
initActions();
initValidation();
initInputFiles({ hist: history.historyInputs, tech: tech.techInputs, dmg: damage.damageInputs });
initTips();
document.getElementById('footVersion').textContent = 'versija ' + __APP_VERSION__;
