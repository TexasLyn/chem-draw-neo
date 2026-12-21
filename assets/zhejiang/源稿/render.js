function draw(id,opt={}){
 const o={paper:false,az:0,el:0,scale:100,frame:true,legend:true,caption:false,count:2,inner:false,gray:false,...opt};
 const cr=id==='XT009',data=DATA[id],m=(cr||o.paper)?data:data.models[o.count];
 const n=cr&&o.inner&&!o.paper?m.inner:m.pos.length,p=new Pen(o);
 const styles=cr?[[.31,'violet','mid'],[.17,'blue','dark'],[.215,'teal','paper']]:
  [[.51,'steel','dark'],[.393,'orange','light'],[.313,'teal','mid'],[.30,'blue','paper']];
 const a=o.az*rad,e=o.el*rad,c=Math.cos(a),s=Math.sin(a),f=Math.cos(e),h=Math.sin(e);
 const dots=m.pos.slice(0,n).map(([x,y,z],i)=>{
    const depth=x*s+z*c,point=o.paper?m.ref[i]:[x*c-z*s,y*f-depth*h];
    return {pt:point,d:depth*f+y*h,k:m.k[i],r:styles[m.k[i]][0]*o.scale/100*(o.paper?(cr?31.8:64):1)}
 });
 const bounds=j=>[Math.min(...dots.map(u=>u.pt[j]-u.r)),Math.max(...dots.map(u=>u.pt[j]+u.r))];
 const [l,r]=bounds(0),[t,b]=bounds(1);
 const factor=o.paper?1:Math.min((cr?426:800)/(r-l),(cr?418:360)/(b-t));
 const gap=cr?12:16,margin=cr?gap:84;
 const width=(r-l)*factor+2*margin,height=(b-t)*factor+2*gap;
 const W=width+(cr&&o.legend?124:0),H=height+(o.caption?44:0);
 for(let q of dots){q.pt=[(q.pt[0]-l)*factor+margin,(q.pt[1]-t)*factor+gap];q.r*=factor}
 if(o.press)return pressArt(p,id,o,m,dots,m.edges.filter(([u,v])=>u<n&&v<n),width,height);
 if(cr&&o.frame){
    for(let j=0;j<8;j++)for(const u of [1,2,4])if(!(j&u)){
      p.line(dots[j].pt,dots[j+u].pt,2.05,o.gray?'#555':'#536779')
    }
 }
 const links=m.edges.filter(([u,v])=>u<n&&v<n);
 for(const [u,v] of links){
    const q=dots[u].pt,z=dots[v].pt;
    if(cr)p.line(q,z,2.35,o.gray?'#1f1f1f':'#263e55');
    else p.rod(q,z,Math.max(3,Math.min(11,9.7*(o.paper?1:factor/64))))
 }
 for(const [idx,v] of [...dots.entries()].sort((u,v)=>v[1].d-u[1].d)){
    const [,color,bw]=styles[v.k];p.ball(v.pt,v.r,color,bw,'data-atom="'+idx+'" data-kind="'+v.k+'"')
 }
 if(cr&&o.legend){
    p.legend(width+27,height/2-51,[['H₂O',5.7,'blue','dark'],['Cl',7.2,'teal','paper'],['Cr',10,'violet','mid']],51,26)
 }
 if(!cr){
    for(const start of [14,width-64])for(let i=0;i<6;i++)p.disk([start+i*10,height/2],1.8,p.ink);
    const at=dots[m.tag],labelR=14;
    const candidates=[.17,-.3,.68,-.88,1.2,-1.38,2,-2.3,Math.PI];
    let best=null;
    for(const radius of [at.r+24,at.r+35,at.r+49])for(const angle of candidates){
       const q=[at.pt[0]+radius*Math.cos(angle),at.pt[1]+radius*Math.sin(angle)];
       const free=Math.min(q[0],q[1],width-q[0],height-q[1],...dots.map(v=>D(q,v.pt)-v.r),
         ...links.map(([i,j])=>{const a=dots[i].pt,b=dots[j].pt,d=b.map((v,k)=>v-a[k]),w=Math.min(1,Math.max(0,((q[0]-a[0])*d[0]+(q[1]-a[1])*d[1])/(d[0]*d[0]+d[1]*d[1]||1)));return D(q,d.map((v,k)=>a[k]+v*w))-5}));
       const score=Math.min(free,19)-radius*.12-Math.abs(angle-.17);
       if(!best||score>best.score)best={q,score};
    }
    p.disk(best.q,labelR,'white',p.ink,1.2,'data-tag="'+m.tag+'"');
    p.text([best.q[0],best.q[1]+8],'1',24)
 }
 if(o.caption)p.text([W/2,H-10],cr?'第 17 题图':'第 13 题图',26);
 let svg=p.finish(round(W),round(H),id).replace(/-?\d+\.\d{6,}/g,x=>String(+Number(x).toFixed(5)));
 return {svg,n,links:links.length}
}
