const fs=require('fs'),path=require('path');
const src=__dirname,read=n=>fs.readFileSync(path.join(src,n),'utf8'),parse=n=>JSON.parse(read(n+'.json'));
const catalog=parse('catalog'),models=catalog.map(e=>parse(e.id));
const runtime=require('./runtime.cjs'),script=runtime.source('pen.js','draw.js');
const {renderCell,palettes}=runtime.load(script,'renderCell,palettes');
const folder=path.resolve(process.argv[2]||'成图');
fs.mkdirSync(folder,{recursive:true});
const save=(n,v)=>fs.writeFileSync(path.join(folder,n),v);
for(const [style,name] of palettes.entries()){
 fs.mkdirSync(path.join(folder,name),{recursive:true})
 catalog.forEach((it,i)=>{
   const svg=renderCell(it,models[i],{style});
   if(/NaN|undefined|Infinity/.test(svg))throw Error(it.id);
   save(name+'/'+it.id+'.svg',svg);
 })
}
if(fs.existsSync(path.join(src,'viewer.in'))){
 const pics=catalog.map(e=>fs.readFileSync(path.join(src,e.id+'.png')).toString('base64'));
 save('晶胞查图.html',read('viewer.in').replace('/*DATA*/',()=>script+'\nconst catalog='+JSON.stringify(catalog)+',models='+JSON.stringify(models)+',pics='+JSON.stringify(pics)+';\n'));
}
