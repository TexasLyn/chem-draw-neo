"""有机化学图版。坐标以毫米计，向右、向下为正。字号、线宽为 bp。"""

from pathlib import Path
from math import sin, cos, pi, hypot
import json, re, os, csv
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.units import mm

os.chdir(Path(__file__).resolve().parent)
out = Path(os.environ.get('NEO_ORGANIC_OUT', '..'))
fontdir = Path('/System/Library/Fonts/Supplemental')
for id_, face in dict(
    T='Times New Roman',
    B='Times New Roman Bold',
    I='Times New Roman Bold Italic',
    A='Arial',
    AB='Arial Bold',
    U='Arial Unicode',
    DIN='DIN Alternate Bold',
).items():
    fm.registerFont(TTFont(id_, str(fontdir / (face + '.ttf'))))
for id_, face in dict(K='FZKTK', S='FZSSK', H='FZHTK', L='FZXSSK').items():
    fm.registerFont(TTFont(id_, str(Path.home() / 'Library/Fonts' / (face + '.TTF'))))
theme = json.loads(Path('style.json').read_text(encoding='utf-8'))


def width(t, f, s):
    return fm.stringWidth(t, f, s) / mm


def runs(t, f, s):
    # ^+、^1 为上标；化学式数字自动下标
    for a in re.findall(r'\^.|[0-9]+|[A-Za-z]+|.', t):
        if a.startswith('^'):
            yield a[1:], f, 0.713 * s, -0.39 * s / mm
        elif a.isascii() and a.isdigit():
            yield a, f, 0.715 * s, 0.208 * s / mm
        elif a in '①②③④⑤⑥⊕':
            yield a, 'U', s, 0
        elif '\u4e00' <= a <= '\u9fff' or a in '，、（）':
            yield a, 'K', s * 1.03, 0
        else:
            yield a, f, s, 0


def tools(profile):
    bond, size, weight = (profile[k] for k in ('bond', 'size', 'weight'))
    inkColor = HexColor(profile['ink'])

    class Art:
        def __init__(self):
            self.data = []
            self.bounds = []

        def box(self, x, y, u, v):
            self.bounds.append((x, y, u, v))

        def bbox(self):
            a, b, c, d = zip(*self.bounds)
            return min(a), min(b), max(c), max(d)

        def path(self, *pts, w=weight, fill=False, curve=False, dash=False):
            x, y = zip(*pts)
            self.box(min(x), min(y), max(x), max(y))
            self.data.append(('p', pts, w, fill, curve, dash))

        def line(self, x, y, u, v, **kw):
            self.path((x, y), (u, v), **kw)

        def rect(self, x, y, w, h):
            self.path((x, y), (x + w, y), (x + w, y + h), (x, y + h), (x, y), w=0.49)

        def dot(self, x, y, r=0.21):
            self.box(x - r, y - r, x + r, y + r)
            self.data.append(('d', (x, y), r))

        def text(self, x, y, t, s=size, anchor='mid', f='T'):
            rr = list(runs(t, f, s))
            w = sum(width(*r[:3]) for r in rr)
            x -= dict(
                mid=w / 2,
                start=width(*[t[0], f, s]) / 2,
                end=w - width(t[-1], f, s) / 2,
                left=0,
                right=w,
            )[anchor]
            for a, face, z, d in rr:
                ww = width(a, face, z)
                yy = y + d + 0.335 * s / mm
                self.box(x, yy - 0.78 * z / mm, x + ww, yy + 0.19 * z / mm)
                self.data.append(('t', (x, yy), a, face, z))
                x += ww
            return w

        def paste(self, p, x, y, k=1, center=True):
            a, b, c, d = p.bbox()
            if center:
                x -= (a + c) * k / 2
                y -= (b + d) * k / 2
            self.box(x + a * k, y + b * k, x + c * k, y + d * k)

            def xy(pt):
                return (x + pt[0] * k, y + pt[1] * k)

            for kind, points, *args in p.data:
                if kind == 'p':
                    self.data.append(
                        (kind, list(map(xy, points)), args[0] * k, *args[1:])
                    )
                else:
                    self.data.append((kind, xy(points), *args[:-1], args[-1] * k))

        def head(self, x, y, u, v, k=1):
            n = hypot(u - x, v - y)
            c = (u - x) / n * k
            d = (v - y) / n * k

            def at(a, b):
                return (u - a * c - b * d, v - a * d + b * c)

            self.path((u, v), at(2.58, 0.72), at(2.03, 0), at(2.58, -0.72), fill=True)
            return at(2.14, 0)

        def arrow(self, x, y, u, v, top='', bottom='', s=None, k=1, dash=False):
            if s is None:
                s = profile['conditionSize']
            self.path((x, y), self.head(x, y, u, v, k), w=profile['arrowWeight'] * k, dash=dash)
            if top:
                self.text((x + u) / 2, y - 2.62 * k, top, s)
            if bottom:
                self.text((x + u) / 2, y + 2.58 * k, bottom, s)

        def arc(self, a, b, c, d, head=True):
            if head:
                d = self.head(*c, *d, profile['headScale'])
            self.path(a, b, c, d, curve=True)

        def ids(self, y, items):
            for x, t in items:
                self.text(x, y, t, profile['idSize'], f='B')

        def dots(self, x, y):
            for dx in [-1.52, 0, 1.52]:
                self.dot(x + dx, y, 0.235)

        def paint(self, C, x, y, k=1, center=True):
            a, b, c, d = self.bbox()
            if center:
                x -= (a + c) * k / 2
                y -= (b + d) * k / 2
            C.saveState()
            C.translate(x * mm, C._pagesize[1] - y * mm)
            C.scale(k, k)
            C.setFillColor(inkColor)
            C.setStrokeColor(inkColor)
            C.setLineCap(1)
            C.setLineJoin(1)
            for kind, p, *args in self.data:
                if kind == 't':
                    t, f, s = args
                    C.setFont(f, s)
                    C.drawString(p[0] * mm, -p[1] * mm, t)
                if kind == 'd':
                    C.circle(p[0] * mm, -p[1] * mm, args[0] * mm, stroke=0, fill=1)
                if kind == 'p':
                    w, fill, curve, dash = args
                    C.setLineWidth(w)
                    path = C.beginPath()
                    path.moveTo(p[0][0] * mm, -p[0][1] * mm)
                    if curve:
                        path.curveTo(*[a for i, j in p[1:] for a in (i * mm, -j * mm)])
                    else:
                        for i, j in p[1:]:
                            path.lineTo(i * mm, -j * mm)
                    if dash:
                        C.setDash([1.55, 1.9])
                    if fill:
                        path.close()
                    C.drawPath(path, stroke=int(not fill), fill=int(fill))
                    if dash:
                        C.setDash([])
            C.restoreState()

    class Mol:
        def __init__(self):
            self.lines = []
            self.labels = []

        def chain(self, *pts):
            for a, b in zip(pts, pts[1:]):
                self.lines.append([*a, *b])

        def atom(self, x, y, t, a='mid'):
            self.labels.append([x, y, t, a])

        def hex(self, x=0, y=0, angle=-90, aromatic=True, phase=0):
            pts = [
                (
                    x + cos((angle + 60 * i) * pi / 180),
                    y + sin((angle + 60 * i) * pi / 180),
                )
                for i in range(6)
            ]
            self.chain(*pts, pts[0])
            if aromatic:
                for i in range(phase, 6, 2):
                    a, b = pts[i], pts[(i + 1) % 6]

                    def shift(a, b):
                        return (
                            a[0]
                            + profile['inset'] * (x - a[0])
                            + profile['shorten'] * (b[0] - a[0]),
                            a[1]
                            + profile['inset'] * (y - a[1])
                            + profile['shorten'] * (b[1] - a[1]),
                        )

                    self.chain(shift(a, b), shift(b, a))
            return pts

        def carbonyl(self, x, y, angle):
            c = cos(angle * pi / 180)
            s = sin(angle * pi / 180)
            for d in [-profile['halfGap'], profile['halfGap']]:
                self.chain(
                    (x - 0.036 * c - d * s, y - 0.036 * s + d * c),
                    (x + c - d * s, y + s + d * c),
                )
            self.atom(x + c, y + s, 'O')

        def draw(self):
            r = Art()
            boxes = []
            for x, y, t, anchor in self.labels:
                x *= bond
                y *= bond
                w = r.text(x, y, t, anchor=anchor)
                left = {
                    'mid': w / 2,
                    'start': width(t[0], 'T', size) / 2,
                    'end': w - width(t[-1], 'T', size) / 2,
                }[anchor]
                boxes.append(
                    (
                        x - left - profile['padX'],
                        y - size / mm * 0.335 - profile['padY'],
                        x - left + w + profile['padX'],
                        y + size / mm * 0.335 + profile['padY'],
                    )
                )

            # 键线直接截到字面外缘，不以白色遮罩覆盖相邻图形。
            def cut(x, y, u, v):
                for a, b, c, d in boxes:
                    if a < x < c and b < y < d:
                        tx = ((c if u > x else a) - x) / (u - x) if u != x else 100
                        ty = ((d if v > y else b) - y) / (v - y) if v != y else 100
                        f = min(tx, ty)
                        return x + f * (u - x), y + f * (v - y)
                return x, y

            for l in self.lines:
                x, y, u, v = [q * bond for q in l]
                a, b = cut(x, y, u, v)
                c, d = cut(u, v, x, y)
                assert (c - a) * (u - x) + (d - b) * (v - y) > 0, l
                r.line(a, b, c, d)
            return r

    return Art, Mol
