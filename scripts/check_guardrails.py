#!/usr/bin/env python3
"""Static architecture and governance guardrail checks for What2Eat."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

DEFAULT_ROOT = Path(__file__).resolve().parent.parent

BANNED_RN_COMPONENTS = frozenset(
    {
        "Text",
        "View",
        "TouchableOpacity",
        "Pressable",
        "SafeAreaView",
        "ScrollView",
    }
)

ANY_TYPE_RE = re.compile(
    r"(?::\s*any\b|\bas\s+any\b|<\s*any\s*>|\bArray\s*<\s*any\s*>)"
)
BARE_JSX_TAG_RE = re.compile(
    r"<(Text|View|TouchableOpacity|Pressable|SafeAreaView|ScrollView)(?=[\s/>])"
)
RN_IMPORT_RE = re.compile(
    r"import\s+(?:type\s+)?(?:[^{;]*,\s*)?\{([^}]*)\}\s*from\s*['\"]react-native['\"]",
    re.DOTALL,
)
HARDCODED_HEX_RE = re.compile(
    r"(['\"])#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\1"
)
ENGINE_FORBIDDEN_IMPORT_RE = re.compile(
    r"(?:import\s+[\s\S]*?\sfrom\s+|require\s*\(\s*)['\"](react|react-native|expo|expo-[^'\"]+|react-native-[^'\"]+)['\"]"
)

MAX_SRC_FILE_LINES = 600

GOVERNANCE_LIMITS = {
    "AGENTS.md": 50,
    "CONTEXT.md": 60,
}

OPTIONAL_GOVERNANCE_FILES = frozenset({"CONTEXT.md"})


def strip_comments(source: str) -> str:
    """Strip JS/TS // and /* */ comments while preserving newlines and string literals."""
    out: list[str] = []
    i = 0
    n = len(source)
    state = "code"
    quote = ""

    while i < n:
        ch = source[i]
        nxt = source[i + 1] if i + 1 < n else ""

        if state == "code":
            if ch in ("'", '"', "`"):
                state = "string"
                quote = ch
                out.append(ch)
                i += 1
            elif ch == "/" and nxt == "/":
                state = "line_comment"
                out.append("  ")
                i += 2
            elif ch == "/" and nxt == "*":
                state = "block_comment"
                out.append("  ")
                i += 2
            else:
                out.append(ch)
                i += 1
        elif state == "string":
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(nxt)
                i += 2
            else:
                if ch == quote:
                    state = "code"
                i += 1
        elif state == "line_comment":
            if ch == "\n":
                state = "code"
                out.append("\n")
            else:
                out.append(" ")
            i += 1
        elif state == "block_comment":
            if ch == "*" and nxt == "/":
                state = "code"
                out.append("  ")
                i += 2
            elif ch == "\n":
                out.append("\n")
                i += 1
            else:
                out.append(" ")
                i += 1

    return "".join(out)


def _line_number(text: str, offset: int) -> int:
    return text.count("\n", 0, offset) + 1


def _is_under(path: Path, ancestor: Path) -> bool:
    try:
        path.resolve().relative_to(ancestor.resolve())
        return True
    except ValueError:
        return False


def _collect_ts_files(root: Path, subdirs: tuple[str, ...]) -> list[Path]:
    files: list[Path] = []
    for subdir in subdirs:
        base = root / subdir
        if not base.exists():
            continue
        for ext in ("*.ts", "*.tsx"):
            files.extend(base.rglob(ext))
    return sorted(set(files))


def check_no_any(root: Path) -> list[str]:
    """Rule 1: Flag explicit TypeScript `any` type escapes in src/ and tests/."""
    violations: list[str] = []
    for file_path in _collect_ts_files(root, ("src", "tests")):
        content = file_path.read_text(encoding="utf-8")
        cleaned = strip_comments(content)
        rel = file_path.relative_to(root).as_posix()
        for match in ANY_TYPE_RE.finditer(cleaned):
            line = _line_number(cleaned, match.start())
            violations.append(
                f"[NO_ANY] {rel}:{line}: Forbidden TypeScript 'any' usage ({match.group(0).strip()})"
            )
    return violations


def check_primitive_wrappers(root: Path) -> list[str]:
    """Rule 2: Forbid bare RN primitives outside src/components/primitives/."""
    violations: list[str] = []
    primitives_dir = root / "src" / "components" / "primitives"

    for file_path in _collect_ts_files(root, ("src",)):
        if _is_under(file_path, primitives_dir):
            continue
        content = file_path.read_text(encoding="utf-8")
        cleaned = strip_comments(content)
        rel = file_path.relative_to(root).as_posix()

        for match in RN_IMPORT_RE.finditer(cleaned):
            specifiers = match.group(1)
            for raw_spec in specifiers.split(","):
                token = raw_spec.strip()
                if not token:
                    continue
                if token.startswith("type "):
                    token = token[5:].strip()
                base_name = re.split(r"\s+as\s+", token, maxsplit=1)[0].strip()
                if base_name in BANNED_RN_COMPONENTS:
                    line = _line_number(cleaned, match.start())
                    violations.append(
                        f"[PRIMITIVE_WRAPPER_SSOT] {rel}:{line}: Direct import of '{base_name}' from react-native is forbidden outside src/components/primitives/"
                    )

        for match in BARE_JSX_TAG_RE.finditer(cleaned):
            tag = match.group(1)
            line = _line_number(cleaned, match.start())
            violations.append(
                f"[PRIMITIVE_WRAPPER_SSOT] {rel}:{line}: Bare JSX tag <{tag}> is forbidden outside src/components/primitives/"
            )

    return violations


def check_no_hardcoded_hex(root: Path) -> list[str]:
    """Rule 3: Forbid quoted hex color literals outside src/theme/."""
    violations: list[str] = []
    theme_dir = root / "src" / "theme"

    for file_path in _collect_ts_files(root, ("src",)):
        if _is_under(file_path, theme_dir):
            continue
        content = file_path.read_text(encoding="utf-8")
        cleaned = strip_comments(content)
        rel = file_path.relative_to(root).as_posix()

        for match in HARDCODED_HEX_RE.finditer(cleaned):
            line = _line_number(cleaned, match.start())
            violations.append(
                f"[NO_HARDCODED_HEX] {rel}:{line}: Hardcoded hex color {match.group(0)} must use src/theme tokens"
            )

    return violations


def check_governance_line_limits(root: Path) -> list[str]:
    """Rule 4: Enforce line limits on AGENTS.md (<=50) and CONTEXT.md (<=60 when present)."""
    violations: list[str] = []
    for filename, max_lines in GOVERNANCE_LIMITS.items():
        doc_path = root / filename
        if not doc_path.exists():
            if filename in OPTIONAL_GOVERNANCE_FILES:
                continue
            violations.append(
                f"[GOVERNANCE_LINE_LIMITS] {filename}:1: Required governance file is missing"
            )
            continue
        line_count = len(doc_path.read_text(encoding="utf-8").splitlines())
        if line_count > max_lines:
            violations.append(
                f"[GOVERNANCE_LINE_LIMITS] {filename}:{line_count}: Exceeds maximum {max_lines} lines (found {line_count})"
            )
    return violations


def check_engine_layer_isolation(root: Path) -> list[str]:
    """Rule 5: Forbid React/RN/Expo imports inside pure domain directory src/engine/."""
    violations: list[str] = []
    for file_path in _collect_ts_files(root, ("src/engine",)):
        content = file_path.read_text(encoding="utf-8")
        cleaned = strip_comments(content)
        rel = file_path.relative_to(root).as_posix()
        for match in ENGINE_FORBIDDEN_IMPORT_RE.finditer(cleaned):
            line = _line_number(cleaned, match.start())
            violations.append(
                f"[ENGINE_LAYER_ISOLATION] {rel}:{line}: Pure engine file must not import UI framework '{match.group(1)}'"
            )
    return violations


def check_max_file_lines(root: Path, max_lines: int = MAX_SRC_FILE_LINES) -> list[str]:
    """Rule 6: Enforce single-file line ceiling under src/."""
    violations: list[str] = []
    for file_path in _collect_ts_files(root, ("src",)):
        line_count = len(file_path.read_text(encoding="utf-8").splitlines())
        if line_count > max_lines:
            rel = file_path.relative_to(root).as_posix()
            violations.append(
                f"[MAX_FILE_LINES] {rel}:{line_count}: Exceeds maximum {max_lines} lines (found {line_count})"
            )
    return violations


def run_guardrails(root: Path) -> list[str]:
    """Run all What2Eat static guardrails and return violation messages."""
    violations: list[str] = []
    violations.extend(check_no_any(root))
    violations.extend(check_primitive_wrappers(root))
    violations.extend(check_no_hardcoded_hex(root))
    violations.extend(check_governance_line_limits(root))
    violations.extend(check_engine_layer_isolation(root))
    violations.extend(check_max_file_lines(root))
    return violations


def main(argv: list[str] | None = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except (AttributeError, OSError):
            pass

    parser = argparse.ArgumentParser(description="Run What2Eat static guardrails.")
    parser.add_argument(
        "--root",
        type=Path,
        default=DEFAULT_ROOT,
        help="Repository root directory to inspect (defaults to What2Eat root).",
    )
    args = parser.parse_args(argv)

    violations = run_guardrails(args.root)
    if violations:
        print(f"[FAIL] Found {len(violations)} guardrail violation(s):")
        for item in violations:
            print(f"  - {item}")
        return 1

    print("[PASS] All What2Eat static guardrails passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
