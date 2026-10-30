// Identical in both monorepos. Conventional Commits: `type(scope): subject`,
// e.g. `feat(tasks): add due-date filter`. The scope is optional; when present it must name a
// workspace, a feature folder or a repo-wide area. Scopes come from the folders, so a new app,
// package, module or feature is a valid scope at once.
import { existsSync, readdirSync } from 'node:fs';

import { RuleConfigSeverity, type UserConfig } from '@commitlint/types';

const SCOPE_ROOTS = [
  'apps',
  'packages',
  // NestJS API modules / FastAPI modules
  'apps/api/src/modules',
  'apps/api/src/app/modules',
  // Frontend features
  'apps/web/src/features',
  'apps/mobile/src/features',
  'packages/core/src/features',
];

function folders(dir: string): string[] {
  const url = new URL(`./${dir}/`, import.meta.url);
  if (!existsSync(url)) return [];
  return readdirSync(url, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !/^[_.]/.test(entry.name))
    .map((entry) => entry.name);
}

const REPO_AREAS = ['repo', 'ci', 'deps', 'docs', 'tooling', 'release'];
const scopes = [...new Set([...SCOPE_ROOTS.flatMap(folders), ...REPO_AREAS])].toSorted();

const config: UserConfig = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [RuleConfigSeverity.Error, 'always', scopes],
    'subject-case': [
      RuleConfigSeverity.Error,
      'never',
      ['start-case', 'pascal-case', 'upper-case'],
    ],
    'body-max-line-length': [RuleConfigSeverity.Warning, 'always', 100],
  },
};

export default config;
