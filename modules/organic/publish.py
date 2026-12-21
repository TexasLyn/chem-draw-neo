from artwork import *
import zh20
zh20.first();zh20.second();zh20.third()
R['zh20']=zh20.p
names['zh20']='镇海卷第20题 · 沙库巴曲定稿'
items=M|R
groups=[
 ('有机结构','骨架与官能团','链式支化、环内双键及羰基的连接方式',[
  ['alkane','ring','epoxy'],['ac0','ac1','ac2'],['phenyl','phcl','phenol'],['ethanal','x','amide']]),
 ('有机结构','芳香族化合物','取代基朝向、芳环与共轭侧链',[
 ['tol','ar0','ar1','ar2'],['benzyl','Y'],['acid','amino'],['adduct']]),
 ('有机结构','氟辛克生合成中的中间体','D 至 H、七元环副产物及目标分子',[
 ['D','E'],['F','G'],['h','isomer','product']]),
 ('合成路线','单行反应与通式','箭头上下的反应条件、结构代号与电子标记',[
 ['synthesis'],['acyl'],['xyz'],['known']]),
 ('合成路线','氟辛克生','同一题的两种排法，保留原题所给的分子式与省略步骤',[
 ['route'],['fold']]),
 ('合成路线','长链与支路','镇海卷第 20 题按原卷图宽排印，下图为双支路汇合与分子式留框。',[
 ['zh20'],['merge']]),
 ('反应机理','铜催化环加成','按原模板保留五步循环中的基团简写和电荷标记',[
 ['mechanism']])]
ids={};count=[0,0]
route_ids={'synthesis':'RX001','acyl':'RX002','xyz':'RX003','known':'RX004','route':'RX005','fold':'RX006','merge':'RX008','mechanism':'RX009','zh20':'RX010'}
for _,_,_,rows in groups:
 for row in rows:
  for key in row:
   i=int(key in R);count[i]+=1;ids[key]=route_ids[key] if i else f'ORG{count[0]:03d}'
assert len(ids)==len(items)==sum(count)
ink,accent,light,sub=(theme['atlas'][k] for k in ('ink','accent','light','sub'))
def label(c,x,y,t,f='S',s=10,color=ink,alignment='left'):
 c.setFillColor(HexColor(color));c.setFont(f,s);getattr(c,dict(left='drawString',mid='drawCentredString',right='drawRightString')[alignment])(x*mm,(297-y)*mm,t)
def rule(c,y,l=17,r=193,color=light,w=.48):
 c.setStrokeColor(HexColor(color));c.setLineWidth(w);c.line(l*mm,(297-y)*mm,r*mm,(297-y)*mm)
def caption(c,x,y,key):
 a=ids[key];b=names[key];d=key
 if key in ['D','E','F','G','h']: b=b[:-1]
 s=9.3;z=8.5
 w1=width(a,'DIN',10);w2=width(b,'S',s);w3=width(d,'A',z)
 start=x-(w1+w2+w3+5)/2
 label(c,start,y,a,'DIN',10,accent);label(c,start+w1+2.5,y,b,'S',s)
 label(c,start+w1+5+w2,y,d,'A',z,sub)
sz=[(1.49,1.46,1.49,1.43),(1.46,1.52,1.52,1.64),(1.55,1.55,1.38),(1.32,1.3,1.08,1.07),(.94,.94),(1.,.98),(1.64,)]
heights=[(58,55,59,57),(64,55,55,55),(65,68,96),(55,42,53,79),(112,117),(94,135),(229,)]
def book():
 c=canvas.Canvas(str(out/'有机化学编号图册.pdf'),pagesize=(210*mm,297*mm),pageCompression=1)
 c.setTitle('有机化学 | 结构式与合成路线 · 第一轮编号图册');c.setAuthor('钱塘化韵')
 for n,(cat,title,note,rows) in enumerate(groups):
  c.bookmarkPage('p'+str(n));c.addOutlineEntry(title,'p'+str(n))
  label(c,17,15.6,'CHEM–DRAW NEO    /    ORGANIC      01','DIN',9.9,accent)
  label(c,193,15.6,cat+'    /    第一轮参考版','H',9.3,accent,'right')
  rule(c,19);label(c,17,30.8,title,'H',20.7);label(c,17,38.2,note,'S',10.35,sub)
  y=43
  for j,row in enumerate(rows):
   rule(c,y);h=heights[n][j];k=sz[n][j]
   for i,key in enumerate(row):
    x=17+176*(i+.5)/len(row)
    p=items[key];a,b,u,v=p.bbox()
    if n==2 and j==2:x=[46.6,104.9,163.8][i];k=[1.31,1.34,1.34][i]
    if n==1 and j==0:x=[40,83,126,170][i]
    if n==6:k=1.66
    yy=y+(h-8.5)/2
    p.paint(c,30,yy-zh20.H/2,center=False) if key=='zh20' else p.paint(c,x,yy,k)
    if n==6:
     caption(c,x,yy+(v-b)*k/2+12,key)
    else:caption(c,x,y+h-5,key)
    assert x-(u-a)*k/2>14 and x+(u-a)*k/2<196 and (v-b)*k<h-9,(key,h,(v-b)*k)
    ref=ids[key];c.bookmarkHorizontalAbsolute(ref,(297-y)*mm);c.addOutlineEntry(ref+'  '+names[key]+'  /  '+key,ref,level=1)
   y+=h
  rule(c,277);label(c,17,284,'钱塘化韵    /    有机化学素材图版','S',9,sub);label(c,193,284,f'{n+1:02d}    /    {len(groups):02d}','DIN',10,accent,'right')
  c.showPage()
 c.save()
def singles():
 with (out/'编号索引.csv').open('w',encoding='utf-8-sig') as f:
  w=csv.writer(f);w.writerow(['编号','名称','图名','页码','来源','宽 mm','高 mm'])
  for key,id_ in ids.items():
   p=items[key];a,b,u,v=p.bbox();W=u-a+2.4;H=v-b+2.4
   if key=='zh20':
    W,H=zh20.W,zh20.H
    c=canvas.Canvas(str(out/'PDF'/(id_+'-'+key+'.pdf')),pagesize=(W*mm,H*mm),pageCompression=1)
    c.setTitle('镇海卷第20题 · 沙库巴曲合成路线')
    p.paint(c,0,0,center=False);c.showPage();c.save()
    w.writerow([id_,names[key],key,6,'2612 镇海最后一卷 第20题 实卷范例',W,H])
    continue
   fp=out/'PDF'/(id_+'-'+key+'.pdf');c=canvas.Canvas(str(fp),pagesize=(W*mm,H*mm));c.setTitle(id_+'  '+names[key]);p.paint(c,W/2,H/2);c.showPage();c.save()
   pg=next(i+1 for i,(_,_,_,rows) in enumerate(groups) if any(key in row for row in rows))
   src={'xyz':'化学重绘16图 02','known':'化学重绘16图 15','amide':'化学重绘16图 16','merge':'浙江选考 2020.7 第31题','acyl':'Z20 第20题 已知②','fold':'Z20 第20题 原卷走向','synthesis':'figures.json','phenol':'figures.json','ethanal':'figures.json'}.get(key,'chem-draw / '+key)
   w.writerow([id_,names[key],key,pg,src,round(W,2),round(H,2)])
if __name__=='__main__':singles();book()
