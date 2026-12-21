const palettes=['原卷黑白','彩色','普通灰度'];
function renderCell(item,record,options={}){
 const o={style:0,scale:100,paper:true,legend:true,frame:true,links:true,az:0,el:0,...options};
 const no=Number(item.id.slice(2)),print=o.style===0,mono=o.style!==1;
 const p=new Pen({gray:mono,reflection:o.reflection||item.reflection}),ink=mono?'#191919':'#193849',edge=mono?(print?'#181818':'#515151'):'#435e75';
 const [w,h]=item.size;
 function fill(name){
    if(['black','charcoal','graphite'].includes(name))return p.darkFill(name);
    const id='print_'+name;
    if(!p.defs[id]){
      const ramps={
       light:[[0,255],[.51,255],[.81,219],[.93,178],[1,134]],
       metal:[[0,255],[.22,237],[.42,137],[.75,91],[1,58]],
      };
      p.defs[id]='<radialGradient id="'+id+'" cx="50%" cy="49%" r="50%">'+ramps[name].map(([t,v])=>'<stop offset="'+t+'" stop-color="rgb('+v+','+v+','+v+')"/>').join('')+'</radialGradient>'
    }
    return 'url(#'+id+')'
 }
 function ball(q,r,k,attr=''){
    if(!print){p.ball(q,r,item.color[k],item.gray[k],attr);return}
    const name=item.ink[k],sw=name==='open'?Math.min(2.05,r*.36):name==='light'?1.35:Math.min(1.28,r*.14);
    p.disk(q,r-sw/2,name==='open'?'white':fill(name),ink,sw,attr)
 }
 function rod(a,b,width){
    if(!width)return;
    if(print){
       p.line(a,b,width,ink);
       if(no===11||no===12||no===16)p.line(a,b,width*.47,no===16?'#444444':'#858585')
    }else{p.rod(a,b,Math.max(1.2,width-.98))}
 }
 function arrow(a,b,wide=false){
    const r=D(a,b),x=(b[0]-a[0])/r,y=(b[1]-a[1])/r,v=(s,t)=>[b[0]-x*s-y*t,b[1]-y*s+x*t].map(round);
    const wt=wide?4.6:1.7;
    p.line(a,v(wide?13:1,0),wt,ink);
    p.path('M'+v(wide?17:6,wide?6.8:3.2)+' L'+b+' L'+v(wide?17:6,wide?-6.8:-3.2)+(wide?' Z':''),wide?1.5:1.6,ink,wide?ink:'none')
 }
 function axes(origin,lines,size,wide=false){
    for(const [a,x,y,bx,by] of lines){arrow(origin,[x,y],wide);p.text([bx,by],a,size,'middle',true)}
    if(wide)ball(origin,9.2,0)
 }
 const a=o.az*rad,e=o.el*rad;
 function project([x,y,z]){
   const depth=x*Math.sin(a)+z*Math.cos(a);
   return [x*Math.cos(a)-z*Math.sin(a),y*Math.cos(e)-depth*Math.sin(e),depth*Math.cos(e)+y*Math.sin(e)]
 }
 function paint(side=false){
    const view=(o.side&&record.alt?record.alt:record.xyz).map(project),data=side?record.side:record.paper;
    const vx=view.map(q=>q[0]),vy=view.map(q=>q[1]),cx=(Math.max(...vx)+Math.min(...vx))/2,cy=(Math.max(...vy)+Math.min(...vy))/2;
    const maxX=o.legend&&item.leg.length?item.leg[0]-item.r[item.order[0]]-12:w;
    const margin=Math.max(...item.r)*1.12+5;
    const zoom=Math.min((maxX-margin*2)/(Math.max(...vx)-Math.min(...vx)),(h-margin*2)/(Math.max(...vy)-Math.min(...vy)));
    const dots=view.map(([x,y,d],i)=>({q:o.paper?data[i]:[(x-cx)*zoom+maxX/2,(y-cy)*zoom+h/2],d,k:record.k[i],r:item.r[record.k[i]]*o.scale/100}));
    if(o.frame)for(const [i,j] of record.frame)p.line(dots[i].q,dots[j].q,item.frame,edge)
    const pairs=o.paper&&record.paperLinks?record.paperLinks:record.links;
    const tips=[],front=new Map();
    if(o.links)for(const [i,j] of pairs){
      const u=dots[i],v=dots[j],len=D(u.q,v.q);
      const [b,c]=u.d>v.d?[u,v]:[v,u];
      const raised=[11,12,16].includes(no)&&b.k===0&&len>=2;
      if(print||!raised)rod(u.q,v.q,item.line);
      if(!raised)continue;
      const start=Math.min(.89*b.r,Math.max(.55*b.r,len-c.r-.25*item.line));
      const at=t=>b.q.map((z,k)=>z+(c.q[k]-z)*t/len);
      if(print){
        const end=Math.min(len-c.r,b.r+1.5*item.line);
        if(end>start)tips.push([at(start),at(end)]);
      }else{
        // Paint the complete rod once, between the two spheres in depth.
        // Keep the original direction so the highlight stays on the same side.
        if(len<=start){rod(u.q,v.q,item.line);continue}
        if(!front.has(b))front.set(b,[]);
        front.get(b).push(b===u?[at(start),c.q]:[c.q,at(start)]);
      }
    }
    for(const [i,v] of [...dots.entries()].sort((u,v)=>v[1].d-u[1].d)){
       ball(v.q,v.r,v.k,'data-atom="'+i+'" data-species="'+v.k+'"');
       for(const [a,b] of front.get(v)||[])rod(a,b,item.line);
    }
    for(const [u,v] of tips)rod(u,v,item.line)

    if(no===14&&o.legend&&o.paper){
      p.text([219,140],'M',22);
      axes([48,238], [['a',11,278,10,296],['b',106,239,122,250],['c',48,180,49,174]],31,true)
    }
 }
 if(no===15&&o.paper){
    paint(true);
    if(o.legend)axes([82,231],[['c',56,254,73,259]],29)
 }
 paint();
 if(no===15&&o.paper&&o.legend)axes([478,216],[['a',452,239,466,251],['b',531,217,524,211],['c',478,155,494,162]],29)
 if(o.legend&&item.leg.length){
    const [x,y,step,dx,size]=item.leg;
    item.order.forEach((k,i)=>{
      const cy=y+i*step,label=item.keys[i];ball([x,cy],item.r[k],k);
      const parts=label.split(/([₀-₉⁺])/),line=parts.map(v=>v==='⁺'?'<tspan dy="-'+size*.38+'" font-size="'+size*.65+'">+</tspan>':v.match(/[₀-₉]/)?'<tspan dy="'+size*.18+'" font-size="'+size*.62+'">'+(v.charCodeAt(0)-8320)+'</tspan>':v?' <tspan>'+v+'</tspan>':'').join('').replaceAll(' <tspan>','<tspan>').replace('</tspan><tspan>O','</tspan><tspan dy="-'+size*.18+'">O').replace('dy="-'+size*.38+'"','dy="-'+size*.70+'"');
      p.add('<text x="'+(x+dx)+'" y="'+round(cy+size*.3)+'" font-family="Times New Roman,serif" font-size="'+size+'" fill="'+ink+'">'+line+'</text>')
    })
 }
 return p.finish(w,h,item.id).replace(/-?\d+\.\d{6,}/g,v=>String(round(Number(v))))
}
if(typeof module!=='undefined')module.exports={renderCell,palettes};
