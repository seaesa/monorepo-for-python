# Shared tooling

The templates (`monorepo-for-nestjs`: NestJS + Prisma, `monorepo-for-python`: FastAPI + SQLAlchemy)
and the projects built from them (SCLM) share one toolchain: Next.js, Expo and Turborepo. The files below are **byte-identical** in every repo and
`pnpm sync:check <path-to-other-repo>` fails when they drift. This file is one of them.

## What is shared

| File                                   | Holds                                                                                                                                                                                        |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tools/lint/oxlint.base.json`          | every lint rule, plugin and area override common to all repos                                                                                                                                |
| `tools/lint/oxlint-plugin-repo.mjs`    | custom rules `repo/*` (see below)                                                                                                                                                            |
| `tools/lint/structure.mjs`             | file placement: every file matches `structure.config.json` (see below)                                                                                                                       |
| `tools/lint/env-check.mjs`             | env vars: schema, example file and readers agree (`env.config.json`)                                                                                                                         |
| `tools/lint/workspace-check.mjs`       | every workspace has its type-coverage, coverage-floor and env config                                                                                                                         |
| `tools/lint/deps-rules.mjs`            | every dependency-cruiser rule `path` matches a file, so no rule is dead                                                                                                                      |
| `tools/lint/module-api.mjs`            | each file in an API module's `api/` folder is used by another module or by two of its features                                                                                               |
| `.github/zizmor.yml`                   | GitHub Actions audit (`lint:actions`): pinned SHAs, least permissions                                                                                                                        |
| `tools/lint/cspell.base.json`          | dictionaries, ignore paths, shared words                                                                                                                                                     |
| `tools/lint/ui-lock.mjs`               | hash lock on generated shadcn / React Native Reusables files                                                                                                                                 |
| `tools/ast-grep/`, `sgconfig.yml`      | structural rules oxlint and ruff cannot express (`rules/repo.yml`, tests                                                                                                                     |
|                                        | in `tests/repo-test.yml`; add a rule as one more `---` document). A rule                                                                                                                     |
|                                        | naming one project's helpers goes in its own `tools/ast-grep-local/`                                                                                                                         |
| `tools/agent/lint-edited-file.sh`      | after each agent edit: format, lint, ast-grep and placement of that file                                                                                                                     |
| `tools/agent/review-new-surface.mjs`   | before an agent stops: lists the new routes, query params, source files, package exports and constants of the uncommitted change, once per session, so it reuses what exists or says why not |
| `.claude/settings.json`                | wires the two agent hooks above into Claude Code                                                                                                                                             |
| `tools/sync/check.mjs`                 | this drift check                                                                                                                                                                             |
| `packages/typescript-config/base.json` | `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, NodeNext                                                                                                                         |
| `commitlint.config.ts`                 | Conventional Commits; scopes from folder names                                                                                                                                               |
| `lefthook.yml`                         | pre-commit, commit-msg and pre-push hooks                                                                                                                                                    |
| `renovate.json`                        | update schedule, grouping, automerge, pinning                                                                                                                                                |
| `.editorconfig`                        | charset, newline, indent                                                                                                                                                                     |
| `.github/actions/setup/action.yml`     | CI setup: mise toolchain, pnpm store cache, frozen install                                                                                                                                   |
| `.github/pull_request_template.md`     | the review checklist                                                                                                                                                                         |

Also compared, not byte-for-byte: `.oxfmtrc.json` (all keys except `ignorePatterns`), root
`package.json` `packageManager`, `engines` and every root `devDependency` version, the catalog
versions of `oxlint`, `oxlint-tsgolint` and `typescript`, and the `node`, `pnpm`, `gitleaks` and
`uv` versions in `mise.toml`.

Per repo, extending the shared files: `.oxlintrc.json` (`extends` the base; adds this repo's
paths, allowed libraries and bans), `cspell.json` (imports the base; adds ignore paths and
`.cspell/project-words.txt`), `.oxfmtrc.json` `ignorePatterns`, `knip.json`, `.jscpd.json`,
`.dependency-cruiser.cjs`, `structure.config.json`, `env.config.json`, `.github/workflows/*`.

## Changing shared tooling

1. Edit the file in one repo, copy it to the other, and run `pnpm check` in both.
2. Run `pnpm sync:check ../<other-repo>` in either repo.
3. Commit every repo with the same message (`chore(tooling): …`).

A rule that only makes sense in one repo goes in that repo's `.oxlintrc.json` override, never in
the base.

## Custom lint rules (`repo/*`)

| Rule                      | Enforces                                                                                                                                        |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `hook-file`               | hooks live in `use-*.ts` files outside `components/` (or files the repo allows)                                                                 |
| `components-only`         | a `components/` file exports components and nothing else                                                                                        |
| `comment-hygiene`         | a disable comment names its rule and gives `-- <reason>`; a TODO links an issue                                                                 |
| `preferred-library`       | one library per job; the error names the chosen one (`allow` per path)                                                                          |
| `no-raw-color`            | no hex/rgb/hsl colors or palette classes in components; use theme tokens                                                                        |
| `endpoint-return-type`    | API handlers declare their return type                                                                                                          |
| `app-exception-only`      | API modules throw the app's own exception type only                                                                                             |
| `prisma-model-ownership`  | only the module named by a model's schema file (`prisma/schema/<module>.prisma`) writes it, nested writes and raw SQL included; reads are free  |
| `file-export-name`        | a file exports what its name says: `use-x.ts` → `useX`, `components/x-y.tsx` → `XY`, `x.service.ts` → `XService` (`classRoles`)                 |
| `naming`                  | PascalCase types and classes, no `I` prefix; booleans start with `is/has/can/should…` (`booleanPrefixes`)                                       |
| `no-deep-relative-import` | no `../../`: an import two or more folders up goes through `@/` (app) or `#/` (package `imports`)                                               |
| `feature-markup`          | plain elements in features and routes take layout classes only, read through cn, objects, arrays, `\|\|` and same-file constants (`components`) |
| `registry-first`          | a feature file named like a shadcn/ReUI registry item is refused, a reminder only: it reads the name (`registry`)                               |
| `design-system-part`      | a design-system part imports a `components/ui` part, or is listed with a reason in `primitives` (`tools/lint/design-system-primitives.json`)    |

## Guardrails for coding agents

Agents follow the rules best when breaking one fails immediately, at the file they just wrote.
Nothing here depends on the agent: `AGENTS.md` is read by Claude Code, opencode, Copilot and most
others; the git hooks (lefthook) and CI stop every agent; the Claude Code hooks only report sooner.

- **Placement** (`lint:structure`). `structure.config.json` lists every allowed path pattern with
  its purpose. A new file that matches none fails and the error shows the nearest allowed patterns.
  `requires` adds pairs that must exist together (a service needs its spec, a router its tests).
  `roles` ties a file's name to its folder both ways: `use-*.ts` lives in a `hooks/` folder and
  `hooks/` holds only hooks; the same for `*-store.ts` and `stores/`, JSX and `components/`.
  `groups` keeps an area together: four or more files in one folder starting with the same word
  (`run-view.ts`, `run-list.ts`, `use-run-save.ts`) move into a `run/` sub-folder, unless the word
  names the folder (`tasks.service.ts` in `tasks/`). `forbid` refuses vague or piece names
  (`utils`, `helpers`, `*-a`, `*-parts`) and more than three folders inside a feature. `pairs`
  makes every spec match a source of the same name (`cells.via-warehouse.spec.ts` is one
  scenario of `cells.ts`); `tests` puts web and mobile specs in a `__tests__/` folder beside that
  source (every other check reads `__tests__/` as the folder above it). `groups` reads a plural as
  its singular when both appear (`tasks.ts` joins `task-sections.ts`). There is no cap on files per folder; a
  folder grows as long as its files belong to it.
- **Actions** (`lint:actions`, zizmor). Every `uses:` is pinned to a commit SHA (`pinact run`
  pins new ones; Renovate keeps the digests current), checkouts drop the token
  (`persist-credentials: false`), permissions are granted per job, and `${{ }}` never expands
  inside a `run:` script (pass it through `env:`).
- **Shell and Docker** (`lint:sh`, `lint:docker`). shellcheck and hadolint, pinned in `mise.toml`,
  check every tracked `*.sh` and `Dockerfile` (also on commit). Containers run as a numeric user.
- **Wiring** (`apps/api/src/di-wiring.spec.ts`, Nest only). Walks `AppModule` and `WorkerModule` and fails on
  a provider whose constructor Nest cannot read (a lost `@Injectable()`) or a controller without
  `@Controller()`: errors that typecheck and unit tests with plain mocks never see.
- **Workspaces** (`lint:workspaces`). A gate whose config is missing passes on its defaults, so
  every workspace with TypeScript sources needs `typeCoverage.atLeast`, every workspace with tests
  needs a `test` script and a coverage floor, and every app needs an `env.config.json` entry.
- **Env** (`lint:env`). Every variable is declared in one schema per app and documented in the
  app's example file; reading `process.env` anywhere else is a lint error.
- **Boundaries.** dependency-cruiser / import-linter for layers and modules, `prisma-model-ownership`
  and the ast-grep rules for what those cannot see (controllers never touch data access, services
  never build SQL, no Nest `forwardRef`). `deps-rules.mjs` fails a dependency-cruiser rule whose
  `path` matches no file: a pattern anchored at the wrong folder would otherwise switch it off.
- **Database.** squawk on new migrations, a check that migrations match the models;
  prisma-lint (Nest) and model tests (`tests/architecture/test_models.py`,
  FastAPI) for naming, keys, timestamps and foreign-key indexes before a migration exists.
- **Rule changes are reviewed, not blocked.** Any agent can edit lint, test, CI or type
  settings, and skip git hooks; no local check can stop that. CI runs the gates from the branch,
  so the only safeguard is a person reading changes to the files in `.github/CODEOWNERS`. A model
  or module the rules do not list yet fails closed (`prisma-model-ownership`,
  `test_every_module_is_covered_by_the_layer_contract`), so adding one always shows up as a config change in the diff.
- **Test strength.** coverage floors and diff-cover say code ran; mutation testing on
  the files a PR changes (`mutation.yml`: Stryker / mutmut) says the tests would fail if it were wrong.

## Gates, in the order `pnpm check` runs them

`generate` (codegen and theme; CI fails when the result is not committed) → `format:check`
(oxfmt) → `lint:pkg` (sherif) → `lint:ui` (ui-lock) → `lint:structure` → `lint:env` → `lint:workspaces` → `lint:db`
(prisma-lint, Nest only) → `lint:disable` (no bare disable comments)
→ `lint:dead` (knip) → `lint:deps` (dependency-cruiser) → `lint:spell` (cspell) → `lint:actions` (zizmor) → `lint:sh` (shellcheck) → `lint:docker` (hadolint) → `lint:dup`
(jscpd, threshold 0) → `lint` (oxlint, type-aware, warnings fail) → `lint:ast` (ast-grep scan and rule tests) → `lint:types` (type-coverage
≥ 98.5%) → `typecheck` → `test` (random order, coverage floor) → `build`.

CI adds per pull request: diff-cover ≥ 80% on changed lines, squawk on new migrations, a check
that migrations match the schema, oasdiff against the base branch's `openapi.json` (skip with the
`breaking-api` label), commitlint on every commit, gitleaks, CodeQL, osv-scanner and dependency
audit (also weekly), and mutation testing on the changed service / module files.

## Toolchain

`mise.toml` pins Node, pnpm, uv, gitleaks and oasdiff; `mise install` sets up a machine and CI
uses the same file. TypeScript 7 compiles every package; dependency-cruiser, type-coverage
and Stryker (Nest) still need the TypeScript 6 JS API, which `packageExtensions` in `pnpm-workspace.yaml` gives them.
The root workspace has no `typescript` dependency so lint plugins resolve TypeScript 6 as well.
