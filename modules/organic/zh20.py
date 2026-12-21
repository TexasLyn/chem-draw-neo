from organic_pen import *
Art,Mol=tools(theme['zh20'])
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
def rx(x,u,y,top='',bottom='',s=None):
 p.arrow(x,y,u,y,top,bottom,s=s,k=theme['zh20']['arrowScale'])
def tag(x,y,t):
 p.text(x,y,t,theme['zh20']['tagSize'],f='B')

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
