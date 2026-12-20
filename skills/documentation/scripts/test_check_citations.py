#!/usr/bin/env python3
"""Tests of check_citations.py. Fixtures are built in a temp dir.

  python3 test_check_citations.py     exit code 1 when a check fails
"""
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent / "check_citations.py"
G = ["git", "-c", "user.email=a@b", "-c", "user.name=n"]


def run(root, *extra):
    p = subprocess.run([sys.executable, "-I", str(SCRIPT), "b/p", "--root", str(root), *extra],
                       capture_output=True, text=True)
    return p.returncode, p.stdout


class Check(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        r = self.root / "r"
        r.mkdir()
        subprocess.run([*G, "init", "-q"], cwd=r, check=True)
        (r / "f.txt").write_text("a\nb\nc\n")
        subprocess.run([*G, "add", "."], cwd=r, check=True)
        subprocess.run([*G, "commit", "-qm", "1"], cwd=r, check=True)
        self.commit = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=r, capture_output=True,
                                     text=True, check=True).stdout.strip()
        (r / "f.txt").write_text("a\n")  # the working tree moved on
        subprocess.run([*G, "commit", "-qam", "2"], cwd=r, check=True)

    def tearDown(self):
        self.tmp.cleanup()

    def tech_docs(self, facts, commit=None):
        d = self.root / "b" / "p"
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.md").write_text("# i\n| t |\n|---|\n| [t](t.md) |\n")
        (d / "open-questions.md").write_text("# o\n")
        (d / "sources.md").write_text("# S\n## Source versions\n| Repo | Path | Commit | Date |\n|---|---|---|---|\n"
                                      f"| r | r | {commit or self.commit} | x |\n")
        (d / "t.md").write_text("# t\nCovers t.\n" + "\n".join(facts) + "\n")

    def test_reads_content_at_recorded_commit(self):
        self.tech_docs(["- ok `r/f.txt:3` [code]"])
        code, out = run(self.root)
        self.assertEqual(code, 0, out)
        self.assertIn("1 commit(s) ahead", out)

    def test_zero_and_reversed_range_rejected(self):
        self.tech_docs(["- a `r/f.txt:0` [code]", "- b `r/f.txt:3-2` [code]"])
        code, out = run(self.root)
        self.assertEqual(code, 1)
        self.assertEqual(out.count("invalid line range"), 2)

    def test_past_end_at_commit(self):
        self.tech_docs(["- a `r/f.txt:4` [code]"])
        code, out = run(self.root)
        self.assertEqual(code, 1)
        self.assertIn("past the end", out)

    def test_missing_commit_is_one_problem(self):
        self.tech_docs(["- a `r/f.txt:1` [code]", "- b `r/f.txt:2` [code]"], commit="deadbee")
        code, out = run(self.root)
        self.assertEqual(code, 1)
        self.assertEqual(out.count("recorded commit deadbee not found"), 1)

    def test_warns_on_length_and_tags(self):
        self.tech_docs(["- two `r/f.txt:1` [code] [seen]", "- " + "x" * 260 + " `r/f.txt:1` [code]"])
        code, out = run(self.root)
        self.assertEqual(code, 0, out)
        self.assertIn("2 evidence tags", out)
        self.assertIn("over 250", out)


if __name__ == "__main__":
    sys.dont_write_bytecode = True
    unittest.main()
