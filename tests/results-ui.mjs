import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { createServer } from "node:http";
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join, resolve, extname } from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

// Candidate-only mode is reproducible without a historical build archive.
// The default retains the full historical comparison and byte-parity checks.
const candidateOnly = process.argv.includes("--candidate-only");
const root = process.env.FILESURE_RESULTS_UI_OUT || "test-results/results-ui";
const before = process.env.FILESURE_RESULTS_UI_BASELINE || "test-results/results-redesign-before", after = "dist";
const roots = candidateOnly ? {after} : {before,after};
const asset = path => readdirSync(path).find(n=>n.startsWith("assets-"));
const bundles = Object.fromEntries(Object.entries(roots).map(([mode,dir])=>[mode,asset(dir)]));
const report={completed:false,comparisonPerformed:!candidateOnly,bundles,assetParity:{},views:[],screenshots:[],axe:[],errors:[],engines:{},density:{}};
mkdirSync(join(root,"screenshots"),{recursive:true});
const save=()=>writeFileSync(join(root,"results-ui-verification.json"),JSON.stringify(report,null,2)+"\n");
const get=(dir,file)=>readFileSync(join(dir,asset(dir),file));
if(!candidateOnly) for(const file of ["companies.json","search.js","data.js","main.js","plus-jakarta-sans-400.woff2","plus-jakarta-sans-500.woff2","plus-jakarta-sans-600.woff2","plus-jakarta-sans-700.woff2","plus-jakarta-sans-800.woff2","ibm-plex-mono-600.woff2"]){
  const a=get(before,file),b=get(after,file);assert.ok(a.equals(b),file);
  report.assetParity[file]=createHash("sha256").update(a).digest("hex");
}
const reference=candidateOnly?after:before;
const {search}=await import(pathToFileURL(resolve(reference,asset(reference),"search.js")));
const {prepareSnapshot}=await import(pathToFileURL(resolve(reference,asset(reference),"data.js")));
const db=prepareSnapshot(JSON.parse(get(reference,"companies.json")));
const files=new Map, types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".woff2":"font/woff2",".txt":"text/plain"};
for(const [mode,dir] of Object.entries(roots)){
  files.set("/"+mode+"/",readFileSync(join(dir,"index.html")));
  for(const f of readdirSync(join(dir,asset(dir))))files.set("/"+mode+"/"+asset(dir)+"/"+f,get(dir,f));
}
const server=createServer((req,res)=>{if(!files.has(req.url))return res.writeHead(404).end();
  res.writeHead(200,{"Content-Type":types[extname(req.url)]||"text/html","Cache-Control":"no-store"}).end(files.get(req.url));
});
await new Promise(done=>server.listen(0,"127.0.0.1",done));
const url="http://127.0.0.1:"+server.address().port+"/";
const axe=readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"),"utf8");
const fmt=new Intl.DateTimeFormat("en-GB",{timeZone:"UTC",day:"numeric",month:"short",year:"numeric"});
const cases=[
  {id:"single",query:"U53131KA2023PTC103014",layout:"single"},
  {id:"duplicate",query:"Falconry Healthcare India Private Limited",layout:"comparison"},
  {id:"max-group",query:"Manthan Logistics Private Limited",layout:"comparison"},
  {id:"long-status",query:"Healthcare",filters:{status:"Under Liquidation"},layout:"table"},
  {id:"ambiguous",query:"Kaveriya Chemicals Private Limited",layout:"comparison"},
  {id:"possible",query:"Lotusfied Healthcare Pvt Ltd",layout:"comparison"},
  {id:"variant",query:"Zephyrus Electricals Pvt Ltd",layout:"comparison"},
  {id:"broad",query:"Healthcare",layout:"table"},
  {id:"long-name",query:"Orchidale Electricals (India) Private Limited",layout:"single"},
  {id:"former",query:"Everline Foods Pvt Ltd",layout:"single"},
  {id:"filtered",query:"Healthcare",filters:{state:"Karnataka",status:"Active"},layout:"table"},
  {id:"filtered-twin",query:"Falconry Healthcare India Private Limited",filters:{state:"Karnataka",status:"Active"},layout:"comparison"},
  {id:"filtered-empty",query:"Falconry Healthcare India Private Limited",filters:{state:"Kerala"},layout:null},
  {id:"empty",query:"Marsupial Observatory Holdings",layout:null},
];
const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
async function enter(page,c){
  await page.selectOption("#state",c.filters?.state||"");await page.selectOption("#status",c.filters?.status||"");
  await page.fill("#query",c.query);await settle(page);await page.locator("#results").waitFor();await page.evaluate(()=>document.fonts.ready);await settle(page);
  await page.locator("#query").blur();await page.evaluate(()=>{document.querySelector("#query").scrollLeft=0;window.scrollTo(0,0)});
}
async function inspect(page,c,mode,engine,w,h,capture=false){
  const expected=search(db,{raw:c.query,filters:c.filters||{}});
  const primary=expected.exactEligible?expected.hits.slice(0,expected.exactEligible):expected.hits;
  const rows=await page.locator(".company:visible").evaluateAll(els=>els.map(el=>({number:el.querySelector(".number").textContent,name:el.querySelector("h3").textContent,detail:[...el.querySelectorAll(".detail")].map(d=>d.lastElementChild.textContent),reasons:[...el.querySelectorAll(".reason")].map(e=>e.textContent),differences:[...el.querySelectorAll(".detail.different")].map(e=>e.dataset.field)})));
  assert.deepEqual(rows.map(r=>r.number),primary.slice(0,20).map(r=>r.number),c.id);
  rows.forEach((row,i)=>{const record=db.companies.get(primary[i].number);assert.equal(row.name,record.name);assert.deepEqual(row.detail,[record.company_number,record.state,record.status,fmt.format(new Date(record.incorporated))]);assert.equal(row.reasons.length,primary[i].evidence.length)});
  const info=await page.evaluate(()=>{
    const vis=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden";
    const all=s=>[...document.querySelectorAll(s)].filter(vis);
    const boxes=all(".company,.identity,.detail,.number,.company h3,.reason,.badge,.detail .value,.former,.history,.comparison-intro,.message p,.match-evidence").filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left< -1).map(e=>[e.className,e.textContent.slice(0,80)]);
    const idWrap=all(".company .number").filter(e=>{const r=document.createRange();r.selectNodeContents(e);return new Set([...r.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.top))).size>1}).map(e=>e.textContent);
    const rect=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height,bottom:b.bottom}};
    const b=all(".company").map(rect),panel=document.querySelector("#results>.panel"),style=document.querySelector(".company .number");
    const align=all(".result-comparison .company").slice(0,2).map(e=>[...e.querySelectorAll(".detail")].map(rect));
    const colors=all(".company h3,.reason,.detail .number,.detail .key,.detail .value,.detail .badge,.comparison-differences").map(e=>{
      const fg=getComputedStyle(e).color;let bg="rgba(0, 0, 0, 0)";for(let a=e;a&&bg==="rgba(0, 0, 0, 0)";a=a.parentElement)bg=getComputedStyle(a).backgroundColor;
      function l(x){const c=x.match(/[\d.]+/g).slice(0,3).map(Number).map(y=>y/255).map(y=>y<=.04045?y/12.92:((y+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722}
      const v=[l(fg),l(bg)].sort((a,b)=>a-b);return {text:e.textContent.slice(0,50),ratio:+((v[1]+.05)/(v[0]+.05)).toFixed(2)}
    });
    return {layout:panel?.dataset.presentation??null,width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,boxes,idWrap,rows:b,alignment:align,visibleRows:b.filter(r=>r.bottom<=innerHeight).length,contrastMin:colors.length?Math.min(...colors.map(c=>c.ratio)):null,font:style?{family:getComputedStyle(style).fontFamily,weight:getComputedStyle(style).fontWeight,size:getComputedStyle(style).fontSize,synthesis:getComputedStyle(style).fontSynthesis}:null,headers:all(".columns").length,status:document.fonts.status};
  });
  if(mode==="after"){
    assert.equal(info.layout,c.layout,c.id);assert.equal(info.overflow,0,c.id);assert.deepEqual(info.boxes,[],JSON.stringify({case:c.id,w,engine,boxes:info.boxes}));assert.deepEqual(info.idWrap,[],c.id);assert.equal(info.status,"loaded");
    if(info.font){assert.match(info.font.family,/IBM Plex Mono/);assert.equal(info.font.weight,"600");assert.equal(info.font.synthesis,"none");assert.ok(info.contrastMin>=4.5,JSON.stringify(info));}
    if(c.layout==="comparison"){
      const fields=["company_number","state","status","incorporated"].filter(f=>new Set(primary.map(hit=>db.companies.get(hit.number)[f])).size>1);
      rows.forEach(row=>assert.deepEqual(row.differences,fields));
      assert.match(await page.locator(".comparison-differences").innerText(),/Company number/);
      if(w>900){assert.ok(info.rows[1].x>info.rows[0].x);assert.ok(Math.abs(info.rows[0].y-info.rows[1].y)<2);info.alignment[0].forEach((r,i)=>assert.ok(Math.abs(r.y-info.alignment[1][i].y)<2,JSON.stringify({c:c.id,w,engine,i,r,second:info.alignment[1][i]})));}
      else {assert.equal(info.rows[1].x,info.rows[0].x);assert.ok(info.rows[1].y>=info.rows[0].bottom);}
    }
    if(c.layout==="table")assert.equal(info.headers,w>960?1:0);
  }
  report.views.push({engine,mode,w,h,case:c.id,...info,ids:rows.map(r=>r.number),primaryCount:primary.length});
  if(c.id==="broad"&&w===1440&&engine==="chromium")report.density[mode]={firstRowY:info.rows[0].y,firstRowHeight:info.rows[0].height,medianRowHeight:[...info.rows.map(r=>r.height)].sort((a,b)=>a-b)[10],fullyVisibleRows:info.visibleRows};
  if(capture){const file=join(root,"screenshots",[engine,mode,w,c.id].join("-")+".png");await page.screenshot({path:file,fullPage:c.id!=="broad"&&c.id!=="filtered"});report.screenshots.push(file);
    if(w===844){const detailFile=join(root,"screenshots",[engine,mode,w,c.id,"results"].join("-")+".png");await page.locator("#results").scrollIntoViewIfNeeded();await page.evaluate(()=>window.scrollTo(0,document.querySelector("#results").getBoundingClientRect().top+scrollY-12));await page.screenshot({path:detailFile});report.screenshots.push(detailFile);await page.evaluate(()=>window.scrollTo(0,0))}
  }
  save();
}
async function scan(page,engine,c,w){
  if(!await page.evaluate(()=>!!window.axe))await page.evaluate(axe);
  const scan=await page.evaluate(async()=>{const r=await axe.run({runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]}});return {passes:r.passes.length,violations:r.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])}});
  report.axe.push({engine,c,w,...scan});save();assert.deepEqual(scan.violations,[]);
}
async function run(engine,name,mode,sizes){
 const browser=await engine.launch();report.engines[name]=browser.version();
 try{for(const [w,h,ids] of sizes){
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:w<900,reducedMotion:"reduce"});
  await ctx.route("**/*",r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const p=await ctx.newPage();p.on("pageerror",e=>report.errors.push({name,mode,w,error:e.message}));p.on("requestfailed",r=>report.errors.push({name,mode,w,error:r.failure()?.errorText,url:r.url()}));
  await p.goto(url+mode+"/");await p.locator("#examples").waitFor();
  for(const id of ids){const c=cases.find(x=>x.id===id);await enter(p,c);
    const capture=name==="chromium"&&(w===1440||w===390||w===320||w===844)||name==="webkit"&&(w===1440||w===390);
    await inspect(p,c,mode,name,w,h,capture);
    if(mode==="after"&&["single","duplicate","ambiguous","broad","filtered-empty","empty"].includes(id)&&(w===1440||w===390))await scan(p,name,id,w);
    if(mode==="after"&&id==="ambiguous"&&w===1440){await p.locator("summary").click();await p.locator("details .company").first().waitFor();assert.equal(await p.locator("details .panel").getAttribute("data-presentation"),"table");assert.equal(await p.locator(".company:visible").count(),6);await p.locator("summary").click();}
    if(mode==="after"&&id==="broad"&&w===1440){await p.locator(".more").first().click();assert.equal(await p.locator(".company:visible").count(),40);}
  }
  await ctx.close();
 }}finally{await browser.close()}
}
try{
 if(!candidateOnly) await run(chromium,"chromium","before",[[1440,900,["single","duplicate","broad"]],[390,844,["duplicate","broad"]]]);
 const all=cases.map(c=>c.id);
 await run(chromium,"chromium","after",[[1440,900,all],[390,844,all],[320,640,["single","duplicate","ambiguous","long-name","broad","long-status","filtered","empty"]],[844,390,["duplicate","broad","long-status","long-name"]],[768,1024,["duplicate","broad"]],[1024,768,["duplicate","broad"]],[1280,800,["duplicate","broad"]]]);
 await run(webkit,"webkit","after",[[1440,900,["single","duplicate","ambiguous","possible","broad","filtered-empty","empty"]],[390,844,["single","duplicate","ambiguous","broad","long-status","long-name"]],[320,640,["duplicate","long-name","broad","long-status"]],[844,390,["duplicate","broad"]]]);
 assert.deepEqual(report.errors,[]);
 report.completed=true;
}catch(e){report.failure=String(e.stack||e);console.error(e);process.exitCode=1}
finally{save();server.close()}
console.log(JSON.stringify({completed:report.completed,views:report.views.length,axe:report.axe.length,screenshots:report.screenshots.length,density:report.density,errors:report.errors,failure:report.failure}));
