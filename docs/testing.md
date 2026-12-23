# Testing

Tests exist to protect **business behaviour**: what a user may do, what data they see, what the
system promises to clients. They do not protect pixels, framework behaviour or generated code.
Fewer tests that each guard a real rule beat many tests that pin implementation details.

| Level        | Where                                 | Command                         | Needs                                   |
| ------------ | ------------------------------------- | ------------------------------- | --------------------------------------- |
| Backend      | `apps/api/tests/**/test_*.py`         | `pnpm --filter api test`        | Postgres + Redis + S3 (`pnpm infra:up`) |
| Shared logic | `packages/core/src/**/<file>.test.ts` | `pnpm --filter @repo/core test` | nothing                                 |

`pnpm test` runs both. There are no component, screen or browser tests on purpose: screens are
thin renderers of core hooks, and the hooks and the API are where behaviour lives.

## Deciding whether to write a test

Write one when breaking the code would let a user lose data, gain access they should not have,
get a wrong answer from the API, or see an error in the wrong place. Test it once, at the lowest
layer that owns the rule:

- the rule is decided by the API → backend test through HTTP (`jane`/`accounts`);
- the behaviour is client logic shared by both apps → vitest next to the file in `packages/core`.

Skip: rendering, styling, props plumbing, getters, library behaviour (Zod, React Query), the
generated client, and anything already covered at another layer.

## Backend (`apps/api/tests`)

Real Postgres, Redis and S3 (RustFS), no fakes. Each test gets a fresh schema. Tasks go to an
in-memory taskiq broker that runs them inside the request, so queued emails and pushes are
delivered inline (stamina retries without waiting).

### Layout

```
tests/
  conftest.py          fixtures only (app, clients, outboxes, actors)
  support/             test infrastructure, no tests
    data.py            UserData, make_user(), JANE, BOB, PASSWORD
    api.py             BaseApi → AuthApi, UsersApi, TasksApi, NotificationsApi, HealthApi; expect()
    actors.py          Actor (a signed-in user + their APIs), Accounts (register / sign_up / login)
    mailbox.py         Mailbox: read verification and reset links out of the outbox
  modules/<module>/    one folder per src/app/modules/<module>, one file per behaviour area
  core/test_<x>.py     one file per src/app/core/<x>.py
  architecture/        import boundaries and this layout
```

`tests/architecture/test_boundaries.py` fails when a test file sits in `tests/` directly, a
module has no test folder (or a test folder has no module), or a `tests/core` file does not match
a `src/app/core` module.

### Browser (`apps/web/e2e`)

Playwright, `pnpm --filter web test:browser` with the API and the built web app running (`API_URL`,
`WEB_URL`; `PW_CHANNEL=chrome` uses the installed Chrome). The config starts both when they are
down, with `REQUIRE_EMAIL_VERIFICATION=false` so a fresh account signs in at once.

- Every page loads with no console error, exception or 4xx/5xx (`fixtures.ts` fails the test).
  A new page gets a line in `pages.e2e-spec.ts`.
- Each list's filters round-trip between the control, the URL and the API request; a new list
  filter gets a test like `task-list.e2e-spec.ts`.
- When two controls show the same state (a quick-view tab and the date filter it sets), test both
  directions: picking one shows its value in the other, and editing the other moves the first.
- Find elements by role and by the `@repo/i18n` text, not by CSS.

## Writing a test

- Group tests in a `class TestXxx` per behaviour (`TestRefreshRotation`, `TestTaskOwnership`).
  Test classes have no base class and no `setup`/`teardown`: state comes from fixtures.
- Inheritance lives only in `support/`: a new endpoint area is a new `BaseApi` subclass in
  `support/api.py`, exposed on `Actor` if users call it as themselves.
- Talk to the API through `support/`, not raw URLs: `await jane.tasks.create("Buy milk")`,
  `expect(response, 201)` when the status is not what the test is about.
- Users come from `support/data.py`; never repeat an email or password literal.
- Arrange / act / assert, separated by blank lines; one behaviour per test.

| Fixture       | Gives you                                                            |
| ------------- | -------------------------------------------------------------------- |
| `jane`        | `Actor`: a registered **and verified** user (`JANE`) with their APIs |
| `accounts`    | `Accounts`: create more actors (`sign_up(BOB)`, `register`, `login`) |
| `auth_api`    | anonymous `AuthApi` (register, login, forgot password…)              |
| `mailbox`     | `Mailbox` over the email outbox (`token(Mailbox.VERIFY, to=…)`)      |
| `client`      | raw `AsyncClient`, base URL `http://test/api/v1`                     |
| `outbox`      | emails the API sent (`OutboxEmailSender.messages`)                   |
| `push_outbox` | pushes the API sent (`OutboxPushSender.messages`, `dead_tokens`)     |
| `api_app`     | the FastAPI app                                                      |
| `container`   | the Dishka container, to resolve services directly                   |

What the suite guards (keep this list true when adding tests):

- **Contract:** every error envelope (`401/403/404/409/422/429`) with `code`, `requestId` and
  `FieldError` details; operation ids unique (`core/test_openapi.py`).
- **Session:** refresh rotation, reuse detection revoking the family, logout on all devices,
  password change/reset invalidating old tokens, the unverified-email gate, rate limits.
- **Data:** per-owner isolation (a foreign id answers 404), cursor pagination returning every row
  once, explicit `null` in PATCH bodies → 422.
- **Side effects:** emails and pushes queued after commit, pushes rendered per device locale,
  dead tokens removed, signing out everywhere stops pushes, realtime delivered only to the owner,
  and a realtime/Redis outage never failing a write.
- **Architecture:** modules never import another module's repository; migrations create the
  indexes and constraints the models declare.

Name a test after the behaviour: `test_token_moves_to_the_last_user`.

## Shared logic (`packages/core`)

Vitest in node, English pinned in `src/test/setup.ts`. It covers what both apps rely on and a
screen cannot show was right: server errors landing on the right field translated
(`form.test.ts`), the single-flight token refresh (`api-client.test.ts`), persisted session state
(`store.test.ts`), the storage delegate. Add a test here when a hook contains a decision (cache
patching, rollback, mapping), not when it only forwards to the generated client.

## Writing a test

Failing test first for a bug fix or a new rule: run it, read the failure, then implement. Assert
on observable results (status code, response body, cache content, queued messages), never on a
mock you wrote yourself.

## In CI

`.github/workflows/ci.yml`: **api** (ruff, mypy, `alembic check`, pytest with Postgres/Redis
services, coverage floor, diff-cover on pull requests), **web-mobile** (codegen/theme freshness,
format, lint, deps, spelling, duplication, knip, typecheck, type coverage, web build,
expo-doctor), **unit-test** (`packages/*` vitest) and, on pull requests, **commitlint**.

API tests run in random order (pytest-randomly prints the seed; rerun a failure with
`--randomly-seed=<seed>`), so no test may depend on another's state. Coverage is a floor, not a
goal: 85% overall and 80% of the lines a pull request changes. Raise it by testing business
rules, never with tests of trivial code.
