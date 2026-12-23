<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# apps/web — Next.js 16 + shadcn (base-vega) + Tailwind v4

Read the root `AGENTS.md` first. This app is **UI only**: data fetching, auth and form schemas
come from `@repo/core`; API types from `@repo/api-client`.

## Layout

```
src/
  app/                    routes only (thin): layouts, pages, metadata
    (auth)/login|register|forgot-password|reset-password   guest-only (AuthGate require="guest")
    (app)/{overview,tasks}  signed-in pages (AuthGate require="auth")
    verify-email/         outside both groups: a verification link works signed in or out
    error.tsx global-error.tsx not-found.tsx   rendered by the App Router
  features/<feature>/components/   feature UI (client components): auth, tasks, preferences
  components/ui/          ReUI components (first line says so), shadcn for the rest (CLI-managed, locked)
  components/design-system/  shared app components composed from ui/ (ListStates, FilterTabs)
  components/form/        FormInput, PasswordField, FormRootError (RHF bindings, translated errors)
  components/             providers.tsx, theme-provider.tsx
  lib/                    env.ts, utils.ts (cn), i18n-server.ts (getServerT for metadata)
  styles/globals.css      Tailwind entry; imports @repo/theme/web.css — no tokens here
  hooks/                  web-only hooks, created when the first one is needed (shared ones belong in packages/core)
```

## Rules

- Pages in `src/app` stay thin: compose feature components, export `metadata`. Interactive code lives in `features/*/components` with `"use client"`.
- Auth is token-based in client storage, so route protection is client-side via `AuthGate` (route-group layouts). Do not read tokens in Server Components.
- Data: use hooks from `@repo/core/<feature>` (`useTasks`, `useCreateTask`, …). If a hook is missing, add it to `packages/core`, not here. Never call `axios`/`fetch` directly for the backend.
- Forms: take `{ form, onSubmit }` from the core form hook (`useLoginForm()`, `useTaskComposerForm({ onCreated })`) and render `FormInput` + `FormRootError`. Submit, success state and server errors are already handled there; web-only reactions (a toast, a redirect) go in the hook's callback.
- UI components, ReUI's and shadcn's, live in `@/components/ui/*`. Add them with `pnpm --filter web ui:add <name>` (the repo's pinned shadcn CLI, then re-lock); it takes ReUI's when ReUI ships the name and shadcn's otherwise, so no component exists twice; never hand-write, copy or edit them. The wrapper answers **No** to every overwrite prompt, so an item that needs a primitive we already have keeps ours; to update a primitive, delete it and add it again. ReUI files are not written for our strict flags (`noUncheckedIndexedAccess`), so the wrapper stamps each one with `// @ts-nocheck` before locking, like `skipLibCheck` for a package: errors inside them are not ours to fix, while their props are still type-checked where we use them. Do not skip a ReUI component because it fails strict typecheck, and do not patch it: change its look or behaviour in a wrapper in `components/design-system/`. Then run `pnpm theme` (root) to make sure the CLI did not write tokens into `globals.css`. Style `base-vega` uses **Base UI**: compose with the `render` prop (e.g. `<DropdownMenuTrigger render={<Button />}>`), not `asChild`.
- Icons: `@hugeicons/react` + `@hugeicons/core-free-icons`. Toasts: `toast` from `sonner`.
- Styling: Tailwind v4 utilities + shared tokens (`bg-background`, `text-muted-foreground`, …) from `packages/theme`. No hard-coded colors, no CSS modules. Merge classes with `cn`.
- Text: `useTranslation()` from `@repo/i18n` in client components; page `metadata` via `generateMetadata` + `getServerT()` (locale from the `locale` cookie, then Accept-Language).
- Theme mode and language are user preferences in `@repo/core/preferences`; `PreferencesSync` forwards them to next-themes, `<html lang>` and the cookie. Do not call next-themes `setTheme` directly.
- Workspace packages are compiled via `transpilePackages` in `next.config.ts`; add new internal packages there.
- Paths: every link and redirect takes its path from `routes` in `src/lib/routes.ts` (`href={routes.tasks()}`); a path written as a string is an ast-grep error (`app-route-from-map`). Renaming a page = rename its folder + the entry in `routes.ts`. `typedRoutes` checks the map against the pages. A page an API email links to is also listed in `apps/api/src/app/modules/auth/templates.py` (a test checks it exists). A page with a parameter gets its own entry (``task: (id: string) => `/tasks/${id}` as const``); never extend a route by hand (`${routes.tasks()}/…` is also an error). A link carrying list filters builds its query with that page's nuqs parsers (`createSerializer(PARSERS)(routes.tasks(), { … })`).
- Lists: filters and search live in the URL through a `features/<f>/hooks/use-<list>-url.ts` hook built on nuqs (parsers with defaults; wrap the page in `<Suspense>`), so back, reload and a shared link reopen the same list. Pass that state to the core list hook (`useTaskList(list)` → `tasks`, query state; it debounces the search) and show a "Load more" button while `hasNextPage`. Status tabs use `FilterTabs`. Toggle and delete are optimistic (the shared hooks roll back on error); a destructive action asks for confirmation in an `AlertDialog`.
- **Markup in features and routes:** search the registries first (`pnpm exec shadcn search @reui @shadcn -q <what>`); add what exists (`ui:add`), then compose. Plain `div`/`span`/`section`/`Link` take layout classes only (`repo/feature-markup`); text is `<Text as size tone weight>` and inline links `<TextLink>` from `components/design-system/`; no `<p>`/`<h1>`…`<h6>`. A file named like a registry item is refused (`repo/registry-first`). Details: `docs/conventions.md`.
- **Browser tests:** `apps/web/e2e` (Playwright): `pnpm --filter web test:browser` (see `docs/testing.md`). A new page → `pages.e2e-spec.ts`; a new list filter → a round-trip test like `task-list.e2e-spec.ts`.
- **Before building a screen or section by hand,** read a reference: ReUI's free examples (`https://reui.io/components/<name>.md`), blocks.so (`pnpm exec shadcn view @blocks-so/<name>`), shadcn's blocks (`shadcn view login-01`), shadcn.io for a part no registry has (`https://www.shadcn.io/ui/<name>.md`). Nothing of it is installed (`ui:add` refuses): take the arrangement and build it from our parts, named for its purpose. Steps: `docs/conventions.md`.
- **Signed-in pages:** the `(app)` layout is the shadcn sidebar with `components/app-sidebar.tsx`; a new page gets its line there. A page is `<PageHeader>` (bar with the title and main actions) then `<PageBody>`, full width; content sits in cards.
- **Figures and states:** a number is never bare text in a plain card. Every figure is a `<StatCard>` (label, value, icon, a note on what it compares with; `badge` or `Progress` when the data has it), one per screen `isFeatured`. Every status is ReUI's `<Badge>` in its `-light` variant (`success-light`, `info-light`, `warning-light`, `destructive-light`, or `secondary` for neutral) with `radius="full"`, and every change a `<TrendBadge>`; a colour means the same everywhere. A daily series is a `<WeekChart>`. Show only figures the API really has.
- **Styling generated parts:** `@shadcn/lint` lets a call site only place a `components/ui` part (layout; containers such as `CardContent` or `TableCell` also take spacing and type). A look the design repeats becomes a named `look` (and `tone`, `isSelected`…) on a wrapper in `components/design-system/` (e.g. `button.tsx` re-exporting `Button` with `look: 'inline' | 'row'`), the only folder allowed to restyle them. A runtime value reaches a class through a CSS custom property (`style={{ '--dot': color }}` with `bg-(--dot)`; typed in `src/css-properties.d.ts`). A size off the spacing scale gets a name in the `@theme` block of `styles/globals.css` (`--spacing-viewer: 75vh` → `h-viewer`), never `h-[75vh]`. No raw colours, inline styles or dynamic class strings.
- **Tables:** a screen with columns uses `DataTable` (`components/design-system/data-table/`), our
  wrapper of ReUI's data grid: `useDataTable({ id, columns, data })` (`hooks/use-data-table.ts`) →
  `<DataTable table={…} />`, with "Load more" in `footer`. Columns are `DataColumn`s
  (`lib/data-table.ts`) with a `label` i18n key; hidden columns are saved per table `id` in the
  preferences store. `sorting: 'rows'` only when every row is loaded. Need more (resizing, pinning,
  row click, expanded rows)? Pass the grid's own option through `DataTable` (`tableLayout`,
  `onRowClick`, a column's `meta`) before writing anything; never use `ui/data-grid` in a feature
  or hand-build a `<Table>` for a list. Example: `features/tasks/components/task-list.tsx`.
- Loading, empty and error states go through `ListStates` (`components/design-system/list-states.tsx`): a skeleton shaped like the list while pending, an error with retry, and an empty block that says whether the search matched nothing. Route-level failures are caught by `app/error.tsx`; `global-error.tsx` replaces the root layout, so it uses inline styles only.
- Env: read only through `src/lib/env.ts` (t3-env, validated at build and start; `process.env` elsewhere is a lint error). `NEXT_PUBLIC_*` values are inlined at build time. App constants (cookie names, ages) live in `src/config.ts`.
- Errors go to Sentry when `NEXT_PUBLIC_SENTRY_DSN` is set (`instrumentation*.ts`, `lib/monitoring.ts`; `error.tsx` / `global-error.tsx` report what they catch).
- React Query Devtools render only when `env.NODE_ENV === "development"`.
- React Compiler is on (`reactCompiler: true`): no reflexive `useMemo`/`useCallback`/`memo`.
- No component or e2e tests: behaviour worth testing lives in `packages/core` and the API.

## Commands

```bash
pnpm --filter web dev | build | typecheck
pnpm lint                     # from the root (oxlint covers every workspace)
```
