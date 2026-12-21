"""Run from the skill checkout with python3 tests/test_modules.py."""

import json
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NEO = ROOT / "scripts/neo"
REGISTRY = json.loads((ROOT / "modules/registry.json").read_text())


class ModuleTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)

    def build(self, module, patch=None, variant=None):
        out = self.root / (variant or module)
        cmd = [NEO, "--build", module, "-o", out]
        if patch:
            style = self.root / "试样.json"
            style.write_text(json.dumps(patch))
            cmd.extend(["--style", style])
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, cwd=self.root)
        self.assertTrue(
            (out / REGISTRY[module].get("folder", module) / "style.json").is_file()
        )
        return out / "成图"

    def test_defaults(self):
        for name, spec in REGISTRY.items():
            with self.subTest(name=name):
                built = self.build(name)
                gallery = ROOT / "assets" / spec["gallery"]
                expected = gallery / "单图" if name == "zhejiang" else gallery
                files = {p.relative_to(expected) for p in expected.rglob("*.svg")}
                self.assertTrue(files)
                self.assertEqual(
                    files, {p.relative_to(built) for p in built.rglob("*.svg")}
                )
                for rel in files:
                    self.assertTrue(
                        (built / rel).read_bytes() == (expected / rel).read_bytes(), rel
                    )
                for page in gallery.glob("*.html"):
                    self.assertTrue(
                        (built / page.name).read_bytes() == page.read_bytes(), page
                    )
                print(name, len(files), "SVGs and viewer match")

    def test_textbook_families(self):
        for family, patch, prefix in [
            ("orbital", {"arrowColor": "#019933"}, ("EC",)),
            ("hybrid", {"box": "#993311"}, ("HY",)),
            ("molecular", {"rodWidth": 4.3}, ("MD", "VS")),
        ]:
            with self.subTest(family=family):
                out = self.build("orbital", {family: patch}, variant=family)
                originals = ROOT / "assets/orbital-gallery"
                changed = [
                    p.stem
                    for p in out.rglob("*.svg")
                    if p.read_bytes() != (originals / p.relative_to(out)).read_bytes()
                ]
                self.assertTrue(changed)
                self.assertTrue(all(i.startswith(prefix) for i in changed), changed)
                self.assertEqual(
                    (out / "编号索引.json").read_bytes(),
                    (originals / "编号索引.json").read_bytes(),
                )

    def test_route_isolation(self):
        out = self.build("organic", {"route": {"ink": "#185d91"}})
        originals = ROOT / "assets/organic/SVG"
        changed = {
            p.name.split("-")[0]
            for p in (out / "SVG").glob("*.svg")
            if p.read_bytes() != (originals / p.name).read_bytes()
        }
        self.assertEqual(
            changed, {"RX001", "RX002", "RX003", "RX004", "RX005", "RX006", "RX008"}
        )

    def test_reflection(self):
        out = self.build("training", {"reflection": "muted"})
        self.assertIn("reflect_muted", (out / "原卷黑白/XT012.svg").read_text())
        for f in (out / "彩色").glob("*.svg"):
            self.assertTrue(
                f.read_bytes()
                == (ROOT / "assets/training-gallery/彩色" / f.name).read_bytes()
            )
        other = self.build("zhejiang")
        self.assertIn(
            "reflect_gloss", (other / "XT009-原题排版-原卷黑白.svg").read_text()
        )

    def test_reject_bad_patch(self):
        trial = self.root / "trial"
        style = self.root / "bad.json"
        for patch in [
            {"typo": 1},
            {"reflection": "none"},
            {"inks": {"blue": ["red"]}},
            {"rodWidthScale": -1},
            {"color": {"ink": "not-a-color"}},
        ]:
            style.write_text(json.dumps(patch))
            proc = subprocess.run(
                [NEO, "--work", "training", "--style", style, "-o", trial],
                capture_output=True,
            )
            self.assertEqual(proc.returncode, 2)
            self.assertFalse(trial.exists())


if __name__ == "__main__":
    unittest.main()
