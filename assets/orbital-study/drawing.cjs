'use strict';
const fs=require('fs'),path=require('path');
const target=path.resolve(process.argv[2]||'图稿');
fs.mkdirSync(target,{recursive:true});
const entries=[];
let content='',defs=new Map();
const n=x=>+x.toFixed(3);
function add(a){content+=a}
function group(t,f){add('<g transform="'+t+'">');f();add('</g>')}
function at(x,y,s,f){group('translate('+x+' '+y+') scale('+s+')',f)}
function grad(id,x,y,r,list,transform=''){
 if(!defs.has(id))defs.set(id,'<radialGradient id="'+id+'" cx="'+x+'" cy="'+y+'" r="'+r+'" '+(transform?'gradientTransform="'+transform+'"':'')+'>'+list.map(([t,c,a])=>'<stop offset="'+t+'" stop-color="#'+c+'"'+(a!=null?' stop-opacity="'+a+'"':'')+'/>').join('')+'</radialGradient>');
 return 'url(#'+id+')'
}
const ink='#262124',orange='#fc9418',bodyFont='Times New Roman, STKaiti, Kaiti SC, KaiTi, serif';
function shape(d,c,stroke='none',sw=0,attrs=''){add('<path d="'+d+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+sw+'" '+attrs+'/>')}
function line(x1,y1,x2,y2,w=1,c=ink,extra=''){shape('M'+[x1,y1]+' L'+[x2,y2],'none',c,w,extra)}
function ell(x,y,rx,ry,c){add('<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'"/>')}
function circ(x,y,r,c){ell(x,y,r,r,c)}
function label(x,y,txt,size=26,font=bodyFont,extra=''){
 // ^ and _ introduce grouped superscripts and subscripts. Each run returns to its baseline.
 txt=txt.replace(/([_^])\{([^}]+)\}/g,(_,k,value)=>{let dy=(k==='^'?-.44:.23)*size;return '<tspan dy="'+n(dy)+'" font-size="'+n(size*.65)+'">'+value+'</tspan><tspan dy="'+n(-dy)+'">&#8203;</tspan>'});
 add('<text x="'+x+'" y="'+y+'" font-family="'+font+'" font-size="'+size+'" fill="'+ink+'" text-anchor="middle" '+extra+'>'+txt+'</text>')
}
function kai(x,y,t,size=25){label(x,y,t,size,'STKaiti, Kaiti SC, KaiTi, LXGW WenKai Screen, serif')}
function addPlate(id,name,w,h,fn,category='图版',width=156){
 content='';defs=new Map();fn();
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+width+'mm" height="'+n(h*width/w)+'mm" role="img" aria-label="'+name+'"><defs>'+[...defs.values()].join('')+'</defs>'+content+'</svg>';
 if(/NaN|undefined|Infinity/.test(svg))throw Error(id);
 fs.mkdirSync(path.join(target,category),{recursive:true});
 fs.writeFileSync(path.join(target,category,id+'.svg'),svg);
 entries.push({id,name,w,h,category,width});
}
function piece(id,name,w,h,fn,b=43){addPlate(id,name,w,h,fn,'单件',b)}
function arrow(x,y,x2,y2,bar=20,head=21,span=41){
 const d=Math.hypot(x2-x,y2-y);
 group('translate('+x+' '+y+') rotate('+n(Math.atan2(y2-y,x2-x)*180/Math.PI)+')',()=>{
  shape('M0 '+(-bar/2)+' H'+(d-head)+' V'+(-span/2)+' L'+d+' 0 L'+(d-head)+' '+span/2+' V'+bar/2+' H0Z',orange)
 })
}
function approach(x,y,step=43,s=1){
 arrow(x-step,y,x-12*s,y,15*s,9*s,33*s);arrow(x+step,y,x+12*s,y,15*s,9*s,33*s);
}
// All lobes are lit in page coordinates. An upper-right reflection is layered over a broader body tone.
function ocean(key='round'){
 const a={round:[.64,.31,.71],left:[.67,.34,.78],right:[.47,.31,.73],top:[.67,.39,.72],bottom:[.65,.19,.82],bond:[.59,.24,.76],polar:[.64,.29,.74],bridge:[.57,.34,.71]}[key];
 return grad('body_'+key,...a,[[0,'5db4cb'],[.29,'339db7'],[.52,'258ba4'],[.72,'21677e'],[.88,'205265'],[.96,'193e50'],[1,'132f3e']])
}
function glow(key){
 const a={round:[.65,.34,.41],left:[.75,.39,.39],right:[.50,.37,.41],top:[.72,.41,.43],bottom:[.71,.25,.41],bond:[.61,.31,.43],polar:[.74,.34,.36],bridge:[.75,.38,.44]}[key];
 return grad('light_'+key,...a,[[0,'c0dde7',.74],[.28,'b4d8e7',.58],[.61,'9ccadd',.24],[1,'a3d2df',0]])
}
function cloud(d,k='round'){shape(d,ocean(k));shape(d,glow(k))}
function nucleus(x,y,r=8){
 circ(x,y,r,grad('nucleus',.62,.34,.74,[[0,'859cd9'],[.17,'6289cb'],[.39,'3b64aa'],[.74,'314782'],[1,'26396e']]))
}
function sphere(x,y,r,mark=0){
 ell(x,y,r,r,ocean());ell(x,y,r,r,glow('round'));if(mark)nucleus(x,y+1,mark)
}
function horizontal(x,y,w=71,h=47,mark=8){
 group('translate('+x+' '+y+') scale('+w/71+' '+h/47+')',()=>{
  cloud('M0 0 C0 -27 -3 -47 -25 -47 C-52 -47 -71 -26 -71 0 C-71 26 -52 47 -25 47 C-3 47 0 27 0 0Z','left');
  cloud('M0 0 C0 -27 3 -47 25 -47 C52 -47 71 -26 71 0 C71 26 52 47 25 47 C3 47 0 27 0 0Z','right')
 });
 if(mark)nucleus(x,y,mark)
}
function vertical(x,y,w=51,h=76,mark=10){
 group('translate('+x+' '+y+') scale('+w/51+' '+h/76+')',()=>{
  cloud('M0 -1 C-33 -1 -51 -4 -51 -27 C-51 -54 -27 -76 0 -76 C27 -76 51 -54 51 -27 C51 -4 33 -1 0 -1Z','top');
  cloud('M0 1 C-33 1 -51 4 -51 27 C-51 54 -27 76 0 76 C27 76 51 54 51 27 C51 4 33 1 0 1Z','bottom')
 });
 if(mark)nucleus(x,y,mark)
}
// Overlap keeps both original contours. After bond formation the inner lobes share a new envelope.
function overlap(type,x,y){
 at(x,y,1,()=>{
  if(type==='ss'){
   sphere(-32,0,46);sphere(32,0,46);
   shape('M0 -33 Q-29 0 0 33 Q11 22 14 0 Q12 -20 0 -33Z',grad('ssjoin',.92,.41,1.1,[[0,'3a98af',.75],[1,'26879e',.06]]));
   for(const a of [-32,32])nucleus(a,0,7.6)
  }
  if(type==='sp'){
   sphere(-84,3,33);horizontal(0,0,65,45,0);nucleus(-84,3);nucleus(0,0,8.6)
  }
  if(type==='pp'){
   horizontal(-62,0,69,44,0);horizontal(62,0,69,44,0);for(const a of [-62,62])nucleus(a,0,7.5)
  }
  if(type==='pi'){
   vertical(-47.5,0,52,83,0);vertical(47.5,0,52,83,0);for(const a of [-47.5,47.5])nucleus(a,0,9.8)
  }
 })
}
function bond(type,x,y,plane=true){
 at(x,y,1,()=>{
  if(type==='ss'){
   ell(0,0,90,54,ocean('bond'));ell(0,0,90,54,glow('bond'));
   for(const a of [-42.5,42.5])nucleus(a,0,7.5)
  }
  if(type==='sp'){
   cloud('M-78 0 C-78 -20 -54 -28 -10 -44 C21 -56 45 -44 56 0 C45 44 21 56 -10 44 C-54 28 -78 20 -78 0Z','polar');
   sphere(71,0,15.5);nucleus(-56,0);nucleus(56,0)
  }
  if(type==='pp'){
   for(const a of [-94,94])sphere(a,0,15.8);
   ell(0,0,78.5,48,ocean('bond'));ell(0,0,78.5,48,glow('bond'));
   for(const a of [-78,78])nucleus(a,0)
  }
  if(type==='pi'){
   cloud('M-45 0 C-68 0 -76 27 -61 47 C-42 79 43 79 63 47 C79 22 64 1 45 0 C31 -1 20 11 0 11 C-18 11 -33 -1 -45 0Z','bridge');
   if(plane)shape('M-211 43 L-109 -42 H222 L119 43Z','#872c56','none',0,'opacity=".49"');
   cloud('M-45 0 C-67 0 -79 -32 -64 -50 C-42 -79 40 -79 63 -50 C80 -26 64 0 45 0 C27 0 20 -9 0 -9 C-20 -9 -29 0 -45 0Z','bridge');
   for(const a of [-45,45])nucleus(a,0,8.2)
  }
 })
}
function chlorine(top=true,bottom=true,caption=true){
 if(top){
  sphere(108,138,42,6.4);approach(282,131);horizontal(443.5,123,70.5,47,7.8);
  arrow(565,131,650,131);overlap('sp',819,127.5);arrow(950,131,1035,131);bond('sp',1185,124.5);
  for(const [x,t] of [[109,'H'],[438,'Cl'],[747,'H'],[815,'Cl'],[1179,'HCl']])label(x,64,t,25)
 }
 if(bottom){
  horizontal(110,373.5,70.5,47,8);approach(282,380);horizontal(437,373.5,70.5,47,8);
  arrow(546,380,631,380);overlap('pp',793,383);arrow(950,380,1035,380);bond('pp',1179,382);
  for(const [x,t]of [[107,'Cl'],[437,'Cl'],[736,'Cl'],[852,'Cl'],[1178,'Cl_{2}']])label(x,x===1178?313:319,t,25)
 }
 if(caption){
  kai(273,470,'未成对电子的原子轨道相互靠拢',25);
  kai(792,470,'原子轨道相互重叠',25);kai(1185,470,'形成的共价单键',25)
 }
}
function pi(){
 vertical(86.5,111.5);approach(226,103,46,1);vertical(377,111.5);arrow(507,103,560,103,12,14,27);
 overlap('pi',741.5,104);arrow(896,103,949,103,12,14,27);bond('pi',1186,113);
 kai(231,228,'未成对电子的原子轨道相互靠拢',25);kai(737,226,'原子轨道相互重叠',25);kai(1180,226,'形成的π键',25)
}
function hydrogen(){
 for(const a of [97,409]){
  sphere(a,69.5,47.2,7.1);label(a===97?83:423,58,'H',28);label(a,165,'1s^{1}',29)
 }
 approach(258,65,48,1.12);kai(253,130,'相互靠拢',28);
 arrow(513,65,609,65,23,24,48);overlap('ss',752,67);
 label(701,58,'H',28);label(802,58,'H',28);kai(748,158,'原子轨道相互重叠',28);
 arrow(860,65,956,65,23,24,48);bond('ss',1077,64);
 label(1013,58,'H',28);label(1138,58,'H',28);kai(1082,158,'形成氢分子的',28);kai(1082,200,'共价键(H—H)',28)
}
addPlate('EC008-009','HCl 与 Cl₂ 的共价单键',1380,498,()=>chlorine());
addPlate('EC010','p–p 侧向重叠与 π 键',1442,248,pi);
addPlate('EC007','H₂ 的共价键',1274,222,hydrogen);
function tip(x,y,ang,len=8,w=7){
 group('translate('+x+' '+y+') rotate('+ang+')',()=>shape('M0 0 L'+[-len,-w/2]+' L'+[-len*.72,0]+' L'+[-len,w/2]+'Z',ink))
}
function axis(kind,x,y,s=1){
 at(x,y,s,()=>{
  const w=1.05/s**.45;
  const draw=(a,b,c,d)=>line(a,b,c,d,w);
  if(kind==='x'){
   sphere(15,-16,43);
   draw(-113,0,113,0);draw(0,-113,0,113);draw(-102,50,-51,25);draw(57,-28,102,-50);
   sphere(-25,4,46);
   draw(-102,50,-44,21.5)
  }else{
   draw(-113,0,113,0);draw(0,-113,0,113);draw(-102,50,102,-50);
   if(kind==='y'){horizontal(0,2,79,52.5,0);draw(-102,50,0,0)}
   if(kind==='z'){vertical(-1,-1,48,71,0);draw(-102,50,0,0);draw(-113,0,113,0)}
  }
  tip(113,0,0);tip(0,-113,-90);tip(-102,50,154);
  for(const [a,b,k]of [[-99,66,'x'],[106,18,'y'],[11,-102,'z']])label(a,b,k,23,'Times New Roman, serif','font-style="italic"')
 })
}
function atomSet(xs,y,scale,labelY){
 sphere(xs[0],y+2,57.5*scale);
 for(const [i,k]of ['x','y','z'].entries())axis(k,xs[i+1],y,scale);
 for(const [i,t]of ['s','p_{x}','p_{y}','p_{z}'].entries())label(xs[i]+(i?0:3),labelY+(i===0?6:0),t,25)
}
function brace(x,y,w,deep,mid=w/2){
 const u=Math.min(w*.14,22),d=deep;
 shape('M'+[x,y]+' q'+[u*.12,d,u,d]+' h'+(mid-2*u)+' q'+[u*.76,0,u,d*.55]+' q'+[u*.24,-d*.55,u,-d*.55]+' h'+(w-mid-2*u)+' q'+[u*.88,0,u,-d],'none',ink,.95)
}
function hybrid3(x,y,angle=true,body=true){
 if(body)at(x,y,1,()=>{
  cloud('M5 12 C-19 46 -51 74 -78 55 C-124 24 -103 -55 -51 -69 C-10 -80 12 -22 5 12Z','round');
  cloud('M-3 11 C-2 -52 52 -82 87 -43 C133 8 89 87 45 65 C25 55 7 31 -3 11Z','round');
  cloud('M-27 -30 C-64 -32 -96 -6 -91 32 C-86 94 -27 105 12 71 C55 33 17 -26 -27 -30Z','round');
  cloud('M-7 -16 C-55 -17 -74 -42 -61 -80 C-44 -139 42 -144 63 -83 C80 -36 52 -11 -7 -16Z','round')
 });
 if(angle)at(x+264,y,1,()=>{
  const corners=[[0,-132],[122,34],[-63,94],[-110,9]];
  for(const [i,a] of corners.entries()){
   line(0,0,...a,.95);
   for(const b of corners.slice(i+1))line(...a,...b,.85,ink,'stroke-dasharray="5.4 5.5"')
  }
  shape('M1 -56 Q26 -58 43 -42 M54 -21 Q62 -4 57 14','none',ink,1);
  tip(1,-56,177,12,10);tip(57,14,101,12,10);label(72,-25,'109°28′',25)
 })
}
function hybrid2(x,y){
 at(x,y,1,()=>{
  line(-72,-24,-45,-13,.95);line(64,-37,40,-27,.95);line(-15,69,-10,45,.95);
  cloud('M2 -6 C17 -36 -32 -56 -51 -27 C-70 -2 -42 37 -15 18 C-4 10 -2 6 2 -6Z','left');
  cloud('M-9 -6 C-13 -35 29 -54 49 -31 C69 -5 39 33 13 20 C2 13 -4 5 -9 -6Z','round');
  sphere(0,18,34);
  for(const [a,b,c,d,e,f,g,h] of [[-59,-18,-43,-64,19,-69,51,-32],[53,-30,78,17,34,60,-12,54],[-14,54,-53,51,-70,12,-59,-16]]){
    shape('M'+[a,b]+' C'+[c,d,e,f,g,h],'none',ink,.94);
    tip(a,b,Math.atan2(b-d,a-c)*180/Math.PI,9,8);tip(g,h,Math.atan2(h-f,g-e)*180/Math.PI,9,8)
  }
  for(const [tx,ty] of [[-9,-61],[-68,44],[74,39]])label(tx,ty,'120°',19)
 })
}
function hybrid1(x,y){
 at(x,y,1,()=>{
  line(-70,0,70,0,.9);
  horizontal(0,0,46,31,0);
  horizontal(0,1,19.5,14.5,0);
  shape('M-68 0 C-34 -63 34 -63 68 0','none',ink,.85);
  tip(-68,0,119,13,10);tip(68,0,61,13,10);label(0,-56,'180°',19.5)
 })
}
function box(x,y,count){
 for(let i=0;i<count;i++)add('<rect x="'+(x+i*27.7)+'" y="'+y+'" width="27.7" height="27.7" fill="#c49b6d" stroke="#292326" stroke-width=".94"/>')
}
function hybridPanel(k,boxesOnly=false){
 const h=k===1?0:351.4;
 at(0,h,1,()=>{
  box(58.5,48,1);box(346.5,48,3);label(72,103,'s');for(let i=0;i<3;i++)label(360+28*i,103,'p');
  arrow(627,63.5,761,63.5,15,29,36);
  const t=k===1?'sp':'sp^{2}';label(681,37,t+'杂化',26);
  const lx=k===1?840.5:830;
  box(lx,48,k+1);brace(lx,81.5,27.7*(k+1),8.7);label(lx+(k+1)*13.85,116,t);
  const px=k===1?1094.5:1187.5;box(px,48,3-k);for(let i=0;i<3-k;i++)label(px+13.85+27.7*i,103,'p')
 });
 if(boxesOnly)return;
 const rowY=k===1?209:593;
 atomSet([74.5,238.5,392.5,543.5],rowY,.5,rowY+76);
 if(k===1){hybrid1(871,217);axis('x',1043,211,.5);axis('y',1196,212,.5);label(1040,287,'p_{x}');label(1193,287,'p_{y}')}
 else{hybrid2(869,576);axis('z',1201,592,.5);label(1198,665,'p_{z}')}
}
addPlate('HY003','sp³ 杂化轨道',1152,748,()=>{
 atomSet([120,405.5,678.5,944.5],135.5,1,268);
 brace(63,273.5,977.5,32.5,459);arrow(522,337,522,425.5,15.5,28.5,35.5);label(586,374,'sp^{3}杂化',25);
 hybrid3(522,567);label(160,709,'图 2-15　sp^{3} 杂化轨道',25)
},'图版',135);
addPlate('HY001-002','sp 杂化和 sp² 杂化',1344,764,()=>{
 hybridPanel(1);hybridPanel(2);label(182,743,'图 2-16　sp 杂化和 sp^{2} 杂化',25)
});
// Local coordinates keep atom positions identical with and without lone pairs.
const swatches={
 O:['ffc9c0','f97576','e4464a','b03639','6c2228'],H:['ffffff','e5e6e6','c4c5c6','949598','59595b'],
 C:['888789','49484a','333335','212021','0b0b0b'],N:['b9ddf2','75b2de','4586bf','355f92','213756'],
 S:['fffa9f','e1dc47','cac023','a59719','685b1e'],Hb:['e1e2e2','b3b5b6','86888a','57595d','3f4143']
};
function atom(x,y,r,el){
 const c=swatches[el],g=grad('atom_'+el,.68,.34,.75,[0,.18,.47,.8,1].map((k,i)=>[k,c[i]]));
 circ(x,y,r,g)
}
function rod(a,b,c,d,w=7.6){
 const id='rod';
 if(!defs.has(id))defs.set(id,'<linearGradient id="rod" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#838084"/><stop offset=".27" stop-color="#d5d1cf"/><stop offset=".5" stop-color="#bfbcbc"/><stop offset="1" stop-color="#6b686b"/></linearGradient>');
 group('translate('+a+' '+b+') rotate('+n(Math.atan2(d-b,c-a)*180/Math.PI)+')',()=>add('<rect rx="3.5" y="'+(-w/2)+'" width="'+Math.hypot(d-b,c-a)+'" height="'+w+'" fill="url(#rod)"/>'))
}
function lone(dx,dy){
 const l=Math.hypot(dx,dy),angle=n(Math.atan2(dx,-dy)*180/Math.PI);
 group('rotate('+angle+') scale('+(l/52)+')',()=>{
  cloud('M0 -5 C-5 -5 -15 -30 -15 -41 C-15 -61 15 -61 15 -41 C15 -31 6 -5 0 -5Z','top');
  nucleus(-7,-42,4.75);nucleus(7,-42,4.75)
 })
}
const spec={
 co2:['CO_{2}','C',15,'O',13,[[-42,0],[42,0]],[]],
 so2:['SO_{2}','S',17,'O',14.5,[[-48,27],[48,27]],[[0,-56]]],
 so3:['SO_{3}','S',16.5,'O',13.8,[[-46,26],[46,26],[0,-52]],[]],
 h2o:['H_{2}O','O',17,'H',14.2,[[-27,27],[26,27]],[[-26,-34],[27,-34]]],
 nh3:['NH_{3}','N',17.5,'H',13.1,[[-42,16],[43,14],[-1,36]],[[0,-52]]],
 ch4:['CH_{4}','C',18,'H',13.2,[[-33,14],[34,16],[0,-43],[-8,31]],[]],
 co3:['CO_{3}^{2−}','C',16.5,'O',13.8,[[-46,26],[46,26],[0,-52]],[]]
};
function model(key,x,y,scale=1,show=true){
 const [,center,rc,outer,ro,atoms,pairs]=spec[key];
 at(x,y,scale,()=>{
   const front=key==='ch4'?3:key==='nh3'?2:-1;
   for(const [i,[a,b]] of atoms.entries())if(i!==front)rod(0,0,a,b);
   if(show&&key!=='h2o')for(const pp of pairs)lone(...pp);
   for(const [i,[a,b]] of atoms.entries())if(i!==front)atom(a,b,ro*(i===0&&key==='ch4'?.88:1),outer==='H'&&i===0?'Hb':outer);
   atom(0,0,rc,center);
   if(show&&key==='h2o')for(const pp of pairs)lone(...pp);
   if(front!==-1){
     const [a,b]=atoms[front];rod(.34*a,.34*b,a,b,7);
     atom(a,b,ro*1.03,outer)
   }
 })
}
function lewis(key,x,y){
 at(x,y,1,()=>{
  if(key==='h2o'){
   label(0,8,'O',25);for(const j of [-1,1]){
     line(j*9,4,j*21,17,1.5);label(j*23,37,'H',25);
     circ(j*5.8,-13,2.2,ink);circ(j*10.7,-7.6,2.2,ink)
   }
  }else{
   label(0,7,'N',25);for(const j of [-1,1]){
     line(j*12,3,j*28,11,1.45);label(j*39,25,'H',25);circ(j*5.9,-15.5,2.2,ink)
   }
   line(0,12,0,22,1.45);label(0,43,'H',25)
  }
 })
}
function grid(xs,ys,left){
 const x=xs[0],y=ys[0],w=xs.at(-1)-x,h=ys.at(-1)-y;
 add('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#eaebf3"/><rect x="'+x+'" y="'+y+'" width="'+(left?xs[1]-x:w)+'" height="'+(left?h:ys[1]-y)+'" fill="#e1e2e4"/>');
 for(const a of xs.slice(1,-1))line(a,y,a,y+h,1.25);
 for(const b of ys)line(x,b,x+w,b,(b===y||b===y+h)?2.4:1)
}
function formula(x,y,key,size=29){
 if(key==='co3'){
  label(x-7,y,'CO',size);
  label(x+19,y+.21*size,'3',size*.64);
  label(x+25,y-.47*size,'2−',size*.61)
 }else label(x,y,spec[key][0],size)
}
function vs1(){
 const xs=[10.5,221,385,572.5,760,947.5,1134.5,1322],ys=[13,160.5,272,383.5,445];
 grid(xs,ys,true);
 label(115,97,'VSEPR 模型',29);
 for(const [t,y]of [['VSEPR',202],['模型名称',252],['中心原子的杂',313],['化轨道类型',363],['典型例子',424]])label(115,y,t,29);
 const list=[['co2',298,91,.95,'直线形','sp'],['so2',476,96,1,'平面三角形','sp^{2}'],['so3',667,97,.97,'平面三角形','sp^{2}'],['h2o',860,83,1.06,'四面体','sp^{3}'],['nh3',1043,91,1,'四面体','sp^{3}'],['ch4',1235,96,.98,'正四面体','sp^{3}']];
 for(const [i,[key,x,y,s,t,h]] of list.entries()){
  const cx=(xs[i+1]+xs[i+2])/2;model(key,x,y,s);kai(cx,227,t,29);label(cx,338,h,29);formula(cx,425,key,29)
 }
}
function vs2(){
 const xs=[26,153,312.5,504,796.5,979,1152,1339.5],ys=[18,180.5,271.5,420,574.5,738];
 grid(xs,ys,false);
 const cols=[['分子或','离子'],['中心原子','上的孤电','子对数'],['中心原子','的价层电子','对数'],['VSEPR 模型'],['VSEPR','模型名称'],['分子或离','子的空间','结构'],['分子或离子','的空间结构','名称']];
 const cx=i=>(xs[i]+xs[i+1])/2;
 for(const [i,rows] of cols.entries())for(const [j,t] of rows.entries())label(cx(i),109+(j-(rows.length-1)/2)*50,t,29);
 const data=[['co2',226,0,2,'直线形','直线形',.95,223],['so2',346,1,3,'平面三角形','V 形',.93,353],['co3',498,0,3,'平面三角形','平面三角形',1.02,511],['ch4',656,0,4,'正四面体形','正四面体形',1.09,659]];
 for(const [key,y,lp,tot,modelName,spaceName,s,cy]of data){
  formula(cx(0)-1,y+10,key);
  label(cx(1),y+10,lp+'',29);label(cx(2),y+10,tot+'',29);
  model(key,644,cy,s);label(cx(4),y+10,modelName,29);
  model(key,1068,key==='so2'?339:cy,s,false);label(cx(6),y+10,spaceName,29)
 }
}
function vs3(){
 for(const [x,t]of [[57,'化学式'],[228,'结构式'],[475,'含孤电子对的 VSEPR 模型'],[768,'分子的空间结构模型']])label(x,48,t,24);
 for(const [k,y,s]of [['h2o',143,1.28],['nh3',305,1.33]]){
  formula(53,y+7,k,25);lewis(k,226,y-6-(k==='h2o'?18:0));model(k,456,y,s,true);model(k,769,y,s,false)
 }
 label(269,437,'图 2-14　H_{2}O、NH_{3} 的 VSEPR 模型和空间结构',25)
}
addPlate('VS001','VSEPR 模型与杂化类型',1344,478,vs1);
addPlate('VS002','VSEPR 模型与空间结构对照',1380,766,vs2);
addPlate('VS003','水和氨的结构表示',892,460,vs3,'图版',130);
piece('EC001','s 轨道',142,142,()=>sphere(71,71,58),25);
piece('EC002','纵向 p 轨道',130,178,()=>vertical(65,89,51,76,0),23);
piece('EC003','横向 p 轨道',172,124,()=>horizontal(86,62,71,47,0),30);
for(const [k,a]of ['x','y','z'].entries())piece('HY-P'+a,'p'+a+' 轨道与坐标轴',260,274,()=>{axis(a,130,127);label(130,255,'p_{'+a+'}',23)},37);
for(const [id,t,name]of [['EC007','ss','H₂'],['EC008','sp','HCl'],['EC009','pp','Cl₂'],['EC010','pi','π 键']]){
 const x=t==='pp'?144:124,y=t==='pi'?100:68;
 piece(id+'-A',name+' · 轨道重叠',2*x,2*y,()=>overlap(t,x+(t==='sp'?26:0),y));
 const z=t==='pi'?226:124;
 piece(id+'-B',name+' · 成键',2*z,t==='pi'?172:136,()=>bond(t,z-(t==='sp'?4:0),t==='pi'?86:68),t==='pi'?65:42)
}
piece('EC010-C','π 键 · 不显示平面',168,172,()=>bond('pi',84,86,false),33);
piece('EC008','HCl 的共价单键',1380,248,()=>{chlorine(true,false,false);at(0,-246,1,()=>chlorine(false,false,true))},156);
piece('EC009','Cl₂ 的共价单键',1380,248,()=>at(0,-250,1,()=>chlorine(false,true,true)),156);
piece('HY001','sp 杂化 · 180°',174,134,()=>hybrid1(87,91),33);
piece('HY002','sp² 杂化 · 120°',206,162,()=>hybrid2(102,82),38);
piece('HY003-A','sp³ 杂化 · 云团',246,248,()=>hybrid3(118,142,false),36);
piece('HY003-B','sp³ 杂化 · 四面体与夹角',535,264,()=>hybrid3(117,149),78);
for(const [k,id,title] of [['co2','MD001','CO₂'],['so2','MD002','SO₂'],['h2o','MD003','H₂O'],['nh3','MD004','NH₃'],['so3','VS-SO3','SO₃'],['ch4','VS-CH4','CH₄'],['co3','VS-CO3','CO₃²⁻']]){
 const pair=spec[k][6].length>0;
 piece(id,title+(pair?' · 含孤电子对':' · 空间结构'),150,142,()=>model(k,75,79),27);
 if(pair)piece(id+'-B',title+' · 空间结构',150,142,()=>model(k,75,79,1,false),27)
}
piece('MD003-C','H₂O · 结构式',90,80,()=>lewis('h2o',45,29),20);
piece('MD004-C','NH₃ · 结构式',124,90,()=>lewis('nh3',62,32),24);
piece('HY001-A','sp 杂化 · 轨道框',1230,133,()=>hybridPanel(1,true),150);
piece('HY002-A','sp² 杂化 · 轨道框',1260,133,()=>at(0,-351.4,1,()=>hybridPanel(2,true)),150);
piece('HY003-C','四面体 · 109°28′',264,264,()=>hybrid3(-140,149,true,false),40);
piece('VS-LP','孤电子对',50,74,()=>at(25,67,1,()=>lone(0,-55)),12);
// The CLI and the atlas share one page map.
const layout=require('./layout.json');
const aliases={
 'EC008-009':'s-p p-p 轴向重叠 σ键', EC007:'氢分子 s-s σ键', EC010:'p-p 侧向重叠',
 'HY001-002':'180° 120° 轨道框', HY003:'四面体 109°28′',
 'HY003-C':'sp³ 杂化', VS001:'CO₂ SO₂ SO₃ H₂O NH₃ CH₄',
 VS002:'CO₂ SO₂ CO₃²⁻ CH₄ 价层电子对', VS003:'VSEPR H₂O NH₃ 孤电子对'
};
layout.forEach(([,rows],page)=>rows.flat().forEach(i=>{
 const entry=entries[i];
 if(!entry||entry.page)throw Error('Invalid atlas slot '+i);
 entry.page=page+1;
 const extra=[aliases[entry.id],entry.id.startsWith('VS')?'VSEPR':'',entry.id.startsWith('EC')?'电子云':'',entry.id.startsWith('MD')?'分子模型':''].filter(Boolean);
 if(extra.length)entry.keywords=extra.join(' ');
}));
if(entries.some(t=>!t.page)||new Set(entries.map(t=>t.id)).size!==entries.length)throw Error('Incomplete or duplicate atlas IDs');
fs.writeFileSync(path.join(target,'编号索引.json'),JSON.stringify(entries,null,2));
