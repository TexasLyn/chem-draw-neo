const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'图稿');
const list=JSON.parse(fs.readFileSync(path.join(root,'编号索引.json')));
const read=i=>fs.readFileSync(path.join(root,list[i].category,list[i].id+'.svg'),'utf8');
function fig(i){
 const k='fig'+i+'_';
 return read(i).replace(/id="/g,'id="'+k).replace(/url\(#/g,'url(#'+k)
}
const plan=require('./layout.json');
const css='<meta charset="utf-8"><style>@page{size:A4 landscape;margin:0}*{box-sizing:border-box}body{margin:0;font:10pt "Songti SC",serif;color:#193948}article{position:relative;height:209.85mm;padding:9mm 13mm;break-after:page}article:last-child{break-after:auto}header,footer,aside{display:flex;justify-content:space-between;align-items:center}header{height:12mm;font-weight:600;font-size:16pt;border-bottom:1px solid #81b3b7;padding-bottom:3mm}b,footer{font:600 9pt Menlo,system-ui;color:#086b76}section{display:grid}section+section{border-top:.65px solid #ccdcdf}figure{margin:0;padding:1.6mm 3mm;min-height:0;display:flex;flex-direction:column}figure+figure{border-left:.65px solid #ccdcdf}aside{font-size:9pt;gap:4mm;flex:0 0 5mm;justify-content:start}svg{height:0;width:100%;flex:1;min-height:0}footer{position:absolute;bottom:7.5mm;left:13mm;right:13mm;border-top:1px solid #81b3b7;padding-top:2.5mm}</style>';
const html=css+plan.map(([name,rows,heights],j)=>'<article><header>'+name+'<b>CHEM–DRAW NEO　 /　 '+(j<5?'教材图版':'独立素材')+'</b></header>'+rows.map((row,r)=>'<section style="height:'+heights[r]+'mm;grid-template-columns:repeat('+row.length+',1fr)">'+row.map(i=>'<figure><aside><b>'+list[i].id+'</b>'+list[i].name+'</aside>'+fig(i)+'</figure>').join('')+'</section>').join('')+'<footer><span>钱塘化韵　 /　 电子云与空间结构</span><span>0'+(j+1)+'　 /　 09</span></footer></article>').join('');
(async()=>{const br=await chromium.launch({channel:'chrome'});try{
 const pg=await br.newPage();
 await pg.setContent(html);await pg.evaluate(()=>document.fonts.ready);
 await pg.pdf({path:path.join(root,'电子云编号图册.pdf'),preferCSSPageSize:true,printBackground:true});
 fs.mkdirSync(path.join(root,'高清图'),{recursive:true});
 for(let i=0;i<8;i++){
  const t=list[i],svg=read(i),[,w,h]=svg.match(/width="([0-9.]+)mm" height="([0-9.]+)mm"/);
  await pg.setViewportSize({width:3000,height:Math.round(3000*t.h/t.w)});
  await pg.setContent('<style>@page{margin:0;size:'+w+'mm '+h+'mm}body{margin:0}svg{display:block;width:100%;height:100%;position:absolute;top:0;left:0}</style>'+svg);
  await pg.pdf({path:path.join(root,'图版',t.id+'.pdf'),printBackground:true,preferCSSPageSize:true});
  await pg.screenshot({path:path.join(root,'高清图',t.id+'.png')})
 }
 const shots=[0,1,2,3,4,5,6,7];
 const view='<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:18px 33px;font:18px "Songti SC";color:#193948}header{display:flex;justify-content:space-between;align-items:center;font:600 25px "Songti SC";margin:12px 0 14px}b{font:600 15px Menlo,system-ui;color:#086b76}main{display:grid;grid-template-columns:repeat(12,1fr)}figure{margin:0;padding:12px 20px;grid-column:span 6;border-top:1px solid #b5cfd3}figure:nth-child(1),figure:nth-child(2){grid-column:span 12}figure:nth-child(3){grid-column:span 12}figure:nth-child(6),figure:nth-child(7),figure:nth-child(8){grid-column:span 4}figure:nth-child(5),figure:nth-child(7),figure:nth-child(8){border-left:1px solid #b5cfd3}svg{width:100%;display:block;height:280px}figure:nth-child(1) svg{height:325px}figure:nth-child(2) svg,figure:nth-child(3) svg{height:164px}figure:nth-child(n+6) svg{height:188px}</style><header>电子云、杂化与空间结构<b>CHEM–DRAW NEO　 /　 教材图版</b></header><main>'+shots.map(i=>'<figure><b>'+list[i].id+'</b>　'+list[i].name+fig(i)+'</figure>').join('')+'</main>';
 await pg.setViewportSize({width:1320,height:680});await pg.setContent(view);await pg.screenshot({path:path.join(root,'八图总览.png'),fullPage:true})
}finally{await br.close()}})()
