"""Create the seven reviewed structures. Input records use angstroms except the generic MBr2 model."""
from pathlib import Path
from itertools import product,permutations
from fractions import Fraction
from collections import Counter
from math import sqrt,cos,sin,radians
import os,json
import numpy as np
from scipy.optimize import least_squares,linear_sum_assignment
from scipy.spatial.transform import Rotation
from expand_cell import expand,coordinate
os.chdir(Path(__file__).parent)
def write(k,v):Path(k+'.json').write_text(json.dumps(v,ensure_ascii=False,indent=1)+'\n')
def dat(ident,M,types,exp,rules,sites,ops=['x,y,z']):
    return dict(source=ident,basis=np.array(M).round(10).tolist(),types=types,asymmetric=sites,operations=ops,expected=exp,rules=rules)
def load(num):
    c=Path(str(num)+'.cif').read_text()
    ops=c.split('_symmetry_equiv_pos_as_xyz\n')[1].split('loop_')[0].strip().splitlines()
    xyz=[line.split() for line in c.split('_atom_site_label\n')[1].split('loop_')[0].strip().splitlines() if not line.startswith('_')]
    return ops,xyz
def fromcod(num,styles,exp,rules,types,M):
    ops,rows=load(num)
    return dat('COD '+str(num),M,styles,exp,rules,[[types[r[0]],r[2:5],float(r[5])] for r in rows],ops)
cu=fromcod(4031219,[['Cu',.54,'orange','dark'],['NH₃',.29,'blue','light'],['Br',.43,'teal','mid']],[6,8,8],[[0,1,1.9,2.08,4],[3,2,2.32,2.64,4]],{'Cu1':0,'Cu2':3,'Br1':2,'N1':1},np.diag([10.37,10.37,5.713]))
cu['types'].append(['Cu',.54,'orange','dark'])
cu['expected']=[2,8,8,4]
am=fromcod(1528209,[['Cu',.54,'steel','light'],['NH₄⁺',.355,'blue','mid'],['Cl',.45,'teal','dark']],[4,8,16],[[0,2,2.2,2.43,4]],{'Cl1':2,'Cl2':2,'N1':1,'Cu1':0},np.diag([15.46,7.2,7.2]))
# Essmann et al. 1996 Table 2. F-centering, nitrogen on 24e, no explicit hydrogen atoms.
fs=[]
for t in product([0,.5],repeat=3):
    if sum(t)%1:continue
    fs.append([0,t,1])
    for sign in [-1,1]:
        fs.append([2,[x+.25*sign for x in t],1])
        for j in range(3):
            fs.append([1,[x+(.2169*sign if j==i else 0) for i,x in enumerate(t)],1])
fe=dat('Eßmann et al. 1996, table 2',np.eye(3)*10.173,[['Fe',.47,'steel','light'],['NH₃',.27,'blue','mid'],['Cl',.38,'teal','dark']],[4,24,8],[[0,1,2.18,2.24,6]],fs)
# R primitive basis in hexagonal coordinates. Use rational coefficients to avoid splitting equivalent sites.
op,rows=load(9011083)
T=np.array([[2,1,1],[-1,1,1],[-1,-2,1]])/3
H=np.array([[11.827,0,0],[-11.827/2,11.827*sqrt(3)/2,0],[0,0,11.895]])
alpts=set()
for row in rows:
    if row[0] not in ['Al','Cl','O']:continue
    for f in op:
        x,y,z=[coordinate(v,list(map(Fraction,row[1:4]))) for v in f.split(',')]
        alpts.add((['Al','O','Cl'].index(row[0]),tuple(str(b%1) for b in [x+z,-x+y+z,-y+z])))
al=dat('COD 9011083, R primitive',T@H,[['Al',.485,'steel','dark'],['H₂O',.24,'blue','mid'],['Cl',.33,'teal','paper']],[2,12,6],[[0,1,1.8,2,6]],[[i,list(q),1] for i,q in sorted(alpts)])
# M is left anonymous. Use a rutile-like diagram with adjustable u and c/a.
u=.300
br=dat('diagram only',np.diag([1.,1.,.66]),[['M',.071,'steel','mid'],['Br',.108,'orange','dark']],[2,4],[],[[0,[0,0,0],1],[0,[.5,.5,.5],1]]+[[1,p,1] for p in [[u,u,0],[1-u,1-u,0],[.5-u,.5+u,.5],[.5+u,.5-u,.5]]])
op,_=load(1011180)
sulf=dat('COD 1011180, special fractions restored',[[3.43,0,0],[-1.715,3.43*sqrt(3)/2,0],[0,0,5.79]],[['Fe',.19,'steel','dark'],['S',.149,'orange','paper']],[2,2],[],[[0,[0,0,0],1],[1,['1/3','2/3','1/4'],1]],op)
# Estimate the ligand offsets from both symmetry-related projected octahedra.
beta=radians(110.47)
C=np.array([[6.825,0,0],[0,7.846,0],[9.6371*cos(beta),0,9.6371*sin(beta)]])
caProj=np.array([[-32,129],[52,-24],[170,-4.8]])
def estimate(v,w):
    A=caProj
    return np.linalg.lstsq(np.column_stack([A,A*np.array([[1],[-1],[1]])]).T,np.r_[v,w],rcond=None)[0]
offsets=[estimate([40.6,0],[40.6,0]),estimate([12,29.5],[-9.5,38]),estimate([-12.2,47.7],[19.7,34.1])]
print('estimated Ca offsets',offsets,'distances',np.linalg.norm(np.array(offsets)@C,axis=1))
ca=dat('Schematic fit to supplied projection, lattice from DOI 10.1002/zaac.19845191224',C,[['Ca',.38,'steel','mid'],['H₂O',.30,'blue','light'],['I',.49,'violet','dark']],[2,8,4],[[0,1,2,2.75,4],[0,2,2.8,3.9,2]],[[0,[0,0,0],1]]+[[k,r.round(6).tolist(),1] for k,r in zip([1,1,2],offsets)],['x,y,z','-x,y+1/2,-z+1/2','-x,-y,-z','x,-y+1/2,z+1/2'])
records=[cu,am,fe,al,br,sulf,ca]
cells=[]
for i,s in enumerate(records,10):
    d=expand(s)
    write('XT0'+str(i)+'-input',s)
    write('XT0'+str(i)+'-check',d['check'])
    name='environment' if i in [13,16] else 'cell'
    cell=d[name];cells.append(cell)
    write('XT0'+str(i)+'-sites',cell)
    print(i,d['check']['displayed'],len(cell['sites']),len(cell['edges']),d['check']['periodic'])
