"""Links the API sends (emails) must point at pages the web app has."""

from pathlib import Path

from app.modules.auth.templates import WEB_PATHS

WEB_APP_DIR = Path(__file__).resolve().parents[4] / "apps/web/src/app"


def _web_pages() -> set[str]:
    """Every page path, with route groups like `(auth)` left out as Next.js does."""
    pages = set()
    for page in WEB_APP_DIR.rglob("page.tsx"):
        segments = [s for s in page.parent.relative_to(WEB_APP_DIR).parts if not s.startswith("(")]
        pages.add("/" + "/".join(segments))
    return pages


def test_every_emailed_link_is_a_web_page() -> None:
    missing = sorted(set(WEB_PATHS) - _web_pages())
    assert not missing, f"The API links to pages apps/web does not have: {missing}"
