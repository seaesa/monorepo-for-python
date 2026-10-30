#!/usr/bin/env bash
# Fuzz the API from its OpenAPI schema (config: schemathesis.toml).
# Needs Postgres and Redis with migrations applied (`pnpm infra:up && pnpm db:migrate`).
set -euo pipefail
cd "$(dirname "$0")/.."

port=${FUZZ_PORT:-18765}
base="http://127.0.0.1:$port"
email="fuzz-$(date +%s)@example.com"
password="fuzz-password-123"

export REQUIRE_EMAIL_VERIFICATION=false EMAIL_BACKEND=outbox PUSH_BACKEND=outbox
# The fuzzer hammers auth routes; a 429 there would only hide the rest of the run.
export RATE_LIMIT_LOGIN_ATTEMPTS=100000 RATE_LIMIT_REGISTER_ATTEMPTS=100000 RATE_LIMIT_EMAIL_ATTEMPTS=100000
uv run uvicorn app.main:app --port "$port" --log-level warning &
server=$!
trap 'kill "$server"' EXIT

for _ in $(seq 60); do
  if curl -fs "$base/openapi.json" >/dev/null; then break; fi
  sleep 0.5
done

body() { printf '{"email":"%s","password":"%s"%s}' "$email" "$password" "${1:-}"; }
curl -fs -X POST "$base/api/v1/auth/register" -H 'content-type: application/json' \
  -d "$(body ',"fullName":"Fuzz"')" >/dev/null
token=$(curl -fs -X POST "$base/api/v1/auth/login" -H 'content-type: application/json' \
  -d "$(body)" | python3 -c 'import json,sys; print(json.load(sys.stdin)["accessToken"])')

# Routes that end the session or the account would log the fuzzer out halfway.
uvx schemathesis@4.35.0 run "$base/openapi.json" \
  -H "Authorization: Bearer $token" \
  --exclude-path-regex '/auth/(logout|change-password)$' \
  --exclude-name 'POST /api/v1/users/me/delete' \
  --max-examples "${FUZZ_EXAMPLES:-30}" "$@"
