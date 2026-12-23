# Conventions

How to decide names, locations, comments and tests. The root `AGENTS.md` lists the rules; this
file shows the reasoning so you can apply it to cases it does not list.

## Before writing code: five questions

1. **Does it already exist?** Search `packages/core` (hooks, `lib/`), the generated client and the
   feature you are in. Extending an existing hook beats adding a sibling.
2. **Who owns the decision?** If the answer changes what data is stored or who may do what, it is a
   backend rule. The frontend only reflects it.
3. **Would both apps need it?** Then it is not app code: it goes to `packages/core` (behaviour) or
   `packages/i18n` / `packages/theme` (content, tokens).
4. **Is it about one feature or none?** One feature → `features/<feature>/`. No feature (a date
   formatter, a storage adapter) → `lib/`. Infrastructure several features plug into (the realtime
   socket) gets its own top-level folder in `packages/core/src`.
5. **What will the caller read?** Name it from the call site, after the outcome it gives.

## Naming decisions, worked through

### A hook

> "Mobile needs to register the device for push notifications when the user signs in."

- Registering the device is an API call both apps could make → the _mutation_ is
  `packages/core/src/features/notifications/hooks.ts`, named for the outcome: `useRegisterPushDevice`.
- Getting an Expo push token and listening to taps is mobile-only → `apps/mobile`.
  It belongs to the notifications feature, it is UI-side behaviour, not a component →
  `apps/mobile/src/features/notifications/hooks/use-push-registration.ts`, export `usePushRegistration`.
- The low-level token request is platform setup without React → `apps/mobile/src/lib/notifications.ts`.

> "A screen should refetch when it regains focus."

- Not tied to any feature, mobile-only, generic → `apps/mobile/src/hooks/use-refresh-on-focus.ts`.

Rules of thumb:

| Hook does…                                     | Lives in                                       | Name                                |
| ---------------------------------------------- | ---------------------------------------------- | ----------------------------------- |
| Server data for a feature (query or mutation)  | `packages/core/src/features/<f>/hooks.ts`      | `use<Entity>s`, `use<Verb><Entity>` |
| A form's state, submit and error mapping       | `packages/core/src/features/<f>/forms.ts`      | `use<Action>Form`                   |
| List state (filter + pagination) both apps use | `packages/core/src/features/<f>/hooks.ts`      | `use<Entity>List`                   |
| Platform behaviour for one feature             | `apps/<app>/src/features/<f>/hooks/use-<x>.ts` | `use<Behaviour>`                    |
| Platform behaviour for no feature              | `apps/<app>/src/hooks/use-<x>.ts`              | `use<Behaviour>`                    |

One hook per file in apps (the file is named after it). In `packages/core`, a feature's hooks
share `hooks.ts` until the file passes ~300 lines; then split by sub-domain (`hooks/session.ts`).

### A folder

- An area gets its folder: four files in one folder starting with the same word (`task-list`,
  `task-row`, `task-filter`, `task`) move into `task/`, unless the word names the folder already.
- Name a split file after what it holds; never `utils`, `helpers`, `x-a`/`x-b` or `x-parts`.
- At most three folders inside a feature; a spec has the same name as the file it tests (several specs for one file are `<file>.<scenario>.spec.ts`); package specs sit beside that file, web and mobile specs in a `__tests__/` folder beside it. Grouping reads `tasks` and `task-sections` as one word.
- No cap on files per folder. Checked by `groups`, `forbid` and `pairs` in `structure.config.json`.

### A component

- Named after what it shows: `TaskList`, `UnverifiedBanner`, `DeviceSection` — not after
  where it is used (`ProfileBottom`) or how it looks (`BlueCard`).
- One exported component per file; small private sub-components may sit in the same file when
  only that component uses them.
- A component that needs data calls a core hook itself; do not thread query results down three
  levels of props.

### A function or variable

- Functions are verbs (`formatDate`, `applyServerErrors`, `resolveLocale`); values are nouns
  (`nextCursor`, `pageSize`).
- Booleans read as a question: `isPending`, `hasNextPage`, `canDelete`, `shouldRetry`.
- Units in the name when ambiguous: `timeoutMs`, `ttlSeconds`, `amountMinor`.
- Collections are plural (`tasks`), maps say what maps to what (`titlesByToken`).
- Avoid generic names (`data`, `info`, `item`, `handle`, `utils`, `helpers`, `manager`) unless the
  scope is a few lines.

### A file or folder

- kebab-case for TS (`use-current-location.ts`), snake_case for Python (`push.py`).
- Folders are features or layers, never kinds of code at the top of a feature (`types/`,
  `constants/` folders inside a feature are a smell: keep a type next to its use).
- **Imports** (`repo/no-deep-relative-import`, oxfmt `sortImports`): `./x` and `../x` for a
  neighbour; anything two or more folders away goes through the alias: `@/…` (`src/`) in an app,
  `#/…` (the `imports` field of `package.json`, `./src/*.ts`) inside a package. `pnpm format`
  orders imports in blank-line groups: side effects, `node:` builtins, npm packages, `@repo/*`,
  `@/` and `#/`, `../`, `./`, then stylesheets.
- Do not create `index.ts` barrels inside apps. In `packages/core`, each feature's `index.ts` _is_
  its public API: export only what apps import.

### Backend

- Module = business capability (`tasks`, `notifications`), plural noun.
- Classes: `<Entity>` model, `<Entity>Read/Create/Update/Filter` schemas,
  `<Entity>Repository`, `<Module>Service` (e.g. `NotificationService`).
- Route handler = `verb_noun` (`register_push_device`); it becomes the SDK function name, so
  pick it for the frontend reader too.
- Error codes: `snake_case` describing the condition, not the HTTP status (`email_taken`, not
  `conflict_1`).

## UI markup

Every web component lives in `components/ui` and has one source, the first that has it:

1. **ReUI**: badge, alert, data-grid, stepper, timeline… The first line of the file says so.
2. **shadcn**: what ReUI does not ship. ReUI builds on shadcn and has no button, input, card or
   dialog of its own, so most of the folder is shadcn's.
3. **Our own part** in `components/design-system`, only when no registry has it.

`pnpm --filter web ui:add <name>` picks the source. It installs components only, moves ReUI's into
`components/ui`, and swaps the shadcn copy another item brings along. `pnpm lint:ui` fails on a
shadcn copy of a component ReUI ships.

Before building a screen, a section or a part by hand, read how others built it:

1. **ReUI's free examples** for the component, `https://reui.io/components/<name>.md`, then
   `shadcn view @reui/c-<name>-<n>`. ReUI's "Button" or "Card" page is a set of ways to use the
   shadcn one, not a second component.
2. **blocks.so** for a whole section (sign-in, figures, upload, settings): https://blocks.so, then
   `shadcn view @blocks-so/<name>`.
3. **shadcn's blocks**: `shadcn view <name>` for `login-01`…`05`, `signup-01`…`05`,
   `sidebar-01`…`16`, `dashboard-01`.
4. **shadcn.io** for a part neither registry has (file upload, date input, tags input, image
   cropper, tour): `https://www.shadcn.io/ui/<name>.md`, the parts, props and keyboard use. It is an
   independent site, not shadcn/ui. Read the page only: its `button` and `input` are a second copy
   of ours, installing takes a personal token, and its paid blocks may not go into a starter kit.

ReUI's own blocks and templates are paid: look at the previews, there is no source to read.

All four are references and `ui:add` refuses them. Take the arrangement and the idea, then build it to
fit the feature: parts from `components/ui`, a file named for its purpose
(`form-card.tsx`, not `login-08.tsx`), `<Text>` for `<p>`/`<h3>`, Hugeicons, colour tokens,
translations, our forms, and the loading, empty and error states a sample leaves out.

Search for the component: `pnpm exec shadcn search @reui @shadcn -q <what>` in `apps/web` (or the
`shadcn` MCP server). A feature file named like a registry item (`timeline.tsx`, `stepper.tsx`)
fails `repo/registry-first`: add the item instead (`tools/lint/ui-registry.json` holds the names;
`pnpm ui:registry` refreshes it after a registry upgrade). It reads only the file name, so it is a
reminder to search, not a barrier: renaming the file is not the fix.

A part in `components/design-system/` is a named variant of a ReUI or shadcn part and imports one
from `components/ui` (`repo/design-system-part`). A part with nothing to build
on (typography, a link, a page frame) is listed with its reason in
`tools/lint/design-system-primitives.json`; that list is reviewed, so moving a look out of a screen
into a new hand-built part is not a way round `feature-markup`.

Feature and route markup composes components; it does not style plain elements
(`repo/feature-markup`). A `div`, `span`, `section`, `ul`, `li`, `Link` or `Image` there may only
carry layout classes (flex, grid, gap, padding, margin, size, position, overflow); colour, type,
border, radius, shadow and effects live in a component. Classes are written where they are used (a
string, `cn(...)` with strings, objects or arrays, a ternary, `a || b`) or come from a constant in
the same file; a class list from elsewhere is refused, except a passed `className` prop. Text is `<Text>` and inline links
`<TextLink>` (`components/design-system/`), never `<p>`/`<h1>`…`<h6>` (`react/forbid-elements`).
A look the design needs twice becomes a variant there, not a class string copied between features.

## One way to do a thing

When a second way of doing something appears (a helper, a component, a pattern), it replaces the
first in the same change: move every caller, delete the old one, and ban it so it cannot come
back: `repo/preferred-library` for an import, an ast-grep rule (`tools/ast-grep/rules/`, with a
test case) for a code shape. Fixing a rule in one place means finding its other copies
(`rg`, jscpd) and fixing them too, or moving the rule to one home they all call.

Before an agent stops, `tools/agent/review-new-surface.mjs` (a Claude Code Stop hook in
`.claude/settings.json`) lists the new surface of the uncommitted change once: API routes and query
params, source files, package exports, constants, each item once per session (kept under
`.git/claude-surface/`). The agent reuses what exists or names what it
checked and why it fell short.

## List state lives in the URL

A list's filter, search, sort, tab, period and page are read from and written to the URL
(`features/<f>/hooks/use-<list>-url.ts` on nuqs); the control shows the URL value and the query
sends it, so the screen, the address bar and the request cannot disagree. `useState` for such a
value is refused (`web-list-state-in-url`). The browser tests (`apps/web/e2e`) check the round
trip: pick a filter → URL → request, open a URL → control shows it → request.
Search params go through nuqs only (`useListUrl`, `useQueryState(s)` with parsers); `useSearchParams`
and a hand-built query string are refused (`web-url-through-nuqs`).

## Comments

Default to no comment. Comment only logic that is genuinely complex or non-obvious: when a
competent reader would otherwise ask "why?" or make a wrong change. If code needs a comment to say
_what_ it does, rename or extract it instead.

```ts
// Re-run on locale change: the server renders pushes in the language of the last registration.
useEffect(() => { … }, [isAuthenticated, locale, register])
```

```py
# Delete before the insert: the token unique index would otherwise reject a device that
# changed user.
```

Do not write:

```ts
// Get the current user
const user = useCurrentUser();

// TODO: improve this
```

- Doc comments (`/** … */`, docstrings) on exported functions of shared packages when the
  signature does not tell the whole story (preconditions, side effects, idempotency).
- A workaround names its reason and, if any, the upstream issue URL.
- Comments are English, full sentences, and kept true: changing the code means changing them.

## Tests

Ask: _if this broke in production, would a user lose data, access, money or trust, or see the
wrong thing?_ If yes, test it at the lowest layer that owns the rule. If no, don't.

| Worth a test                                                     | Not worth a test                                  |
| ---------------------------------------------------------------- | ------------------------------------------------- |
| A user cannot read or change another user's task                 | A button renders                                  |
| Changing the password signs out every device and stops pushes    | A component passes props through                  |
| A duplicate email answers `409 email_taken` on the `email` field | The generated client builds the right URL         |
| A 401 triggers one refresh for many concurrent requests          | Tailwind classes                                  |
| Pagination returns every row exactly once                        | Zod accepts a valid email (the library is tested) |
| A server error lands under the right form field, translated      | A getter returns its field                        |

Name tests as the behaviour, in English: `test_token_moves_to_the_last_user`,
`it("puts a domain error tied to a field under that field")`.

## Code style

Formatting, import order and most style rules are enforced by oxfmt, oxlint and ruff. Beyond
what tools check:

- Early returns over nested conditionals; no nested ternaries (lint enforces).
- Functions with more than four parameters take an options object.
- Prefer `interface` for object shapes and `type` for unions; derive types from the generated
  client (`TaskRead`, `Pick<TaskUpdate, "title">`) instead of redeclaring them.
- No `any`, no non-null `!` outside tests, no `as` casts to silence the compiler; fix the type
  with a guard (`typeof`, `Object.hasOwn`, `resolveLocale`, `.find`). `no-unsafe-type-assertion`
  enforces it; a cast a library's types force on you gets a disable comment saying which.
- Errors: let them propagate to the layer that can show or translate them. Do not swallow with an
  empty `catch` unless the operation is explicitly best-effort, and say so in the name or a comment.
- Async: every promise is awaited, returned or explicitly `void`-ed with a reason.
- Python: type every function (mypy strict), `structlog` instead of `print`, no bare `except`.
