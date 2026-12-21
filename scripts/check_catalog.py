"""Exercise lookup, exports and textbook regeneration in an isolated directory."""
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from xml.etree import ElementTree

skill = Path(__file__).resolve().parents[1]
neo = skill / "scripts/neo"
assets = skill / "assets"
book = assets / "orbital-gallery"


def lookup(*args):
    lines = subprocess.check_output([neo, *args], encoding="utf8").splitlines()
    return [line.split()[0] for line in lines]


def check(folder):
    ids = lookup()
    assert len(ids) == len(set(ids)) and "RX007" not in ids
    assert lookup("镇海") == ["RX010"]
    assert lookup("ec") == [k for k in ids if k.startswith("EC")]
    assert {"MD004", "MD004-B", "MD004-C"} <= set(lookup("NH3"))
    assert "HY002" in lookup("sp2")
    assert "HY003" in lookup("sp³")
    assert "VS002" in lookup("VSEPR")
    assert "EC010" in lookup("π键")
    for doc in [skill / "SKILL.md", *(skill / "references").glob("*.md")]:
        for ref in re.findall(r"\]\(([^)]+)\)", doc.read_text(encoding="utf8")):
            if "://" not in ref:
                assert (doc.parent / ref).is_file(), (doc, ref)
    entries = json.loads((book / "编号索引.json").read_text(encoding="utf8"))
    plates = {e["id"]: e for e in entries}
    assert len(plates) == len(entries) and set(plates) <= set(ids)
    for key in ids:
        out = folder / key
        assert lookup(key, "-o", out) == [key]
        assert any(out.glob("*.svg")), key
        if key not in plates:
            continue
        category = plates[key]["category"]
        old = assets / "spatial-gallery"
        shared = (old / "彩色" / (key + ".svg")).exists()
        stem = key + "-教材" if shared else key
        files = [(category, ".svg")]
        if category == "图版":
            files.extend([("图版", ".pdf"), ("高清图", ".png")])
        for sub, ext in files:
            assert (out / (stem + ext)).read_bytes() == (book / sub / (key + ext)).read_bytes()
        if shared:
            for mode in ("彩色", "灰度"):
                for ext in (".pdf", ".svg"):
                    assert (out / (key + "-" + mode + ext)).read_bytes() == (old / mode / (key + ext)).read_bytes()
        svg = ElementTree.parse(out / (stem + ".svg"))
        assert not svg.findall(".//{*}image"), key
    temp = folder / "source"
    lookup("--work", "orbital", "-o", temp)
    print(f"Passed exports for {len(ids)} unique IDs, including {len(entries)} textbook assets.")
    if not shutil.which("node"):
        print("Node.js unavailable. Skipped rebuilding.")
        return
    built = folder / "rebuilt"
    subprocess.run(["node", temp / "orbital/build.cjs", built], check=True)
    for path in [Path("电子云查图.html"), Path("编号索引.json"),
                 *(Path(e["category"]) / (e["id"] + ".svg") for e in entries)]:
        assert (built / path).read_bytes() == (book / path).read_bytes(), path
    print("Rebuilt SVGs, index and offline viewer match.")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tempdir:
        check(Path(tempdir))
