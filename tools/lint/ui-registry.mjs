// Writes tools/lint/ui-registry.json: the component names every registry in apps/web/components.json
// ships, in order of preference, shadcn last. `repo/registry-first` and `ui-lock.mjs` read it.
// Re-run after upgrading shadcn or adding a registry:  node tools/lint/ui-registry.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const WEB = 'apps/web';
const OUT = 'tools/lint/ui-registry.json';
const LIMIT = '5000';

const config = JSON.parse(readFileSync(`${WEB}/components.json`, 'utf8'));
const registries = [...Object.keys(config.registries ?? {}), '@shadcn'];
const list = {};
for (const registry of registries) {
  const out = execFileSync(
    'pnpm',
    ['exec', 'shadcn', 'search', registry, '--json', '--limit', LIMIT, '--type', 'ui'],
    { cwd: WEB, encoding: 'utf8' },
  );
  const names = JSON.parse(out).items.map((item) => item.name);
  // @blocks-so ships whole blocks only: registered to read (`shadcn view`), never installed.
  if (names.length > 0) list[registry] = names.toSorted();
}
writeFileSync(OUT, `${JSON.stringify(list, null, 2)}\n`);
console.log(
  Object.entries(list)
    .map(([r, n]) => `${r}: ${n.length}`)
    .join(', '),
);
