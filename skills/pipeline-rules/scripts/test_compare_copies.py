import shutil
import tempfile
import unittest
from pathlib import Path

import compare_copies as c

TPL = Path(c.SKILLS) / "setup-product-pipeline"


def workspace(profile, files):
    root = Path(tempfile.mkdtemp())
    (root / "pipeline.yaml").write_text(profile)
    (root / "docs" / "agents").mkdir(parents=True)
    for name, text in files.items():
        (root / "docs" / "agents" / name).write_text(text)
    return root


def ok_files():
    return {"issue-tracker.md": (TPL / "issue-tracker-local.md").read_text(),
            "domain.md": (TPL / "domain.md").read_text()}


class DocsAgents(unittest.TestCase):
    def test_clean(self):
        self.assertEqual(c.compare_docs_agents(workspace("issue-tracker: local\n", ok_files())), [])

    def test_unused_files_are_listed(self):
        f = ok_files() | {"triage-labels.md": "x", "publish.md": "x"}
        out = c.compare_docs_agents(workspace("issue-tracker: local\n", f))
        self.assertEqual(len(out), 2)
        self.assertTrue(all("does not use it" in o for o in out))

    def test_missing_file_the_profile_uses(self):
        out = c.compare_docs_agents(workspace("issue-tracker: github\n", ok_files()))
        self.assertTrue(any("triage-labels.md" in o and "missing" in o for o in out))
        self.assertTrue(any("issue-tracker.md" in o for o in out))  # local template under a github profile

    def test_drifted_heading_and_domain(self):
        f = ok_files()
        f["issue-tracker.md"] = f["issue-tracker.md"].replace("## Ideas", "## Notions")
        f["domain.md"] += "\nextra\n"
        out = c.compare_docs_agents(workspace("issue-tracker: local\n", f))
        self.assertTrue(any('"Ideas"' in o for o in out))
        self.assertTrue(any("domain.md" in o for o in out))

    def test_layout_line_may_differ(self):
        f = ok_files()
        f["domain.md"] = f["domain.md"].replace("Layout in use: `<single-context / multi-context / multi-repo>`", "Layout in use: single-context")
        self.assertEqual(c.compare_docs_agents(workspace("issue-tracker: local\n", f)), [])


class Shipped(unittest.TestCase):
    def test_profile_defaults_agree(self):
        self.assertEqual(c.compare_profile_defaults(), [])

    def test_ask_matt_routes_every_skill(self):
        self.assertEqual(c.compare_ask_matt(), [])

    def test_no_restated_rule(self):
        self.assertEqual(c.compare_restated(), [])

    def test_profile_drift_is_reported(self):
        old = dict(c.status.DEFAULTS)
        c.status.DEFAULTS["tracking-from"] = "finished"
        try:
            self.assertTrue(any("tracking-from" in o for o in c.compare_profile_defaults()))
        finally:
            c.status.DEFAULTS.clear()
            c.status.DEFAULTS.update(old)


if __name__ == "__main__":
    unittest.main()
