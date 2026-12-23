# apps/api — FastAPI modular monolith

Python 3.13, managed by **uv** (never pip/poetry). Run everything with `uv run …` from this folder.

## Layout

```
src/app/
  main.py            create_app(): middleware, error handlers, routers, Socket.IO mount, DI
  worker.py          taskiq broker (Redis streams), scheduler, per-process container (WorkerContainer)
  core/              cross-cutting infra — no business logic
    config.py        Settings (pydantic-settings, env / .env) + production guards
    database.py      Base, UUIDPrimaryKeyMixin, TimestampMixin, engine/session factories
    ioc.py           Dishka InfrastructureProvider + create_container()
    worker_container.py  container for the worker and the CLI (no FastAPI, no socket server)
    realtime.py      Socket.IO server (Redis pub/sub), Event base, RealtimePublisher
    exceptions.py    AppError hierarchy (code + optional field), handlers, ERROR_RESPONSES
    security.py      password hashing (argon2), JWT TokenEncoder (access/refresh/one-shot)
    mail.py          EmailSender protocol: console / smtp / outbox implementations
    push.py          PushSender protocol: console / expo / outbox implementations
    storage.py       ObjectStorage protocol: signed upload/download links on an S3-compatible bucket
    rate_limit.py    Redis fixed-window limiter + `rate_limit(scope)` dependency
    request_id.py    RequestIdMiddleware (X-Request-ID, bound to structlog)
    metrics.py       Prometheus counters/histogram + /metrics endpoint
    observability.py optional Sentry init
    openapi.py       operationId = handler name; realtime events added to OpenAPI
    logging.py       structlog
  shared/
    schemas.py       Schema (camelCase base), CursorPage[T], ErrorCode, FieldError, ErrorResponse, NotNull
    pagination.py    CursorParams + opaque cursor encode/decode
    repository.py    BaseRepository[Model] (get/find_one/list/create/update/delete)
    locale.py        Locale, resolve_locale, RequestLocale (Accept-Language dependency)
  modules/
    __init__.py      MODULE_PROVIDERS + MODULE_ROUTERS + REALTIME_EVENTS registry
    <module>/        models · schemas · repository · service · provider · router · tasks · events · templates
                     shipped: auth, users, tasks (reference example), files, notifications, health
migrations/          Alembic (async), file names prefixed by date
tests/               pytest against real Postgres + Redis + S3 (db `app_test`, redis db 15, bucket `app-files-test`)
scripts/export_openapi.py   writes ../../packages/api-client/openapi.json
```

## Architecture: DI + repository + service

```
router  ──►  service  ──►  repository  ──►  DB          (inside one module)
               │
               └──►  other module's SERVICE  (never its repository, models or tables)
```

| Layer | May depend on | Must not |
| --- | --- | --- |
| `router.py` | its service, `CurrentUser`, schemas | touch repositories/session, contain logic, raise `HTTPException` |
| `service.py` | its repository, `AsyncSession` (commit), `RealtimePublisher`, **other modules' services** | import or query another module's repository, models or tables |
| `repository.py` | its own model, `BaseRepository` | commit, know about HTTP or other modules |
| `models.py` | `core.database` | ORM `relationship()` across modules (reference by id + FK only) |

import-linter (`pnpm --filter api lint`) fails if a module imports another module's repository or
models (the one exception: `auth` may import `users.models.User`, the identity type), or if a router
imports a repository or `sqlalchemy`. `tests/architecture/test_boundaries.py` fails if a repository or
router calls `.commit()`, and keeps the test layout in step with `src`. Everything is
wired by Dishka: each module's `provider.py` registers its repository and service; services get
their dependencies through `__init__`.

## Rules

- **Transactions:** repositories `flush()`; services call `await self.session.commit()` after a write. Side effects (`await task.kiq()`, realtime events) go **after** the commit (ast-grep `no-side-effect-before-commit`). Read-only methods never commit.
- **Module dependencies:** `MODULE_DEPS` in `tests/architecture/test_boundaries.py` lists which modules each module may import (`auth.dependencies` is open to all); a new edge is a reviewed change and edges point one way. Only the module whose `models.py` defines a table writes it: building a row (`X(...)`), `insert/update/delete(X)` or raw `INSERT`/`UPDATE`/`DELETE` SQL elsewhere fails the test. Reads are free, so a screen or report joins in one query; changing another module's rows goes through its service.
- **Record access:** `tests/architecture/test_record_access.py` calls every route with a `{param}` as another user and expects 403/404. A new kind of id needs a fixture there, or the test fails.
- **Errors:** raise `NotFoundError`, `ConflictError`, `UnauthorizedError`, `ForbiddenError` or an `AppError` subclass. Codes come from the `ErrorCode` enum (`shared/schemas.py`) — add a member for each new case (clients translate by code; typecheck in `packages/i18n` forces the translation). Pass `field="<camelCaseField>"` when the error belongs to one input so forms show it under that field. `message` is an English fallback only; never rely on it for UI.
- **Schemas:** every request/response model inherits `app.shared.schemas.Schema` (camelCase aliases, `from_attributes`). Name them `<Entity>Read/Create/Update/Filter`. Put validation constraints on fields (`Field(min_length=…)`): they become Zod rules in the frontend.
- **Routers:** `APIRouter(prefix=…, tags=[…], route_class=DishkaRoute)`. Inject with `FromDishka[Service]`; auth with `user: CurrentUser`. Always annotate the return type (it becomes the response schema). Path params are camelCase: `Annotated[uuid.UUID, Path(alias="taskId")]` with `"/{taskId}"`.
- **operationId = handler function name**, and the TS SDK is named after it (`list_tasks` → `listTasks`, `listTasksOptions`). Names must be unique across the API (`tests/core/test_openapi.py` checks this) and should be `verb_noun`.
- **DI:** each module has a `provider.py` (`Provider` with `scope = Scope.REQUEST`, `provide(Class)`); register it in `MODULE_PROVIDERS`. App-wide singletons (engine, Redis, settings, `RealtimePublisher`) live in `core/ioc.py`.
- **Background work:** taskiq tasks in `<module>/tasks.py`: `@broker.task async def …(…, container: AsyncContainer = WorkerContainer)`, resolving services with `async with container() as scope: await scope.get(X)`. Enqueue with `await task.kiq(...)` after commit. Retries use `stamina.retry_context(on=<transient errors>)` inside the task. Add a new `tasks.py` to the `worker` script in `package.json`. A periodic job adds `schedule=[{"cron": …}]` to `@broker.task` and its file to the `scheduler` script; it must be harmless when it runs twice. Tests use an in-memory broker that runs each task inside the request, and stamina retries without waiting.
- **Realtime:** Socket.IO at `/ws/socket.io` on the API origin; clients send `auth: { token }` and join room `user:<id>` (all their devices). Define payloads in `<module>/events.py` (subclass `Event`, set `event_name = "<module>.<what>"`), add them to `REALTIME_EVENTS`, inject `RealtimePublisher` in the service and call `await self.realtime.to_user(user_id, event)` after commit. Run `pnpm codegen` so the frontend gets the typed event.
- **PATCH bodies:** a nullable column is `X | None` (an explicit `null` clears it); a non-nullable one is `Annotated[X | None, NotNull] = None`, so `{"field": null}` is a 422 instead of a database error and OpenAPI shows the field as non-nullable. Omitting the field still means "leave it alone". A boolean field in a body is `StrictBool` (`0` is not `false`). Text containing a NUL character is refused by the `Schema` base (Postgres cannot store it).
- **Pagination:** cursor based. The filter subclasses `CursorParams` (`limit`, `cursor`); the repository applies a keyset predicate (`tuple_(Model.created_at, Model.id) < tuple_(*params.after)`) and fetches `limit + 1`; the service returns `CursorPage[<X>Read].create(items, limit, cursor_of)`, which yields `{items, nextCursor}` with `nextCursor: null` on the last page.
- **Search:** a free-text filter is `q: str | None` (max 100) on the filter class, applied in the repository with `matches_every_word(params.q, Model.col, …)` from `app.shared.search`: every word must appear in one of the columns, case- and accent-insensitive (`immutable_unaccent`, so `ca phe` finds `cà phê`), with `%`/`_` taken literally. Never write `ilike` by hand. A table searched without an owner scope gets an expression index on `immutable_unaccent(lower(col))`.
- **Auth gates:** `CurrentUser` for anything a signed-in user may do (profile, change password, delete account); `CurrentVerifiedUser` for business endpoints, which answer `403 email_not_verified` while `REQUIRE_EMAIL_VERIFICATION` is on. Unverified users can still log in.
- **Rate limits:** add `Depends(rate_limit("<scope>"))` to credential endpoints (`login`, `register`, `email` scopes exist; add a scope to `Settings.rate_limit_for`). The limiter counts per email (`by_email=True`) or per IP and answers `429 rate_limited` with `Retry-After`.
- **Email:** never send inline. Render a template (`modules/auth/templates.py`), then `await send_email.kiq(...)` from `modules/users/tasks.py`; the task resolves `EmailSender` from the worker container. HTML and text come from the Jinja layouts in `core/templates/` via `render_email`. Local development uses `EMAIL_BACKEND=console` or `smtp` → Mailpit; tests use `outbox`, which collects messages in `OutboxEmailSender.messages`.
- **Files:** the bytes never pass through the API. `POST /files` stores a row and answers a signed link that accepts one PUT of the declared type and size; the client PUTs, then `POST /files/{id}/confirm` checks the object is there. Clients use `uploadFile` from `@repo/core/files`. A record that has a file keeps its `StoredFile` id. Deleting only clears the owner: the hourly `remove_unused_files` job removes the bytes, then the row, once it is a day old. Allowed types and the size limit are in `modules/files/schemas.py`.
- **Push notifications:** other modules call `NotificationService.notify(user_id, copy, data)` after
  their commit, where `copy` is a `PushCopy` (`{locale: PushContent(title, body)}`) built in the
  module's `templates.py`. Delivery is a taskiq task that renders each device in the locale it
  registered with (fallback `en`) and deletes tokens Expo reports as dead. Put a deep link in
  `data={"url": "/tasks"}`; the mobile app navigates there on tap. Signing out everywhere forgets
  the user's devices. Backends: `PUSH_BACKEND=console|expo|outbox` (`push_outbox` fixture in tests).
- **Access control** (ADR 0004): check permissions, never roles. Add a `Permission` member and map
  it to roles in `shared/permissions.py`, then guard the route with
  `Depends(require_permission(Permission.X))`. Owned data is still filtered by owner in the
  service. Roles are granted with `uv run python -m app.cli set-role <email> <role>`.
- **Compatibility** (ADR 0003): change the contract additively. Removing/renaming a field or
  endpoint fails the `api-contract` CI job; follow expand → migrate → `MIN_APP_VERSION` → remove.
  Mobile sends `X-App-Version`; below `MIN_APP_VERSION` every module route answers
  `426 app_update_required`.
- **Configuration** (ADR 0002): add a field to `Settings` without an environment-specific default,
  put the development value in `.env.development` (and `.env.test` if tests need another), and
  inject `Settings` where needed. Never read `os.environ`.
- **Migrations** must be safe on a live table: add columns nullable or with a server default,
  create indexes `CONCURRENTLY` in their own migration, backfill in batches. `pnpm --filter api
  db:lint` (squawk) checks this; `env.py` sets `lock_timeout` so a blocked migration fails fast.
- **Boundaries** are enforced by `lint-imports` and `tests/architecture/test_boundaries.py`: `core`/`shared`
  never import `modules`; inside every module the layers only point down
  `router → service → repository → models` (a router never touches a repository or the session).
  A new module must be added to the layer contract's `containers` in `pyproject.toml`
  (`test_every_module_is_covered_by_the_layer_contract` fails otherwise). `deptry` fails on
  undeclared or unused dependencies.
- **Code quality** is ruff's job (`pyproject.toml`): bugbear, security (`S`), pylint (`PL`),
  complexity ≤ 10 (`C90`), no commented-out code (`ERA`), no `print` (`T20`), no naive datetimes
  (`DTZ`), `pathlib` over `os.path` (`PTH`), no boolean positional flags (`FBT`), absolute imports
  only (`TID`), no blind `except Exception` (`BLE`). `# noqa` needs the code and a `-- reason`, `#
  type: ignore[<code>]` a trailing `# <why>`, `# pyright: ignore[<rule>]` a trailing `-- <why>` (`test_every_suppression_says_why`); a TODO needs an
  issue link (`TD`).
- **One library per problem:** `banned-api` rejects competitors of the chosen stack (`requests`,
  `aiohttp` → httpx; `pytz`, `dateutil`, `arrow` → stdlib `datetime`; `loguru` → structlog;
  `marshmallow`, `attrs` → Pydantic; `passlib`, `jose` → `core/security.py`;
  `fastapi.HTTPException` → `AppError`; `os.environ` → `Settings`; `unittest.mock` → real
  services or fakes). The message names the replacement.
- **Locale-aware output** (emails, pushes): take `locale: RequestLocale` in the router and pass it
  down; never read headers in services.
- **Observability:** `structlog` only (never `print`), with the request id bound by the middleware. Prometheus counters are labelled by route template. Optional Sentry via `SENTRY_DSN`.

## Adding a module (checklist)

1. `modules/<name>/models.py` — inherit `UUIDPrimaryKeyMixin, TimestampMixin, Base`.
2. `schemas.py`, `repository.py` (subclass `BaseRepository[Model]`, set `model`), `service.py`, `provider.py`, `router.py`.
3. Register provider + router in `modules/__init__.py` (a new `tasks.py` in the `worker` script of `package.json`, events in `REALTIME_EVENTS`).
4. `uv run alembic revision --autogenerate -m "<change>"`, review the file, `uv run alembic upgrade head`.
5. Add `app.modules.<name>` to the `containers` of the layer contract in `pyproject.toml`. List its allowed dependencies in `MODULE_DEPS`.
6. Tests in `tests/modules/<name>/test_<behaviour>.py` (create the folder with an `__init__.py`; the architecture test fails without it), for the business rules only. One `class TestXxx` per behaviour, no base classes in tests; call the API through `tests/support` (`jane.tasks.create(...)`, a new `BaseApi` subclass for a new area) and the `jane` / `accounts` / `auth_api` / `mailbox` fixtures (see `docs/testing.md`). pytest runs with `--strict-markers --strict-config`, `xfail_strict` and warnings as errors: a new warning fails the suite. Tests run in random order (pytest-randomly; reproduce a failure with `--randomly-seed=<seed>`), so a test never relies on another one's state. `pnpm --filter api test` enforces an 85% coverage floor; on a PR, the changed lines must be 80% covered (diff-cover).
7. From repo root: `pnpm codegen`.

## Commands

```bash
uv sync                                  # install
uv add <pkg> / uv add --dev <pkg>        # dependencies (updates uv.lock; commit it)
uv run fastapi dev src/app/main.py       # http://localhost:8000/docs
uv run taskiq worker app.worker:broker app.modules.users.tasks app.modules.notifications.tasks app.modules.files.tasks --ack-type when_executed
uv run taskiq scheduler app.worker:scheduler app.modules.files.tasks  # queues the periodic jobs; run one
uv run alembic upgrade head | uv run alembic check
uv run ruff check --fix . && uv run ruff format .
uv run mypy . && uv run basedpyright      # two type checkers, strict, src and tests
uv run vulture                           # dead code; vulture_whitelist.py lists names used by name
uv run lint-imports && uv run deptry src # layer contracts, declared dependencies
uv run pytest                            # needs `pnpm infra:up` (real Postgres + Redis + S3)
uv run pytest tests/modules/tasks -q     # one module while iterating
```

Done = `pnpm --filter api lint`, `pnpm --filter api typecheck`, `alembic check`, `pytest`, `pnpm --filter api fuzz` (Schemathesis against `/openapi.json`, config in `schemathesis.toml`; silence a check per operation with a reason, never globally) (and `db:lint` for a new migration) all pass, and `pnpm codegen` was run if any schema/route changed.
