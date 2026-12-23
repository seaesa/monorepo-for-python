// Keeps generated UI primitives (shadcn, @reui / react-native-reusables) untouched by hand.
//   node tools/lint/ui-lock.mjs              verify every ui folder matches its lock file
//   node tools/lint/ui-lock.mjs exec <cmd>   run a generator (`pnpm ui:add`), keep existing files, re-lock
// On web one component has one source: ReUI when it ships the name, shadcn otherwise. `ui:add badge`
// therefore adds @reui/badge, and a shadcn copy that a block brings along is swapped for ReUI's.
// The folders are excluded from oxfmt and oxlint, so the lock holds the generator's exact output.
// A customized variant belongs in a sibling folder (`components/<purpose>/`) that wraps the primitive.
// Third-party registries (@reui) are not written for this repo's strict flags
// (`noUncheckedIndexedAccess`), so their output is stamped with VENDOR_HEADER before locking:
// like `skipLibCheck` for node_modules, errors inside the file are not ours to fix, while the
// types it exports are still checked wherever the app uses them.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const WEB = 'apps/web/src';
const SHADCN_DIR = `${WEB}/components/ui`;
const REUI_DIR = `${WEB}/components/reui`;
const GLOBALS_CSS = join(root, WEB, 'styles/globals.css');
const uiDirs = [SHADCN_DIR, REUI_DIR, 'apps/mobile/src/components/ui'];
const vendorDirs = new Set([REUI_DIR]);
const reuiNames = new Set(
  JSON.parse(readFileSync(join(root, 'tools/lint/ui-registry.json'), 'utf8'))['@reui'],
);
const VENDOR_HEADER =
  '// @ts-nocheck -- vendored registry output, kept as generated; wrap it in components/design-system/ to change it.\n';
const lockPath = (dir) => join(root, `${dir}.lock.json`);

function filesIn(dir) {
  const absolute = join(root, dir);
  if (!existsSync(absolute)) return [];
  return readdirSync(absolute, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

function stampVendored() {
  for (const file of [...vendorDirs].flatMap(filesIn).filter((name) => /\.tsx?$/u.test(name))) {
    const source = readFileSync(file, 'utf8');
    if (!source.startsWith(VENDOR_HEADER)) writeFileSync(file, VENDOR_HEADER + source);
  }
}

function hashTree(dir) {
  const absolute = join(root, dir);
  const hashes = filesIn(dir).map((file) => {
    const hash = createHash('sha256').update(readFileSync(file)).digest('hex');
    return [relative(absolute, file), hash];
  });
  return Object.fromEntries(hashes.toSorted(([a], [b]) => a.localeCompare(b)));
}

function diff(dir) {
  const locked = existsSync(lockPath(dir)) ? JSON.parse(readFileSync(lockPath(dir), 'utf8')) : {};
  const actual = hashTree(dir);
  const names = new Set([...Object.keys(locked), ...Object.keys(actual)]);
  return [...names].filter((name) => locked[name] !== actual[name]).map((name) => `${dir}/${name}`);
}

function write() {
  stampVendored();
  for (const dir of uiDirs.filter((name) => existsSync(join(root, name))))
    writeFileSync(lockPath(dir), `${JSON.stringify(hashTree(dir), null, 2)}\n`);
}

// `@ts-nocheck` also hides "cannot find module", so a half-finished install would pass typecheck.
function missingImports() {
  const vendored = [...vendorDirs].flatMap(filesIn);
  return vendored.flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(/from ['"]@\/(components\/[\w/-]+)['"]/gu)]
      .map(([, target]) => `apps/web/src/${target}.tsx`)
      .filter((target) => !existsSync(join(root, target)))
      .map((target) => `${relative(root, file)} imports ${target}, which does not exist`),
  );
}

/** shadcn files in `components/ui` whose component ReUI ships too. */
const shadowed = () =>
  filesIn(SHADCN_DIR).filter((file) => reuiNames.has(basename(file).replace(/\.tsx?$/u, '')));

function run(command) {
  // `yes n` answers No to every "file exists, overwrite?" prompt (a fixed input is read whole at
  // the first prompt, and the CLI then quits half-done): a registry item that depends on a
  // primitive we already have keeps ours. To update one, delete it first, then add it again.
  const result = spawnSync(`yes n | ${command.join(' ')}`, { stdio: 'inherit', shell: true });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const isBlock = (item) => /^@(?:blocks-so|reui)\//u.test(item);

/** Blocks are ours to edit and live in `blocks/`; registries install them elsewhere. */
function moveBlocks(items) {
  const names = items.filter(isBlock).map((item) => basename(item));
  for (const name of names.filter((item) => !reuiNames.has(item))) {
    // blocks.so writes `components/<name>.tsx`, a free ReUI pattern `components/examples/<name>.tsx`.
    const from = ['', 'examples/']
      .map((folder) => join(root, WEB, 'components', `${folder}${name}.tsx`))
      .find((file) => existsSync(file));
    const to = join(root, WEB, 'components/blocks', `${name}.tsx`);
    if (!from) continue;
    if (existsSync(to)) {
      rmSync(from);
      console.warn(`Kept components/blocks/${name}.tsx: it was already added and is ours to edit.`);
      continue;
    }
    mkdirSync(dirname(to), { recursive: true });
    renameSync(from, to);
    console.log(`Block ready to adapt: ${relative(root, to)}`);
  }
}

/** Replaces each shadcn copy of a ReUI component, in the files that import it as well. */
function preferReui(add) {
  const names = shadowed().map((file) => basename(file).replace(/\.tsx?$/u, ''));
  if (names.length === 0) return;
  for (const file of shadowed()) rmSync(file);
  const missing = names.filter((name) => !existsSync(join(root, REUI_DIR, `${name}.tsx`)));
  if (missing.length > 0) run([...add, ...missing.map((name) => `@reui/${name}`)]);
  const imports = new RegExp(`@/components/ui/(${names.join('|')})(?=['"])`, 'gu');
  for (const file of filesIn(WEB).filter((name) => /\.tsx?$/u.test(name))) {
    const source = readFileSync(file, 'utf8');
    const next = source.replaceAll(imports, '@/components/reui/$1');
    if (next !== source) writeFileSync(file, next);
  }
  console.log(`From ReUI instead of shadcn: ${names.join(', ')}`);
}

/** Colours live in packages/theme for web and mobile, so what the CLI writes to globals.css goes. */
function restoreCss(before) {
  const after = readFileSync(GLOBALS_CSS, 'utf8');
  if (after === before) return;
  writeFileSync(GLOBALS_CSS, before);
  const known = readFileSync(join(root, 'packages/theme/src/tokens.ts'), 'utf8');
  const had = new Set(before.split('\n').map((line) => line.trim()));
  const missing = after
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^(?:--|@(?!custom-variant dark))/u.test(line) && !had.has(line))
    .filter((line) => {
      const token = /^--(?:color-)?([\w-]+):/u.exec(line)?.[1];
      const key = token?.replaceAll(/-(\w)/gu, (_, letter) => letter.toUpperCase());
      return !key || !new RegExp(`\\b${key}:`, 'u').test(known);
    });
  if (missing.length === 0) return;
  console.warn(`globals.css restored. Not in packages/theme/src/tokens.ts yet, add what is needed:
  ${missing.join('\n  ')}`);
}

function verify() {
  const missing = missingImports();
  if (missing.length > 0) {
    console.error(`Vendored UI imports a missing component:\n  ${missing.join('\n  ')}`);
    console.error('Re-run `pnpm ui:add <item>` so the registry adds what it depends on.');
    process.exit(1);
  }
  const twice = shadowed();
  if (twice.length > 0) {
    console.error(`ReUI ships these, so they do not also come from shadcn:
  ${twice.map((file) => relative(root, file)).join('\n  ')}`);
    console.error(
      'Delete them and run `pnpm --filter web ui:add <name>`, which adds @reui/<name>.',
    );
    process.exit(1);
  }
  const changed = uiDirs.flatMap(diff);
  if (changed.length === 0) return;
  console.error(`Generated UI files differ from their lock:\n  ${changed.join('\n  ')}`);
  console.error('Do not edit components/ui by hand: wrap the primitive in components/<purpose>/.');
  console.error('Adding or updating a primitive? Use `pnpm ui:add <name>`, which re-locks.');
  process.exit(1);
}

const [mode, ...command] = process.argv.slice(2);
if (mode === 'exec') {
  const isWeb = process.cwd() === join(root, 'apps/web');
  if (isWeb) {
    // `shadcn add` is the generator, the rest are items and flags.
    const add = command.slice(0, 2);
    const items = command.slice(2).map((item) => (reuiNames.has(item) ? `@reui/${item}` : item));
    const css = readFileSync(GLOBALS_CSS, 'utf8');
    run([...add, ...items]);
    moveBlocks(items);
    preferReui(add);
    restoreCss(css);
  } else {
    run(command);
  }
  write();
  verify();
} else if (mode === '--write') {
  write();
} else {
  verify();
}
