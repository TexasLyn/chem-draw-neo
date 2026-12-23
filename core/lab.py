"""Read-only lookup of apparatus cases and textbook sources, separate from drawing IDs."""
import json
from pathlib import Path
import unicodedata

ROOT = Path(__file__).resolve().parents[1] / "assets" / "lab"
ARCHIVE = ROOT / "archive"


def normal(text):
    return unicodedata.normalize("NFKC", str(text)).casefold()


def lookup(query, textbook=False):
    source = ROOT / "index.json" if textbook else ARCHIVE / "清单.json"
    items = json.loads(source.read_text(encoding="utf-8"))
    term = normal(query.strip())
    keys = ("code", "id") if textbook else ("k",)
    exact = [x for x in items if term and any(normal(x[k]) == term for k in keys)]
    if exact:
        return exact
    if not textbook and term in {"a", "b", "c", "d", "e"}:
        return [x for x in items if x["g"] == term.upper()]
    fields = (("code", "id", "name", "fig_no", "aliases", "tags", "medium", "role")
              if textbook else ("k", "t", "id", "caption", "where", "decision", "info"))
    result = []
    for x in items:
        text = normal(" ".join(str(x.get(k) or "") for k in fields))
        if all(word in text for word in term.split()):
            result.append(x)
    if textbook:
        result.sort(key=lambda x: (term not in normal(x['aliases']), not x['lab']))
    return result


def show(query, textbook=False):
    if not query:
        print(ROOT / "装置查图.html")
        print(ARCHIVE / "教材优先复核.html")
        print("按题位或分类查 --lab P08-01 / --lab D，查教材用 --textbook 明矾结晶")
        return
    found = lookup(query, textbook)
    if not found:
        raise ValueError("未找到记录，请换实验名、题位或教材编号")
    for x in found:
        if textbook:
            print(x["code"], x["medium"], x["role"], x["name"], "PDF 页", x["pdf_page"])
        else:
            print(x["k"], x["g"], x["decision"], x["t"], x["id"])
    if len(found) != 1:
        return
    x = found[0]
    if textbook:
        print(x["id"], x["fig_no"] or "", x["note"] or "")
        if x.get("parent_id"):
            print("母图", x["parent_id"])
    else:
        print(x["info"], x["note"])
        if x["caption"]:
            print("必须保留题注", x["caption"])
        print("题图", ARCHIVE / x["src"])
    for kind in ("png", "pdf"):
        if x.get(kind):
            print("教材来源", (ROOT if textbook else ARCHIVE) / x[kind])
