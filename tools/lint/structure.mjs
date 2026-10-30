#!/usr/bin/env node
// Every file in the repo must sit where structure.config.json allows it. Identical in both repos.
//   node tools/lint/structure.mjs            check every tracked and new file
//   node tools/lint/structure.mjs <file...>  check those files only (editor / agent hook)
//
// structure.config.json:
//   allow:    [{ files, why }]  a file must match one `files` pattern.
//   ignore:   [pattern]         generated output with its own check.
//   requires: [{ if, then, why, baseline }]  a file matching `if` needs a file matching `then`
//             (e.g. a service needs its spec). `baseline` lists the files that predate the rule;
//             it may only shrink, and an entry that is no longer needed is an error.
// Patterns: `*` one segment part, `**` any depth, `{a,b}` either, `<name>` one segment that must
// be the same everywhere it appears and can be reused in `then`.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const config = JSON.parse(readFileSync(resolve(root, 'structure.config.json'), 'utf8'));

const escape = (text) => text.replaceAll(/[.+?^$()|\\]/g, '\\$&');
function toSource(pattern, seen) {
  let source = '';
  for (let i = 0; i < pattern.length; i += 1) {
    const rest = pattern.slice(i);
    if (rest.startsWith('**/')) {
      source += '(?:.*/)?';
      i += 2;
    } else if (rest.startsWith('**')) {
      source += '.*';
      i += 1;
    } else if (rest[0] === '*') source += '[^/]*';
    else if (rest[0] === '[') {
      const end = pattern.indexOf(']', i);
      source += pattern.slice(i, end + 1);
      i = end;
    } else if (rest[0] === '{') {
      const end = pattern.indexOf('}', i);
      const options = pattern.slice(i + 1, end).split(',');
      source += `(?:${options.map((option) => toSource(option, seen)).join('|')})`;
      i = end;
    } else if (rest[0] === '<') {
      const end = pattern.indexOf('>', i);
      const name = pattern.slice(i + 1, end);
      source += seen.has(name) ? `\\k<${name}>` : `(?<${name}>[^/]+)`;
      seen.add(name);
      i = end;
    } else source += escape(rest[0]);
  }
  return source;
}
const compile = (pattern) => new RegExp(`^${toSource(pattern, new Set())}$`);
const staticPrefix = (pattern) =>
  pattern.slice(0, pattern.search(/[*{<[]|$/)).replace(/[^/]*$/, '');

const allow = config.allow.map((rule) => ({ ...rule, re: compile(rule.files) }));
const ignore = (config.ignore ?? []).map(compile);

const listed = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
  cwd: root,
  encoding: 'utf8',
})
  .split('\n')
  .filter((file) => file && existsSync(resolve(root, file)));
const all = new Set(listed);

const args = process.argv.slice(2).map((file) => relative(root, resolve(process.cwd(), file)));
const targets = args.length > 0 ? args.filter((file) => !file.startsWith('..')) : listed;
function placementProblem(file) {
  if (ignore.some((re) => re.test(file)) || allow.some((rule) => rule.re.test(file))) return null;
  // Show what the nearest folder does allow, so the fix is to move or rename the file.
  const candidates = allow.filter((rule) => file.startsWith(staticPrefix(rule.files)));
  const deepest = Math.max(0, ...candidates.map((rule) => staticPrefix(rule.files).length));
  const nearby = candidates
    .filter((rule) => staticPrefix(rule.files).length === deepest)
    .map((rule) => `\n      ${rule.files}  (${rule.why})`)
    .join('');
  const hint = nearby ? ' Allowed here:' + nearby : '';
  return `${file}: not an allowed place for this file.${hint}`;
}

function requireProblems(rule) {
  const re = compile(rule.if);
  const baseline = new Set(rule.baseline ?? []);
  const out = [];
  for (const file of targets) {
    const match = re.exec(file);
    if (!match) continue;
    const wanted = rule.then.replaceAll(/<([^>]+)>/g, (_, name) => match.groups?.[name] ?? '');
    const wantedRe = compile(wanted);
    const found = [...all].some((other) => wantedRe.test(other));
    if (found && baseline.has(file))
      out.push(`${file}: now has ${wanted}; remove it from the baseline.`);
    if (!found && !baseline.has(file)) out.push(`${file}: needs ${wanted} (${rule.why}).`);
  }
  // Stale entries only show up when the whole repo is checked.
  const stale = args.length === 0 ? [...baseline].filter((file) => !all.has(file)) : [];
  return [...out, ...stale.map((file) => `${file}: gone; remove it from the baseline.`)];
}

const problems = [
  ...targets.map(placementProblem).filter(Boolean),
  ...(config.requires ?? []).flatMap(requireProblems),
];

if (problems.length > 0) {
  const list = problems.map((problem) => `  - ${problem}`).join('\n');
  console.error(`File layout (structure.config.json):\n${list}`);
  process.exit(1);
}
if (args.length === 0) console.log(`File layout OK (${targets.length} files).`);
