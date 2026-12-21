from pathlib import Path
import numpy as np,json
m=json.load(open('model/cell.json'))
x=np.array([s['p'] for s in m['sites']])-.5
M=np.array(m['basis'])
# Manually read metal centers from the reference, indexed by fractional positions.
uv=[(94,85),(253,89),(196,37),(355,41),(114,334),(273,338),(216,285),(375,289)]
Q=np.array(uv+[(234,184),(155,184),(314,189),(173,87),(275,39),(194,336),(295,287)])
X=np.array([[i//4,(i//2)%2,i%2] for i in range(8)]+[[.5,.5,.5],[.5,.5,0],[.5,.5,1],[0,0,.5],[0,1,.5],[1,0,.5],[1,1,.5]])
P=(X-.5)@M
u,l,v=np.linalg.svd(P.T@(Q-Q.mean(axis=0)),full_matrices=False)
R=u@v
scale=l.sum()/(P**2).sum()
center=Q.mean(axis=0)
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
def mat(v):
    return Rotation.from_rotvec(v[:3]).as_matrix()[:,:2]
v=least_squares(lambda v:(P@mat(v)*v[3]+center-Q).reshape(-1),np.r_[Rotation.from_matrix(np.column_stack([R,np.cross(*R.T)])).as_rotvec(),scale]).x
R=mat(v)
scale=v[3]
UV=(x@M@R)*scale+center
print('RMS',np.sqrt(np.mean(np.sum((P@R*scale+center-Q)**2,axis=1))))
print('Projected ligand positions',sorted([tuple(map(int,np.round(uv))) for s,uv in zip(m['sites'],UV) if s['k']==2]))
r,t=R.T
B=M@np.array([r,np.cross(r,t),-t]).T
print(B)
Path('camera.json').write_text(json.dumps(dict(basis=B.tolist(),scale=scale,center=center.tolist()),indent=2))
from scipy.optimize import linear_sum_assignment
for k, observed in [(1,[(157,129),(133,181),(176,190),(154,241),(315,134),(291,185),(336,195),(313,245),(184,137),(255,64),(213,312),(285,238)]),
                    (2,[(110,271),(121,87),(191,283),(193,101),(210,214),(225,129),(246,246),(259,161),(273,273),(280,91),(350,286),(354,105)])]:
    points=UV[[s['k']==k for s in m['sites']]]
    delta=points[:,None,:]-np.array(observed)[None,:,:]
    dist=np.linalg.norm(delta,axis=-1)
    ii,jj=linear_sum_assignment(dist)
    print(k, 'rms',np.sqrt(np.mean(dist[ii,jj]**2)),'max',dist[ii,jj].max(),points.round().astype(int).tolist())
