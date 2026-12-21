from pathlib import Path
import numpy as np,json,math
from expand_cell import expand
from itertools import product
from scipy.optimize import least_squares,linear_sum_assignment
from scipy.spatial.transform import Rotation
import os
os.chdir(Path(__file__).parent)
def save(n,o): Path(n+'.json').write_text(json.dumps(o,ensure_ascii=False,indent=2))
def crystal(ident,types,expected,rules):
    s=Path(str(ident)+'.cif').read_text()
    def value(name):return float(next(x.split()[-1] for x in s.splitlines() if x.startswith('_cell_'+name+' ')))
    a,b,c=[value('length_'+x) for x in 'abc']
    A,B,C=[math.radians(value('angle_'+x)) for x in ['alpha','beta','gamma']]
    ca,cb,cc=map(math.cos,[A,B,C])
    h=(ca-cb*cc)/math.sin(C)
    M=np.array([[a,0,0],[b*cc,b*math.sin(C),0],[c*cb,c*h,c*math.sqrt(1-cb*cb-h*h)]])
    assert abs(np.linalg.det(M)-value('volume'))<.01
    rows=[x.split() for x in s.split('_atom_site_U_iso_or_equiv\n')[1].split('loop_')[0].splitlines() if x and not x.startswith('_')]
    ops=s.split('_symmetry_equiv_pos_as_xyz\n')[1].split('loop_')[0].strip().splitlines()
    data=dict(source='COD '+str(ident),basis=M.tolist(),types=types,expected=expected,rules=rules,operations=ops,
      asymmetric=[[[t[0] for t in types].index(x[0][:-1]),x[2:5],float(x[5])] for x in rows])
    d=expand(data)
    save(str(ident)+'-input',data)
    print(ident,d['check'])
    return M,d,{x[0]:np.array(list(map(float,x[2:5]))) for x in rows}
Mc,cr,cf=crystal(1527058,[['Cr',.33,'violet','mid'],['O',.175,'blue','dark'],['Cl',.23,'teal','paper']],[2,8,4],[[0,1,1.9,2.2,4],[0,2,2.6,2.9,2]])
Mz,zn,zf=crystal(1538503,[['Zn',.52,'steel','dark'],['S',.4,'orange','light'],['O',.318,'red','mid'],['N',.3,'blue','paper']],[1,2,8,4],[[0,2,1.8,2.45,4],[0,3,1.9,2.4,2],[1,2,1.25,1.7,4],[3,3,1.25,1.65,1]])
print(len(cr['environment']['sites']),len(cr['environment']['edges']))
def fit(X,Y):
    X,Y=np.array(X),np.array(Y)
    a,b=X.mean(0),Y.mean(0)
    X,Y=X-a,Y-b
    R=np.linalg.lstsq(X,Y,rcond=None)[0]
    u,s,v=np.linalg.svd(R,full_matrices=False)
    r,t=(u@v).T
    def mat(v):return Rotation.from_rotvec(v[:3]).as_matrix()[:,:2]
    m=least_squares(lambda w:(X@mat(w)*w[3]-Y).ravel(),np.r_[Rotation.from_matrix(np.column_stack([r,t,np.cross(r,t)])).as_rotvec(),s.mean()]).x
    return mat(m),m[3],b-a@mat(m)*m[3],R,b-a@R
def rms(x):return np.sqrt(np.mean(np.sum(np.square(x),axis=-1)))
def match(p,q):
    d=np.linalg.norm(np.array(p)[:,None,:]-np.array(q)[None,:,:],axis=2)
    i,j=linear_sum_assignment(d)
    return np.sqrt(np.mean(d[i,j]**2)),d[i,j].max()
crpts=np.array([[u,v,1-w] for v in [0,1] for w in [0,1] for u in [0,1]]+[[0,.5,.5],[1,.5,.5]])
crref=np.array([[88,159],[281,157],[195,120],[391,120],[88,387],[281,387],[195,347],[389,348],[147,257],[335,252]])
crcl=[[37,92],[142,227],[221,84],[329,222],[147,60],[260,198],[338,54],[445,186],[45,324],[141,462],[223,310],[332,456],[156,287],[253,436],[344,284],[440,419],[96,326],[186,205],[289,316],[380,188]]
cro=[[46,202],[131,118],[63,169],[117,149],[235,209],[318,111],[257,168],[306,150],[140,168],[244,79],[171,128],[227,109],[346,169],[431,75],[361,130],[416,110],[45,427],[134,344],[60,396],[120,376],[230,439],[324,341],[256,397],[310,376],[141,398],[243,309],[173,357],[226,338],[353,393],[432,296],[367,358],[420,334],[103,214],[187,297],[121,267],[174,249],[295,209],[380,297],[309,261],[364,243]]
Rc,sc,tc,Ac,bc=fit(crpts@Mc,crref)
for mat,b in [(Rc*sc,tc),(Ac,bc)]:
 print('cr',Mc@mat, rms(crpts@Mc@mat+b-crref))
 for k,ref in [(1,cro),(2,crcl)]:
    pts=np.array([u['p'] for u in cr['environment']['sites'] if u['k']==k])@Mc@mat+b
    print(k,match(pts,ref))
U=np.array([0,1.,0]);V=np.array([0,0,1.])
Z=[(399,173),(728,210)]
S=[(226,92),(241,221),(557,126),(573,257)]
N=[(409,80),(490,29),(391,266),(308,319),(735,120),(816,69),(719,303),(639,356)]
O=[(170,58),(253,30),(193,174),(300,96),(168,217),(214,274),(276,139),(298,256),(503,89),(581,73),(523,210),(630,134),(500,250),(547,311),(605,173),(629,295)]
def chain(n):
    pos=[];k=[];edges=[]
    def at(p,t):
        pos.append(p);k.append(t);return len(k)-1
    zz=[at(i*U,0) for i in range(n)]
    for i in range(n):
        for sign in [1,-1]:
            a=at(i*U+sign*(zf['N1']-V),3);b=at(i*U+sign*(zf['N2']-V),3)
            edges.extend([[zz[i],a],[a,b]])
        for sign in [1,-1]:
            base=(i-1 if sign>0 else i)*U
            s=at(base+sign*zf['S1'],1)
            for j in range(1,5):
                o=at(base+sign*zf['O'+str(j)],2)
                edges.append([s,o])
                if j in [1,2]:
                    center=i-1 if ((sign==1 and j==1) or (sign==-1 and j==2)) else i
                    if 0<=center<n:edges.append([zz[center],o])
    return np.array(pos),np.array(k),edges
x,k,e=chain(2)
def znfit():
 from itertools import permutations
 opts=[]
 for flip,h,j in product([1,-1],repeat=3):
    for v,w in permutations([zf['O1'],zf['O2']-U]):
        X=np.array([0*U,U,h*(zf['N1']-V),-h*(zf['N1']-V),flip*v,-flip*v,j*w,-j*w])
        Y=np.array(Z+[(409,80),(391,266),(501,90),(298,256),(499,250),(300,96)])
        r,s,t,A,b=fit(X@Mz,Y)
        pred=x@Mz@r*s+t
        err=[match(pred[k==idx],ref)[0] for idx,ref in enumerate([Z,S,O,N])]
        opts.append((sum(err),r,s,t,A,b,err,h))
 return min(opts,key=lambda o:o[0])
_,Rz,sz,tz,Az,bz,err,sg=znfit()
print('zn',err,sg)
for mat,t in [(Rz*sz,tz),(Az,bz)]:
 print('matrix',Mz@mat)
 for i,ref in enumerate([Z,S,O,N]):
    pred=x[k==i]@Mz@mat+t
    print(i,match(pred,ref),pred.round().astype(int).tolist())
# Match same-species reference centers once. Keep the 2-D layout separate from COD positions.
def package(name,xyz,types,edges,R,s,t,refs,extra):
    B=np.column_stack([R,np.cross(*R.T)])
    pt=xyz@R*s+t
    r=np.zeros_like(pt);dev={}
    for i,(label,ref) in enumerate(refs.items()):
        idx=np.where(types==i)[0]
        assert len(idx)==len(ref)
        d=np.linalg.norm(pt[idx,None,:]-np.array(ref)[None,:,:],axis=2)
        ii,jj=linear_sum_assignment(d)
        r[idx[ii]]=np.array(ref)[jj]
        dev[label]=round(float(np.sqrt(np.mean(d[ii,jj]**2))),2)
        assert d[ii,jj].max()<20
    print(name,'rms',dev)
    coords=xyz@B
    result=dict(pos=coords.round(7).tolist(),k=types.tolist(),edges=edges,ref=r.tolist(),rms=dev,**extra)
    save(name,result)
    return result
def cr_model(n):
    m=cr[n]
    return np.array([s['p'] for s in m['sites']]),np.array([s['k'] for s in m['sites']]),[e[:2] for e in m['edges']]
F,K,E=cr_model('environment')
fc,kc,ec=cr_model('cell')
assert np.all(F[:len(fc)]==fc)
c=package('XT009',F@Mc,K,E,Rc,sc,tc,{'Cr':crref,'O':cro,'Cl':crcl},
    dict(inner=len(fc),corners=[j for j,p in enumerate(F) if all(t in (0,1) for t in p)]))
assert len(c['corners'])==8
for i,j in E:
 assert K[i]==0 or K[j]==0
 assert np.linalg.norm(np.subtract(c['ref'][i],c['ref'][j]))<110
for n in ['cell','environment']:
 cr[n]['types'][1][0]='H₂O'
 save('XT009-'+n,cr[n])
def model(n):
    x,k,e=chain(n)
    assert len(x)==15*n and len(e)==16*n-2
    assert len(set(map(tuple,x)))==len(x)
    for a,b in e:
        val=np.linalg.norm((x[a]-x[b])@Mz)
        limits={(0,2):(2,2.4),(0,3):(2,2.2),(1,2):(1.37,1.57),(3,3):(1.5,1.6)}
        lo,hi=limits[tuple(sorted([k[a],k[b]]))]
        assert lo<val<hi
    for j in range(n):
        assert sum(j in edge for edge in e)==(4 if j==n-1 else 6)
    for j in range(n-1):
        oxy=lambda t:{v for u,v in e if u==t and k[v]==2}
        sulf=lambda t:{u for u,v in e if k[u]==1 and v in oxy(t)}
        assert len(sulf(j)&sulf(j+1))==2
    return x,k,e
models={}
for n in range(1,7):
    X,K,E=model(n)
    models[n]=dict(pos=(X@Mz@np.column_stack([Rz,np.cross(*Rz.T)])).round(7).tolist(),k=K.tolist(),edges=E,tag=n+14*min(1,n-1)+2)
    tag=models[n]['tag']
    assert K[tag]==3 and [min(1,n-1),tag] in E
    if n in (2,4):
        save('NT001-'+str(n),dict(basis=Mz.tolist(),types=zn['cell']['types'],sites=[dict(k=int(i),p=v.tolist()) for v,i in zip(X,K)],edges=[edge+['line'] for edge in E]))
z=package('NT001',x@Mz,k,e,Rz,sz,tz,{'Zn':Z,'S':S,'O':O,'N':N},dict(models=models,tag=models[2]['tag']))
assert z['ref'][z['tag']]==[719,303]
save('distances',dict(XT009=cr['check'],NT001=zn['check']))
