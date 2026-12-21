"""Unit tests for What2Eat static architecture and governance guardrails."""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from scripts.check_guardrails import run_guardrails


class GuardrailTests(unittest.TestCase):
    """Verify static guardrail rules on the live repo and synthetic violations."""

    def _create_base_repo(self, root: Path) -> None:
        (root / "AGENTS.md").write_text("# AGENTS\nRule 1\n", encoding="utf-8")
        (root / "CONTEXT.md").write_text("# CONTEXT\nGoal\n", encoding="utf-8")
        (root / "src").mkdir(parents=True, exist_ok=True)
        (root / "tests").mkdir(parents=True, exist_ok=True)

    def test_current_repo_passes(self) -> None:
        violations = run_guardrails(REPO_ROOT)
        self.assertEqual(violations, [], f"Expected zero violations, got: {violations}")

    def test_detects_any_type_and_ignores_comments(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._create_base_repo(root)
            sample = root / "src" / "sample.ts"
            sample.write_text(
                "\n".join(
                    [
                        "// comment mentioning: any and as any <any>",
                        "/* block comment: Array<any> */",
                        "const desc = 'https://example.com/any';",
                        "const bad: any = 1;",
                        "const worse = bad as any;",
                    ]
                ),
                encoding="utf-8",
            )

            violations = run_guardrails(root)
            self.assertEqual(len(violations), 2, violations)
            self.assertTrue(all(v.startswith("[NO_ANY]") for v in violations), violations)
            self.assertIn("src/sample.ts:4:", violations[0])
            self.assertIn("src/sample.ts:5:", violations[1])

    def test_detects_bare_rn_primitives_outside_primitives_dir(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._create_base_repo(root)

            primitives_dir = root / "src" / "components" / "primitives"
            primitives_dir.mkdir(parents=True, exist_ok=True)
            (primitives_dir / "AppText.tsx").write_text(
                "import { Text } from 'react-native';\nexport const AppText = () => <Text>Hi</Text>;\n",
                encoding="utf-8",
            )

            screens_dir = root / "src" / "screens"
            screens_dir.mkdir(parents=True, exist_ok=True)
            (screens_dir / "Home.tsx").write_text(
                "import { View } from 'react-native';\nexport const Home = () => <View><Text>Hi</Text></View>;\n",
                encoding="utf-8",
            )

            violations = run_guardrails(root)
            self.assertTrue(
                any("[PRIMITIVE_WRAPPER_SSOT]" in v and "src/screens/Home.tsx" in v for v in violations),
                violations,
            )
            self.assertFalse(
                any("src/components/primitives/AppText.tsx" in v for v in violations),
                violations,
            )

    def test_detects_hardcoded_hex_outside_theme(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._create_base_repo(root)

            theme_dir = root / "src" / "theme"
            theme_dir.mkdir(parents=True, exist_ok=True)
            (theme_dir / "colors.ts").write_text(
                "export const colors = { primary: '#FF6B00' };\n",
                encoding="utf-8",
            )

            screens_dir = root / "src" / "screens"
            screens_dir.mkdir(parents=True, exist_ok=True)
            (screens_dir / "Home.tsx").write_text(
                "// allowed in comment: '#FFFFFF'\nexport const accent = '#FF6B00';\n",
                encoding="utf-8",
            )

            violations = run_guardrails(root)
            self.assertEqual(len(violations), 1, violations)
            self.assertIn("[NO_HARDCODED_HEX]", violations[0])
            self.assertIn("src/screens/Home.tsx:2:", violations[0])

    def test_detects_governance_line_overflow(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._create_base_repo(root)
            (root / "AGENTS.md").write_text("\n".join(["line"] * 51), encoding="utf-8")
            (root / "CONTEXT.md").write_text("\n".join(["line"] * 61), encoding="utf-8")

            violations = run_guardrails(root)
            self.assertEqual(len(violations), 2, violations)
            self.assertTrue(all(v.startswith("[GOVERNANCE_LINE_LIMITS]") for v in violations), violations)
            self.assertTrue(any("AGENTS.md:51:" in v for v in violations), violations)
            self.assertTrue(any("CONTEXT.md:61:" in v for v in violations), violations)

    def test_allows_absent_context_for_public_repo(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "AGENTS.md").write_text("# AGENTS\nRule 1\n", encoding="utf-8")
            (root / "src").mkdir(parents=True, exist_ok=True)
            (root / "tests").mkdir(parents=True, exist_ok=True)

            self.assertEqual(run_guardrails(root), [])

    def test_detects_engine_react_native_import(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._create_base_repo(root)
            engine_dir = root / "src" / "engine"
            engine_dir.mkdir(parents=True, exist_ok=True)
            (engine_dir / "filter.ts").write_text(
                "import { Platform } from 'react-native';\nexport const os = Platform.OS;\n",
                encoding="utf-8",
            )

            violations = run_guardrails(root)
            self.assertEqual(len(violations), 1, violations)
            self.assertIn("[ENGINE_LAYER_ISOLATION]", violations[0])
            self.assertIn("src/engine/filter.ts:1:", violations[0])

    def test_detects_file_line_limit_overflow(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._create_base_repo(root)
            long_file = root / "src" / "longModule.ts"
            long_file.write_text("\n".join(["export const x = 1;"] * 601), encoding="utf-8")

            violations = run_guardrails(root)
            self.assertEqual(len(violations), 1, violations)
            self.assertIn("[MAX_FILE_LINES]", violations[0])
            self.assertIn("src/longModule.ts:601:", violations[0])


if __name__ == "__main__":
    unittest.main()
