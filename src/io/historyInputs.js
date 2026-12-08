// 1. moduļa pievienoto gadu pārvēršana CSV rindās un atpakaļ.
import { HY_FIELDS, RISK_FIELDS } from '../data/indicators.js';
import { bySection, toNumber } from './inputCsv.js';

export function rowsFromYears(years) {
  const rows = [];
  years.forEach(({ label, data }) => {
    HY_FIELDS.forEach((f) =>
      rows.push({ section: label, key: f.key, value: data[f.key], note: `${f.label} (${f.unit})` }),
    );
    if (data.risks) {
      RISK_FIELDS.forEach((r) =>
        rows.push({ section: label, key: r.ind, value: data.risks[r.ind], note: `${r.name} (1–3)` }),
      );
    }
  });
  return rows;
}

// Atgriež { years: [{ label, data }], errors: [teksts] }; gads ar kļūdām netiek iekļauts.
export function yearsFromRows(rows) {
  const years = [],
    errors = [];
  const known = new Set(HY_FIELDS.map((f) => f.key).concat(RISK_FIELDS.map((r) => r.ind)));
  bySection(rows).forEach(({ section, values }) => {
    const problems = [];
    Object.keys(values)
      .filter((k) => !known.has(k))
      .forEach((k) => problems.push(`nezināms lauks „${k}”`));
    const data = {};
    HY_FIELDS.forEach((f) => {
      data[f.key] = f.optional && (values[f.key] ?? '') === '' ? 0 : toNumber(values[f.key]); // vecākos failos jaunā lauka nav
      if (isNaN(data[f.key])) problems.push(`nav skaitļa laukā „${f.key}” (${f.label})`);
    });
    const given = RISK_FIELDS.filter((r) => (values[r.ind] ?? '') !== '');
    if (given.length === RISK_FIELDS.length) {
      data.risks = {};
      RISK_FIELDS.forEach((r) => {
        const v = toNumber(values[r.ind]);
        if (![1, 2, 3].includes(v)) problems.push(`risks „${r.ind}” jābūt 1, 2 vai 3`);
        data.risks[r.ind] = v;
      });
    } else {
      data.risks = null;
      if (given.length) problems.push('drošības riski jānorāda visi seši vai neviens');
    }
    if (!section) problems.push('nav norādīts gada nosaukums ailē „sadaļa”');
    if (problems.length) errors.push(`${section || '(bez nosaukuma)'}: ${problems.join('; ')}`);
    else years.push({ label: section, data });
  });
  return { years, errors };
}
