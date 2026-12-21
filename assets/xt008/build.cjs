const fs=require('node:fs'),path=require('node:path');
process.chdir(__dirname);
const read=n=>fs.readFileSync(n,'utf8'),json=n=>JSON.parse(read(n));
const core=read('figures.js'),camera=json('camera.json');
const models=['cell','environment'].map(n=>({...json('model/'+n+'.json'),basis:camera.basis}));
const draw=`
function draw(data,opts) {
  const m=custom(data);
  return render(m,{az:0,el:0,scale:100,hidden:true,split:true,...opts}).replace('自定义晶胞','XT008').replace('0 0 860 550','0 0 764 550').replace('111.8mm','99.32mm')
}`;
const engine=core.replace("Math.min(24,r*248)","Math.min(24,r*43)").replace("p.line(u,v,style==='dash'?2.4:3.6",`if(o.split&&style==='line'){
    const mid=u.map((x,k)=>(x+v[k])/2);
    const color=k=>{const t=types[dots[k].k];return inks[o.gray?t[3]:t[2]][2]};
    p.line(u,v,6.6,p.ink);p.line(u,mid,3.8,color(i));p.line(mid,v,3.8,color(j));
    continue
   }
   p.line(u,v,style==='dash'?2.4:3.6`);
if(engine===core)throw Error('renderer mismatch');
const renderHere=Function('module',engine+'\n'+draw+'\nreturn draw')(undefined);
for(const [i,n] of ['题图范围','补全配体'].entries()){
 for(const gray of [false,true])fs.writeFileSync('XT008-'+n+(gray?'-灰度':'-彩色')+'.svg',renderHere(models[i],{gray}));
}
fs.writeFileSync('XT008-配位晶胞.html',read('page.in').replace('<!--IMAGE-->',fs.readFileSync('题图.png').toString('base64')).replace('/*JS*/',()=>engine+'\n'+draw+'\nconst models='+JSON.stringify(models)+';\n'));
