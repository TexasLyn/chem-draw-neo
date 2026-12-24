"""Build editable and portable versions of the laboratory reference sheet."""
from pathlib import Path
import base64
import json
import re
from html import escape
from functools import lru_cache

from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import pymupdf

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
spec = json.loads((HERE / "字体区.json").read_text())
FONT = Path("/System/Library/Fonts/Supplemental")
FAMILY = "Times New Roman"
fonts = [TTFont(FONT / (FAMILY + suffix + ".ttf")) for suffix in ("", " Italic")]
assert all(f["name"].getDebugName(1) == FAMILY for f in fonts)
extra = json.loads((HERE / "标注与风格.json").read_text())
fonts.append(TTFont(Path.home() / "Library/Fonts" / extra["font"]))
kai = fonts[2]["name"].getDebugName(1)
glyphs = [f.getGlyphSet() for f in fonts]
kern = [f["kern"].kernTables[0].kernTable if "kern" in f else {} for f in fonts]


@lru_cache(None)
def glyph(style, char):
    name = fonts[style].getBestCmap()[ord(char)]
    g = glyphs[style][name]
    pen = BoundsPen(glyphs[style])
    g.draw(pen)
    return name, g, pen.bounds


def layout(label, size):
    # Adjacent subscripts and superscripts share an origin (e.g. sulfate).
    cursor = 0
    script_start = None
    runs, shapes = [], []
    for m in re.finditer(r'([_^])\{([^{}]+)\}|\*([^*]+)\*|([\u3000-\u9fff\uff00-\uffef]+)|([^_^*{}\u3000-\u9fff\uff00-\uffef]+)|.', label):
        marker, script, italic, chinese, normal = m.groups()
        value = script or italic or chinese or normal
        if not value:
            raise ValueError(label)
        if marker:
            if script_start is None:
                # Tuck the index under the right stroke of an italic V.
                offset = -.125 if marker == "_" and runs and runs[-1][3:] == (1, "V") else .018
                script_start = cursor + size * offset
            x = script_start
        else:
            script_start = None
            x = cursor
        dy = {"_": .205, "^": -.425, None: 0}[marker] * size
        em = size * (.67 if marker else 1)
        style = 2 if chinese else int(bool(italic))
        if chinese:
            # Match the visual centre of Kai characters to TNR cap height.
            em *= .91
            dy -= .022 * size
        scale = em / fonts[style]["head"].unitsPerEm
        runs.append((x, dy, em, style, value))
        prev = None
        for c in value:
            name, g, box = glyph(style, c)
            x += kern[style].get((prev, name), 0) * scale
            if box:
                l, b, r, t = box
                bounds = (x + l*scale, dy - t*scale, x + r*scale, dy - b*scale)
                shapes.append((x, dy, scale, g, bounds))
            x += g.width * scale
            prev = name
        cursor = max(cursor, x)
    bounds = list(zip(*(s[-1] for s in shapes)))
    return runs, shapes, (min(bounds[0]), min(bounds[1]), max(bounds[2]), max(bounds[3]))


def draw(portable, label, item, left, base):
    result = []
    runs, shapes, b = item
    x0 = left - b[0]
    result.append(f'<g aria-label="{escape(label)}">')
    if portable:
        pen = SVGPathPen(None, ntos=lambda n: str(round(n,3)))
        for x, y, scale, g, _ in shapes:
            g.draw(TransformPen(pen,(scale,0,0,-scale,x0+x,base+y)))
        result.append(f'<path d="{pen.getCommands()}"/>')
    else:
        spans = []
        for x, y, em, style, value in runs:
            attr = ' font-style="italic"' if style == 1 else ''
            if style == 2:
                attr = f' font-family="{kai}, 方正楷体_GBK, Kaiti SC, KaiTi"'
            spans.append(f'<tspan x="{x0+x:.3f}" y="{base+y:.3f}" font-size="{em:g}"{attr}>{escape(value)}</tspan>')
        result.append(f'<text xml:space="preserve" font-family="{FAMILY}">{"".join(spans)}</text>')
    result.append('</g>')
    return ''.join(result)


def section(portable):
    result = ['<g id="tnr" inkscape:groupmode="layer" inkscape:label="01 字体 · Times New Roman" fill="#000">']
    for index, column in enumerate(spec["columns"]):
        start, w = column["x"], column["width"]
        result.append(f'<g id="col-{index+1}"><path d="M{start} 620h{w}" fill="none" stroke="#000" stroke-width="5"/>')
        previous = 0
        for row, (base, labels) in enumerate(zip([458] + spec["baselines"], [column["title"]] + column["rows"], strict=True)):
            size = spec["body"] if row else column["size"]
            items = [layout(label, size) for label in labels]
            widths = [b[2]-b[0] for _,_,b in items]
            if row == 0 or len(items) == 1:
                gap = (w - sum(widths)) / max(1, len(items)-1)
                left = start + (gap/2 if len(items) == 1 else 0)
                xs = []
                for width in widths:
                    xs.append(left)
                    left += width + gap
            elif len(items) == 3:
                xs = [start + (i+.5)*w/3 - width/2 for i,width in enumerate(widths)]
            elif len(items) == 2:
                xs = [start + w*k - width/2 for k,width in zip((.222,.745),widths)]
            else:
                pad = 150 if len(items) <= 6 else 110
                xs = [start + pad + i*(w-2*pad)/(len(items)-1) - width/2 for i,width in enumerate(widths)]
            bottom, right = 0, start-200
            result.append(f'<g id="c{index+1}-r{row}">')
            for label, left, width, (runs,shapes,b) in zip(labels, xs, widths, items):
                assert left >= start-15 and left+width <= start+w+15 and left-right >= 38, (label, left-start, start+w-left-width,left-right)
                assert base+b[1]-previous > 32 and base+b[3] < spec["area"][3]-90, (label,base+b[1]-previous)
                if not row:
                    assert base+b[3] < 580
                bottom, right = max(bottom,base+b[3]), left+width
                result.append(draw(portable, label, (runs,shapes,b), left, base))
            previous = bottom if row else 620
            result.append('</g>')
        result.append('</g>')
    return '\n'.join(result + ['</g>'])


def chinese_section(portable):
    result = ['<g id="kai" inkscape:groupmode="layer" inkscape:label="01 中文及混排 · 方正楷体" fill="#000">']
    for col in spec["columns"]:
        result.append(f'<path d="M{col["x"]} 3180h{col["width"]}" fill="none" stroke="#000" stroke-width="5"/>')
    boxes = []
    def place(text, x, base, size=extra["size"], left=False, middle=False):
        item = layout(text, size)
        l, t, r, b = item[2]
        x0 = x if left else x - (r-l)/2
        if middle:
            base -= (t+b)/2
        a, y, c, z = x0, base+t, x0+r-l, base+b
        assert 180 <= a < c <= 10620 and 2640 <= y < z <= 5160, (text,a,y,c,z)
        assert z < 3150 or y > 3210, (text,y,z)
        for word, x1,y1,x2,y2 in boxes:
            assert c+36 < x1 or a > x2+36 or z+32 < y1 or y > y2+32, (text, word)
        boxes.append((text,a,y,c,z))
        result.append(draw(portable, text, item, x0, base))
    for x, text, size in extra["titles"]:
        place(text, x, 3027, size)
    lines = extra["baselines"]
    for x, labels in extra["labels"]:
        for text, y in zip(labels, lines[:len(labels)], strict=True):
            place(text, x, y)
    for x, i, labels in extra["multiline"]:
        result.append('<g>')
        for text, y in zip(labels, lines[i:], strict=True):
            place(text, x, y, left=True)
        result.append('</g>')
    for x, label in extra["vertical"]:
        result.append(f'<g aria-label="{label}">')
        for i, char in enumerate(label):
            place(char, x, 4170 + (i-(len(label)-1)/2)*315, middle=True)
        result.append('</g>')
    return '\n'.join(result + ['</g>'])


# The original rasters remain intact. Only 01–03 have a separate label layer.
labels = json.loads((HERE / "图内标注.json").read_text())
sources = {int(f.name[:2]): f for f in (HERE / "风格原图").glob("*.png")}
assert set(labels) == {"01", "02", "03"}
width = spec["width"]
gap = 180
margin = 240


@lru_cache(None)
def asset(number):
    path = sources[number]
    data = base64.b64encode(path.read_bytes()).decode()
    pix = pymupdf.Pixmap(path)
    return pix.width, pix.height, data


def figure(number, portable):
    w, h, data = asset(number)
    key = f"{number:02}"
    nodes = [f'<image id="ref-{key}" x="0" y="0" width="{w}" height="{h}" xlink:href="data:image/png;base64,{data}"><title>{sources[number].name}</title></image>']
    if key not in labels:
        return nodes[0]
    nodes.append(f'<g id="labels-{key}" inkscape:label="字样 {key}" fill="#000">')
    for x1,y1,x2,y2,em,word,*opts in labels[key]:
        align = opts[0] if opts else "center"
        assert 0 <= x1 < x2 <= w and 0 <= y1 < y2 <= h
        bg = "#fdfdfd" if number == 3 else "#fefefe"
        nodes.append(f'<g><rect x="{x1}" y="{y1}" width="{x2-x1}" height="{y2-y1}" fill="{bg}"/>')
        lines = list(word) if align == "vertical" else [word]
        for i, line in enumerate(lines):
            item = layout(line, em)
            l,t,r,b = item[2]
            left = {"left": x1+8, "right": x2-8-(r-l)}.get(align, (x1+x2-r+l)/2)
            base = (y1+y2-t-b)/2 + (i-(len(lines)-1)/2)*em*1.06
            assert x1 <= left and left+r-l <= x2, (word, left, left+r-l)
            assert y1 <= base+t and base+b <= y2, (word, base+t, base+b)
            nodes.append(draw(portable, line, item, left, base))
        nodes.append('</g>')
    return '\n'.join(nodes + ['</g>'])


def group(index, title, rows, portable):
    name = f"{index:02}-{title}"
    item = layout(title, 270)
    left = (width - item[2][2] + item[2][0])/2
    nodes = [f'<g id="group-{index}" inkscape:groupmode="layer" inkscape:label="{name}">',
             f'<path d="M{margin} 225H{left-220} M{width-left+220} 225H{width-margin}" stroke="#000" stroke-width="5"/>',
             draw(portable, title, item, left, 319)]
    y = 480
    for row in rows:
        ratios = [asset(n)[0]/asset(n)[1] for n in row]
        # Give dense process labels more space than simple line drawings.
        weights = [extra.get("width_weights", {}).get(str(n), 1) for n in row]
        assert all(w > 0 for w in weights)
        unit = (width - 2*margin - (len(row)-1)*gap) / sum(r*w for r,w in zip(ratios, weights))
        height = unit * max(weights)
        x = margin
        for n, ratio, weight in zip(row, ratios, weights):
            h = unit * weight
            top = y + (height - h) / 2
            scale = h / asset(n)[1]
            nodes.append(f'<g id="sample-{n:02}" transform="translate({x:.4f} {top:.4f}) scale({scale:.10f})">')
            nodes.append(figure(n, portable))
            nodes.append('</g>')
            x += ratio * h + gap
        assert abs(x-gap-(width-margin)) < .001
        y += height + gap
    return name, round(y/10)*10, '\n'.join(nodes + ['</g>'])


def compose(portable):
    body = [section(portable), chinese_section(portable)]
    y = spec["area"][3]
    for index, (title, rows) in enumerate(extra["groups"], start=2):
        name, h, parts = group(index, title, rows, portable)
        if not portable:
            print(name, f"{width} × {h}")
        else:
            path = svg(name, [0,0,width,h], parts)
            png(path, name, .4)
        body.append(f'<g transform="translate(0 {y})">{parts}</g>')
        y += h
    return [0,0,width,y], '\n'.join(body)


def svg(name, box, contents):
    x,y,w,h = box
    data = f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="{w}" height="{h}" viewBox="{x} {y} {w} {h}">
<title>实验样例画布 · 方正楷体与 Times New Roman</title>
<rect id="paper" x="{x}" y="{y}" width="{w}" height="{h}" fill="#fff"/>
{contents}
</svg>'''
    path = OUT / (name + ".svg")
    path.write_text(data)
    return path


def png(path, name, scale):
    with pymupdf.open(path) as doc:
        pix = doc[0].get_pixmap(matrix=pymupdf.Matrix(scale,scale), colorspace=pymupdf.csGRAY if name in ('字体预览','01-字体区') else pymupdf.csRGB)
        pix.save(OUT / (name + ".png"))


def build():
    numbers = [n for _, rows in extra["groups"] for row in rows for n in row]
    assert sorted(numbers) == sorted(sources)
    singles = OUT / "楷体样例"
    singles.mkdir(exist_ok=True)
    for key in labels:
        n = int(key)
        box = [0,0,*asset(n)[:2]]
        name = "楷体样例/" + sources[n].stem
        svg(name + "-可编辑", box, figure(n, False))
        png(svg(name, box, figure(n, True)), name, 1)
    full, editable = compose(False)
    svg("实验样例画布-可编辑", full, editable)
    box, fixed = compose(True)
    assert box == full
    print("完整画布", box)
    canvas = svg("实验样例画布", full, fixed)
    png(canvas, "预览", 0.1)
    png(canvas, "生图参考", 0.4)
    png(canvas, "实验样例画布", 1)
    area = svg("01-字体区", spec["area"], section(True) + chinese_section(True))
    png(area, "01-字体区", 1)
    png(area, "字体预览", 1/6)


if __name__ == "__main__":
    build()
