import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROUTE_NAMESPACES, SHELL_NAMESPACES } from '@/i18n/client-namespaces';
import sv from '../../messages/sv.json';

// A client component whose section is not sent shows a raw key such as
// "faqPage.title" to visitors. This walks the imports of every page and layout
// and compares what client components ask for with what the route sends.

const SRC = path.resolve(__dirname, '../../src');
const APP = path.join(SRC, 'app');

type FileInfo = { client: boolean; deps: string[]; sections: string[] };
const files = new Map<string, FileInfo>();

function resolveImport(from: string, spec: string): string | null {
  const base = spec.startsWith('@/')
    ? path.join(SRC, spec.slice(2))
    : spec.startsWith('.')
      ? path.resolve(path.dirname(from), spec)
      : null;
  if (!base) return null;
  const found = ['', '.ts', '.tsx', '/index.ts', '/index.tsx']
    .map((ext) => base + ext)
    .find((file) => /\.tsx?$/.test(file) && fs.existsSync(file));
  return found ?? null;
}

/** 'auth.signUp' -> 'auth'. Anything that is not a plain string needs every section. */
function sectionOf(argument: string): string {
  const literal = /^['"`]([A-Za-z0-9]+)(?:\.[^'"]*)?['"`]$/.exec(argument.trim());
  return literal?.[1] ?? 'all';
}

function read(file: string): FileInfo {
  const known = files.get(file);
  if (known) return known;
  const code = fs
    .readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  const deps: string[] = [];
  const imports =
    /(?:import|export)\s+(type\s+)?(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const match of code.matchAll(imports)) {
    if (match[1]) continue;
    const target = resolveImport(file, match[2] ?? match[3] ?? '');
    if (target) deps.push(target);
  }
  const info = {
    client: /^\s*['"]use client['"]/.test(code),
    deps,
    sections: [...code.matchAll(/useTranslations\(([^)]*)\)/g)].map((m) => sectionOf(m[1] ?? '')),
  };
  files.set(file, info);
  return info;
}

function clientSections(entry: string): Set<string> {
  const needed = new Set<string>();
  const seen = new Set<string>();
  const queue: [string, boolean][] = [[entry, false]];
  for (let next = queue.pop(); next; next = queue.pop()) {
    const [file, parentIsClient] = next;
    const info = read(file);
    const client = parentIsClient || info.client;
    const key = `${file}|${client}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (client) for (const section of info.sections) needed.add(section);
    for (const dep of info.deps) queue.push([dep, client]);
  }
  return needed;
}

function entries(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) return entries(full);
    return /^(page|layout|template|loading|error|not-found)\.tsx$/.test(item.name) ? [full] : [];
  });
}

function sentTo(file: string): Set<string> {
  const relative = path.relative(APP, file).normalize('NFC');
  const sent = new Set<string>(SHELL_NAMESPACES);
  for (const [route, sections] of Object.entries(ROUTE_NAMESPACES)) {
    if (!relative.startsWith(`${route.normalize('NFC')}/`)) continue;
    for (const section of sections === 'all' ? ['all'] : sections) sent.add(section);
  }
  return sent;
}

describe('client message sections', () => {
  it('sends every section the client components of a page use', () => {
    const pages = entries(APP);
    expect(pages.length).toBeGreaterThan(80);
    const missing = pages.flatMap((page) => {
      const sent = sentTo(page);
      if (sent.has('all')) return [];
      return [...clientSections(page)]
        .filter((section) => !sent.has(section))
        .map((section) => `${path.relative(APP, page)} needs ${section}`);
    });
    expect(missing).toEqual([]);
  });

  it('finds sections through nested client imports', () => {
    const directory = clientSections(path.join(APP, '(custom)/instructors/page.tsx'));
    expect(directory).toContain('instructorDirectory');
    expect(directory).toContain('schoolContact');
  });

  it('lists only sections and folders that exist', () => {
    for (const [route, sections] of Object.entries(ROUTE_NAMESPACES)) {
      const layout = fs.readFileSync(path.join(APP, route, 'layout.tsx'), 'utf8');
      expect(layout).toContain(`route="${route}"`);
      if (sections !== 'all') for (const name of sections) expect(sv).toHaveProperty(name);
    }
    for (const name of SHELL_NAMESPACES) expect(sv).toHaveProperty(name);
  });
});
