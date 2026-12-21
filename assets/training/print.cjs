const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const out=path.resolve(process.argv[2]||'成图'),cat=require('./catalog.json'),read=(f)=>fs.readFileSync(path.join(out,f),'utf8');
const palettes=['原卷黑白','彩色','普通灰度'];
function graphic(i,style){
 const id=cat[i].id;
 if(style<0)return '<img src="data:image/png;base64,'+fs.readFileSync(path.join(__dirname,id+'.png')).toString('base64')+'">';
 const key='f'+i+'v'+style+'_';
 return read(palettes[style]+'/'+id+'.svg').replace(/id="/g,'id="'+key).replace(/url\(#/g,'url(#'+key)
}
function formula(f){return f.replace(/[₀-₉]/g,c=>'<sub>'+(c.charCodeAt(0)-8320)+'</sub>')}
const head=['铜的配位环境','六配位结构','晶轴、视图与胞外配体'];
const notes=['文献式的 [CuBr₂] 后有下标 2。','中层短杆按来稿方向保留。','NH₃ 以配位 N 的位置表示。','题图版保留原图中 Cl 的位置。','M 未指定，坐标按题图估计。','两个视图共用同一组位点。','晶格参数有文献依据，配体位置为估计值。'];
function atlas(){
const body=[[0,1],[2,3],[4,5,6]].map((ids,index)=>{
return '<article><header><b>CHEM–DRAW NEO　 /　 03</b><span>晶胞训练　·　七题对照</span></header><h1>'+head[index]+'</h1><aside><span>原始题图</span><span>原卷黑白</span><span>彩色</span></aside>'+ids.map(i=>'<section><div class="figs" style="height:'+(ids.length===2?65:40)+'mm">'+[-1,0,1].map(t=>'<div>'+graphic(i,t)+'</div>').join('')+'</div><div class="caption"><b>'+cat[i].id+'</b><strong>'+formula(cat[i].formula)+'</strong><span>'+notes[i]+'</span><em>'+cat[i].status+'</em></div></section>').join('')+'<footer>钱塘化韵　 /　 化学绘图<span>0'+(index+1)+'　 /　 03</span></footer></article>'
}).join('');
return '<meta charset="utf-8"><style>@page{size:A4 landscape;margin:0}*{box-sizing:border-box}body{margin:0;color:#193948;font:10pt "PingFang SC",sans-serif}article{padding:9mm 14mm;height:209.8mm;break-after:page;position:relative}article:last-child{break-after:auto}header,footer,.caption{display:flex;align-items:center;justify-content:space-between}b,footer,header{font:600 9pt Menlo,system-ui;color:#096e68;letter-spacing:.03em}header{border-bottom:1px solid #8cb8b1;padding-bottom:2.6mm}h1{font:600 17pt "Songti SC";margin:3.3mm 0}aside,.figs{display:grid;grid-template-columns:repeat(3,1fr);text-align:center}aside{color:#507078;padding:0 0 1.5mm}section{border-top:1px solid #cfdfdc}.figs{padding:2mm 0}.figs div{min-height:0}.figs div+div{border-left:1px solid #e1e9e7}svg,img{width:97%;height:100%;object-fit:contain;display:block;margin:auto}.caption{height:10mm;gap:5mm;justify-content:start}.caption strong{font:600 11pt "Times New Roman"}sub{line-height:0}.caption span,em{font:9.5pt "Songti SC"}em{margin-left:auto;color:#466b72}footer{position:absolute;bottom:7mm;left:14mm;right:14mm;border-top:1px solid #8cb8b1;padding-top:2mm}</style>'+body
}
(async()=>{const br=await chromium.launch({channel:'chrome'});try{
 const pg=await br.newPage({viewport:{width:1390,height:763}});
 await pg.setContent(atlas());await pg.evaluate(()=>document.fonts.ready);
 await pg.pdf({path:path.join(out,'晶胞编号对照册.pdf'),printBackground:true,preferCSSPageSize:true});
 const html='<style>body{margin:25px 40px;font:17px "Songti SC";color:#183746}header{display:flex;align-items:center;justify-content:space-between;font-size:24px;font-weight:600;border-bottom:1px solid #9ebfbc;padding-bottom:13px}header span,b{color:#036d67;font:600 15px Menlo}main{display:grid;grid-template-columns:repeat(12,1fr)}figure{margin:0;grid-column:span 3;text-align:center;padding:22px 8px 16px}figure:nth-child(n+5){grid-column:span 4;border-top:1px solid #cbdedb}svg{height:255px;width:97%}figcaption{margin-top:9px;font:20px "Times New Roman"}sub{line-height:0}</style><header>晶胞训练　·　七题图版<span>CHEM–DRAW NEO　 /　 XT010–016</span></header><main>';
 for(let j of [0,1]){
  await pg.setContent(html+cat.map((it,i)=>'<figure>'+graphic(i,j)+'<figcaption><b>'+it.id+'</b>　'+formula(it.formula)+'</figcaption></figure>').join('')+'</main>');
  await pg.screenshot({path:path.join(out,palettes[j]+'总览.png'),fullPage:true});
 }
 for(const name of palettes)for(const t of cat){
  const svg=read(name+'/'+t.id+'.svg'),[,w,h]=svg.match(/width="([0-9.]+)mm" height="([0-9.]+)mm"/);
  await pg.setContent('<style>@page{margin:0;size:'+w+'mm '+h+'mm}body{margin:0}svg{display:block;width:100%;height:100%;position:absolute;top:0;left:0}</style>'+svg);
  await pg.pdf({path:path.join(out,name,t.id+'.pdf'),printBackground:true,preferCSSPageSize:true});
 }
}finally{await br.close()}})()
