import { describe } from 'vitest';
import { resourceTax } from '../src/calc/tax.js';
import { check } from './fixtures.js';

describe('Dabas resursu nodoklis (rokas aprēķins)', () => {
  // 1000 MWh biomasas, katls 1 MW: NOx+SOx 0,3672 t × 160, CO 1,566 t × 7,83, PM 1,4616 t × 135 = 268,33 EUR
  check(
    'Biomasa 1000 MWh, 1 MW katls',
    268,
    resourceTax({ biomass: 1000, diesel: 0, mwBio: 1, mwDiesel: 1, mwOther: 1 }),
  );
  // 100 MWh dīzeļdegvielas, katls 0,5 MW: CO₂ 26,7 t × 15 = 400,5; NOx+SOx 13,82; CO 0,11; PM 0,68 EUR
  check(
    'Dīzeļdegviela 100 MWh, 0,5 MW katls',
    415,
    resourceTax({ biomass: 0, diesel: 100, mwBio: 0.5, mwDiesel: 0.5, mwOther: 0.5 }),
  );
  check(
    'Dīzeļdegviela 100 MWh, iekārta ETS (bez CO₂ nodokļa)',
    15,
    resourceTax({ biomass: 0, diesel: 100, mwBio: 0.5, mwDiesel: 0.5, mwOther: 0.5, ets: true }),
  );
});
