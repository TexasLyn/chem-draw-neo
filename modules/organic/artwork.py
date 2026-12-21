from organic_pen import *

def structures(Mol):
 M={};names={}
 for key,row in json.load(open('structures.json')).items():
  m=Mol();m.lines=row['lines'];m.labels=row['labels'];names[key]=row['name']
  M[key]=m.draw()
 m=Mol();m.hex();m.chain((0,-1),(0,-2));m.atom(0,-2,'OH','start');M['phenol']=m.draw();names['phenol']='苯酚'
 m=Mol();m.chain((-1.22,0),(0,0),(1.22,0));m.atom(0,0,'C');m.atom(-1.22,0,'H3C','end');m.atom(1.22,0,'H');m.carbonyl(0,0,-90);M['ethanal']=m.draw();names['ethanal']='乙醛显式结构'
 m=Mol();m.hex(angle=0);m.chain((1,0),(2,0),(2.5,.866),(3.5,.866),(4,0));m.chain((2.5,.866),(2,1.732));m.carbonyl(3.5,.866,60);m.atom(4,0,'NH','start');m.chain((4,0),(5.56,0));M['amide']=m.draw();names['amide']='芳香侧链酰胺'
 return M,names

# Use the same chemical coordinates with independent lettering and bond styles.
M,names=structures(tools(theme['structure'])[1])
Art,Mol=tools(theme['route'])
parts,_=structures(Mol)
R={}
def add(key,name,p):R[key]=p;names[key]=name
p=Art()
for x,label in [(7,''),(49,'NO2'),(91,'NH2')]:
 m=Mol();m.hex()
 if label:m.chain((0,-1),(0,-2));m.atom(0,-2,label,'start')
 p.paste(m.draw(),x,0,center=False)
p.arrow(16,0,40,0,'浓 HNO3','浓 H2SO4');p.arrow(58,0,82,0,'H2','Ni');p.ids(9.4,[(7,'A'),(49,'B'),(91,'C')])
add('synthesis','苯的硝化与还原',p)
p=Art()
for x,key in [(9,'ac0'),(48,'ac1'),(87,'ac2')]:p.paste(parts[key],x,0,center=False)
p.arrow(21,1,38,1,'SOCl2');p.arrow(59,1,76,1,'NH3')
add('acyl','羧酸、酰氯与酰胺',p)
p=Art()
for i,(x,tag) in enumerate([(0,'X'),(56,'Y'),(122,'Z')]):
 m=Mol();m.hex(phase=1)
 for a in [-1,1]:
  m.chain((-.866,.5*a),(-1.732,a));m.atom(-1.732,a,'H3CO','end')
 if i<2:
  m.chain((.866,.5),(1.732,1));m.atom(1.732,1,'OH','start')
  m.chain((.866,-.5),(1.732,-1))
  if i==0:m.atom(1.732,-1,'CHO','start')
  else:
   m.chain((1.732,-1),(2.598,-.5),(3.464,-1));m.chain((1.762,-.834),(2.568,-.368));m.atom(3.464,-1,'COOC2H5','start')
 else:
  m.chain((.866,-.5),(1.732,-1),(2.598,-.5),(2.598,.5),(1.732,1),(.866,.5))
  m.chain((1.732,-.85),(2.466,-.427));m.atom(1.732,1,'O');m.carbonyl(2.598,.5,30)
 p.paste(m.draw(),x,0,.92,False);p.rect(x-2.8,9,5.6,5.6);p.text(x,11.8,tag,10.6)
p.arrow(16,0,36,0,'CH2(COOC2H5)2','NaH',8.5);p.arrow(88,0,102,0,'SOCl2','CH3OH',8.7)
add('xyz','芳香醛转化与成环',p)

def flesinoxan(fold):
 p=Art()
 for x,t in [(7,'C6H6O2'),(41,'C13H12O2'),(73.5,'C13H11NO4')]:p.text(x,0,t,10.15)
 p.arrow(15,0,31,0,'PhCH2Cl','K2CO3',9.15)
 p.arrow(51,0,62,0,'HNO3')
 p.arrow(85,0,104,0,'','K2CO3')
 p.paste(parts['epoxy'],94.5,-4.45,.84)
 p.paste(parts['D'],118,0,.92)
 p.ids(13,[(7,'A'),(41,'B'),(73.5,'C'),(118,'D')])
 if fold:
  # 两处竖向转折，第二行从右向左。
  p.arrow(118,17,118,28);p.text(121,22,'H^+/H2O',9.4,'left')
  p.paste(parts['E'],118,39,.92);p.paste(parts['F'],68,39,.92);p.paste(parts['G'],12.9,39,.92)
  p.arrow(101.8,39,87.8,39,'','Et3N');p.paste(parts['phcl'],94.8,31.8,.84)
  p.arrow(48.5,39,32.3,39,'N2H4·H2O','',8.9)
  p.ids(54,[(118,'E'),(68,'F'),(12.9,'G')])
  p.arrow(12.9,58,12.9,72);p.text(15.7,61.5,'X (C4H9Br2N)',9.55,'left')
  p.text(12.9,77,'C20H22O4N2',10.2);p.ids(84,[(12.9,'H')])
  p.arrow(27,77,76,77);p.text(32,68,'Y',10.6,f='B');p.paste(parts['Y'],55,67.3,.87)
  p.dots(81,77);p.arrow(86,77,96,77);p.paste(parts['product'],115.5,78,.92);p.text(115.5,101.2,'氟辛克生',10.2)
 else:
  p.arrow(133,0,154,0,'H^+/H2O')
  p.paste(parts['E'],14.1,31,.9);p.paste(parts['F'],64,31,.9);p.paste(parts['G'],115,31,.9)
  p.paste(parts['phcl'],37.4,23.7,.87);p.arrow(30,31,45,31,'','Et3N')
  p.arrow(83.4,31,95.4,31,'N2H4·H2O','',9.05);p.arrow(134,31,154,31,'X (C4H9Br2N)','',9.05)
  p.ids(46,[(14.1,'E'),(64,'F'),(115,'G')])
  p.text(10.4,71.5,'C20H22O4N2');p.ids(85,[(10.4,'H')])
  p.arrow(23,71.5,71,71.5);p.text(27,61,'Y',10.6,f='B');p.paste(parts['Y'],49,61,.92)
  p.dots(76,71.5);p.arrow(81,71.5,106,71.5);p.paste(parts['product'],125.2,71.5,.92);p.text(125.2,94.5,'氟辛克生',10.2)
 return p
add('route','氟辛克生 · 三行顺排',flesinoxan(False))
add('fold','氟辛克生 · 蛇形折返',flesinoxan(True))

def sulfo(stage):
 m=Mol();m.hex()
 if stage=='start':
  m.chain((0,-1),(0,-2));m.atom(0,-2,'CH3','start');m.chain((.866,-.5),(1.732,-1));m.atom(1.732,-1,'NO2','start')
  return m.draw()
 m.chain((-.866,-.5),(-1.732,-1));m.atom(-1.732,-1,'Cl','end')
 if stage!='C':
  m.chain((-.866,.5),(-1.732,1));m.atom(-1.732,1,'H2NO2S','end')
 if stage!='final':
  for a,t in [(-1,'NHCOCH3'),(1,'CH3')]:m.chain((.866,.5*a),(1.732,a));m.atom(1.732,a,t,'start')
 else:
  m.chain((.866,-.5),(1.732,-1),(2.598,-.5),(2.598,.5),(1.732,1),(.866,.5))
  m.atom(1.732,-1,'N');m.atom(1.732,-1.61,'H');m.atom(2.598,.5,'N');m.carbonyl(1.732,1,90)
  m.chain((2.598,-.5),(3.464,-1));m.atom(3.464,-1,'CH3','start')
  m.chain((2.598,.5),(3.464,1));m.hex(4.33,1.5,phase=1);m.chain((3.464,2),(2.81,2.92));m.atom(2.81,2.92,'CH3','start')
 return m.draw()
p=Art()
p.paste(sulfo('start'),5,19,.97,False)
def frame(x,y,w,label,formula=''):
 p.rect(x-w/2,y-5.35,w,10.7);p.text(x,y-2.35 if formula else y,label,10.4,f='B')
 if formula:p.text(x,y+2.02,formula,9.8)
frame(45,2,23,'A','C7H6ClNO2');frame(45,37,23,'B','C7H9N')
p.path((17,19),(21,19));p.line(21,2,21,37);p.arrow(21,2,33.5,2,'','I');p.arrow(21,37,33.5,37,'Fe/HCl')

for j in range(10):p.line(59+j*1.2,2,59+j*1.2+.54,2)
p.head(59,2,73,2);p.paste(sulfo('C'),82,2,.96,False);p.ids(13,[(82,'C')])
p.arrow(108,2,127,2,'①ClSO3H','②NH3');p.paste(sulfo('s'),149,2,.96,False)
p.arrow(149,12,149,31.65);p.text(152,21.5,'KMnO4/H^+',9.6,'left')
frame(149,37,22,'D');frame(101,37,27,'E','C7H7ClN2O4S');p.arrow(136,37,116.3,37,'H2O')
p.path((45,42.35),(45,47.3),(101,47.3),(101,42.35));p.arrow(73,47.3,73,55.65)
frame(73,61,29,'F','C14H14ClN3O3S');p.arrow(90,61,110,61,'CH3CHO','II')
p.paste(sulfo('final'),132,59,.95,False);p.text(136,79.6,'美托拉宗',10.1)
add('merge','美托拉宗 · 双支路汇合',p)

p=Art()
def txt(x,y,t,anch='mid'):p.text(x,y,t,10.2,anch)
def bondline(x,u,y,order=1):
 for i in range(order):p.line(x,y+(i-(order-1)*.5)*.7,u,y+(i-(order-1)*.5)*.7)
def branch(x,y,t,down=False,n=1,anchor='mid'):
 sign=1 if down else -1
 for i in range(n):
  xx=x+(i-(n-1)*.5)*.7;p.line(xx,y+1.57*sign,xx,y+4.2*sign)
 txt(x,y+5.91*sign,t,anchor)
txt(0,0,'①');txt(6,0,'R');bondline(7.55,10.5,0);txt(12,0,'CHO','start');txt(22,0,'+');txt(32,0,'Ph3P','end');bondline(33.3,36.4,0,2);txt(38,0,'C');branch(38,0,'R′',anchor='start')
bondline(39.6,42.45,0);txt(44,0,'R″','start');p.arrow(51,0,64,0)
txt(69,0,'R');bondline(70.48,73.7,0);txt(75.2,0,'CH','start');bondline(79.4,82.4,0,2);txt(84,0,'C');branch(84,0,'R′',anchor='start');bondline(85.5,88.4,0);txt(90,0,'R″','start')
txt(98,0,'+');txt(108,0,'Ph3P','end');bondline(109.4,112.4,0,2);txt(114,0,'O')
txt(0,25,'②')
for x in [12,76,132]:
 txt(x-6,25,'R');bondline(x-4.5,x-1.55,25);txt(x,25,'C');bondline(x+1.55,x+4.5,25)
 branch(x,25,'O^−' if x==76 else 'O',n=1 if x==76 else 2,anchor='start')
 txt(x+6,25,{12:'OC2H5',76:'NH2R′',132:'NHR′'}[x],'start')
txt(33,25,'+');txt(40,25,'R′');bondline(42.4,45.6,25);txt(47.2,25,'NH2','start')
for xx in [46.65,47.75]:p.dot(xx,22.96)
p.arrow(56,25,66,25);branch(76,25,'OC2H5',True,anchor='start');txt(82,21.8,'+')
p.arrow(98,25,119,25,'−C2H5OH')
add('known','已知反应 · 烯化与酯的氨解',p)

Art,Mol=tools(theme['mechanism'])
# 催化循环保留模板的五步及电荷符号。
p=Art()
p.text(0,-31,'[Cu]');p.arc((6,-32),(14,-32),(25,-25),(30,-19));p.text(9,-22,'I')
p.text(14,-37,'R^1≡H');p.arc((14,-34),(12,-27),(15,-21),(19.5,-20));p.text(23,-19.7,'H^+')
p.text(32,-15,'R^1≡[Cu]');p.arc((33,-11),(36,-5),(36,4),(33,12));p.arc((31,12),(33.5,3),(33.5,-4),(31,-11))
p.arc((35.23,0),(36.4,-.2),(37,-4.2),(40,-4.2),False);p.text(41,-4.2,'N3—R^2',anchor='left');p.text(28,0,'II')
m=Mol()
m.atom(-1.12,0,'N');m.atom(0,0,'N');m.atom(1.12,0,'N')
for d in [-.137,0,.137]:m.chain((-1.12,d),(0,d))
m.chain((0,0),(1.12,0),(2.03,-.54));m.atom(2.03,-.54,'R^2','start');m.chain((1.12,0),(2.32,1.07));m.atom(2.32,1.07,'[Cu]')
p.paste(m.draw(),24,20,1,False);p.text(24,16.4,'⊕',8.8)
p.text(19.8,25.5,'R^1')
for d in [-.7,0,.7]:p.line(23+(1.0 if d else 0),25.5+d,32.15-(1 if d else 0),25.5+d)
p.text(27.7,29,'δ^−')
p.arc((13,29),(6,33),(-6,33),(-13,29));p.text(0,28,'III')
m=Mol()
m.chain((-.866,-.5),(0,-1),(1.06,-.5),(1.06,.59))
m.chain((.325,.962),(0,1.19),(-.866,.69),(-.866,-.5))
m.chain((-.785,-.375),(.06,-.862));m.chain((-.73,.61),(0,1.032))
for x,y in [(-.866,-.5),(0,-1),(1.06,-.5)]:m.atom(x,y,'N')
m.chain((1.06,-.5),(1.94,-1.01));m.atom(1.94,-1.01,'R^2','start');m.atom(1.06,.59,'[Cu]')
m.chain((-.866,.69),(-1.74,1.2));m.atom(-1.74,1.2,'R^1')
p.paste(m.draw(),-24,24,1,False);p.dot(-24,31.2,.26)
p.arc((-30,16),(-33,11),(-35,5),(-34,0));p.text(-28,7,'IV')
for x,y,t in [(-35,-11,'[Cu]'),(-26,-44,'H')]:
 m=Mol();m.lines=json.load(open('structures.json'))['ring']['lines'][:5]+[[-.39,.568,.39,.568],[-.756,-.155,.09,-.77]]
 m.labels=json.load(open('structures.json'))['ring']['labels'][:3]
 m.chain((-.523,.72),(-1.38,1.36));m.atom(-1.38,1.36,'R^1')
 m.chain((.846,-.275),(1.73,-.76));m.atom(1.73,-.76,'R^2','start')
 m.chain((.523,.72),(1.38,1.84));m.atom(1.38,1.84,t)
 p.paste(m.draw(),x,y,1,False)
p.arc((-28,-18),(-25,-25),(-14,-29),(-6,-30));p.text(-16,-21,'V')
p.arc((-30,-25),(-25,-24),(-19,-24),(-16,-30.8));p.text(-33.4,-25,'H^+')
add('mechanism','铜催化环加成 · 五步循环',p)
