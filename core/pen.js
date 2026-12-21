'use strict';
// All coordinates in the drawing plane are in SVG units. Fractional coordinates are separate.
const rad=Math.PI/180,round=x=>+x.toFixed(3),D=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1]);
const {inks,reflections}=NEO_STYLE;
class Pen{
 constructor(o){this.o=o;this.defs={};this.s='';this.colors=o.gray?NEO_STYLE.gray:NEO_STYLE.color;this.ink=this.colors.ink;this.stroke=this.colors.stroke}
 darkFill(kind='black'){
  const choice=Object.hasOwn(reflections,this.o.reflection)?this.o.reflection:NEO_STYLE.reflection;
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
  if(NEO_STYLE.mirror&&this.o.gray&&bw==='dark'&&!soft)return this.darkFill('dark');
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
  w*=NEO_STYLE.rodWidthScale;
  this.line(a,b,w+NEO_STYLE.rodOutline,this.ink);this.line(a,b,w,this.colors.rod);
  const k=w*.18/D(a,b);if(!Number.isFinite(k))return;
  const tr=([x,y])=>[x+(b[1]-a[1])*k,y-(b[0]-a[0])*k];
  this.line(tr(a),tr(b),.25*w,this.colors.shine)
 }
 disk([x,y],r,fill,stroke='none',sw=0,attr=''){this.add('<circle cx="'+round(x)+'" cy="'+round(y)+'" r="'+round(r)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" '+attr+'/>')}
 ball(p,r,k,bw='dark',attr=''){this.disk(p,r,this.fill(k,bw),this.o.gray?'#292929':inks[k][3],Math.max(.95,r*.059),attr)}
 text([x,y],s,size=26,anchor='middle',italic=false,extra=''){
  this.add('<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+this.ink+'" font-family="'+NEO_STYLE.font+'" font-size="'+size+'" font-style="'+(italic?'italic':'normal')+'" '+extra+'>'+s.replace(/[₀-₉]/g,c=>'<tspan dy="'+size*.21+'" font-size="'+size*.7+'">'+(c.charCodeAt(0)-8320)+'</tspan><tspan dy="'+(-size*.21)+'"></tspan>').replace(/<\/tspan><tspan dy="([^"]+)"><\/tspan>(.)/g,'</tspan><tspan dy="$1">$2</tspan>')+'</text>')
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
