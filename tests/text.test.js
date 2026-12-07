// Tekstu pārbaude: lietotājam redzamajos tekstos viens domuzīmes un pēdiņu stils, bez emocijzīmēm.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'acorn';
import { describe, expect, it } from 'vitest';

const RULES = [
  { name: 'defise domuzīmes vietā (jābūt „ – ”)', pattern: /\S - \S/ },
  { name: 'emocijzīme vai simbols', pattern: /[\p{Extended_Pictographic}✓✔✗✘⚠]/u },
  { name: 'nepareizas pēdiņas (jābūt „…”)', pattern: /“|(^|[\s(])"\p{L}/u },
];

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : path.endsWith('.js') ? [path] : [];
  });
}

// Visi teksta literāļi no JavaScript faila (parastās virknes un veidņu teksta daļas).
function strings(source) {
  const out = [];
  const walk = (node) => {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'Literal' && typeof node.value === 'string') out.push(node.value);
    if (node.type === 'TemplateElement') out.push(node.value.cooked ?? '');
    if (node.type === 'ImportDeclaration') return;
    Object.values(node).forEach((v) => (Array.isArray(v) ? v.forEach(walk) : v && typeof v === 'object' && walk(v)));
  };
  walk(parse(source, { ecmaVersion: 'latest', sourceType: 'module' }));
  return out;
}

function problems(texts) {
  return texts.flatMap((text) =>
    RULES.filter((r) => r.pattern.test(text)).map((r) => `${r.name}: ${text.trim().slice(0, 90)}`),
  );
}

describe('tekstu noformējums', () => {
  it.each(files('src'))('%s', (path) => {
    expect(problems(strings(readFileSync(path, 'utf8')))).toEqual([]);
  });
  it('index.html', () => {
    const text = readFileSync('index.html', 'utf8')
      .replace(/<!--[\s\S]*?-->/g, '')
      .split(/<[^>]+>/);
    expect(problems(text)).toEqual([]);
  });
});
