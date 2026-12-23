# Monorepo: FastAPI + Next.js + Expo

A base for products that ship a web app and a mobile app on one backend. Everything here exists to
keep three promises as the product grows:

1. **The backend owns the truth.** Data shapes, validation rules, error codes and realtime events
   are declared once, in the API, and every client is generated from them.
2. **Behaviour is written once.** Web and mobile differ only in pixels and platform wiring; how a
   feature _behaves_ (fetching, caching, forms, session, errors) lives in shared packages.
3. **Rules are enforced by tools, not memory.** Formatting, layering, naming, spelling, dead code,
   duplication and contract drift all fail a command. If a rule matters and no tool checks it,
   add the check rather than a paragraph.

Read this file, then [docs/conventions.md](docs/conventions.md), then the `AGENTS.md` of every
folder you are about to touch (nested files override this one for their scope). Deeper guides:
[architecture](docs/architecture.md) · [adding a feature](docs/adding-a-feature.md) ·
[testing](docs/testing.md) · [deployment & releases](docs/deployment.md).

## Map

| Path                         | Responsibility                                                       | Rules                                                          |
| ---------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------- |
| `apps/api`                   | Backend: modular monolith, the only place business rules are decided | [apps/api/AGENTS.md](apps/api/AGENTS.md)                       |
| `apps/web`                   | Web UI (Next.js App Router, shadcn `base-vega`, Tailwind v4)         | [apps/web/AGENTS.md](apps/web/AGENTS.md)                       |
| `apps/mobile`                | iOS/Android UI + device capabilities (Expo, Uniwind, RN Reusables)   | [apps/mobile/AGENTS.md](apps/mobile/AGENTS.md)                 |
| `packages/api-client`        | **Generated** contract: types, Zod schemas, SDK, React Query helpers | [packages/api-client/AGENTS.md](packages/api-client/AGENTS.md) |
| `packages/core`              | Shared behaviour: feature hooks, form logic, stores, realtime, utils | [packages/core/AGENTS.md](packages/core/AGENTS.md)             |
| `packages/i18n`              | Every user-visible string, vi + en, type-checked                     | [packages/i18n/AGENTS.md](packages/i18n/AGENTS.md)             |
| `packages/theme`             | Design tokens → generated CSS for web and mobile                     | [packages/theme/AGENTS.md](packages/theme/AGENTS.md)           |
| `packages/typescript-config` | Shared `tsconfig` presets                                            |                                                                |

```
apps/api  (Pydantic schemas, routes, ErrorCode, realtime Events)
   │  pnpm codegen
   ▼
packages/api-client   generated: types · zod · sdk · query options        (never hand-edited)
   ▼
packages/core         features/<f>: hooks · forms · schemas · store · realtime   lib/: pure helpers
   ▼                  + packages/i18n (text)   + packages/theme (tokens)
apps/web · apps/mobile   screens and components only, calling core hooks
```

Dependencies only point down this picture. `pnpm lint:deps` (dependency-cruiser) fails on an
upward or sideways import: a package importing an app, one app importing the other, a core
feature reaching into another feature's internals, `core/lib` importing a feature.

## Principles (how to decide)

These outlive any library choice. When a rule below and a habit from another codebase disagree,
the rule wins.

- **Contract first.** A new field, endpoint, validation rule, error case or realtime event starts
  in `apps/api`, then `pnpm codegen`. Never hand-write an API type, URL, query key or fetch call.
  Never edit `packages/api-client/src/gen/**` (CI regenerates and fails on drift).
- **One source of truth per concern.** Business rule → API service. Data shape → Pydantic schema.
  Error meaning → `ErrorCode`. Text → `packages/i18n`. Color/radius/font → `packages/theme`.
  Version of a shared dependency → `catalog:` in `pnpm-workspace.yaml`. If you find yourself
  writing the same fact in two places, one of them is wrong.
- **Share behaviour, not pixels.** If web and mobile would contain the same logic (a hook, a form's
  submit/error handling, a list filter, a formatter), it goes to `packages/core` as a headless hook
  and both apps render it. UI components are **not** shared across platforms.
- **Apps call core hooks, never the data layer.** Screens do not call `useQuery`/`useMutation` or
  import `@repo/api-client/query|zod`, and nothing in `apps/*/src` calls `fetch`; the hook
  lives in `packages/core`. `packages/core` is platform-agnostic: no `window`, `document`,
  `navigator`, `localStorage` or `fetch` (platform wiring is injected by the app). Enforced by
  `no-restricted-imports` / `no-restricted-globals` in `.oxlintrc.json`.
- **No hardcoded user-visible text.** JSX text and the `placeholder`, `title`, `alt`, `label` and
  `aria-*` props come from `t(...)` (`i18next/no-literal-string`).
- **The client never decides business outcomes.** It validates for convenience (generated Zod) and
  renders what the server says. Permission, ownership, state transitions and limits are enforced
  in the API even if the UI already hides the button.
- **Errors are data.** The API answers `{ code, message, details }`; the UI translates `code`, never
  shows `message`. A new failure case is a new `ErrorCode` member, translated in both languages
  (typecheck fails otherwise). See [Errors](#errors) below.
- **Fewer, better abstractions.** Reuse what exists before adding a helper; add a helper only for a
  second real caller. **One library per problem**: never solve a problem with a second library when
  one is already chosen (see [One library per problem](#one-library-per-problem)).
- **Delete instead of disabling.** Dead code, unused exports, commented-out blocks and
  `oxlint-disable` without a reason are rejected. knip and jscpd run in `pnpm check`.
- **Duplicate nothing.** jscpd fails on any clone (threshold 0). Two forms with the same shell share a
  component in the app's `components/form/`; a deliberate cross-platform
  mirror is wrapped in `jscpd:ignore-start/end` with the reason above it. Functions stay under 60
  lines and files under 300; split before you reach the limit.
- **Leave it as you would want to find it.** Every change ships with its i18n keys, migration,
  regenerated contract, updated `AGENTS.md`/docs if a rule changed, and passing checks.

## Where does new code go?

| You need…                                                    | Put it in                                                                                                                                                              |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A business rule, endpoint, field or validation               | `apps/api/src/app/modules/<module>/` → `pnpm codegen`                                                                                                                  |
| A new failure case                                           | `ErrorCode` in `apps/api/src/app/shared/schemas.py` → `pnpm codegen` → translate in `packages/i18n` (en + vi)                                                          |
| A path a link or redirect points to                          | `apps/{web,mobile}/src/lib/routes.ts` (never a string at the call site)                                                                                                |
| A hook that reads/writes server data, cache updates, session | `packages/core/src/features/<feature>/hooks.ts`                                                                                                                        |
| A form's state + submit + server-error mapping               | `packages/core/src/features/<feature>/forms.ts` (`use<Action>Form`), rendered by each app                                                                              |
| A form schema (generated Zod + UI-only fields)               | `packages/core/src/features/<feature>/schemas.ts`                                                                                                                      |
| Client state shared by both apps                             | `packages/core/src/features/<feature>/store.ts` (Zustand)                                                                                                              |
| A pure helper (format, parse, compute) with no feature       | `packages/core/src/lib/`                                                                                                                                               |
| Push an update to connected clients                          | `Event` in `apps/api/.../<module>/events.py` + `REALTIME_EVENTS` → `pnpm codegen` → `packages/core/src/features/<f>/realtime.ts`, listed in `src/realtime/registry.ts` |
| A push notification                                          | copy in `apps/api/.../<module>/templates.py` → `NotificationService.notify(user_id, copy)` after commit                                                                |
| A transactional email                                        | template in `apps/api/.../<module>/templates.py` → `await send_email.kiq(...)` after commit                                                                            |
| Background or slow work                                      | taskiq task in `apps/api/.../<module>/tasks.py`, enqueued after commit                                                                                                 |
| A periodic job                                               | taskiq task with a `schedule` in `apps/api/.../<module>/tasks.py`, listed in the `scheduler` script                                                                    |
| An uploaded file                                             | `uploadFile` from `@repo/core/files`; the record keeps the returned file id                                                                                            |
| UI text                                                      | `packages/i18n/src/locales/en.ts` + `vi.ts`                                                                                                                            |
| Color / radius / font                                        | `packages/theme/src/tokens.ts` → `pnpm theme`                                                                                                                          |
| A screen                                                     | `apps/<app>/src/app/…` (routing only) + `apps/<app>/src/features/<feature>/components/`                                                                                |
| A UI primitive (button, dialog…)                             | CLI only: shadcn (web) / React Native Reusables (mobile) → `src/components/ui`                                                                                         |
| A device capability (camera, location, push…)                | `apps/mobile/src/lib/<capability>.ts` (setup) + `apps/mobile/src/hooks/use-<capability>.ts` or a feature hook                                                          |
| A new environment variable                                   | the runtime's env module (`core/config.py`, `apps/<app>/src/lib/env.ts`) + its `.env.development`; deployed values on the platform (ADR 0002)                          |
| A value the backend owns (limit, path, version)              | the API, exported through OpenAPI → `pnpm codegen`; never copied into the client                                                                                       |
| A client tunable shared by both apps                         | `packages/core/src/config.ts` (stale times, retries, storage keys)                                                                                                     |
| A constant used by one feature / one app                     | `features/<feature>/constants.ts` · `apps/<app>/src/config.ts`                                                                                                         |
| Restrict an action to some users                             | a `Permission` in `apps/api/src/app/shared/permissions.py` mapped to roles → `Depends(require_permission(...))`; hide UI with `useHasPermission` (ADR 0004)            |
| A change an old mobile build cannot handle                   | additive change first; otherwise expand → migrate → raise `MIN_APP_VERSION` → remove (ADR 0003)                                                                        |
| A decision that is costly to reverse                         | an ADR in `docs/adr/` before the change                                                                                                                                |
| A test                                                       | Next to the logic it protects; see [Testing](#testing)                                                                                                                 |

Feature names match across layers: `apps/api/.../modules/tasks`, `packages/core/src/features/tasks`,
`apps/*/src/features/tasks`. A feature folder in an app has `components/` and, only when needed,
`hooks/` for UI-only hooks of that feature.

**Components and hooks never share a file** (enforced by oxlint):

- A `components/` folder holds components only. A file there exports components and nothing else
  (`react/only-export-components`), and a `use-*` file inside `components/` is rejected.
- A hook (`function useX` / `const useX`) is declared only in a `use-<name>.ts` file outside
  `components/`, or in a `packages/core` feature's `hooks.ts` / `forms.ts` / `store.ts`
  (`repo/hook-file`). A component that needs local logic calls a hook from
  `features/<f>/hooks/use-<name>.ts`.
- Folders are kebab-case (`check-file/folder-naming-convention`); route folders in
  `apps/*/src/app` may also use Next.js/Expo Router syntax (`(group)`, `[id]`, `_layout`).

## Naming

English only, everywhere: identifiers, files, folders, commits, comments, docs, test names. The
only Vietnamese allowed is translation content in `packages/i18n/src/locales/vi.ts` and
user-facing copy in backend `templates.py`.

| Thing                         | Convention                                                                    | Example                                         |
| ----------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------- |
| TS files and folders          | kebab-case; the file is named after its main export (`repo/file-export-name`) | `use-push-registration.ts`, `task-item.tsx`     |
| Python files, functions, vars | snake_case; classes PascalCase                                                | `push_enabled_copy`, `NotificationService`      |
| React components              | PascalCase named export, noun phrase                                          | `TaskList`, `DeviceSection`                     |
| Hooks                         | `use` + what it gives you, not how it works                                   | `useCurrentUser`, `useTaskList`, `useLoginForm` |
| Query hooks                   | `use<Entity>` / `use<Entity>s` / `useInfinite<Entity>s`                       | `useInfiniteTasks`                              |
| Mutation hooks                | `use<Verb><Entity>`                                                           | `useCreateTask`, `useRegisterPushDevice`        |
| Form hooks                    | `use<Action>Form` returning `{ form, onSubmit, … }`                           | `useResetPasswordForm`                          |
| Stores                        | `use<Thing>Store`                                                             | `useAuthStore`, `usePreferencesStore`           |
| Booleans                      | `is`/`has`/`can`/`should` + condition (`repo/naming`)                         | `isDone`, `hasNextPage`, `canEdit`              |
| Event handlers / callbacks    | props `on<Event>`, local handlers `handle<Event>`                             | `onCreated`, `handleSubmit`                     |
| Constants                     | `SCREAMING_SNAKE_CASE` for fixed sets and config                              | `TASK_STATUS_FILTERS`, `SUPPORTED_LOCALES`      |
| API handlers (operationId)    | `verb_noun`, unique across the API → SDK names                                | `list_tasks` → `listTasks`, `listTasksOptions`  |
| Realtime events               | `<module>.<past-tense or noun>`                                               | `tasks.changed`                                 |
| i18n keys                     | `<feature>.<element>` camelCase, grouped by feature                           | `tasks.deleteTitle`, `errors.email_taken`       |

Name for the reader who sees only the call site: `useTaskList()` over `useData()`,
`formatRelativeDate` over `fmt`. No abbreviations beyond universal ones (`id`, `url`, `api`).
Full guide with decision examples: [docs/conventions.md](docs/conventions.md).

## Comments

**Default: no comment.** Comment only logic that is genuinely complex or non-obvious, where a
competent reader would otherwise ask "why?" or make a wrong change: a race, a platform quirk, an
ordering requirement, a security reason, a non-trivial algorithm, a workaround with its upstream
issue. Simple or self-explanatory code gets no comment: rename or extract instead of explaining.
Never narrate code, restate names, add section banners, leave TODOs without an issue link, or keep
commented-out code (ruff `ERA` rejects it in Python). Public functions in `packages/*` get a
one-line doc comment only when the name alone does not tell a caller how to use it safely.

## One library per problem

Each concern has exactly one library. Its competitors are banned by `repo/preferred-library`
(oxlint, TS) and `flake8-tidy-imports.banned-api` (ruff, Python); the error names the replacement.
A new library needs a concern that is not in this table, and a row added here.

| Concern                | Use                                                                 | Banned (examples)                                                    |
| ---------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Server state           | React Query via generated `@repo/api-client` options                | SWR, urql, Apollo, RTK Query, raw `fetch`/axios                      |
| HTTP                   | generated client (axios only in `api-client` and `core/src/lib`)    | ky, ofetch, superagent, got                                          |
| Client state           | Zustand                                                             | Redux, MobX, Jotai, Recoil, Valtio                                   |
| URL state (web)        | nuqs, through a `use-<list>-url.ts` hook                            | hand-written `URLSearchParams` / `history.replaceState`              |
| Forms + validation     | react-hook-form + Zod (generated schemas)                           | Formik, TanStack Form, Yup, Joi, Valibot, ArkType                    |
| Dates                  | date-fns                                                            | dayjs, moment, luxon, js-joda                                        |
| Utilities              | native JS, then es-toolkit (add it with the first real need)        | lodash, underscore, ramda, radash, remeda                            |
| Generic React hooks    | React and the stack above first; **ahooks only as a last resort**   | usehooks-ts, react-use, @uidotdev/usehooks, ahooks data hooks        |
| UI primitives (web)    | shadcn (`@/components/ui`, Base UI underneath)                      | raw interactive HTML tags, Radix direct, MUI, Chakra, Mantine, antd  |
| UI primitives (mobile) | React Native Reusables (`@/components/ui`)                          | `Text`, `Pressable`, `TextInput`, `Button`… from `react-native`      |
| Icons                  | Hugeicons                                                           | lucide, react-icons, heroicons, tabler                               |
| Toasts                 | sonner (web)                                                        | react-hot-toast, react-toastify                                      |
| i18n                   | `@repo/i18n`                                                        | react-intl, next-intl, lingui                                        |
| Python                 | httpx · aware stdlib `datetime` · structlog · Pydantic · `AppError` | requests, aiohttp, pytz, dateutil, arrow, loguru, marshmallow, attrs |

Order for a generic hook: React → a stack hook (React Query, RHF, Zustand) → ahooks
(`useDebounceFn`, `useEventListener`, `useInterval`…) → a custom `use-*.ts` only if none fits.
ahooks hooks that overlap the stack (`useRequest`, `usePagination`, `useLocalStorageState`…) are
banned. Order for a pure helper: native JS → es-toolkit → `packages/core/src/lib/`.

### UI: shadcn only, no raw HTML controls

In `apps/web`, interactive and form elements come from `@/components/ui`, never raw tags:
`<button>` → `Button`, `<input>` → `Input`, `<textarea>` → `Textarea`, `<select>` → `Select`,
`<label>` → `Label`, `<hr>` → `Separator`, `<dialog>` → `Dialog`/`AlertDialog`, `<table>` →
`Table`, `<progress>` → `Progress`, `<a>` → `next/link`, `<img>` → `next/image`. A missing
component is added with the shadcn CLI. Layout tags (`div`, `main`, `section`, `form`) take layout
classes only (`repo/feature-markup`); text is `<Text>`, never `p`/`h1`…`h6` (`docs/conventions.md`). Enforced by `react/forbid-elements`. Mobile follows the same rule with React
Native Reusables (`no-restricted-imports` on the `react-native` controls).

Every web component has one source, the first that has it: [ReUI](https://reui.io), then shadcn for
what ReUI does not ship, then our own part in `components/design-system`. `pnpm --filter web ui:add
<name>` picks between the first two and puts both in `components/ui`. That folder is locked
(`pnpm lint:ui`); wrap its parts, never edit them. Before building a screen or section by hand, read a reference: ReUI's free examples,
[blocks.so](https://blocks.so), shadcn's blocks, [shadcn.io](https://www.shadcn.io). They are never installed (`ui:add` refuses them);
build the idea from our own parts. Lists and tables use `DataTable`, our wrapper of ReUI's data
grid. Details: `docs/conventions.md`.

### Agent MCP servers and skills

Committed MCP configs (`.mcp.json` Claude Code, `.vscode/mcp.json` VS Code Copilot,
`opencode.json` OpenCode) start two servers: `shadcn` (the repo's own CLI, run in `apps/web`, so it
sees our `components.json` and the `@reui` registry) and `reui` (hosted; each developer signs in
once with a free ReUI account). Agents without a project config (Antigravity, Codex) add the same
two entries to their user config. Skills are restored by `pnpm install` (`pnpm skills:install`):
`shadcn` from `skills-lock.json`, and the skills that dependencies ship (TanStack Table) once
approved under `permissions` in `pnpm-workspace.yaml`. Both land in the gitignored
`.agents/skills/` (read by OpenCode, Copilot, Antigravity, Codex) and `.claude/skills/`. Before
building UI, search the registries through MCP; then add with `ui:add`, never by pasting code.

## Testing

Tests protect **business behaviour**, not implementation and not pixels.

- **Test:** rules that would cost money, data, security or trust if they broke: permissions and
  ownership, state transitions, validation the client cannot enforce, error codes returned to
  clients, token/session handling, pagination correctness, side effects (email/push queued,
  realtime emitted after commit), and non-trivial pure logic in `packages/core` (cache updates,
  form error mapping, refresh single-flight).
- **Do not test:** screens (beyond the browser suite: pages load, list filters round-trip), components, styles, framework behaviour, generated code, trivial
  getters, or the same rule twice at different layers.
- Backend tests run against real Postgres + Redis (no DB mocks). Frontend logic tests are vitest
  in `packages/core`, next to the file (`form.test.ts`).
- A bug fix starts with a failing test that reproduces it, if the bug is in tested territory.

Details and fixtures: [docs/testing.md](docs/testing.md).

## Performance defaults

- Lists are cursor-paginated end to end; never load an unbounded collection.
- Every column used to filter or order has an index (review autogenerated migrations).
- No N+1: load what a response needs in one query per collection.
- Slow or external work (email, push, third-party calls) is a taskiq task, never inside a request.
- Clients update React Query caches from mutations and realtime events instead of refetching
  everything; optimistic updates roll back on error.
- React Compiler is on in both apps: do not add `useMemo`/`useCallback`/`memo` by reflex.
- Mobile: import icons one by one (Metro does not tree-shake; the barrel is ~8 MB), use `FlatList`
  for anything that can grow.

## Errors

| Case                              | Backend                                                          | Frontend                                       |
| --------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------- |
| Input invalid (client can check)  | constraint on the Pydantic field → generated Zod rule            | under the field, before any request            |
| Input invalid (server only, 422)  | Pydantic error `type` + `ctx`                                    | under the field, `validation.<type>`           |
| Domain error tied to an input     | `raise ConflictError(code=ErrorCode.EMAIL_TAKEN, field="email")` | under that field, `errors.<code>`              |
| Domain error not tied to an input | `raise UnauthorizedError(code=ErrorCode.INVALID_CREDENTIALS)`    | `FormRootError` / toast, `errors.<code>`       |
| No response / unknown shape       | —                                                                | client codes `network_error` / `unknown_error` |

Forms get all of this for free through `useApiForm` (`packages/core/src/hooks/use-api-form.ts`).

## Workflow

1. Read the nested `AGENTS.md` of the areas you touch; look at the `tasks` feature as the reference.
2. Backend first (module → migration → tests → `pnpm codegen`), then `packages/core`, then i18n,
   then both apps. Step-by-step: [docs/adding-a-feature.md](docs/adding-a-feature.md).
3. Keep the change scoped to the request. Mention unrelated problems instead of fixing them.
4. Run the definition of done.

## Definition of done

```bash
pnpm codegen && git diff --exit-code packages/api-client   # contract in sync
pnpm theme && git diff --exit-code packages/theme           # tokens generated, not overridden
pnpm check            # format · monorepo · ui lock · structure · env · workspaces · disables · knip · deps · spelling · actions · duplication · oxlint · ast-grep · type coverage · typecheck · build · tests
pnpm --filter web build                                      # if web changed
pnpm --filter mobile run doctor                              # if mobile deps/config changed
pnpm --filter api db:lint                                    # if a migration was added
```

CI (`.github/workflows/ci.yml`) runs the same plus `alembic check` and commitlint on PRs.

## Commands

```bash
pnpm install && (cd apps/api && uv sync)
pnpm infra:up                     # Postgres + Redis + S3 + Mailpit (docker compose)
pnpm --filter api db:migrate      # apply migrations
pnpm dev:web | pnpm dev:mobile    # API (8000) + web (3000) | API + Expo (8081)
pnpm --filter api worker          # taskiq worker
pnpm --filter api scheduler       # queues the periodic jobs (run one)
pnpm codegen | pnpm theme         # regenerate contract | tokens
pnpm format | pnpm lint:fix       # auto-fix
pnpm check                        # everything CI checks except expo-doctor and the API job
pnpm skills:install               # restore agent skills (runs on install)
pnpm sync:check ../SCLM            # shared tooling has not drifted (tools/README.md)
```

## Tooling

| Tool                                                   | Guards                                                                                                                    | Config                                           |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| oxfmt                                                  | formatting, import order, Tailwind class order                                                                            | `.oxfmtrc.json`                                  |
| oxlint (type-aware) + ESLint plugins via `jsPlugins`   | correctness, React hooks/Compiler rules, TanStack Query rules, naming, a11y                                               | `tools/lint/oxlint.base.json` + `.oxlintrc.json` |
| dependency-cruiser                                     | layer boundaries, cycles, feature isolation                                                                               | `.dependency-cruiser.cjs`                        |
| knip                                                   | unused files, exports, dependencies                                                                                       | `knip.json`                                      |
| jscpd                                                  | copy-paste between files/apps, threshold 0 (API tests included)                                                           | `.jscpd.json`                                    |
| cspell                                                 | spelling in code and docs (English)                                                                                       | `cspell.json`, `.cspell/project-words.txt`       |
| sherif                                                 | monorepo hygiene (versions, package.json)                                                                                 | —                                                |
| oxlint `repo` plugin                                   | hook file, one library per problem, disable reasons, TODO issue links, raw colors, components-only                        | `tools/lint/oxlint-plugin-repo.mjs`              |
| eslint-plugin-check-file (oxlint `jsPlugins`)          | folder naming, no `use-*` files in `components/`                                                                          | `.oxlintrc.json`                                 |
| @eslint-react (oxlint `jsPlugins`)                     | React 19 idioms, leaked timers/listeners, `use` prefix only on real hooks, ref names                                      | `.oxlintrc.json`                                 |
| better-tailwindcss (oxlint `jsPlugins`)                | conflicting, duplicate, deprecated, unknown (web) Tailwind classes                                                        | `.oxlintrc.json`                                 |
| eslint-plugin-sonarjs (oxlint `jsPlugins`)             | identical functions/branches/conditions, repeated literals, cognitive complexity ≤ 15                                     | `.oxlintrc.json`                                 |
| eslint-plugin-i18next (oxlint `jsPlugins`)             | hardcoded user-visible strings in app JSX                                                                                 | `.oxlintrc.json`                                 |
| type-coverage (`pnpm lint:types`)                      | share of typed identifiers per workspace; no new `any` or casts                                                           | `typeCoverage` in each `package.json`            |
| pytest-randomly, pytest-cov, diff-cover                | order-independent tests, coverage floor (85%), PR lines covered (80%)                                                     | `apps/api/pyproject.toml`, CI                    |
| ruff (strict), mypy `--strict` + basedpyright, vulture | Python lint, format, types, dead code, banned APIs; files ≤ 300 lines, functions ≤ 60 (`tests/architecture/test_size.py`) | `apps/api/pyproject.toml`                        |
| lefthook                                               | pre-commit (format, lint, spell on staged), commit-msg, pre-push                                                          | `lefthook.yml`                                   |
| commitlint                                             | Conventional Commits; scopes = apps, packages, api modules, web/mobile/core features                                      | `commitlint.config.ts`                           |
| import-linter, deptry                                  | Python layers (core/shared ↛ modules; router → service → repo → models), deps                                             | `apps/api/pyproject.toml`                        |
| squawk                                                 | migrations safe on a live database (locks, rewrites)                                                                      | `apps/api/.squawk.toml`                          |
| oasdiff (CI, pull requests)                            | no breaking API change without the `breaking-api` label (ADR 0003)                                                        | —                                                |
| gitleaks (pre-commit, CI), `pnpm audit`, pip-audit     | committed secrets, known vulnerable production dependencies                                                               | —                                                |
| Renovate                                               | grouped weekly dependency updates; Expo-managed packages excluded                                                         | `renovate.json`                                  |
| ui-lock (`pnpm lint:ui`)                               | hand edits to generated `components/ui` files (hash lock; re-lock with `ui:add`)                                          | `apps/*/src/components/ui.lock.json`             |
| release-please                                         | version + CHANGELOG from Conventional Commits, then the mobile release                                                    | `release-please-config.json`                     |
| CodeQL, osv-scanner (`security.yml`, weekly too)       | code vulnerabilities (TS + Python), vulnerable dependencies; ignores expire                                               | `osv-scanner.toml`                               |
| mise                                                   | one version of Node, pnpm, Python, uv and CLI tools for everyone and CI                                                   | `mise.toml`                                      |
| structure check (`pnpm lint:structure`)                | every file sits at an allowed path with a stated purpose; router needs tests, repository needs models                     | `structure.config.json`                          |
| env check (`pnpm lint:env`)                            | every variable is in the app's settings/zod schema and in its `.env.development`                                          | `env.config.json`                                |
| workspace check (`pnpm lint:workspaces`)               | every workspace has type-coverage, a coverage floor and env config, so no gate passes on defaults                         | `tools/lint/workspace-check.mjs`                 |
| ast-grep (`pnpm lint:ast`)                             | services never build SQL, no `'use client'` on route files, no `z.any()`, inline query keys, test sleeps                  | `sgconfig.yml`, `tools/ast-grep/rules/repo.yml`  |
| model tests                                            | snake_case plural tables, PK + timestamps, timezone-aware datetimes, indexed FKs with `ondelete`                          | `tests/architecture/test_models.py`              |
| mutmut (`mutation.yml`, changed modules on PRs)        | the API tests fail when module code is wrong; score floor `MIN_SCORE`                                                     | `[tool.mutmut]` in `apps/api/pyproject.toml`     |

- A new kind of file that `lint:structure` rejects means the location is wrong: use one of the
  patterns the error lists. A new env variable goes into the settings/zod schema and the example
  file, never read from `os.environ`/`process.env` elsewhere. Do not edit tooling config to make
  an error go away: fix the code. If a rule seems wrong, stop and ask with the proposed change.
- Import order and formatting are owned by oxfmt: never hand-sort. Python imports: ruff isort.
- Never bypass hooks (`--no-verify`); fix the problem. Never add a disable comment without a
  `-- reason`. Python: `# noqa: <code> -- <why>`, `# type: ignore[<code>]  # <why>`.
- A real project word cspell does not know goes in `.cspell/project-words.txt`; a typo gets fixed.
- Commits: `type(scope): subject` in English, e.g. `feat(tasks): add due date`. Scopes come from folder
  names in `commitlint.config.ts`.

Tooling shared with the SCLM project (byte-identical files, checked by
`pnpm sync:check <path>`) is described in `tools/README.md`. Change those files in
both repos in the same change.

## Hard constraints

- **One React version** for the whole repo (`overrides` in `pnpm-workspace.yaml`, set by Expo).
  Shared-state libraries (`react`, `@tanstack/react-query`, `zustand`, `react-hook-form`, `zod`,
  `axios`) are `peerDependencies` in packages and real dependencies in apps.
- Shared dependency versions live in the pnpm `catalog:`; workspaces reference `"catalog:"`.
- Mobile native dependencies: `npx expo install <pkg>` from `apps/mobile`, never `pnpm add`.
- Icons: Hugeicons on both platforms (`@hugeicons/core-free-icons`), same names. No other set.
- Configuration (ADR 0002): the environment is read **only** in `apps/api/src/app/core/config.py`,
  `apps/web/src/lib/env.ts`, `apps/mobile/src/lib/env.ts` and `apps/mobile/app.config.ts`, each
  validated by a schema. `process.env` anywhere else is a lint error. No environment-specific
  defaults in code: development values live in the committed `.env.development` (`.env.test` for
  the API), personal overrides in ignored `.env`/`.env.local`, deployed values in the platform.
  API URLs are the **origin only**: generated paths include `/api/v1`.
- Constants have one owner (see "Where does new code go?"): never repeat a literal that already
  exists elsewhere (port, path, storage key, cookie name, page size).
- Secrets never enter the repo or client bundles (`NEXT_PUBLIC_*`/`EXPO_PUBLIC_*` are public).
