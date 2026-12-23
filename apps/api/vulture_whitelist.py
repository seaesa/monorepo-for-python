"""Names vulture cannot see being used. Regenerate with `uv run vulture --make-whitelist`, then review."""

from types import SimpleNamespace

_ = SimpleNamespace()

# Response fields: the published OpenAPI contract, read by clients, not by name here.
_.database  # health status (src/app/modules/health/router.py)
_.action  # realtime event payload (src/app/modules/tasks/events.py)
_.next_cursor  # keyset page (src/app/shared/schemas.py)
_.todo  # counts per status (src/app/modules/tasks/schemas.py)
_.IN_PROGRESS  # task status sent by clients (src/app/modules/tasks/schemas.py)
_.in_progress  # counts per status (src/app/modules/tasks/schemas.py)
_.overdue  # overview figures (src/app/modules/tasks/schemas.py)
_.created_by_day  # overview figures (src/app/modules/tasks/schemas.py)
# File types clients send (src/app/modules/files/schemas.py).
_.PDF
_.JPEG
_.PNG
_.WEBP
_.TEXT
_.CSV
# Named on the `taskiq scheduler` command line.
_.scheduler  # src/app/worker.py
# Imported for the type checkers only.
_.S3Client  # src/app/core/storage.py
# Read by the Jinja email templates.
_.action_url  # src/app/core/mail.py
# Framework hooks called by name.
_.on_connect  # python-socketio namespace handler (src/app/core/realtime.py)
_.should_exit  # uvicorn server flag set to stop it (tests/core/test_realtime.py)
