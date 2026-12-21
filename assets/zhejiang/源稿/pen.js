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
// Distances are fractions of the sphere radius. The black ball is one
// continuous fill. The highlight and its penumbra share the same focus.
const reflections={
 soft:{x:52.4,y:49,base:40,curve:[[0,237],[.02,233],[.04,225],[.06,214],[.08,202],[.1,190],[.12,178],[.14,165],[.16,150],[.18,134],[.2,119],[.22,103],[.24,89],[.26,76],[.28,68],[.3,61],[.34,51],[.38,45],[.42,42],[.48,40],[.75,40],[1,39]]},
 gloss:{x:52,y:42,base:12,curve:[[0,253],[.01,247],[.02,224],[.03,180],[.04,141],[.05,114],[.06,99],[.08,81],[.1,70],[.14,56],[.18,47],[.22,40],[.26,34],[.3,31],[.38,26],[.48,22],[.55,19],[.65,15],[.75,13],[.88,11],[1,10]]},
 muted:{x:51.5,y:49,base:34,curve:[[0,191],[.02,182],[.04,163],[.06,142],[.08,122],[.1,103],[.12,90],[.14,80],[.16,71],[.18,63],[.2,54],[.22,47],[.24,42],[.26,39],[.3,36],[.36,35],[.5,34],[.85,34],[1,33]]}
};
class Pen{
 constructor(o){this.o=o;this.defs={};this.s='';this.ink=o.gray?'#252525':'#203849';this.stroke=o.gray?'#404040':'#455e72'}
 darkFill(kind='black'){
  const choice=Object.hasOwn(reflections,this.o.reflection)?this.o.reflection:'gloss';
  const {x,y,base,curve}=reflections[choice],id='reflect_'+choice+'_'+kind;
  if(!this.defs[id]){
   const lift={black:0,charcoal:15,graphite:28,dark:3}[kind]||0;
   const stops=curve.map(([t,v])=>{
    // Keep the body tones of different species distinct. For continuous
    // grayscale, retain an ambient falloff outside the specular lobe.
    const ambient=kind==='dark'?26*(1-t*t):0;
    const g=Math.round(v+(lift+ambient)*(255-v)/(255-base));
    return '<stop offset="'+t+'" stop-color="rgb('+g+','+g+','+g+')"/>';
   });
   this.defs[id]='<radialGradient id="'+id+'" cx="'+x+'%" cy="'+y+'%" r="50%">'+stops.join('')+'</radialGradient>';
  }
  return 'url(#'+id+')';
 }
 add(t){this.s+=t}
 fill(k,bw='dark',soft=false){
  if(this.o.gray&&bw==='dark'&&!soft)return this.darkFill('dark');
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
