"""有机化学图版。坐标以毫米计，向右、向下为正。字号、线宽为 bp。"""
from pathlib import Path
from math import sin,cos,pi,hypot
import json, re, os, csv
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.units import mm
os.chdir(Path(__file__).resolve().parent)
out=Path('..')
fontdir=Path('/System/Library/Fonts/Supplemental')
for id_,face in dict(T='Times New Roman',B='Times New Roman Bold',U='Arial Unicode').items():
 fm.registerFont(TTFont(id_,str(fontdir/(face+'.ttf'))))
for id_,face in dict(K='FZKTK').items():
 fm.registerFont(TTFont(id_,str(Path.home()/'Library/Fonts'/(face+'.TTF'))))
bond=3.10
size=7.65
weight=.43
def width(t,f,s):return fm.stringWidth(t,f,s)/mm
def runs(t,f,s):
 # ^+、^1 为上标；化学式数字自动下标
 for a in re.findall(r'\^.|[0-9]+|[A-Za-z]+|.',t):
  if a.startswith('^'):yield a[1:],f,.713*s,-.39*s/mm
  elif a.isascii() and a.isdigit():yield a,f,.715*s,.208*s/mm
  elif a in '①②③④⑤⑥⊕':yield a,'U',s,0
  elif '\u4e00'<=a<='\u9fff' or a in '，、（）':yield a,'K',s*1.03,0
  else:yield a,f,s,0
class Art:
 def __init__(self):self.data=[];self.bounds=[]
 def box(self,x,y,u,v):self.bounds.append((x,y,u,v))
 def bbox(self):
  a,b,c,d=zip(*self.bounds);return min(a),min(b),max(c),max(d)
 def path(self,*pts,w=weight,fill=False,curve=False,dash=False):
  x,y=zip(*pts);self.box(min(x),min(y),max(x),max(y));self.data.append(('p',pts,w,fill,curve,dash))
 def line(self,x,y,u,v,**kw):self.path((x,y),(u,v),**kw)
 def rect(self,x,y,w,h):self.path((x,y),(x+w,y),(x+w,y+h),(x,y+h),(x,y),w=.49)
 def dot(self,x,y,r=.21):self.box(x-r,y-r,x+r,y+r);self.data.append(('d',(x,y),r))
 def text(self,x,y,t,s=size,anchor='mid',f='T'):
  rr=list(runs(t,f,s));w=sum(width(*r[:3]) for r in rr)
  x-=dict(mid=w/2,start=width(*[t[0],f,s])/2,end=w-width(t[-1],f,s)/2,left=0,right=w)[anchor]
  for a,face,z,d in rr:
   ww=width(a,face,z);yy=y+d+.335*s/mm
   self.box(x,yy-.78*z/mm,x+ww,yy+.19*z/mm)
   self.data.append(('t',(x,yy),a,face,z));x+=ww
  return w
 def paste(self,p,x,y,k=1,center=True):
  a,b,c,d=p.bbox()
  if center:x-=(a+c)*k/2;y-=(b+d)*k/2
  self.box(x+a*k,y+b*k,x+c*k,y+d*k)
  def xy(pt):return (x+pt[0]*k,y+pt[1]*k)
  for kind,points,*args in p.data:
   if kind=='p':self.data.append((kind,list(map(xy,points)),args[0]*k,*args[1:]))
   else:self.data.append((kind,xy(points),*args[:-1],args[-1]*k))
 def head(self,x,y,u,v,k=1):
  n=hypot(u-x,v-y);c=(u-x)/n*k;d=(v-y)/n*k
  def at(a,b):return (u-a*c-b*d,v-a*d+b*c)
  self.path((u,v),at(2.58,.72),at(2.03,0),at(2.58,-.72),fill=True)
  return at(2.14,0)
 def arrow(self,x,y,u,v,top='',bottom='',s=9.4,k=1,dash=False):
  self.path((x,y),self.head(x,y,u,v,k),w=.5*k,dash=dash)
  if top:self.text((x+u)/2,y-2.62*k,top,s)
  if bottom:self.text((x+u)/2,y+2.58*k,bottom,s)
 def arc(self,a,b,c,d,head=True):
  if head:d=self.head(*c,*d,.93)
  self.path(a,b,c,d,curve=True)
 def ids(self,y,items):
  for x,t in items:self.text(x,y,t,8.2,f='B')
 def dots(self,x,y):
  for dx in [-1.52,0,1.52]:self.dot(x+dx,y,.235)
 def paint(self,C,x,y,k=1,center=True):
  a,b,c,d=self.bbox()
  if center:x-=(a+c)*k/2;y-=(b+d)*k/2
  C.saveState();C.translate(x*mm,C._pagesize[1]-y*mm);C.scale(k,k);C.setFillColorRGB(0,0,0);C.setStrokeColorRGB(0,0,0);C.setLineCap(1);C.setLineJoin(1)
  for kind,p,*args in self.data:
   if kind=='t':
    t,f,s=args;C.setFont(f,s);C.drawString(p[0]*mm,-p[1]*mm,t)
   if kind=='d':C.circle(p[0]*mm,-p[1]*mm,args[0]*mm,stroke=0,fill=1)
   if kind=='p':
    w,fill,curve,dash=args;C.setLineWidth(w);path=C.beginPath();path.moveTo(p[0][0]*mm,-p[0][1]*mm)
    if curve:path.curveTo(*[a for i,j in p[1:] for a in (i*mm,-j*mm)])
    else:
     for i,j in p[1:]:path.lineTo(i*mm,-j*mm)
    if dash:C.setDash([1.55,1.9])
    if fill:path.close()
    C.drawPath(path,stroke=int(not fill),fill=int(fill))
    if dash:C.setDash([])
  C.restoreState()
class Mol:
 def __init__(self):self.lines=[];self.labels=[]
 def chain(self,*pts):
  for a,b in zip(pts,pts[1:]):self.lines.append([*a,*b])
 def atom(self,x,y,t,a='mid'):self.labels.append([x,y,t,a])
 def hex(self,x=0,y=0,angle=-90,aromatic=True,phase=0):
  pts=[(x+cos((angle+60*i)*pi/180),y+sin((angle+60*i)*pi/180)) for i in range(6)]
  self.chain(*pts,pts[0])
  if aromatic:
   for i in range(phase,6,2):
    a,b=pts[i],pts[(i+1)%6]
    def shift(a,b):return (a[0]+.159*(x-a[0])+.047*(b[0]-a[0]),a[1]+.159*(y-a[1])+.047*(b[1]-a[1]))
    self.chain(shift(a,b),shift(b,a))
  return pts
 def carbonyl(self,x,y,angle):
  c=cos(angle*pi/180);s=sin(angle*pi/180)
  for d in [-.07,.07]:self.chain((x-.036*c-d*s,y-.036*s+d*c),(x+c-d*s,y+s+d*c))
  self.atom(x+c,y+s,'O')
 def draw(self):
  r=Art();boxes=[]
  for x,y,t,anchor in self.labels:
   x*=bond;y*=bond
   w=r.text(x,y,t,anchor=anchor)
   left={'mid':w/2,'start':width(t[0],'T',size)/2,'end':w-width(t[-1],'T',size)/2}[anchor]
   boxes.append((x-left-.14,y-size/mm*.335-.2,x-left+w+.14,y+size/mm*.335+.2))
  # 键线直接截到字面外缘，不以白色遮罩覆盖相邻图形。
  def cut(x,y,u,v):
   for a,b,c,d in boxes:
    if a<x<c and b<y<d:
     tx=((c if u>x else a)-x)/(u-x) if u!=x else 100
     ty=((d if v>y else b)-y)/(v-y) if v!=y else 100
     f=min(tx,ty);return x+f*(u-x),y+f*(v-y)
   return x,y
  for l in self.lines:
   x,y,u,v=[q*bond for q in l]
   a,b=cut(x,y,u,v);c,d=cut(u,v,x,y)
   assert (c-a)*(u-x)+(d-b)*(v-y)>0,l
   r.line(a,b,c,d)
  return r
def sacubitril(stage):
 m=Mol()
 m.hex(0,0,0);m.chain((1,0),(2,0));m.hex(3,0,0)
 m.chain((4,0),(5,0),(5.5,-.866),(6.5,-.866))
 m.chain((5.5,-.866),(5,-1.732))
 if stage!='X':m.atom(5,-1.732,'H2N' if stage in 'AG' else 'BocHN','end')
 if stage in 'AB':
  m.chain((6.5,-.866),(7,0));m.atom(7,0,'OH','start')
 elif stage=='C':m.atom(6.5,-.866,'CHO','start')
 else:
  m.chain((6.5,-.866),(7,0),(8,0));m.chain((7,0),(6.5,.866))
  m.atom(8,0,'COOH' if stage in 'EF' else 'COOC2H5','start')
  if stage=='E':m.chain((6.413,-.732),(6.84,.009))
 if stage=='X':
  m.atom(5,-1.732,'HN','end')
  m.chain((5,-1.732),(5.5,-2.598),(6.5,-2.598),(7,-1.732),(8,-1.732));m.atom(8,-1.732,'COOH','start')
  m.carbonyl(5.5,-2.598,-120)
 return m.draw()

# 第 20 题。原卷三行顺排，行末箭头接下行第一个节点。
W,H=150,54.5
p=Art()
def molecule(key,left,axis):
 mol=sacubitril(key);a,b,c,d=mol.bbox()
 p.paste(mol,left-a,axis,center=False)
 return left+(c-a)/2
def rx(x,u,y,top='',bottom='',s=7.18):
 p.arrow(x,y,u,y,top,bottom,s=s,k=.858)
def tag(x,y,t):
 p.text(x,y,t,8.25,f='B')

def first():
 y=7.74
 for k,x in [('A',1),('B',43.2),('C',93.3)]:
  tag(molecule(k,x,y),y+5.65,k)
 rx(30.65,41.35,y-.7,'(Boc)2O')
 rx(72.9,91.4,y-.7,'TEMPO/NaClO')
 rx(123.15,149,y-.7,'Ph3P=C(CH3)COOC2H5')
def second():
 y=24.35
 p.rect(1.55,y-4.65,17.75,9.95)
 p.text(10.425,y-1.45,'C25H31NO4',7.95)
 tag(10.425,y+2.84,'D')
 rx(22,40.9,y,'① LiOH/H2O','② 稀 H^+')
 tag(molecule('E',43.2,y),y+5.65,'E')
 rx(80.25,104.3,y,'H2','手性 Ru 催化剂')
 tag(molecule('F',106.8,y),y+5.65,'F')
def third():
 y=46.45
 rx(3.15,33.45,y,'① SOCl2/C2H5OH，Δ','② 弱碱')
 tag(molecule('G',36.15,y),y+5.65,'G')
 rx(77.45,99.25,y,'','')
 tag(88.35,y-2.33,'M')
 center=molecule('X',102.45,y)
 tag(center-8.1,y+5.65,'X')
 p.text(center+1.55,y+5.65,'（沙库巴曲）',7.9)
if __name__=='__main__':
 first();second();third()
 print('Ink bounds',p.bbox())
 c=canvas.Canvas(str(out/'沙库巴曲合成路线.pdf'),pagesize=(W*mm,H*mm),pageCompression=1)
 c.setTitle('镇海卷第20题 · 沙库巴曲合成路线')
 p.paint(c,0,0,center=False);c.showPage();c.save()
