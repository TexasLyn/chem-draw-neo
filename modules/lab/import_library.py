"""Pack an existing offline apparatus catalog and classified source archive. No rendering."""
import hashlib
import json
from pathlib import Path
import shutil
import sys


def pack(source, dest):
    viewer = source / "教材图源库-装置检索V2"
    archive = source / "五册实验装置-盲测" / "教材优先"
    dest.mkdir(parents=True, exist_ok=False)
    books = dest / "sources"
    books.mkdir()
    for raw in (archive / "归档校验.sha256").read_text().splitlines():
        sha, rel = raw.split("  ", 1)
        path = (archive / rel).resolve()
        if not path.is_relative_to(archive) or hashlib.sha256(path.read_bytes()).hexdigest() != sha:
            raise ValueError(rel)
        target = dest / "archive" / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, target)
    shutil.copyfile(archive / "归档校验.sha256", dest / "archive/归档校验.sha256")
    page = (viewer / "装置查图.html").read_text()
    prefix, text = page.split("const data=", 1)
    raw, tail = text.split(";\n", 1)
    data = json.loads(raw)
    tags = json.loads((archive / "材料标记.json").read_text())
    aliases = json.JSONDecoder().raw_decode(tail.split("const aliases=", 1)[1])[0]
    if len(data) != len(tags) or len(data) != 1188:
        raise ValueError("教材目录与材料标记不一致")
    index = []
    for d, tag in zip(data, tags):
        code = d["short"] + "-" + d["id"][27:]
        if code != tag["code"] or Path(code).name != code:
            raise ValueError(code)
        for ext in ("png", "pdf"):
            if not d.get(ext):
                continue
            original = (viewer / d[ext]).resolve()
            if not original.is_relative_to(source):
                raise ValueError(original)
            target = books / (code + "." + ext)
            shutil.copyfile(original, target)
            d[ext] = target.relative_to(dest).as_posix()
        if tag["medium"] == "实拍或含实拍" or tag["role"] == "局部定位":
            d.pop("base", None)
        entry = {k: d.get(k) for k in ("id", "name", "print_page", "pdf_page", "fig_no",
                                      "png", "pdf", "tags", "lab", "parent_id", "note")}
        index.append(dict(entry, **tag, aliases=aliases.get(code, "")))
    page = prefix + "const data=" + json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<',r'\u003c') + ";\n" + tail
    page = page.replace("../五册实验装置-盲测/教材优先/", "archive/")
    if "../" in page:
        raise ValueError("存在包外路径")
    (dest / "装置查图.html").write_text(page, encoding="utf-8")
    (dest / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    pack(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve())
