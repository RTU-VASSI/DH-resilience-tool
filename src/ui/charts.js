import Chart from 'chart.js/auto';

// Kategoriju krāsas diagrammās (tās pašas, kas tabulu virsrakstos)
export const CAT_COLORS = { S: '#2682c2', E: '#f25c05', T: '#007a61', V: '#575195', D: '#c0392b' };

Chart.defaults.font.family = 'Arial, Helvetica, sans-serif';

export function makeChart(canvasId, cfg) {
  const el = document.getElementById(canvasId);
  return el ? new Chart(el.getContext('2d'), cfg) : null;
}
