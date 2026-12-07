import { describe } from 'vitest';
import { POP_DB, popValue, incValue } from '../src/data/statistics.js';
import { check } from './fixtures.js';

describe('CSP iedzīvotāju statistika (IRS031)', () => {
  check('Rīga, 2012. gada sākumā', 636933, popValue('Rīga', 2012));
  check('Latvija kopā, 2026. gada sākumā', 1845096, popValue('Latvija kopā', 2026));
  check('Aizkraukle (Aizkraukles novads), 2026', 6626, popValue('Aizkraukle (Aizkraukles novads)', 2026));
  check('Ierakstu skaits (Latvija + 10 + 36 + 71)', 118, POP_DB.rows.length);
  check('Varakļānu novads 2026 - dati nav pieejami', null, popValue('Varakļānu novads', 2026) === null ? null : 1);
});

describe('CSP mājsaimniecību ienākumi', () => {
  check('Latvija kopā, 2024: EUR mēnesī', 2060, incValue('Latvija kopā', 2024).value);
});
