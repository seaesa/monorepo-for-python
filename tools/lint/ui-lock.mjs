// Keeps generated UI primitives (shadcn, @reui / react-native-reusables) untouched by hand.
//   node tools/lint/ui-lock.mjs              verify every ui folder matches its lock file
//   node tools/lint/ui-lock.mjs exec <cmd>   run a generator (`pnpm ui:add`), keep existing files, re-lock
// The folders are excluded from oxfmt and oxlint, so the lock holds the generator's exact output.
// A customized variant belongs in a sibling folder (`components/<purpose>/`) that wraps the primitive.
// Third-party registries (@reui) are not written for this repo's strict flags
// (`noUncheckedIndexedAccess`), so their output is stamped with VENDOR_HEADER before locking:
// like `skipLibCheck` for node_modules, errors inside the file are not ours to fix, while the
// types it exports are still checked wherever the app uses them.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const uiDirs = [
  'apps/web/src/components/ui',
  'apps/web/src/components/reui',
  'apps/mobile/src/components/ui',
];
const vendorDirs = new Set(['apps/web/src/components/reui']);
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

function verify() {
  const missing = missingImports();
  if (missing.length > 0) {
    console.error(`Vendored UI imports a missing component:\n  ${missing.join('\n  ')}`);
    console.error('Re-run `pnpm ui:add <item>` so the registry adds what it depends on.');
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
  // `yes n` answers No to every "file exists, overwrite?" prompt (a fixed input is read whole at
  // the first prompt, and the CLI then quits half-done): a registry item that depends on a
  // primitive we already have keeps ours. To update one, delete it first, then add it again.
  const result = spawnSync(`yes n | ${command.join(' ')}`, { stdio: 'inherit', shell: true });
  if (result.status !== 0) process.exit(result.status ?? 1);
  write();
  verify();
} else if (mode === '--write') {
  write();
} else {
  verify();
}
