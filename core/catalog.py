import csv, shutil, json, unicodedata
from xml.etree import ElementTree as ET
from workspace import ROOT, MODULES, REGISTRY, materialize

base = ROOT / 'assets'


def gallery_of(name):
    return base / REGISTRY[name]['gallery']


org = gallery_of('organic')
rows = list(csv.reader((org / '编号索引.csv').open(encoding='utf-8-sig')))[1:]
xt = gallery_of('crystal')
cells = {c['id']: c for c in json.loads((xt / '晶胞坐标.json').read_text())}
for ident, c in cells.items():
    rows.append([ident, c['name'], c['symbol'], '1', '晶胞', '80', '72.8'])
gallery = gallery_of('spatial')
spatial = {
    e['id']: e
    for e in json.loads((gallery / '模型索引.json').read_text(encoding='utf-8'))
}
for ident, e in spatial.items():
    page = {'EC': 1, 'MD': 2, 'XT': 3 if ident < 'XT008' else 4, 'NT': 5}[ident[:2]]
    svg = ET.parse(gallery / '彩色' / (ident + '.svg')).getroot()
    size = [svg.attrib[a][:-2] for a in ('width', 'height')]
    rows.append([ident, e['name'], '', str(page), e['kind'], *size])
training = MODULES / 'training'
plates = gallery_of('training')
cases = {
    e['id']: e
    for e in json.loads((training / 'catalog.json').read_text(encoding='utf8'))
}
for ident, e in cases.items():
    svg = ET.parse(plates / '原卷黑白' / (ident + '.svg')).getroot()
    size = [svg.attrib[a][:-2] for a in ('width', 'height')]
    page = 1 if ident < 'XT012' else 2 if ident < 'XT014' else 3
    rows.append(
        [ident, e['name'], e['formula'], str(page), '晶胞 ' + e['alias'], *size]
    )
orbital_gallery = gallery_of('orbital')
orbitals = {
    e['id']: e
    for e in json.loads((orbital_gallery / '编号索引.json').read_text(encoding='utf8'))
}
# Shared IDs retain both exports. Display the preferred textbook dimensions.
positions = {r[0]: i for i, r in enumerate(rows)}
aliases = {}
for ident, e in orbitals.items():
    width = e['width']
    row = [
        ident,
        e['name'],
        '',
        str(e['page']),
        '教材' + e['category'],
        str(width),
        str(round(width * e['h'] / e['w'], 3)),
    ]
    aliases[ident] = e.get('keywords', '')
    if ident in positions:
        if ident not in spatial:
            raise ValueError('编号冲突 ' + ident)
        idx = positions[ident]
        aliases[ident] += ' ' + ' '.join(rows[idx][1:5])
        rows[idx] = row
    else:
        rows.append(row)


def normalize(v):
    return (
        ''.join(unicodedata.normalize('NFKC', v).casefold().split())
        .replace('【', '[')
        .replace('】', ']')
    )


def lookup(query):
    key = normalize(query)
    found = (
        [r for r in rows if key in (normalize(r[0]), normalize(r[2]))] if key else []
    )
    if not found and key in ('org', 'rx', 'ec', 'md', 'xt', 'nt', 'hy', 'vs'):
        found = [r for r in rows if normalize(r[0]).startswith(key)]
    found = found or [
        r for r in rows if key in normalize(' '.join(r[:5] + [aliases.get(r[0], '')]))
    ]
    return found


def export(row, out):
    id_, name, k, pg, src, w, h = row
    out.mkdir(parents=True, exist_ok=False)
    if id_ in orbitals:
        kind = orbitals[id_]['category']
        stem = id_ + '-教材' if id_ in spatial else id_
        shutil.copy2(orbital_gallery / kind / (id_ + '.svg'), out / (stem + '.svg'))
        if kind == '图版':
            shutil.copy2(orbital_gallery / kind / (id_ + '.pdf'), out / (stem + '.pdf'))
            shutil.copy2(
                orbital_gallery / '高清图' / (id_ + '.png'), out / (stem + '.png')
            )
        if id_ not in spatial:
            return
    if id_ in cases:
        for palette in ('原卷黑白', '彩色', '普通灰度'):
            for ext in ('.svg', '.pdf', '.png'):
                shutil.copy2(
                    plates / palette / (id_ + ext), out / (id_ + '-' + palette + ext)
                )
        for f in training.glob(id_ + '*.json'):
            shutil.copy2(f, out)
        (out / (id_ + '-style.json')).write_text(
            json.dumps(cases[id_], ensure_ascii=False, indent=2), encoding='utf-8'
        )
        return
    if id_ in spatial:
        if id_ in ('XT009', 'NT001'):
            for f in (gallery_of('zhejiang') / '单图').glob(id_ + '-原题排版-*'):
                shutil.copy2(f, out / f.name.replace('排版-灰度', '排版-普通灰度'))
            for suffix in ('.json', '-print.json'):
                shutil.copy2(
                    MODULES / 'zhejiang' / (id_ + suffix),
                    out / (id_ + '-真题' + suffix),
                )
        if id_ == 'XT008':
            materialize('xt008', out / '结构核对')
            shutil.copytree(gallery_of('xt008'), out / '结构核对', dirs_exist_ok=True)
        for palette in ('彩色', '灰度'):
            for ext in ('.svg', '.pdf'):
                shutil.copy2(
                    gallery / palette / (id_ + ext), out / (id_ + '-' + palette + ext)
                )
        (out / (id_ + '.json')).write_text(
            json.dumps(spatial[id_], ensure_ascii=False, indent=2), encoding='utf-8'
        )
        return
    if id_ in cells:
        for f in xt.glob(id_ + '-*.svg'):
            shutil.copy2(f, out)
        (out / (id_ + '.json')).write_text(
            json.dumps(cells[id_], ensure_ascii=False, indent=2)
        )
        return
    for fmt in ('SVG', 'PDF', 'PNG'):
        shutil.copy2(org / fmt / (id_ + '-' + k + '.' + fmt.lower()), out)
