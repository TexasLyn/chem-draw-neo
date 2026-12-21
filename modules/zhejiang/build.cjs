const fs=require('fs'),path=require('path');
process.chdir(__dirname);
const out=path.resolve(process.argv[2]||'../成图');
fs.mkdirSync(out,{recursive:true});
const read=n=>fs.readFileSync(n,'utf8'),ids=['XT009','NT001'];
const data=Object.fromEntries(ids.map(id=>[id,JSON.parse(read(id+'.json'))]));
const paperData=Object.fromEntries(ids.map(id=>[id,JSON.parse(read(id+'-print.json'))]));
const runtime=require('./runtime.cjs');
const script=runtime.source('pen.js')+'\nconst DATA='+JSON.stringify(data)+';\n'+ 'const PRINT='+JSON.stringify(paperData)+';\n'+read('press.js')+'\n'+read('render.js');
const {draw}=runtime.load(script,'draw');
for(const id of ids){
 const layouts=[['原题排版',{paper:true,caption:true}],['坐标重建',{}],id==='NT001'?['四单元',{count:4}]:['胞内及边界',{inner:true}]];
 for(const [key,opts] of layouts)for(const gray of [false,true,"print"]){
    const {svg,n,links}=draw(id,{...opts,gray:!!gray,press:gray==="print"});
    if(/NaN|undefined|Infinity/.test(svg))throw Error('bad svg');
    console.log(id,key,n,links);
    fs.writeFileSync(path.join(out,id+'-'+key+(gray==='print'?'-原卷黑白':gray?'-灰度':'-彩色')+'.svg'),svg)
 }
}
if(fs.existsSync('viewer.in')){
 let html=read('viewer.in').replace('/*MODEL*/',()=>script);
 for(const id of ids)html=html.replace('@'+id+'@',fs.readFileSync(id+'.png').toString('base64'));
 fs.writeFileSync(path.join(out,'黑白试样对照.html'),html)
}
