'use strict';
// All coordinates in the drawing plane are in SVG units. Fractional coordinates are separate.
const entries=[],register=(id,name,kind,desc,draw,options={})=>entries.push({id,name,kind,desc,draw,...options});
const rad=Math.PI/180,round=x=>+x.toFixed(3),D=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1]);
const inks={
 blue:['#def5ff','#78bbe3','#286d9f','#103b64'],teal:['#e4fff7','#6bd1bf','#178577','#084e4e'],
 orange:['#fff4cc','#ffbd57','#d37817','#8d450f'],red:['#ffede6','#ff9c84','#d45541','#8a281f'],
 violet:['#f3edff','#b1a1ed','#7254b6','#392b74'],steel:['#eff9ff','#91b0c9','#46637e','#1f304b'],
 white:['#ffffff','#f6fafc','#d2dee8','#8999ae'],pink:['#ffeff5','#e69bbd','#b84e81','#74254b'],
 dark:['#ffffff','#828282','#353535','#181818'],mid:['#ffffff','#c0c0c0','#797979','#3d3d3d'],
 light:['#ffffff','#f8f8f8','#d7d7d7','#999999'],paper:['#ffffff','#ffffff','#ffffff','#eeeeee']};
class Pen{
 constructor(o){this.o=o;this.defs={};this.s='';this.ink=o.gray?'#252525':'#203849';this.stroke=o.gray?'#404040':'#455e72'}
 add(t){this.s+=t}
 fill(k,bw='dark',soft=false){
  const key=this.o.gray?bw:k,id=(soft?'cloud':'sphere')+key;
  if(!this.defs[id]){
   const c=inks[key],pos=soft?[0,.25,.63,1]:[0,.21,.65,1];
   this.defs[id]='<radialGradient id="'+id+'" cx="36%" cy="31%" fx="33%" fy="27%" r="73%">'+c.map((v,i)=>'<stop offset="'+pos[i]+'" stop-color="'+v+'"/>').join('')+'</radialGradient>'
  }
  return 'url(#'+id+')'
 }
 path(d,w=2,col=this.stroke,fill='none',more=''){this.add('<path d="'+d+'" stroke="'+col+'" stroke-width="'+w+'" fill="'+fill+'" '+more+'/>')}
 line(a,b,w=2,col=this.stroke,dash=''){this.path('M'+a.map(round).join(' ')+' L'+b.map(round).join(' '),w,col,'none',dash?'stroke-dasharray="'+dash+'"':'')}
 rod(a,b,w=9){
  if(this.o.links===false)return;
  this.line(a,b,w+2,this.ink);this.line(a,b,w,this.o.gray?'#929292':'#95adbf');
  const k=w*.18/D(a,b);if(!Number.isFinite(k))return;
  const tr=([x,y])=>[x+(b[1]-a[1])*k,y-(b[0]-a[0])*k];
  this.line(tr(a),tr(b),.25*w,this.o.gray?'#dadada':'#dae7ef')
 }
 disk([x,y],r,fill,stroke='none',sw=0,attr=''){this.add('<circle cx="'+round(x)+'" cy="'+round(y)+'" r="'+round(r)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" '+attr+'/>')}
 ball(p,r,k,bw='dark',attr=''){this.disk(p,r,this.fill(k,bw),this.o.gray?'#292929':inks[k][3],Math.max(.95,r*.059),attr)}
 text([x,y],s,size=26,anchor='middle',italic=false,extra=''){
  this.add('<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+this.ink+'" font-family="Times New Roman, Songti SC, serif" font-size="'+size+'" font-style="'+(italic?'italic':'normal')+'" '+extra+'>'+s.replace(/[₀-₉]/g,c=>'<tspan dy="'+size*.21+'" font-size="'+size*.7+'">'+(c.charCodeAt(0)-8320)+'</tspan><tspan dy="'+(-size*.21)+'"></tspan>').replace(/<\/tspan><tspan dy="([^"]+)"><\/tspan>(.)/g,'</tspan><tspan dy="$1">$2</tspan>')+'</text>')
 }
 legend(x,y,rows,step=47,sz=26){
  if(this.o.legend===false)return;
  rows.forEach(([t,r,c,bw],i)=>{this.ball([x,y+i*step],r,c,bw);this.text([x+step*.56,y+i*step+sz*.33],t,sz,'start')})
 }
 arrow(a,b,w=2.5,col=this.ink){
  const l=D(a,b),x=(b[0]-a[0])/l,y=(b[1]-a[1])/l,q=(s,t)=>[b[0]-x*s-y*t,b[1]-y*s+x*t];
  this.line(a,q(11,0),w,col);this.path('M'+b+' L'+q(16,5)+' L'+q(13,0)+' L'+q(16,-5)+'Z',0,'none',col)
 }
 group(s,fn){this.add('<g transform="'+s+'">');fn();this.add('</g>')}
 finish(w,h,name){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+round(w*.13)+'mm" height="'+round(h*.13)+'mm" role="img" aria-label="'+name+'" stroke-linecap="round" stroke-linejoin="round"><defs>'+Object.values(this.defs).join('')+'</defs>'+this.s+'</svg>'}
}
function render(item,o={}){
 const opts={...item.defaults,...o},p=new Pen(opts),[w,h]=item.draw(p,opts);
 return p.finish(w,h,item.name).replace(/-?\d+\.\d{6,}/g,x=>String(+Number(x).toFixed(5)))
}
// The contour of a lobe is a closed cubic Bézier silhouette, not a probability-density computation.
function lobe(p,x,y,ang,len,r,c='blue',gray='dark'){
 p.group('translate('+x+' '+y+') rotate('+ang+') scale('+len/100+' '+r/60+')',()=>{
 p.path('M0 0 C 2 -25 12 -57 42 -60 C 75 -62 100 -33 100 0 C 100 33 75 62 42 60 C12 57 2 25 0 0Z',0,'none',p.fill(c,gray,true))})
}
function cloud(type){
 return (p,o)=>{
  const s=(o.fat??100)/100,g=o.angle||0,t=(o.overlap??50)/100;
  let w=400,h=360,body=()=>{},centers=[[0,0]];
  if(type==='s')body=()=>p.ball([0,0],105*s,'blue','dark');
  if(type==='p')body=()=>{for(const a of [0,180])lobe(p,0,0,a,145,83*s)};
  if(type==='d')body=()=>{
   for(let i=0;i<4;i++)p.group('rotate('+(g+i*90)+') scale(1 '+s+')',()=>{
    p.path('M0 0 C39 -21 60 -49 97 -49 C162 -49 162 49 97 49 C60 49 39 21 0 0Z',0,'none',p.fill('blue','dark',true))
   })
  };
  if(type==='dz')body=()=>{
   p.path('M-98 0 A98 37 0 1 0 98 0 A98 37 0 1 0 -98 0 M-47 0 A47 15 0 1 1 47 0 A47 15 0 1 1 -47 0',0,'none',p.fill('blue','dark'), 'fill-rule="evenodd"');
   lobe(p,0,0,-90,148,49*s);lobe(p,0,0,90,148,49*s);
   p.path('M-98 0 A98 37 0 0 0 98 0 L47 0 A47 15 0 0 1 -47 0Z',0,'none',p.fill('blue','dark'))
  };
  if(['ss','sp','pp','pi'].includes(type)){
   w=580;h=type==='pi'?320:225;
   const d=135-t*38,ax=d+38,b=40*s;
   centers=[[-d,0],[d,0]];
   body=()=>{
    if(type==='pi'){
     for(const sign of [-1,1]){
      p.group('scale(1 '+sign+')',()=>{
       const k=49*s,waist=39+53*t;
       p.path('M'+[-d,0]+' C '+[-d-k*.64,-5,-d-k,-43,-d-k,-73]+' C '+[-d-k,-105,-d-k*.65,-126,-d,-126]+' C '+[-d*.56,-126,-d*.5,-waist-23,0,-waist-23]+' C '+[d*.5,-waist-23,d*.56,-126,d,-126]+' C '+[d+k*.65,-126,d+k,-105,d+k,-73]+' C '+[d+k,-43,d+k*.64,-5,d,0]+' C '+[d*.59,0,d*.5,-waist*.42,0,-waist*.42]+' C '+[-d*.5,-waist*.42,-d*.59,0,-d,0]+'Z',0,'none',p.fill('blue','dark',true));
      })
     }
    }else if(type==='ss'){
     const z=40+43*t;
     p.path('M'+[-d-86,0]+' C '+[-d-86,-82,-d-30,-93,-d,-86]+' C '+[-d*.65,-86,-d*.4,-z,0,-z]+' C '+[d*.4,-z,d*.65,-86,d,-86]+' C '+[d+30,-93,d+86,-82,d+86,0]+' C '+[d+86,82,d+30,93,d,86]+' C '+[d*.65,86,d*.4,z,0,z]+' C '+[-d*.4,z,-d*.65,86,-d,86]+' C '+[-d-30,93,-d-86,82,-d-86,0]+'Z',0,'none',p.fill('blue','dark',true));
    }else{
     const R=(o.tail??35)*.82;
     lobe(p,d,0,0,R*1.84,R*.76);
     if(type==='pp')lobe(p,-d,0,180,R*1.84,R*.76);
     const left=type==='sp'?-d-72:-d;
     p.path('M'+[left,0]+' C '+[left+(type==='sp'?0:22),-b*1.93,d-22,-b*1.93,d,0]+' C '+[d-22,b*1.93,left+(type==='sp'?0:22),b*1.93,left,0]+'Z',0,'none',p.fill('blue','dark',true))
    }
   };
  }
  if(o.axes)p.group('translate('+w/2+' '+h/2+')',()=>{p.line([-168,0],[168,0],1.8,p.stroke,'6 5');p.line([0,-166],[0,166],1.8,p.stroke,'6 5')})
  p.group('translate('+w/2+' '+h/2+') rotate('+(type==='d'?0:g)+')',()=>{
   body();
   if(o.nuclei)for(const a of centers)p.disk(a,5.5,'#151515','#ffffff',1)
  });
  return [w,h]
 }
}
for(const [n,title,t,a] of [[1,'s 电子云轮廓','s',0],[2,'p 电子云 · 竖式','p',-90],[3,'p 电子云 · 横式','p',0],[4,'四瓣 d 轨道 · 轴间','d',45],[5,'四瓣 d 轨道 · 沿轴','d',0],[6,'d 轨道 · 双瓣与环带','dz',0],[7,'s–s 轴向重叠','ss',0],[8,'s–p 轴向重叠','sp',0],[9,'p–p 轴向重叠','pp',0],[10,'p–p 侧向重叠','pi',0]]){
 const pair=n>=7;
 register('EC'+String(n).padStart(3,'0'),title,'电子云',pair?'成键轮廓示意。黑点表示核位置，轮廓不用于读取等值面。':'轨道外形示意，颜色不编码波函数正负相位。',cloud(t),{shape:t,defaults:{angle:a,fat:100,overlap:50,tail:27,nuclei:pair,axes:n===4||n===5}})
}
// Reusable single-pair wedge and molecular models.
function lone(p,x,y,a,len=130,r=34){
 p.group('translate('+x+' '+y+') rotate('+a+')',()=>{
  p.path('M-5 0 Q'+[-r,-len*.68,-r,-len*.78]+' C'+[-r,-len*1.1,r,-len*1.1,r,-len*.78]+' Q'+[r,-len*.68,5,0]+'Z',1.1,p.stroke,p.fill('white','light',true));
  for(const s of [-1,1])p.disk([s*r*.36,-len*.78],r*.185,'#141414')
 })
}
function model(typ){return(p,o)=>{
 const center=[210,typ===0?98:163],c=typ===3?'blue':'steel';
 const w=420;
 if(typ===4){
  p.ball([216,118],83,'blue','dark');
  for(const q of [[141,166],[291,166],[216,210]])p.ball(q,51,'white','mid');
  return [430,279]
 }
 const ends=typ===0?[[61,98],[359,98]]:typ===3?[[85,209],[335,209],[210,270]]:[[96,247],[324,247]];
 if(typ===1)lone(p,...center,0,140,36);
 if(typ===2)for(const a of [-36,36])lone(p,...center,a,145,33);
 if(typ===3)lone(p,...center,0,136,33);
 for(const b of ends)p.rod(center,b,12);
 p.ball(center,typ===0?47:37,typ===0?'orange':c,'dark');
 for(const b of ends)p.ball(b,typ===0?28:30,typ===0?'red':'white','mid');
 return [w,typ===0?196:319]
}}
for(const [i,t] of ['直线形球棍','AX₂E · 一对孤电子','AX₂E₂ · 两对孤电子','AX₃E · 三角锥形','三角锥形空间填充'].entries())register('MD00'+(i+1),t,'分子模型','几何构型示意，不给参考题的选项判正误。',model(i));
register('MD006','二氧化碳电子式','分子模型','两组共用电子对分居每个 C—O 键区，外侧为孤电子对。',(p)=>{
 for(const [x,s] of [[65,'O'],[165,'C'],[265,'O']])p.text([x,97],s,61);
 for(const x of [105,125,205,225])for(const y of [63,91])p.disk([x,y],4,p.ink);
 for(const x of [65,265])for(const y of [32,122])for(const d of [-11,11])p.disk([x+d,y],4,p.ink);
 return [330,154]
});
// Projection from three basis vectors. Specify site roles and links, not just a distance threshold.
const grid=[],corners=[];
for(const x of [0,.5,1])for(const y of [0,.5,1])for(const z of [0,.5,1]){
 const a=[x,y,z];grid.push(a);if(!a.includes(.5))corners.push(a)
}
const isfcc=p=>p.filter(t=>t===.5).length%2===0;
function cellSpec(mode){
 const sites=[],edges=[],at=(p,k)=>sites.push({p,k})-1;
 let basis=[[1,0,0],[0,1,0],[0,0,1]],types,expect;
 if(mode===5){
  types=[['O',.068,'red','light'],['K',.080,'violet','dark'],['Cl',.093,'teal','mid']];
  for(const v of grid){const n=v.filter(t=>t===.5).length;if(n!==1)at(v,n===0?2:n===2?1:0)}
  expect=[1,3,1]
 }
 if(mode===6){
  types=[['A',.049,'teal','light'],['B',.059,'steel','dark']];
  for(const v of grid.filter(isfcc))at(v,1);
  for(const v of corners){
   const pt=v.map(x=>.25+.5*x),j=at(pt,0);
   sites.forEach(({p,k},i)=>{if(k===1&&p.reduce((s,x,k)=>s+(x-pt[k])**2,0)===3/16)edges.push([i,j,'dash'])})
  }
  expect=[8,4]
 }
 if(mode===7){
  // 120 degree basal axes, vertical triplets. Illustrative fractional heights only.
  basis=[[1,0,0],[-.5,Math.sqrt(3)/2,0],[0,0,3.55]];
  types=[['N',.091,'blue','dark'],['C',.091,'white','paper'],['Ca',.155,'orange','mid']];
  for(const v of corners)at(v,2);
  for(const [x,y] of [[0,0],[0,1],[1,0],[1,1],[1/3,2/3],[2/3,1/3]]){
   const z=x===1/3?1/6:x===2/3?5/6:1/2;
   if(z!==.5)at([x,y,1-z+(z<.5?-1/6:1/6)],2);
   const j=at([x,y,z],1);
   for(const s of [-1,1])edges.push([j,at([x,y,z+s*.086],0),'line'])
  }
  expect=[6,3,3]
 }
 const got=types.map(()=>0);
 for(const {p,k} of sites)got[k]+=2**(-p.filter(v=>v===0||v===1).length);
 if(got.some((v,i)=>v!==expect[i])||new Set(sites.map(u=>u.p.join())).size!==sites.length)throw Error('site check');
 return {basis,sites,types,edges,expect}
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
   p.line(u,v,style==='dash'?2.4:3.6,style==='dash'?(o.gray?'#383838':'#536977'):p.ink,style==='dash'?'6 7':'')
  }
  for(const u of sorted){
   const [s,r,c,bw]=types[u.k];p.ball(u.q,u.r,c,bw,'data-site="'+u.v.join()+'" data-species="'+s+'"')
  }
  if(!isTall){
   p.legend(621,ht/2-(types.length-1)*33,types.map(([s,r,c,bw])=>[s,Math.min(24,r*248),c,bw]),66,mode===0?31:36);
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
for(const [n,name,az,el,desc] of [
 [5,'顶点、面心与体心',17,12,'按图例区分 O、K、Cl。只标晶胞边界，不按距离补键。'],
 [6,'四面体空隙与虚线近邻',23,12,'保留匿名 A、B。虚线表示模型内的近邻连线，不指定元素。'],
 [7,'120° 底面与线形基团',113,14,'六方基矢与固定俯视图。轴长比、层高和球径为排版示意，非测量数据。']
]){
 const spec=cellSpec(n);register('XT00'+n,name,'晶胞',desc,crystal(n,spec),{spec,defaults:{az,el,scale:100,hidden:false}})
}
// Fixed projections accept point arrays with independent glyphs for ligand groups.
function frame(p,base,u,v,w,hidden=[]){
 const pts=[];
 for(let i=0;i<8;i++)pts.push([0,1].map(j=>base[j]+(i&1?u[j]:0)+(i&2?v[j]:0)+(i&4?w[j]:0)));
 if(p.o.frame!==false)for(let i=0;i<8;i++)for(const k of [1,2,4])if(!(i&k))p.line(pts[i],pts[i+k],2.25,p.stroke,hidden.includes(i+'-'+(i+k))?'6 5':'');
 return pts
}
function ligands(p,groups,styles,o){
 const k=o.scale/100;
 if(o.links!==false)for(const [q,key,arms] of groups)for(const [r,code] of arms){
  const m=[(q[0]+r[0])/2,(q[1]+r[1])/2];
  p.line(q,r,o.split?6.3:3.35,p.ink);
  if(o.split){p.line(q,m,3.65,o.gray?styles[key][2]==='dark'?'#484848':'#f0f0f0':inks[styles[key][1]][2]);p.line(m,r,3.65,o.gray?styles[code][2]==='dark'?'#444444':'#ffffff':inks[styles[code][1]][1])}
 }
 const pts=groups.flatMap(([q,key,arms])=>[[q,key],...arms]);
 for(const [q,key] of pts){const [r,c,bw]=styles[key];p.ball(q,r*k,c,bw)}
}
register('XT008','多组分配位晶胞','晶胞','按参照重建平面投影。Cu、Pt 及配体用独立符号，保留分色短杆和后棱虚线。',(p,o)=>{
 let pts;p.group("translate(-90 28)",()=>{pts=frame(p,[150,90],[248,7],[155,-77],[31,383],['2-6','4-6','6-7'])});
 const st={Cu:[21,'orange','light'],'NH₃':[10.3,'blue','dark'],Cl:[12.4,'white','paper'],Pt:[23,'steel','dark']};
 const g=(q,s,...r)=>[q,s,r.map(v=>[v,s==='Pt'?'Cl':'NH₃'])],A=[];
 // Coordinates of the individual projected groups remain independent.
 A.push(g(pts[0],'Pt',[190,92]),g(pts[1],'Pt',[437,98]),g(pts[2],'Pt',[308,114]),g(pts[3],'Pt',[549,121]));
 A.push(g(pts[4],'Pt',[181,375]),g(pts[5],'Pt',[423,383]),g(pts[6],'Pt',[296,393]),g(pts[7],'Pt',[547,400]));
 A.push(g([368,250],'Pt',[355,158],[407,212],[330,290],[388,338]));
 A.push(g([273,94],'Cu',[290,169]),g([428,17],'Cu',[397,60]),g([305,476],'Cu',[335,433]),g([460,401],'Cu',[444,326]));
 A.push(g([242,244],'Cu',[244,157],[276,251],[241,334],[205,239]),g([489,252],'Cu',[456,246],[527,259],[492,163],[486,340]));
 p.group('translate(-90 28)',()=>ligands(p,A,st,o));
 p.legend(568,151,Object.entries(st).map(([key,x])=>[key,...x]),71,34);
 return [o.legend===false?535:753,553]
},{defaults:{scale:100,frame:true,split:true},fixed:true});
register('XT009','配位基团跨越晶胞边界','晶胞','沿用原图的 Cr、Cl、H₂O 图例。边界外的配体保留在投影中，不据此推算占位率。',(p,o)=>{
 const pts=frame(p,[139,190],[300,0],[165,-61],[0,345]);
 const main=[...pts,[221.5,322],[521.5,322]];
 const st={Cr:[14,'violet','dark'],Cl:[9,'teal','paper'],'H₂O':[6.6,'blue','mid']},groups=[];
 for(const [j,q] of main.entries()){
  const left=j<8;
  const delta=left?[[77,103],[66,-65],[44,-16]]:[[69,-95],[63,62],[42,-15]];
  const arms=delta.flatMap(([x,y],i)=>[1,-1].map(sign=>[[q[0]+x*sign,q[1]+y*sign],i===0?'Cl':'H₂O']));
  groups.push([q,'Cr',arms])
 }
 ligands(p,groups,st,o);
 p.legend(754,244,[['H₂O',...st['H₂O']],['Cl',...st.Cl],['Cr',...st.Cr]],76,36);
 return [o.legend===false?754:920,675]
},{defaults:{scale:100,frame:true,split:false},fixed:true});
// Extended solids and catalytic sites are drawn as projections without an invented unit cell.
register('NT001','配位链片段','网络与界面','保留三类粒子、延伸省略号和局部编号。粒子身份未指定。',(p,o)=>{
 const sites=[],paths=[];
 const atom=(x,y,t)=>{const q=[x,y];sites.push([q,t]);return q};
 const chain=(...a)=>{for(let i=1;i<a.length;i++)paths.push([a[i-1],a[i]])};
 const p0=atom(367,172,0),p1=atom(696,205,0);
 for(const [i,x,y] of [[0,197,91],[0,196,221],[1,526,123],[1,542,256]]){
  const up=y<160,Q=atom(x,y,1),L=up?[-54,-35]:[-58,-5],A=up?[27,-52]:[-24,53],B=up?[-34,84]:[17,-80],R=up?[73,5]:[68,38];
  for(const [u,v] of [A,B])chain(Q,atom(x+u,y+v,2));
  const l=atom(x+L[0],y+L[1],2),r=atom(x+R[0],y+R[1],2);
  chain(l,Q,r,i?p1:p0);if(i)chain(p0,l)
 }
 for(const [pt,side] of [[p0,0],[p1,1]]){
  const [x,y]=pt;
  chain(atom(x+96,y-146,3),atom(x+13,y-95,3),pt,atom(x-10,y+92,3),atom(x-92,y+147,3))
 }
 if(o.links!==false)for(const [a,b] of paths)p.rod(a,b,10);
 const st=[[31,'steel','dark'],[24,'white','paper'],[19,'teal','dark'],[18,'white','paper']];
 for(const [q,k] of sites){const [r,c,bw]=st[k];p.ball(q,r*o.scale/100,c,bw)}
 for(const s of [22,835])for(let i=0;i<6;i++)p.disk([s+i*10,188],1.85,p.ink);
 if(o.legend!==false)p.text([733,350],'①',29);
 return [911,386]
},{fixed:true,defaults:{scale:100}});
register('NT002','六元环氢键网络','网络与界面','实线连接近端粒子，虚线表示氢键。外围按同一关系延伸。',(p,o)=>{
 // A flat honeycomb with two sites per repeat. The central ring and its six neighbours.
 const L=85,H=Math.sqrt(3)*L/2,pts=new Map,edges=new Map;
 const key=a=>a.map(Math.round).join();
 for(const [x,y] of [[0,0],[2*H,0],[-2*H,0],[H,L*1.5],[-H,L*1.5],[H,-L*1.5],[-H,-L*1.5]]){
  for(let i=0;i<6;i++){
   let a=[300+x+L*Math.sin(i*Math.PI/3),307+y+L*Math.cos(i*Math.PI/3)];
   pts.set(key(a),a)
  }
 }
 const all=[...pts.values()];let hs=[];
 for(const q of all){
  let n=all.filter(a=>Math.abs(D(q,a)-L)<.2);
  const vec=n.map(a=>[a[0]-q[0],a[1]-q[1]]);
  if(n.length===2)n.push([q[0]-vec[0][0]-vec[1][0],q[1]-vec[0][1]-vec[1][1]]);
  for(const dest of n){
   const outer=!pts.has(key(dest)),k=[key(q),key(dest)].sort().join('|');
   if(edges.has(k))continue;edges.set(k,true);
   let [a,b]=(dest[0]>q[0]+1||Math.abs(dest[0]-q[0])<1&&dest[1]<q[1])?[q,dest]:[dest,q];
   if(Math.abs(a[0]-b[0])<1&&Math.round(a[0]/H)%2===0)[a,b]=[b,a];
   const lerp=t=>a.map((v,i)=>v*(1-t)+b[i]*t);
   const h=lerp(.32);hs.push(h);
   if(o.links!==false){p.line(lerp(outer&&a!==q?.18:0),h,3.05,p.ink);p.line(h,lerp(outer&&b!==q?.82:1),2.5,p.stroke,'8 7')}
  }
 }
 for(const q of hs)p.disk(q,8*o.scale/100,o.gray?'#171717':'#305a83');
 for(const q of all)p.disk(q,13*o.scale/100,o.gray?'white':'#fff0e8',o.gray?'#151515':'#a94e3c',3.15);
 return [600,614]
},{fixed:true,defaults:{scale:100}});
register('NT003','CO 表面吸附','网络与界面','气相分子与吸附态使用相同粒子配色，虚线轮廓和衬底纹理可用于黑白印刷。',(p,o)=>{
 const x=425,y=239;
 p.add('<defs><pattern id="pt" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="'+(o.gray?'#e1e1e1':'#dbe5ed')+'"/><circle cx="3" cy="3" r="1.05" fill="'+(o.gray?'#969696':'#889fb1')+'"/></pattern></defs>');
 p.add('<rect x="16" y="239" width="535" height="63" fill="url(#pt)"/>');
 const atom=(a,b,oxygen)=>{if(oxygen)p.disk([a,b],35,p.fill('red','light'));else p.ball([a,b],35,'steel','mid');if(oxygen)p.add('<circle cx="'+a+'" cy="'+b+'" r="35" fill="none" stroke="'+p.ink+'" stroke-dasharray="8 7" stroke-width="2.5"/>')};
 atom(100,150,true);atom(170,150,false);atom(x,134,true);atom(x,204,false);
 p.text([135,69],'CO(g)',40);p.text([425,65],'CO',40);p.text([460,44],'*',26);p.text([280,350],'Pt 基催化剂',36);
 p.arrow([233,146],[358,196],3.1);p.text([300,145],'吸附',34,'middle',false,'transform="rotate(21 300 145)"');
 return [568,376]
},{fixed:true});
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
if(typeof module!=='undefined')module.exports={entries,render,custom};
