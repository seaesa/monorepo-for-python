#!/usr/bin/env sh
# Claude Code PostToolUse hook: lints the file an agent just wrote, so a rule break is fixed in the
# same step instead of surfacing at `pnpm check`. Exit 2 feeds the errors back to the agent.
# Identical in both repos.
file=$(jq -r '.tool_input.file_path // empty')
[ -f "$file" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
case "$file" in
  *.ts | *.tsx | *.mjs | *.cjs | *.js)
    out=$(./node_modules/.bin/oxfmt "$file" 2>&1 && ./node_modules/.bin/oxlint -f unix "$file" 2>&1) ;;
  */apps/api/*.py)
    out=$(cd apps/api && uv run --quiet ruff format "$file" >/dev/null 2>&1 && uv run --quiet ruff check --fix --output-format concise "$file" 2>&1) ;;
  *) exit 0 ;;
esac
status=$?
out="$out
$(node tools/lint/structure.mjs "$file" 2>&1)" || status=1
# ast-grep matches rule `files:` globs against repo-relative paths.
out="$out
$(./node_modules/.bin/ast-grep scan --color never "${file#"$PWD"/}" 2>&1)" || status=1
if [ "$status" -ne 0 ]; then
  printf 'Checks failed for %s; fix before continuing:\n%s\n' "$file" "$out" >&2
  exit 2
fi
