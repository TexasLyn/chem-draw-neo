const fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||'图稿'),read=(...f)=>fs.readFileSync(path.join(...f),'utf8');
require('./drawing.cjs');
const items=JSON.parse(read(root,'编号索引.json')).map(t=>({...t,svg:read(root,t.category,t.id+'.svg'),ref:t.category==='图版'?fs.readFileSync(path.join(__dirname,t.id+'.png')).toString('base64'):undefined}));
fs.writeFileSync(path.join(root,'电子云查图.html'),read(__dirname,'index.in').replace('/*DATA*/',()=>JSON.stringify(items)));
