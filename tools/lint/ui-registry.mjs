// Writes tools/lint/ui-registry.json: the component names the shadcn registry and every registry
// in apps/web/components.json ship. `repo/registry-first` reads it. Re-run after upgrading shadcn
// or adding a registry:  node tools/lint/ui-registry.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const WEB = 'apps/web';
const OUT = 'tools/lint/ui-registry.json';
const LIMIT = '5000';

const config = JSON.parse(readFileSync(`${WEB}/components.json`, 'utf8'));
const registries = ['@shadcn', ...Object.keys(config.registries ?? {})];
const list = {};
for (const registry of registries) {
  const out = execFileSync(
    'pnpm',
    ['exec', 'shadcn', 'search', registry, '--json', '--limit', LIMIT, '--type', 'ui'],
    { cwd: WEB, encoding: 'utf8' },
  );
  list[registry] = JSON.parse(out)
    .items.map((item) => item.name)
    .toSorted();
}
writeFileSync(OUT, `${JSON.stringify(list, null, 2)}\n`);
console.log(
  Object.entries(list)
    .map(([r, n]) => `${r}: ${n.length}`)
    .join(', '),
);
