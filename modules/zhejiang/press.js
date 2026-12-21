// Monochrome conventions for the two exam references. All marks are vector shapes.
function pressArt(p,id,o,m,dots,links,width,height){
 const cr=id==='XT009',plate=PRINT[id],paper=o.paper;
 const ink=cr?NEO_STYLE.paper.crystal:NEO_STYLE.paper.chain,sz=o.scale/100;
 p.ink=ink;
 const radii=cr?[9.81,5.37,6.85]:[32.65,25.43,20.28,19.3];
 const unit=paper?1:dots[0].r/(radii[0]*sz);
 dots.forEach((q,i)=>{
    if(paper)q.pt=plate.points[i];
    q.r=radii[q.k]*unit*sz;
 });
 const W=paper?(cr?(o.legend?592:479):1014):width+(cr&&o.legend?126:0);
 const H=paper?(cr?(o.caption?528:475):(o.caption?402:385)):height+(o.caption?43:0);
 function ball(pt,k,r,attr='',key=false){
    let white=cr?k===2:k===1||k===3;
    let w=white?(cr?(key?2.3:2.65):1.98):(cr?0:1.1);
    w*=key?1:Math.min(1.1,unit);
    const name=cr&&k?'charcoal':'black';
    p.disk(pt,r-w/2,white?'#fff':p.darkFill(name),w?ink:'none',w,attr)
 }
 const line=2.5;
 if(cr&&o.frame){
   const corners=paper?[[195.4,119.9],[88,159.4],[195.4,348.8],[88,388.4],[388.6,119.9],[281.2,159.4],[388.6,348.8],[281.2,388.4]]:dots.map(u=>u.pt);
   for(let j=0;j<8;j++)for(let a of [1,2,4])if(!(j&a))p.line(corners[j],corners[j+a],line,ink)
 }
 const stroke=paper?1:Math.min(1.1,unit);
 const bar=(a,b)=>{p.line(a,b,11.95*stroke,ink);p.line(a,b,8.55*stroke,NEO_STYLE.paper.rod)};
 const caps=[];
 for(const [idx,[i,j]] of links.entries()){
    let a=dots[i],b=dots[j];
    if(cr){p.line(a.pt,b.pt,2.53,ink);continue}
    bar(a.pt,b.pt);
    const d=D(a.pt,b.pt);
    if(d<a.r+b.r+1)continue;
    for(let l=0;l<2;l++){
      const u=l?b:a,v=l?a:b;
      let rel=paper?plate.caps[idx][l]:null;
      if(!paper&&u.d<v.d){
        let length=Math.hypot(d,(u.d-v.d)*unit*64);
        rel=Math.max(.58,d/length)
      }
      if(!rel)continue;
      const point=t=>u.pt.map((z,k)=>z+(v.pt[k]-z)*t/d);
      const stop=Math.min(u.r+3.6*stroke,d-v.r-7*stroke);
      if(stop>u.r*rel)caps.push([point(u.r*rel),point(stop),point(stop+3*stroke)])
    }
 }
 for(const [idx,v] of [...dots.entries()].sort((a,b)=>b[1].d-a[1].d))
    ball(v.pt,v.k,v.r,'data-atom="'+idx+'" data-kind="'+v.k+'"');
 for(const [a,b,c] of caps){
    p.line(a,b,11.95*stroke,ink);p.line(a,c,8.55*stroke,NEO_STYLE.paper.rod)
 }
 if(cr&&o.legend){
   const x=paper?502.65:width+26,y=paper?259.1:height/2-52.5;
   for(const [i,[k,r,s]] of [[1,5.05,'H₂O'],[2,6.38,'Cl'],[0,9.13,'Cr']].entries()){
      ball([x,y+i*52.47],k,r,'',true);
      if(i===0)p.add('<text x="'+(x+23.7)+'" y="'+(y+9)+'" fill="'+ink+'" font-family="Times New Roman,serif" font-size="30">H<tspan dy="3" font-size="18">2</tspan><tspan dy="-3">O</tspan></text>');
      else p.text([x+23.7,y+9+i*52.8],s,30,'start')
   }
 }
 if(!cr){
    for(const start of paper?[52.18,817.91]:[13,W-67])for(let i=0;i<6;i++)p.disk([start+i*10.58,paper?174.82:height/2],1.83,ink);
    const tag=dots[m.tag];let q=[765.36,312.03];
    if(!paper){
      let best=-Infinity;
      for(let a of [.17,-.54,.8,-1.2,1.55,2.4,3.14,-2])for(const r of [tag.r+24,tag.r+42]){
        const at=[tag.pt[0]+r*Math.cos(a),tag.pt[1]+r*Math.sin(a)];
        const free=Math.min(...dots.map(v=>D(at,v.pt)-v.r),at[0],W-at[0],at[1],height-at[1],
          ...links.map(([i,j])=>{const f=dots[i].pt,g=dots[j].pt,dx=g[0]-f[0],dy=g[1]-f[1];
          const t=Math.max(0,Math.min(1,((at[0]-f[0])*dx+(at[1]-f[1])*dy)/(dx*dx+dy*dy||1)));
          return D(at,[f[0]+dx*t,f[1]+dy*t])-6*stroke}));
        const score=Math.min(free,20)-r*.13-Math.abs(a-.17);
        if(score>best){best=score;q=at}
      }
    }
    p.disk(q,14.65,'#fff',ink,1.1,'data-tag="'+m.tag+'"');
    p.text([q[0]-.7,q[1]+9.65],'1',30)
 }
 if(o.caption){
   p.add('<g font-weight="300">');
   const cx=paper?(cr?249.6:448.6):W/2,y=paper?(cr?498:388):H-10;
   const s=cr?29:27;
   p.text([cx-s*1.82,y],'第',s);
   p.text([cx-s*.49,y],cr?'17':'13',s);
   p.text([cx+s*.83,y],'题',s);
   p.text([cx+s*1.94,y],'图',s);p.add('</g>')
 }
 let svg=p.finish(round(W),round(H),id).replace(/-?\d+\.\d{6,}/g,x=>String(+Number(x).toFixed(5)));
 return {svg,n:dots.length,links:links.length}
}
