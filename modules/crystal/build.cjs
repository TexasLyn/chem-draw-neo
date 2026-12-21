const runtime=require('./runtime.cjs'),script=runtime.source('cells.js');
const {cells,paint,check}=runtime.load(script,'cells,paint,check');
const fs=require('fs'),path=require('path');
const out=process.argv[2];
if(!out)throw Error('node build.cjs NEW_DIRECTORY');
const results=cells.map(check);
fs.mkdirSync(out);
const save=(n,v)=>fs.writeFileSync(path.join(out,n),v);
for(const c of cells){
 for(const gray of [false,true])save(c.id+'-'+c.name+(gray?'-灰度':'')+'.svg',paint(c,{gray}));
}
save('晶胞坐标.json',JSON.stringify(cells,null,2));
save('晶胞查图.html',fs.readFileSync(path.join(__dirname,'viewer.in'),'utf8').replace('/*MODEL*/',()=>script));
console.table(results)
