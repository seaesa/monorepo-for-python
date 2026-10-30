# This repo's own ast-grep rules

Rules that name this project's helpers, constants or thresholds go here as `local.yml`, with their
tests in `../tests/local-test.yml`. `tools/ast-grep/` is shared byte-for-byte with the other repos
(`pnpm sync:check`), so a project rule never goes there; a rule every repo needs does.
