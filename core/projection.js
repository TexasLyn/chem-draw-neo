function render(item,o={}){
 const opts={...item.defaults,...o},p=new Pen(opts),[w,h]=item.draw(p,opts);
 return p.finish(o.viewportWidth??w,h,o.figureName??item.name).replace(/-?\d+\.\d{6,}/g,x=>String(+Number(x).toFixed(5)))
}
// Projection from three basis vectors. Specify site roles and links, not just a distance threshold.
const grid=[],corners=[];
for(const x of [0,.5,1])for(const y of [0,.5,1])for(const z of [0,.5,1]){
 const a=[x,y,z];grid.push(a);if(!a.includes(.5))corners.push(a)
}
function crystal(mode,spec){
 return (p,o)=>{
  const {sites,basis,types,edges}=spec;
  const a=o.az*rad,e=o.el*rad,ca=Math.cos(a),sa=Math.sin(a),ce=Math.cos(e),se=Math.sin(e);
  const project=v=>{
   const [x,y,z]=[0,1,2].map(i=>basis.reduce((s,b,j)=>s+b[i]*(v[j]-.5),0));
   const f=sa*x-ca*y;return [ca*x+sa*y,se*f-ce*z,ce*f+se*z]
  };
  const isTall=mode===7,mid=isTall?(o.inset===false?255:304):289,ht=isTall?610:550;
  const scale=o.scale/100;
  const span=sites.map(({p:v,k})=>[...project(v),types[k][1]*scale]);
  for(const v of corners)span.push([...project(v),0]);
  const zoom=Math.min((mid-(isTall&&o.inset!==false?175:22))/Math.max(...span.map(v=>Math.abs(v[0])+v[3])),(ht/2-20)/Math.max(...span.map(v=>Math.abs(v[1])+v[3])));
  const xy=v=>{const [x,y,z]=project(v);return [mid+zoom*x,ht/2+zoom*y,z]};
  const dots=sites.map(({p:v,k})=>({v,k,q:xy(v),r:types[k][1]*scale*zoom})),sorted=[...dots].sort((u,v)=>u.q[2]-v.q[2]);
  if(o.frame!==false){
   // In a skew lattice, use face normals to decide visibility.
   const det=([x,y,z],[u,v,w],[i,j,k])=>x*(v*k-w*j)-y*(u*k-w*i)+z*(u*j-v*i);
   const eye=[ce*sa,-ce*ca,se],volume=det(...basis);
   const toward=basis.map((_,i)=>det(...basis.map((b,j)=>i===j?eye:b))/volume);
   for(const [i,v] of corners.entries())for(const w of corners.slice(0,i)){
    if(v.filter((x,j)=>x!==w[j]).length!==1)continue;
    const u=xy(v),b=xy(w),hidden=v.every((x,k)=>x!==w[k]||(2*x-1)*toward[k]<-1e-10);
    p.line(u.slice(0,2),b.slice(0,2),isTall?2.35:2.8,p.stroke,hidden&&o.hidden?'8 6':'')
   }
  }
  if(o.links!==false)for(const [i,j,style] of edges){
   const u=dots[i].q.slice(0,2),v=dots[j].q.slice(0,2);
   if(NEO_STYLE.split&&style==='line'){
    const mid=u.map((x,k)=>(x+v[k])/2);
    const color=k=>{const t=types[dots[k].k];return inks[o.gray?t[3]:t[2]][2]};
    p.line(u,v,NEO_STYLE.outerWidth,p.ink);p.line(u,mid,NEO_STYLE.innerWidth,color(i));p.line(mid,v,NEO_STYLE.innerWidth,color(j));
    continue
   }
p.line(u,v,style==='dash'?2.4:NEO_STYLE.bondWidth,style==='dash'?(o.gray?'#383838':'#536977'):p.ink,style==='dash'?'6 7':'')
  }
  for(const u of sorted){
   const [s,r,c,bw]=types[u.k];p.ball(u.q,u.r,c,bw,'data-site="'+u.v.join()+'" data-species="'+s+'"')
  }
  if(!isTall){
   p.legend(621,ht/2-(types.length-1)*33,types.map(([s,r,c,bw])=>[s,Math.min(24,r*NEO_STYLE.legendScale),c,bw]),66,mode===0?31:36);
   return [o.legend===false?578:mode===0?860:741,ht]
  }
  // Basal projection and matching axes. Opposite triplets share projected sites.
  if(o.inset!==false){
   const origin=[87,393];
   for(const [j,txt] of ['a','b','c'].entries()){
    const base=[.5,.5,.5];base[j]+=j===2?.28:1;
    const [u,v]=project(base);
    if(Math.hypot(u,v)<.19)continue;
    p.arrow(origin,[origin[0]+u*56,origin[1]+v*56],3);
    p.text([origin[0]+u*74,origin[1]+v*74+6],txt,28,'middle',true)
   }
   p.disk(origin,6,'white',p.ink,2);
   const f=(x,y)=>[600+135*x-67.5*y,181-116.913*y];
   for(const [i,j] of [[0,1],[1,3],[3,2],[2,0]])p.line(f(i>>1,i%2),f(j>>1,j%2),2.8);
   for(const [x,y] of [[0,0],[0,1],[1,0],[1,1],[1/3,2/3],[2/3,1/3]]){
    const q=f(x,y);p.ball(q,20,'orange','light');if(x===2/3)p.ball(q,13,'blue','dark')
   }
   p.arrow([596,329],[721,329]);p.arrow([596,329],[533.5,220.75]);
   p.disk([596,329],6,'white',p.ink,2);p.disk([596,329],2,p.ink);
   p.path('M637 329 A41 41 0 0 0 575.5 293.5',1.65);
   p.text([635,274],'120°',26);p.text([738,338],'a',28,'middle',true);p.text([517,219],'b',28,'middle',true)
  }
  p.legend(590,406,types.map(([s,r,c,bw])=>[s,r*137,c,bw]),61,33);
  return [o.inset===false&&o.legend===false?510:775,ht]
 }
}
// Structural checks on user-provided schematics. No bonds inferred, no claim of chemical validity.
function custom(spec){
 const fail=t=>{throw new Error(t)},vector=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=100);
 if(!spec||!Array.isArray(spec.basis)||spec.basis.length!==3||!spec.basis.every(vector))fail('basis 需要三个三维基矢');
 const [[a,b,c],[d,e,f],[g,h,i]]=spec.basis;
 if(Math.abs(a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g))<1e-8)fail('三条基矢不能共面');
 if(!Array.isArray(spec.types)||!spec.types.length||spec.types.length>7)fail('需要 1 至 7 类粒子');
 for(const v of spec.types){
  if(!Array.isArray(v)||v.length!==4||typeof v[0]!=='string'||!/^[A-Za-z0-9₀-₉⁺⁻()+·−-]{1,7}$/.test(v[0])||!Number.isFinite(v[1])||v[1]<=0||v[1]>1||!Object.hasOwn(inks,v[2])||!['dark','light','mid','paper'].includes(v[3])||typeof v[2]!=='string')fail('请核对图例、半径、颜色名称和灰阶');
 }
 if(!Array.isArray(spec.sites)||!spec.sites.length||spec.sites.length>500||!spec.sites.every(u=>u&&vector(u.p)&&Number.isInteger(u.k)&&u.k>=0&&u.k<spec.types.length))fail('请检查 sites 中的坐标和粒子类别序号');
 if(!Array.isArray(spec.edges)||spec.edges.length>2000||!spec.edges.every(link=>Array.isArray(link)&&link.length===3&&link[0]!==link[1]&&link.slice(0,2).every(n=>Number.isInteger(n)&&n>=0&&n<spec.sites.length)&&['dash','line'].includes(link[2])))fail('edges 应按两个位点序号和线型填写');
 return {id:'CUSTOM',kind:'晶胞',name:'自定义晶胞',spec,desc:'从本地坐标生成。只画指定的连接，未核验化学结构。',defaults:{az:23,el:16,scale:100,hidden:true},draw:crystal(0,spec)}
}
