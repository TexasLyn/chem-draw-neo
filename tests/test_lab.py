"""Check the read-only apparatus module without rebuilding drawings."""
from collections import Counter
from pathlib import Path
import hashlib
import json
import re
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / 'assets/lab'
ARCHIVE = LAB / 'archive'


def neo(*args):
    return subprocess.check_output([ROOT / 'scripts/neo', *args], text=True)


class Apparatus(unittest.TestCase):
    def test_archive(self):
        for line in (ARCHIVE / '归档校验.sha256').read_text().splitlines():
            digest, name = line.split('  ', 1)
            self.assertEqual(digest, hashlib.sha256((ARCHIVE / name).read_bytes()).hexdigest())
        rows = json.loads((ARCHIVE / '清单.json').read_text())
        self.assertEqual(len({r['k'] for r in rows}), 156)
        self.assertEqual(len({r['xref'] for r in rows}), 154)
        self.assertEqual(Counter(r['g'] for r in rows), dict(A=2, B=3, C=14, D=12, E=125))
        for r in rows:
            self.assertTrue((ARCHIVE / r['src']).is_file())
            self.assertEqual(r['g'] == 'B', bool(r['caption']))
            self.assertEqual(r['g'] == 'D', r['medium'] == '实拍或含实拍')
            if r['g'] in 'ABC':
                self.assertEqual(r['medium'], '示意图')
            for ext in ('png', 'pdf'):
                if r[ext]:
                    self.assertEqual((ARCHIVE / r[ext]).read_bytes(),
                                     (LAB / 'sources' / (r['id'] + '.' + ext)).read_bytes())

    def test_links(self):
        html = (LAB / '装置查图.html').read_text()
        self.assertIn('href="archive/教材优先复核.html"', html)
        self.assertNotIn('../', html)
        data = json.JSONDecoder().raw_decode(html.split('const data=', 1)[1])[0]
        items = json.loads((LAB / 'index.json').read_text())
        self.assertEqual(len(data), len(items))
        self.assertEqual(len({r['id'] for r in items}), 1188)
        self.assertEqual(sum(r['lab'] for r in items), 291)
        for r, d in zip(items, data):
            self.assertEqual(r['id'], d['id'])
            if r['medium'] == '实拍或含实拍' or r['role'] == '局部定位':
                self.assertNotIn('base', d)
            for ext in ('png', 'pdf'):
                if r[ext]:
                    self.assertEqual(r[ext], d[ext])
                    self.assertTrue((LAB / r[ext]).is_file())
        for doc in [ROOT / 'SKILL.md', *(ROOT / 'references').glob('*.md')]:
            for target in re.findall(r'\]\(([^)]+)\)', doc.read_text()):
                if '://' not in target:
                    self.assertTrue((doc.parent / target).is_file(), target)

    def test_cli(self):
        self.assertIn('实验装置归档', neo('--modules'))
        self.assertIn('装置查图.html', neo('--lab'))
        self.assertIn('明矾结晶', neo('--lab', 'P08-01'))
        self.assertIn('自然光照', neo('--lab', 'P09-01'))
        self.assertEqual(len(neo('--lab', 'D').splitlines()), 12)
        self.assertIn('XB2-P0096-F01-S01', neo('--textbook', '明矾结晶'))
        self.assertIn('仅作参考', neo('--textbook', 'XB3-P0019-F01'))
        self.assertIn('RX010', neo('镇海'))
        self.assertNotIn('RX007', neo())


if __name__ == '__main__':
    unittest.main()
