// Render one editable projection without rebuilding the training atlas.
const fs=require('fs'),path=require('path'),assert=require('assert');
const [styleFile,modelFile,out,mode='paper',az='0',el='0']=process.argv.slice(2);
if(!out||!['paper','model'].includes(mode))throw Error('node render.cjs style.json model.json new-folder [paper|model] [az] [el]');
const read=f=>fs.readFileSync(f,'utf8');
const item=JSON.parse(read(styleFile)),record=JSON.parse(read(modelFile)),paper=mode==='paper';
const code=['pen.js','draw.js'].map(n=>read(path.join(__dirname,n))).join('\n');
const {renderCell,palettes}=Function('module',code+'\nreturn {renderCell,palettes}')(undefined);
const n=record.k.length,idx=i=>Number.isInteger(i)&&i>=0&&i<n;
const points=(a,d)=>a.length===n&&a.every(p=>p.length===d&&p.every(Number.isFinite));
assert(/^[A-Za-z0-9_-]+$/.test(item.id)&&n>0&&points(record.xyz,3)&&(!paper||points(record.paper,2)));
assert(record.k.every(k=>Number.isInteger(k)&&item.r[k]>0&&item.ink[k]&&item.gray[k]&&item.color[k]));
for(const pairs of [record.frame,record.links,record.paperLinks||[]])assert(pairs.every(([i,j])=>idx(i)&&idx(j)&&i!==j));
assert(Number.isFinite(+az)&&Number.isFinite(+el));
const outputs=palettes.map((name,style)=>{
 const svg=renderCell(item,record,{style,paper,az:+az,el:+el});
 assert(!/NaN|Infinity|undefined/.test(svg));return [item.id+'-'+name+'.svg',svg];
});
fs.mkdirSync(out);
for(const [name,svg] of outputs)fs.writeFileSync(path.join(out,name),svg);
