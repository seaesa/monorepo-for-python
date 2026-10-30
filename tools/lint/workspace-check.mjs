#!/usr/bin/env node
// Every workspace must carry the config each gate reads. A gate whose config is missing
// passes on its defaults, so a new package would skip it silently: fail here instead.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOTS = ['apps', 'packages'];
const TEST_FILE = /\.(?:test|spec|e2e-spec)\.tsx?$|(?:^|\/)tests\/(?:.+\/)?test_[^/]+\.py$/u;
const FLOOR_FILES = [
  ['vitest.config.ts', /\bthresholds\b/u],
  ['vitest.config.mts', /\bthresholds\b/u],
  ['pyproject.toml', /^fail_under\s*=/mu],
];

const read = (file) => readFileSync(file, 'utf8');
const envApps = new Set(JSON.parse(read('env.config.json')).apps.map((app) => app.name));

function hasTests(workspace) {
  const files = execFileSync('git', ['ls-files', '--', workspace], { encoding: 'utf8' });
  return files.split('\n').some((file) => TEST_FILE.test(file));
}

function hasCoverageFloor(workspace) {
  return FLOOR_FILES.some(([name, pattern]) => {
    const file = join(workspace, name);
    return existsSync(file) && pattern.test(read(file));
  });
}

// Each rule fails a workspace `{ root, name, dir, pkg }` with its message.
const RULES = [
  {
    fails: (ws) =>
      existsSync(join(ws.dir, 'tsconfig.json')) &&
      existsSync(join(ws.dir, 'src')) &&
      typeof ws.pkg.typeCoverage?.atLeast !== 'number',
    message: 'has TypeScript sources but no "typeCoverage.atLeast" in package.json',
  },
  {
    // `test` runs unit tests; `test:<kind>` (test:e2e, test:browser) runs suites that need servers.
    fails: (ws) =>
      !Object.keys(ws.pkg.scripts ?? {}).some((name) => /^test(?::|$)/u.test(name)) &&
      hasTests(ws.dir),
    message: 'has test files but no "test" or "test:<kind>" script, so they never run',
  },
  {
    fails: (ws) => Boolean(ws.pkg.scripts?.test) && !hasCoverageFloor(ws.dir),
    message: 'runs tests but sets no coverage floor (vitest "thresholds" or pytest "fail_under")',
  },
  {
    fails: (ws) => ws.root === 'apps' && !envApps.has(ws.name),
    message: 'is an app missing from env.config.json',
  },
];

function check(root, name) {
  const dir = join(root, name);
  const ws = { root, name, dir, pkg: JSON.parse(read(join(dir, 'package.json'))) };
  return RULES.filter((rule) => rule.fails(ws)).map((rule) => `${dir}: ${rule.message}`);
}

const problems = ROOTS.flatMap((root) =>
  readdirSync(root)
    .filter((name) => existsSync(join(root, name, 'package.json')))
    .flatMap((name) => check(root, name)),
);

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('Workspaces OK');
