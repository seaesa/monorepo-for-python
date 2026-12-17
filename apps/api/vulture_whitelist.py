"""Names vulture cannot see being used. Regenerate with `uv run vulture --make-whitelist`, then review."""

from types import SimpleNamespace

_ = SimpleNamespace()

# Response fields: the published OpenAPI contract, read by clients, not by name here.
_.database  # health status (src/app/modules/health/router.py)
_.action  # realtime event payload (src/app/modules/todos/events.py)
_.next_cursor  # keyset page (src/app/shared/schemas.py)
# Read by the Jinja email templates.
_.action_url  # src/app/core/mail.py
# Framework hooks called by name.
_.on_connect  # python-socketio namespace handler (src/app/core/realtime.py)
_.should_exit  # uvicorn server flag set to stop it (tests/core/test_realtime.py)
