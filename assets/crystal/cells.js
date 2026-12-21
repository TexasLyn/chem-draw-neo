'use strict';
// Conventional cubic cells. All sites in the closed unit cube are explicit.
const grid=[],corners=[],fcc=[],tetra=[[1,1,1],[1,3,3],[3,1,3],[3,3,1]].map(p=>p.map(t=>t/4));
for(const x of [0,.5,1])for(const y of [0,.5,1])for(const z of [0,.5,1]){
 const p=[x,y,z],k=p.filter(v=>v===.5).length;grid.push(p);
 if(k===0)corners.push(p);if(k%2===0)fcc.push(p)
}
const site=(points,el)=>points.map(p=>({p,el}));
const cells=[
 {id:'XT001',name:'金刚石',symbol:'C',a:-8,e:23,sites:site([...fcc,...tetra],'C'),d2:3/16,counts:{C:8},pairs:16},
 {id:'XT002',name:'闪锌矿',symbol:'ZnS',a:-8,e:23,sites:[...site(fcc,'S'),...site(tetra,'Zn')],d2:3/16,counts:{S:4,Zn:4},pairs:16},
 {id:'XT003',name:'氯化钠',symbol:'NaCl',a:21,e:18,sites:[...site(fcc,'Cl⁻'),...site(grid.filter(p=>!fcc.includes(p)),'Na⁺')],d2:1/4,counts:{'Cl⁻':4,'Na⁺':4},pairs:54,ionic:true},
 {id:'XT004',name:'氯化铯',symbol:'CsCl',a:31,e:15,sites:[...site(corners,'Cl⁻'),...site([[.5,.5,.5]],'Cs⁺')],d2:3/4,counts:{'Cl⁻':1,'Cs⁺':1},pairs:8,ionic:true}
];
const palette={
 C:['#e9f6ff','#739abf','#345572','#14243d',.051],
 S:['#fff8be','#ffce56','#df8f13','#8d4a05',.055],
 Zn:['#d9f5ff','#65bbeb','#2273b4','#0c3a70',.047],
 'Cl⁻':['#e4fff4','#67dbc0','#129486','#07595c',.065],
 'Na⁺':['#f6f1ff','#b5a5ff','#7662c7','#402677',.044],
 'Cs⁺':['#fff1d9','#ffac70','#e86b32','#93351e',.081]
};
function check(c){
 const got={},coords=new Set();
 for(const {p,el} of c.sites){
  if(!palette[el]||p.length!==3||p.some(v=>!Number.isFinite(v)||v<0||v>1)||coords.has(p.join()))throw Error('Invalid site '+p);
  coords.add(p.join());got[el]=(got[el]||0)+2**(-p.filter(t=>t===0||t===1).length)
 }
 if(Object.keys(got).length!==Object.keys(c.counts).length||Object.keys(got).some(el=>got[el]!==c.counts[el]))throw Error(c.id+' occupancy');
 const links=pairs(c.sites,c.d2);
 if(links.length!==c.pairs)throw Error(c.id+' links');
 return {id:c.id,sites:coords.size,weighted:got,links:links.length}
}
function pairs(atoms,d2){
 const links=[];
 atoms.forEach((u,i)=>atoms.slice(0,i).forEach(v=>{
 if(Math.abs(u.p.reduce((s,x,k)=>s+(x-v.p[k])**2,0)-d2)<1e-8)links.push([u,v])
 }));return links
}
function paint(c,o={}){
 const rad=Math.PI/180,az=(o.a??c.a)*rad,el=(o.e??c.e)*rad,ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el);
 const types=Object.keys(c.counts);
 function project(p){
  const [x,y,z]=p.map(t=>t-.5),f=sa*x-ca*y;
  return {x:ca*x+sa*y,y:se*f-ce*z,d:ce*f+se*z,p}
 }
 const box=corners.map(project),maxX=Math.max(...box.map(t=>t.x)),maxY=Math.max(...box.map(t=>t.y));
 const zoom=Math.min(485/(maxX+.1),386/(maxY+.1));
 const X=p=>+(500+zoom*p.x).toFixed(3),Y=p=>+(410+zoom*p.y).toFixed(3);
 const defs=[],atoms=c.sites.map(u=>({...project(u.p),el:u.el,r:palette[u.el][4]*(o.size??1)})).sort((a,b)=>a.d-b.d);
 const gray=[['#ffffff','#d3d3d3','#aaaaaa','#585858'],['#efefef','#777777','#393939','#191919']];
 const colors=types.map((t,j)=>o.gray?gray[types.length===1?1:j]:palette[t]);
 colors.forEach(([hi,mid,lo,edge],j)=>{
  defs.push('<radialGradient id="s'+j+'" cx="34%" cy="28%" r="73%"><stop stop-color="'+hi+'"/><stop offset=".19" stop-color="'+mid+'"/><stop offset=".67" stop-color="'+lo+'"/><stop offset="1" stop-color="'+edge+'"/></radialGradient>')
 });
 const layers=Array.from({length:atoms.length+1},()=>[]);
 const lerp=(u,v,t)=>({x:u.x+(v.x-u.x)*t,y:u.y+(v.y-u.y)*t,d:u.d+(v.d-u.d)*t});
 function rod(a,b,type){
  const near=type==='near',hidden=type==='back',ionic=near&&c.ionic;
  const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy;
  if(L<1e-10)return;
  // Split a line at sphere depths so foreground lines stay visible during rotation.
  const clip=u=>{const ball=u.r?u:atoms.find(t=>t.p.every((v,i)=>v===u.p[i]));return ball?.r?ball.r*.98/Math.sqrt(L):0};
  const lo=clip(a),hi=1-clip(b);if(lo>=hi)return;
  let cuts=[lo,hi];
  for(const u of atoms){
   const t=((u.x-a.x)*dx+(u.y-a.y)*dy)/L;
   const h=lerp(a,b,t);
   if((h.x-u.x)**2+(h.y-u.y)**2>(u.r+.015)**2||Math.abs(b.d-a.d)<1e-8)continue;
   const k=(u.d-a.d)/(b.d-a.d);if(k>lo&&k<hi)cuts.push(k)
  }
  cuts.sort((u,v)=>u-v);
  for(let i=1;i<cuts.length;i++){
   let t=cuts[i-1],v=cuts[i];if(v-t<1e-6)continue;
   const u=lerp(a,b,t),w=lerp(a,b,v),d=(u.d+w.d)/2;
   const layer=near?atoms.filter(r=>r.d<d-1e-7).length:0;
   const paths=layers[layer];
   const line=(color,width,dash='')=>'<path d="M'+X(u)+' '+Y(u)+' L'+X(w)+' '+Y(w)+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" '+dash+'/>';
   const seg=[];
   if(!near)seg.push(line(hidden?'#798b99':'#45596a',hidden?2.3:2.75,hidden?'stroke-dasharray="10 8" stroke-dashoffset="'+(-t*Math.sqrt(L)*zoom)+'"':''));
   else if(ionic)seg.push(line(o.gray?'#818181':'#8195a7',3.15));
   else {seg.push(line('#43586a',10.6),line('#9db1c1',7.8),line('#e3edf3',3.2))}
   paths.push({d,s:seg.join('')})
  }
 }
 for(const [a,b] of pairs(box,1)){
  const back=a.p.every((q,j)=>q!==b.p[j]||q===([sa*ce,-ca*ce,se][j]>0?0:1));
  if(o.frame!==false){
   const mid=atoms.find(r=>r.p.every((v,i)=>v===(a.p[i]+b.p[i])/2));
   const style=back?'back':'edge';
   if(mid){rod(a,mid,style);rod(mid,b,style)}else rod(a,b,style)
  }
 }
 if(o.links!==false)for(const [a,b] of pairs(atoms,c.d2)){
  if(c.symbol==='NaCl'&&o.frame!==false&&a.p.filter((v,j)=>v===b.p[j]&&v!==.5).length===2)continue;
  rod(a,b,'near')
 }
 function sphere(x,y,r,j,meta=''){
  return '<circle '+meta+' cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#s'+j+')" stroke="'+colors[j][3]+'" stroke-width="1.55"/>'
 }
 let body='';
 layers.forEach((rows,i)=>{
  body+=rows.sort((a,b)=>a.d-b.d).map(r=>r.s).join('');
  if(i<atoms.length){
   const u=atoms[i];body+=sphere(X(u),Y(u),+(u.r*zoom).toFixed(3),types.indexOf(u.el),'data-site="'+u.p.join()+'" data-element="'+u.el+'"')
  }
 });
 if(o.legend!==false)types.forEach((el,i)=>{
  const x=500+(i-(types.length-1)/2)*176-30;
  body+=sphere(x,863,19,i)+'<text fill="#192e3d" font-family="Times New Roman,serif" font-size="43" x="'+(x+34)+'" y="877">'+el+'</text>'
 });
 const h=o.legend===false?820:910;
 if(o.gray)body=body.replace(/#[0-9a-f]{6}/gi,h=>{const g=Math.round(parseInt(h.slice(1,3),16)*.3+parseInt(h.slice(3,5),16)*.59+parseInt(h.slice(5),16)*.11);return '#'+g.toString(16).padStart(2,'0').repeat(3)});
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 '+h+'" width="80mm" height="'+(h*.08).toFixed(1)+'mm" stroke-linecap="round" role="img" aria-label="'+c.name+'"><defs>'+defs.join('')+'</defs>'+body+'</svg>'
}
if(typeof module!=='undefined')module.exports={cells,paint,check};
