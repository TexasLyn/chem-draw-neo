"""从矢量 PDF 构建独立路径 SVG、600 dpi PNG 和离线查询页。"""
import pymupdf as fitz
import re,json,base64,os,csv
from pathlib import Path
import xml.etree.ElementTree as ET
os.chdir(Path(__file__).resolve().parent)
out=Path(os.environ.get('NEO_ORGANIC_OUT','..'))
rows=list(csv.reader(open(out/'编号索引.csv',encoding='utf-8-sig')))[1:];data=[]
d=fitz.open(out/'有机化学编号图册.pdf')
assert len(d)==max(int(row[3]) for row in rows) and len(d.get_toc())==len(rows)+len(d)
for i,(id_,name,key,page,src,w,h) in enumerate(rows):
 stem=id_+'-'+key
 doc=fitz.open(out/'PDF'/(stem+'.pdf'));p=doc[0]
 assert id_ in d[int(page)-1].get_text() and not p.get_images()
 svg=p.get_svg_image(text_as_path=True)
 if key=="zh20":w,h="150","54.5"
 svg=re.sub('width="[^"]+" height="[^"]+"',f'width="{w}mm" height="{h}mm"',svg,count=1)
 root=ET.fromstring(svg);assert '<image' not in svg and '<text' not in svg and '<path' in svg
 (out/'SVG'/(stem+'.svg')).write_text(svg)
 p.get_pixmap(dpi=600,alpha=False).save(out/'PNG'/(stem+'.png'))
 data.append(dict(id=id_,title=name,key=key,page=int(page),source=src,w=float(w),h=float(h),svg='data:image/svg+xml;base64,'+base64.b64encode(svg.encode()).decode()))
for p in d:assert not p.get_images() and '\ufffd' not in p.get_text()
(out/'有机化学查图.html').write_text(Path('gallery.html.in').read_text().replace('__DATA__',json.dumps(data,ensure_ascii=False)))
print(len(data),'items |',len(d),'pages |',len(d.get_toc()),'bookmarks')
