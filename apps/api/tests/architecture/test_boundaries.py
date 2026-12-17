"""Architecture rules import-linter cannot see.

Import boundaries (layers, cross-module access, routers without a session) are import-linter
contracts in pyproject.toml; these tests cover call sites and the test-suite layout.
"""

import ast
import re
import tokenize
import tomllib
from collections.abc import Iterator
from pathlib import Path

MODULES_DIR = Path(__file__).resolve().parents[2] / "src/app/modules"


def test_only_services_commit() -> None:
    """Repositories flush and routers delegate; the service owns the transaction boundary."""
    violations = [
        f"{path.relative_to(MODULES_DIR)}:{node.lineno}"
        for name in ("repository.py", "router.py")
        for path in MODULES_DIR.glob(f"*/{name}")
        for node in ast.walk(ast.parse(path.read_text()))
        if isinstance(node, ast.Attribute) and node.attr == "commit"
    ]
    assert not violations, "Commit in the service, after the repository flushes:\n" + "\n".join(
        violations
    )


def test_every_module_is_covered_by_the_layer_contract() -> None:
    pyproject = tomllib.loads((MODULES_DIR.parents[2] / "pyproject.toml").read_text())
    contract = next(
        c for c in pyproject["tool"]["importlinter"]["contracts"] if c["type"] == "layers"
    )
    modules = {
        f"app.modules.{p.name}" for p in MODULES_DIR.iterdir() if (p / "__init__.py").exists()
    }
    missing = modules - set(contract["containers"])
    assert not missing, f"Add to the import-linter layers contract in pyproject.toml: {missing}"


TESTS_DIR = Path(__file__).resolve().parents[1]
CORE_DIR = MODULES_DIR.parent / "core"


def test_test_files_live_in_a_layer_folder() -> None:
    stray = sorted(p.name for p in TESTS_DIR.glob("test_*.py"))
    assert not stray, (
        f"Put tests under tests/modules/<module>/, tests/core/ or tests/architecture/: {stray}"
    )


def test_every_module_has_a_test_folder_and_no_test_folder_is_orphaned() -> None:
    modules = {p.name for p in MODULES_DIR.iterdir() if (p / "__init__.py").exists()}
    test_dirs = {p.name for p in (TESTS_DIR / "modules").iterdir() if (p / "__init__.py").exists()}
    assert modules == test_dirs, (
        f"missing test folders: {modules - test_dirs}; orphaned: {test_dirs - modules}"
    )


def test_core_tests_are_named_after_a_core_module() -> None:
    core_modules = {p.stem for p in CORE_DIR.glob("*.py")}
    orphaned = sorted(
        p.name
        for p in (TESTS_DIR / "core").glob("test_*.py")
        if p.stem.removeprefix("test_") not in core_modules
    )
    assert not orphaned, f"tests/core/test_<x>.py must match src/app/core/<x>.py: {orphaned}"


SUPPRESSION_REASON = {
    "noqa": re.compile(r"(?:^|\s)# noqa: [A-Z0-9, ]+ -- \S"),
    "type: ignore": re.compile(r"^# type: ignore\[[\w, -]+\]  # \S"),
    "pyright: ignore": re.compile(r"# pyright: ignore\[\w+(?:, \w+)*\] -- \S"),
}


def _comments(path: Path) -> Iterator[tuple[int, str]]:
    with path.open("rb") as source:
        for token in tokenize.tokenize(source.readline):
            if token.type == tokenize.COMMENT:
                yield token.start[0], token.string


def test_every_suppression_says_why() -> None:
    """A silenced linter or type error carries its reason on the same line."""
    root = MODULES_DIR.parents[2]
    violations = [
        f"{path.relative_to(root)}:{line}"
        for folder in ("src", "tests", "migrations", "scripts")
        for path in (root / folder).rglob("*.py")
        for line, comment in _comments(path)
        for marker, pattern in SUPPRESSION_REASON.items()
        if marker in comment and not pattern.search(comment)
    ]
    assert not violations, (
        "Write `# noqa: <code> -- <why>`, `# type: ignore[<code>]  # <why>`"
        " or `# pyright: ignore[<rule>] -- <why>`:\n" + "\n".join(violations)
    )
