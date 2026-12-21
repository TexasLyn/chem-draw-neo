"""Pair the fractional sites with manually read projections, retaining independent camera and paper data."""
from pathlib import Path
import os,json
import numpy as np
from scipy.optimize import least_squares,linear_sum_assignment
from scipy.spatial.transform import Rotation
from itertools import product,permutations
os.chdir(Path(__file__).parent)
def align(x,y):
    a,b=x.mean(0),y.mean(0)
    x,y=x-a,y-b
    mat=np.linalg.lstsq(x,y,rcond=None)[0]
    u,sv,v=np.linalg.svd(mat,full_matrices=False)
    r,t=(u@v).T
    def matrix(w):return Rotation.from_rotvec(w[:3]).as_matrix()[:,:2]
    start=np.r_[Rotation.from_matrix(np.column_stack([r,t,np.cross(r,t)])).as_rotvec(),sv.mean()]
    sol=least_squares(lambda w:(x@matrix(w)*w[3]-y).ravel(),start).x
    r,t=matrix(sol).T
    return np.column_stack([r,t,np.cross(r,t)]),sol[3],y-x@matrix(sol)*sol[3]
def match(q,r):
    d=np.linalg.norm(q[:,None,:]-np.array(r)[None,:,:],axis=-1)
    i,j=linear_sum_assignment(d)
    return np.sqrt(np.mean(d[i,j]**2)),np.array(r)[j]
def maps(no):
    m=json.load(open('XT0%d-sites.json'%no))
    x=np.array([q['p'] for q in m['sites']]);k=np.array([q['k'] for q in m['sites']])
    return m,x,k,x@np.array(m['basis'])
def layout(no,x,k,m,P,center):
    q=(x-.5)@P+center
    if no==10:
        q[0:16]=[[81,166],[124,146],[134,108],[177,87],[194,168],[237,148],[141,226],[183,206],[190,59],[201,254],[67,194],[255,199],[116,58],[127,253],[63,117],[251,120]]
        q[16:28]=[[65,95],[108,74],[202,97],[245,76],[209,239],[252,219],[73,237],[116,216],[186,184],[135,183],[132,130],[183,130]]
        q[28:36]=[[55,160],[242,164],[143,64],[153,259],[76,150],[264,155],[165,53],[175,250]]
        q[36:]=[[38.5,68],[81,47],[49,262],[92,242],[226,70],[269,49],[237,266],[280,247],[159.5,157.5]]
    if no==11:
        for elem,refs in [
        (0,[[46,71],[200,79],[106,35],[261,43],[153,57],[80,239],[234,247],[187,225],[127,261],[54,443],[209,451],[114,407],[269,415],[162,429]]),
        (1,[[77,105],[124,127],[184,91],[231,113],[110,169],[156,191],[264,177],[49,205],[203,213],[113,272],[267,280],[159,294],[51,309],[206,317],[84,373],[130,394],[191,359],[238,381]]),
        (2,[[127,45],[104,63],[201,51],[178,70],[108,91],[262,99],[47,127],[201,135],[155,113],[79,182],[126,204],[186,169],[233,190],[101,249],[140,231],[175,254],[213,237],[81,295],[128,317],[189,281],[235,303],[114,350],[268,359],[54,387],[208,395],[160,372],[136,417],[113,435],[211,423],[187,441]])]:
            err,q[k==elem]=match(q[k==elem],refs);print('11 fit',elem,err)
    if no==12:
        for elem,refs in [
        (0,[[59,68],[266,80],[148,31],[355,41],[207,56],[104,170],[163,196],[252,157],[311,182],[61,310],[268,322],[150,272],[357,284],[209,297]]),
        (2,[[134,122],[178,103],[238,128],[282,108],[135,243],[179,224],[238,249],[282,230]])]:
            err,q[k==elem]=match(q[k==elem],refs);print('12 fit',elem,err)
        for i,j,_ in m['edges']:
            a,b=(i,j) if k[i]==0 else (j,i)
            q[b]=q[a]+(x[b]-x[a])@P
    if no==13:
        q[k==0]=np.round(q[k==0],2)
        _,q[k==2]=match(q[k==2],[[121,83.5],[97,114],[130,180],[185.5,62.5],[219,128],[195,158.5]])
        for j in np.where(k==0)[0]:
            ix=[i if j==v else v for i,v,_ in m['edges'] if i==j or v==j]
            u,v,w=([17.55,27.9],[25.2,-17],[4.9,-11.5]) if j!=8 else ([24,12],[-14,30],[14,9])
            diff=np.array([u,v,w]);fit,arms=match(q[ix]-q[j],np.vstack([diff,-diff]))
            q[ix]=q[j]+arms
    if no==14:
        _,q[k==0]=match(q[k==0],[[97,25],[82.5,54],[313,25],[299,54],[98,168],[85,197],[315,167],[301,195],[199,111]])
        _,q[k==1]=match(q[k==1],[[158,34],[238,45.5],[159,176.5],[239.5,187.5],[129,119.5],[268.5,102]])
    if no==16:
        _,q[k==0]=match(q[k==0],[[109.5,101],[280,96],[162,76.5],[332.5,71.5],[221.5,86.5],[78,230],[248.5,225.5],[130.5,205.5],[301,201],[189.5,214.5]])
        for j in np.where(k==0)[0]:
            for t in [1,2]:
                ix=[i if j==v else v for i,v,_ in m['edges'] if (i==j or v==j) and max(k[i],k[v])==t]
                mid=j>=8
                diffs=([[40.5,0],[-9.4,38] if mid else [12,29.5]] if t==1 else [[19.6,34.3] if mid else [-12.1,47.8]])
                _,arms=match(q[ix]-q[j],np.vstack([diffs,-np.array(diffs)]));q[ix]=q[j]+arms
    return q
projections=[
([[187.5,2.7],[10.5,194],[42,-20.5]],[159.4,157.2]),
([[8,372],[154.5,8],[-60.5,35.5]],[157.5,243]),
([[207.5,11.2],[88.5,-38],[2,242.5]],[207.9,176.5]),
([[-108.7,-1.9],[13.8,138.4],[82.5,-21.9]],[158.6,121.4]),
([[-14,29],[215,-1],[1.5,142.5]],[198.9,110.6]),
([[-11.7,5.6],[106,-1.5],[0,-184.5]],[348.9,132.1]),
([[-32,129],[52,-24],[170,-4.8]],[205,150.5])]
def export():
 for no,(P,center) in enumerate(projections,10):
    m,x,k,C=maps(no)
    q=layout(no,x,k,m,np.array(P),center)
    # Visibility of the 12 boundary lines is independent from the coordination graph.
    corners=[i for i,p in enumerate(x) if all(v in (0,1) for v in p)]
    assert len(corners)==8
    frame=[[a,b] for a in corners for b in corners if a<b and np.count_nonzero(x[a]-x[b])==1]
    mask=(k==0)
    if no==15:mask=(k==0)
    R,s,res=align(C[mask],q[mask])
    xyz=(C-C[mask].mean(0))@R
    pred=xyz[:,:2]*s+q[mask].mean(0)
    rms={str(i):round(float(np.sqrt(np.mean(np.sum((pred[k==i]-q[k==i])**2,axis=1)))),2) for i in set(k)}
    print(no,'rms',rms)
    if no==10:
        for j,l,_ in m['edges']:
            if np.linalg.norm(q[j]-q[l])>60: print('CHECK',j,l,q[j],q[l])
    if no==11:
        for j,l,_ in m['edges']:
            if np.linalg.norm(q[j]-q[l])>62: print('CHECK',j,l,q[j],q[l])
    result=dict(k=k.tolist(),xyz=xyz.round(7).tolist(),paper=q.round(3).tolist(),links=[v[:2] for v in m['edges']],frame=frame,rms=rms)
    if no==11:
        # The original drawing and the short contact model use different middle-plane assignments.
        result['paperLinks']=[[i,{55:59,59:55,52:56,56:52}.get(j,j)] for i,j in result['links']]
    if no==15:
        sideP=np.array([[55.5,101],[-107.5,-.4],[-23.4,21.5]])
        sideR,_,_=align(C[mask],((x-.5)@sideP)[mask])
        result['alt']=((C-C[mask].mean(0))@sideR).round(7).tolist()
        result['side']=((x-.5)@np.array([[55.5,101],[-107.5,-.4],[-23.4,21.5]])+[153.5,168.2]).round(3).tolist()
    Path('XT0%d.json'%no).write_text(json.dumps(result,ensure_ascii=False,indent=1))
if __name__=='__main__': export()
