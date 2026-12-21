const fs=require('node:fs'),path=require('node:path');
const out=process.argv[2]?path.resolve(process.argv[2]):__dirname;
fs.mkdirSync(out,{recursive:true});
const save=(name,content)=>fs.writeFileSync(path.join(out,name),content);
process.chdir(__dirname);
const read=n=>fs.readFileSync(n,'utf8'),json=n=>JSON.parse(read(n));
const runtime=require('./runtime.cjs');
const engine=runtime.source('pen.js','projection.js');
const camera=json('camera.json');
const models=['cell','environment'].map(n=>({...json('model/'+n+'.json'),basis:camera.basis}));
const draw=`
function draw(data,opts) {
  const m=custom(data);
  return render(m,{az:0,el:0,scale:100,hidden:true,figureName:'XT008',viewportWidth:764,...opts})
}`;
const {draw:renderHere}=runtime.load(engine+'\n'+draw,'draw');
for(const [i,n] of ['题图范围','补全配体'].entries()){
 for(const gray of [false,true])save('XT008-'+n+(gray?'-灰度':'-彩色')+'.svg',renderHere(models[i],{gray}));
}
save('XT008-配位晶胞.html',read('page.in').replace('<!--IMAGE-->',fs.readFileSync('题图.png').toString('base64')).replace('/*JS*/',()=>engine+'\n'+draw+'\nconst models='+JSON.stringify(models)+';\n'));
