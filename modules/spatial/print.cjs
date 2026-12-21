const runtime=require('./runtime.cjs'),script=runtime.source('pen.js','projection.js','figures.js');
// Optional print layouts. Requires Playwright and local Google Chrome.
const {chromium}=require('playwright'),{entries,render}=runtime.load(script,'entries,render'),path=require('path'),fs=require('fs');
const folder=process.argv[2];if(!folder)throw Error('node print.cjs existing-output-dir')
const pages=[
 ['电子云轮廓与轨道重叠','单色表示空间轮廓，未标注波函数相位。重叠图的黑点表示原子核位置。',[[56,0,1,2],[56,3,4,5],[55,6,7],[56,8,9]]],
 ['分子构型与电子对','球径与视角用于展示构型。孤电子对用带两个点的浅色区域表示。',[[74,10,11],[75,12,13],[74,14,15]]],
 ['晶胞、晶轴与俯视图','三个模型均可在查图页中旋转。六方模型中的轴长比和层高只作示意。',[[85,16,17],[138,18]]],
 ['配位基团与晶胞边界','按题图的投影关系编排。图中保留胞外的配体，不能据此直接确定三维占位。',[[111,19],[112,20]]],
 ['配位链、氢键网络与吸附','配位链两端以省略号示延伸，六元环网络以虚线标示氢键。',[[72,21],[91,22],[60,23]]]
];
function one(e,gray){
 const id=e.id+'_';
 return render(e,{gray}).replace(/id="([^"]+)"/g,'id="'+id+'$1"').replace(/url\(#/g,'url(#'+id)
}
function pageHtml(gray){
 const html=pages.map(([title,sub,rows],i)=>'<article><header><span>CHEM–DRAW NEO　 /　 02</span><span>晶胞与电子云　·　'+(gray?'灰度':'彩色')+'图版</span></header><h1>'+title+'</h1><p>'+sub+'</p><main>'+rows.map(([h,...indices])=>'<section style="height:'+h+'mm">'+indices.map(j=>{
 const e=entries[j];return '<figure><div style="height:'+(h-15)+'mm">'+one(e,gray)+'</div><figcaption><b>'+e.id+'</b>　'+e.name+'</figcaption></figure>'
 }).join('')+'</section>').join('')+'</main><footer><span>钱塘化韵　 /　 化学绘图</span><span>0'+(i+1)+'　/　05</span></footer></article>').join('');
 return '<meta charset="utf-8"><style>@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:10pt "PingFang SC",sans-serif;color:#173744;--accent:#056f66;--rule:#bfd0cd}article{padding:14mm 17mm 0;height:296.8mm;width:210mm;break-after:page}article:last-child{break-after:auto}header,footer{display:flex;justify-content:space-between;font-size:9pt;font-weight:500;letter-spacing:.04em;color:var(--accent)}header{border-bottom:.6pt solid var(--accent);padding-bottom:2.7mm}h1{font:600 19pt "Songti SC",serif;margin:4mm 0 1mm}p{font:10pt "Songti SC",serif;color:#465e69;margin:0 0 4mm}section{display:flex;border-top:.5pt solid var(--rule);padding:3mm 0}figure{flex:1;margin:0;text-align:center}svg{width:94%;height:98%}figcaption{font:10pt "Songti SC",serif;margin-top:1.6mm}b{color:var(--accent);font:600 9pt Menlo}footer{margin-top:4mm;border-top:.5pt solid var(--rule);padding-top:3mm}'+(gray?'*{color:#242424!important;border-color:#9c9c9c!important}':'')+'</style>'+html
}
(async()=>{const br=await chromium.launch({channel:'chrome',headless:true});try{
 const p=await br.newPage();for(const gray of [false,true]){
 const prefix=gray?'灰度':'彩色';await p.setContent(pageHtml(gray));await p.evaluate(()=>document.fonts.ready)
 await p.pdf({path:path.join(folder,prefix+'编号图册.pdf'),printBackground:true,preferCSSPageSize:true,outline:true});
 for (const e of entries){
  const svg=render(e,{gray}),[,w,h]=svg.match(/width="([.\d]+)mm" height="([.\d]+)mm"/)
  await p.setContent('<meta charset="utf-8"><style>@page{size:'+w+'mm '+h+'mm;margin:0}html,body{margin:0}svg{display:block;width:100vw;height:99.7vh}</style>'+svg)
  await p.pdf({path:path.join(folder,prefix,e.id+'.pdf'),printBackground:true,preferCSSPageSize:true})
 }
 }
}finally{await br.close()}})().catch(e=>{console.error(e);process.exitCode=1})
