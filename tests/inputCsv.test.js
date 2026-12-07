import { describe, test, expect } from 'vitest';
import { toInputCsv, parseInputCsv, parseCsv, toNumber, decodeCsvBytes } from '../src/io/inputCsv.js';
import { rowsFromYears, yearsFromRows } from '../src/io/historyInputs.js';
import { computeIndex, computeIndicators } from '../src/calc/index.js';
import { dataForYearIndex, LATEST } from '../src/data/history.js';
import { allOn, eqW, exampleBounds } from './fixtures.js';

describe('Ievaddatu CSV', () => {
  const rows = [
    {
      section: '2025',
      key: 'tarifs',
      value: 87.5,
      note: 'Vidējais tarifs (EUR/MWh)',
    },
    {
      section: 'Katlu māja "Centrs"; 2. kārta',
      key: 'name',
      value: 'Katls; nr. 1\nrezerves',
      note: '',
    },
    { section: '2025', key: 'uznemIenak', value: -195500, note: '' },
    { section: '2025', key: 'tukšs', value: '', note: '' },
  ];

  test('saglabājot un ielādējot vērtības nemainās', () => {
    const parsed = parseInputCsv(toInputCsv('hist', '1.2.3', rows));
    expect(parsed.module).toBe('hist');
    expect(parsed.version).toBe('1.2.3');
    expect(parsed.rows.map((r) => [r.section, r.key])).toEqual(rows.map((r) => [r.section, r.key]));
    expect(toNumber(parsed.rows[0].value)).toBe(87.5);
    expect(parsed.rows[1].value).toBe('Katls; nr. 1\nrezerves');
    expect(toNumber(parsed.rows[2].value)).toBe(-195500);
    expect(parsed.rows[3].value).toBe('');
  });

  test('skaitļi tiek rakstīti ar decimālkomatu', () => {
    expect(toInputCsv('hist', '1', rows)).toContain('2025;tarifs;87,5;');
  });

  test('ielādē arī failu, ko Excel saglabājis ar komatu vai tabulatoru kā atdalītāju', () => {
    const csv = toInputCsv('dmg', '1', [{ section: 'sistēma', key: 'year', value: 2022, note: '' }]);
    expect(parseInputCsv(csv.replace(/;/g, '\t')).rows[0]).toEqual({
      section: 'sistēma',
      key: 'year',
      value: '2022',
    });
  });

  test('svešu failu noraida ar paskaidrojumu', () => {
    expect(() => parseInputCsv('a;b;c\r\n1;2;3')).toThrow(/nav rīka ievaddatu fails/);
  });

  test('tukšas rindas tiek izlaistas', () => {
    expect(parseCsv('a;b\r\n\r\n;;\r\nc;d\r\n')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });

  test('skaitļu pieraksts', () => {
    expect(toNumber('1 234,5')).toBe(1234.5);
    expect(toNumber('0.906')).toBe(0.906);
    expect(toNumber('-5')).toBe(-5);
    expect(toNumber('')).toBeNaN();
    expect(toNumber('abc')).toBeNaN();
    expect(toNumber('12abc')).toBeNaN();
  });

  test('Windows-1257 kodējums tiek atpazīts', () => {
    // „māja” Windows-1257: m=0x6D, ā=0xE2, j=0x6A, a=0x61
    expect(decodeCsvBytes(new Uint8Array([0x6d, 0xe2, 0x6a, 0x61]).buffer)).toBe('māja');
    expect(decodeCsvBytes(new TextEncoder().encode('māja').buffer)).toBe('māja');
  });
});

describe('1. moduļa gadu saglabāšana un ielāde', () => {
  const data = {
    ...dataForYearIndex(LATEST),
    risks: { D1: 3, D2: 1, D3: 3, D4: 2, D5: 2, D6: 1 },
  };
  const plain = { ...dataForYearIndex(LATEST - 1), risks: null };
  const years = [
    { label: '2024', data },
    { label: '2023 (plāns)', data: plain },
  ];

  test('pēc saglabāšanas un ielādes ievaddati un indekss ir tie paši', () => {
    const { rows } = parseInputCsv(toInputCsv('hist', '1', rowsFromYears(years)));
    const back = yearsFromRows(rows);
    expect(back.errors).toEqual([]);
    expect(back.years).toEqual(years);
    const index = (d) => computeIndex(computeIndicators(d), allOn, eqW, exampleBounds).total;
    expect(index(back.years[0].data)).toBe(index(data));
  });

  test('trūkstošs lauks un nezināms lauks tiek nosaukti', () => {
    const rows = rowsFromYears([years[1]]).filter((r) => r.key !== 'tarifs');
    rows.push({ section: '2023 (plāns)', key: 'tarifz', value: 80 });
    const back = yearsFromRows(rows.map((r) => ({ ...r, value: String(r.value) })));
    expect(back.years).toEqual([]);
    expect(back.errors[0]).toMatch(/nezināms lauks „tarifz”/);
    expect(back.errors[0]).toMatch(/nav skaitļa laukā „tarifs”/);
  });

  test('daļēji norādīti riski tiek noraidīti', () => {
    const rows = rowsFromYears([years[0]]).filter((r) => r.key !== 'D6');
    const back = yearsFromRows(rows.map((r) => ({ ...r, value: String(r.value) })));
    expect(back.errors[0]).toMatch(/visi seši vai neviens/);
  });
});
