const runtime=require('./runtime.cjs'),script=runtime.source('pen.js','projection.js','figures.js');
const fs=require('node:fs'),path=require('node:path'),{entries,render}=runtime.load(script,'entries,render');
const out=process.argv[2];if(!out)throw Error('node build.cjs NEW_DIRECTORY');
fs.mkdirSync(out);
const save=(n,v)=>fs.writeFileSync(path.join(out,n),v);
const ids=new Set();
for (const gray of [false,true]){
 const dir=gray?'灰度':'彩色';fs.mkdirSync(path.join(out,dir));
 for(const e of entries){
  const svg=render(e,{gray});
  if(/NaN|undefined|Infinity/.test(svg))throw Error('bad coordinates '+e.id);
  save(dir+'/'+e.id+'.svg',svg);
  if(!gray){if(ids.has(e.id))throw Error('duplicate id');ids.add(e.id)}
 }
}
const index=entries.map(({id,name,kind,desc,defaults,spec,fixed})=>({id,name,kind,desc,defaults,spec,fixed}));
save('模型索引.json',JSON.stringify(index,null,2));
save('查图与调图.html',fs.readFileSync(path.join(__dirname,'viewer.in'),'utf8').replace('/*FIGURES*/',()=>script));
console.log('Built '+entries.length+' figures in both palettes.');
