"""Files and functions stay short; code already over the limit may only shrink."""

import ast
from collections.abc import Iterator
from pathlib import Path

MODULES_DIR = Path(__file__).resolve().parents[2] / "src/app/modules"

MAX_FILE_LINES = 300
MAX_FUNCTION_LINES = 60


# Code that was already past a limit when it was set: each entry may shrink, never grow, and leaves
# this list once it fits. New code gets no entry.
FILE_BASELINE: dict[str, int] = {}
FUNCTION_BASELINE: dict[str, int] = {
    "app/main.py:create_app": 67,
    "app/core/exceptions.py:register_exception_handlers": 67,
}
SOURCE_ROOT = MODULES_DIR.parents[1]


def _source_files() -> Iterator[Path]:
    yield from (SOURCE_ROOT / "app").rglob("*.py")


def _over(key: str, count: int, limit: int, baseline: dict[str, int]) -> bool:
    return count > baseline.get(key, limit)


def test_files_stay_short() -> None:
    """A file past the limit holds more than one job: split it by what it does."""
    long_files = [
        f"{key}: {count}"
        for path in _source_files()
        if _over(
            key := path.relative_to(SOURCE_ROOT).as_posix(),
            count := sum(1 for line in path.read_text().splitlines() if line.strip()),
            MAX_FILE_LINES,
            FILE_BASELINE,
        )
    ]
    assert not long_files, long_files


def test_functions_stay_short() -> None:
    """A function past the limit does several steps: name each step as its own function."""
    long_functions = [
        f"{key}: {count}"
        for path in _source_files()
        for node in ast.walk(ast.parse(path.read_text()))
        if isinstance(node, ast.FunctionDef | ast.AsyncFunctionDef)
        and _over(
            key := f"{path.relative_to(SOURCE_ROOT).as_posix()}:{node.name}",
            count := (node.end_lineno or node.lineno) - node.lineno + 1,
            MAX_FUNCTION_LINES,
            FUNCTION_BASELINE,
        )
    ]
    assert not long_functions, long_functions


def test_size_baseline_only_lists_code_still_over_the_limit() -> None:
    """Once a listed file or function fits, its entry goes, so it cannot grow back unnoticed."""
    files = {path.relative_to(SOURCE_ROOT).as_posix(): path for path in _source_files()}
    fitting = [
        key
        for key in FILE_BASELINE
        if key not in files
        or sum(1 for line in files[key].read_text().splitlines() if line.strip()) <= MAX_FILE_LINES
    ]
    sizes = {
        f"{key}:{node.name}": (node.end_lineno or node.lineno) - node.lineno + 1
        for key, path in files.items()
        for node in ast.walk(ast.parse(path.read_text()))
        if isinstance(node, ast.FunctionDef | ast.AsyncFunctionDef)
    }
    fitting += [key for key in FUNCTION_BASELINE if sizes.get(key, 0) <= MAX_FUNCTION_LINES]
    assert not fitting, fitting
