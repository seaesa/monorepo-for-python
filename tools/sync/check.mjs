#!/usr/bin/env node
// Checks that this repo and its sibling monorepo still share the same tooling.
// Identical in both repos.
//   pnpm sync:check <path-to-other-repo>
//
// SHARED_FILES must match byte-for-byte. Change them in one repo, copy them to the other,
// then run this check in both. Repo-specific settings live in the files that extend them
// (.oxlintrc.json, cspell.json, .oxfmtrc.json ignorePatterns).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const SHARED_FILES = [
  'sgconfig.yml',
  '.claude/settings.json',
  '.editorconfig',
  '.github/actions/setup/action.yml',
  '.github/pull_request_template.md',
  'commitlint.config.ts',
  'lefthook.yml',
  'renovate.json',
  'packages/typescript-config/base.json',
  'tools/agent/lint-edited-file.sh',
  'tools/agent/review-new-surface.mjs',
  'tools/lint/cspell.base.json',
  'tools/lint/oxlint-plugin-repo.mjs',
  'tools/lint/oxlint.base.json',
  'tools/lint/env-check.mjs',
  'tools/lint/workspace-check.mjs',
  'tools/lint/deps-rules.mjs',
  '.github/zizmor.yml',
  'tools/lint/structure.mjs',
  'tools/lint/ui-lock.mjs',
  'tools/lint/ui-registry.mjs',
  'tools/README.md',
  'tools/sync/check.mjs',
];

// Directories whose whole content is shared (same file names, same bytes).
const SHARED_DIRS = ['tools/ast-grep'];

// Keys of .oxfmtrc.json that must match; ignorePatterns is repo-specific.
const OXFMT_LOCAL_KEYS = new Set(['ignorePatterns']);

const ROOT_FIELDS = ['packageManager', 'engines'];

const here = resolve(import.meta.dirname, '../..');
const otherArg = process.argv[2];
if (!otherArg) {
  console.error('usage: pnpm sync:check <path-to-other-repo>');
  process.exit(2);
}
const there = resolve(process.cwd(), otherArg);

const problems = [];
const read = (root, file) => readFileSync(join(root, file), 'utf8');
const readJson = (root, file) => JSON.parse(read(root, file));

for (const file of SHARED_FILES) {
  const a = existsSync(join(here, file));
  const b = existsSync(join(there, file));
  if (!a || !b) problems.push(`${file}: missing in ${a ? there : here}`);
  else if (read(here, file) !== read(there, file)) problems.push(`${file}: content differs`);
}

const listFiles = (root, dir) =>
  existsSync(join(root, dir))
    ? readdirSync(join(root, dir), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => relative(root, join(entry.parentPath, entry.name)))
    : [];
for (const dir of SHARED_DIRS) {
  const filesA = listFiles(here, dir);
  const filesB = new Set(listFiles(there, dir));
  for (const file of filesA) {
    if (!filesB.has(file)) problems.push(`${file}: missing in ${there}`);
    else if (read(here, file) !== read(there, file)) problems.push(`${file}: content differs`);
    filesB.delete(file);
  }
  for (const file of filesB) problems.push(`${file}: missing in ${here}`);
}

const fmtA = readJson(here, '.oxfmtrc.json');
const fmtB = readJson(there, '.oxfmtrc.json');
for (const key of new Set([...Object.keys(fmtA), ...Object.keys(fmtB)])) {
  if (OXFMT_LOCAL_KEYS.has(key)) continue;
  if (JSON.stringify(fmtA[key]) !== JSON.stringify(fmtB[key]))
    problems.push(`.oxfmtrc.json: "${key}" differs`);
}

const pkgA = readJson(here, 'package.json');
const pkgB = readJson(there, 'package.json');
for (const field of ROOT_FIELDS) {
  if (JSON.stringify(pkgA[field]) !== JSON.stringify(pkgB[field]))
    problems.push(`package.json: "${field}" differs`);
}
// Root devDependencies are the lint/format toolchain: both repos carry the same set and versions.
const depsA = pkgA.devDependencies ?? {};
const depsB = pkgB.devDependencies ?? {};
for (const name of new Set([...Object.keys(depsA), ...Object.keys(depsB)])) {
  if (depsA[name] !== depsB[name]) {
    problems.push(
      `package.json devDependencies "${name}": ${depsA[name] ?? '-'} vs ${depsB[name] ?? '-'}`,
    );
  }
}

const catalog = (root) => {
  // Only the default catalog: a named one may pin an older version for a single package.
  const text =
    /^catalog:\n((?:[ \t]+.*\n|\n)*)/m.exec(read(root, 'pnpm-workspace.yaml'))?.[1] ?? '';
  const entries = {};
  for (const name of ['oxlint', 'oxlint-tsgolint', 'typescript']) {
    const match = new RegExp(`^\\s+'?${name}'?: '?([^'\\s]+)`, 'm').exec(text);
    entries[name] = match?.[1];
  }
  return entries;
};
const catA = catalog(here);
const catB = catalog(there);
for (const name of Object.keys(catA)) {
  if (catA[name] !== catB[name])
    problems.push(`pnpm-workspace.yaml catalog "${name}": ${catA[name]} vs ${catB[name]}`);
}

const mise = (root) => {
  const text = read(root, 'mise.toml');
  return Object.fromEntries(
    ['node', 'pnpm', 'gitleaks', 'uv'].map((tool) => [
      tool,
      new RegExp(`^${tool} = "([^"]+)"`, 'm').exec(text)?.[1],
    ]),
  );
};
const miseA = mise(here);
const miseB = mise(there);
for (const tool of Object.keys(miseA)) {
  if (miseA[tool] !== miseB[tool])
    problems.push(`mise.toml "${tool}": ${miseA[tool]} vs ${miseB[tool]}`);
}

if (problems.length > 0) {
  console.error(`Tooling drift between ${here} and ${there}:`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
console.log(
  `In sync: ${SHARED_FILES.length} shared files, ${SHARED_DIRS.join(', ')}, root toolchain, catalog and mise versions.`,
);
