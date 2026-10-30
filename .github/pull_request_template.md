## What and why

<!-- The business change in one or two sentences, and the reason. Link the issue. -->

## How to verify

<!-- Steps a reviewer can follow, or the tests that cover it. -->

## Checklist

- [ ] `pnpm check` passes locally (CI runs the same gates)
- [ ] API changes are additive (oasdiff finds no breaking change in `openapi.json`), or the PR has the `breaking-api` label and a migration plan
- [ ] New user-facing text is in `packages/i18n` (en + vi); new error codes have a status and text
- [ ] Migration included, passes squawk, and is safe on a populated table (no long locks, backfill planned)
- [ ] Lines changed by this PR are covered by tests (diff-cover ≥ 80%)
- [ ] No new lint suppression without a reason (`oxlint-disable … -- why`, `noqa: X  # why`)
- [ ] Business rules changed → tests and the relevant `AGENTS.md` updated
- [ ] Architecture decision → ADR in `docs/adr/`
