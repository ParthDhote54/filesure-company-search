import {webkit} from "playwright";
import {createServer} from "node:http";
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from "node:fs";
import {join,extname} from "node:path";
import {createRequire} from "node:module";
import assert from "node:assert/strict";

// WebKit only, isolated temporary contexts, no Chromium/profile and no external network.
// The loopback-only guard is required for this Windows environment.
assert.equal(process.env.LOCAL_BROWSER_ONLY,"1");
const out=process.env.PREMIUM_VISUAL_OUT||"reports/premium/final-browser";
mkdirSync(join(out,"screenshots"),{recursive:true});
const before="test-results/premium-before",after="dist";
const asset=root=>readdirSync(root).find(n=>n.startsWith("assets-"));
const report={completed:false,engine:"WebKit",candidate:asset(after),baseline:asset(before),screenshots:[],layout:[],tasks:[],axe:[],font:null,performance:{},errors:[],notes:[]};
const sessions=new WeakMap();
const save=()=>writeFileSync(join(out,"visual-results.json"),JSON.stringify(report,null,2)+"\n");
save();
const types={".html":"text/html",".css":"text/css",".js":"text/javascript",".json":"application/json",".woff2":"font/woff2",".ttf":"font/ttf",".txt":"text/plain",".svg":"image/svg+xml"};
const files=new Map();
for(const [tag,root] of [["before",before],["candidate",after]]){
  const dir=asset(root);
  files.set("/"+tag+"/",{body:readFileSync(join(root,"index.html")),type:"text/html"});
  for(const n of readdirSync(join(root,dir)))files.set("/"+tag+"/"+dir+"/"+n,{body:readFileSync(join(root,dir,n)),type:types[extname(n)]});
}
const server=createServer((req,res)=>{
  const f=files.get(req.url);
  if(!f)return res.writeHead(404).end();
  res.writeHead(200,{"Content-Type":f.type,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}).end(f.body);
});
await new Promise(done=>server.listen(0,"127.0.0.1",done));
const url="http://127.0.0.1:"+server.address().port+"/";
const twins="Falconry Healthcare India Private Limited", twinIds=["U53131KA2023PTC103014","U86183KA1989PTC120002"];
const old="Everline Foods Pvt Ltd",oldId="U91543WB1991PTC100411";
const collision="Kaveriya Chemicals Private Limited";
const rows=JSON.parse(readFileSync(join(after,asset(after),"companies.json")));
const longest=[...rows].sort((a,b)=>b.name.length-a.name.length)[0];
const axeSrc=readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"),"utf8");
let browser;
const settle=p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
const ids=p=>p.locator(".company:visible .number").allTextContents();
async function enter(p,v){await p.fill("#query",v);await settle(p);}
async function shot(p,name){
  const session=sessions.get(p);session.screenshotState=name;
  try{
    await p.screenshot({path:join(out,"screenshots",name+".png"),fullPage:true});
    // WebKit's own screenshot stylesheet is denied by the site's strict CSP.
    // Drain those console events here, not at navigation or app execution.
    await settle(p);await p.waitForTimeout(60);
  }finally{session.screenshotState=null;}
  report.screenshots.push(name+".png");save();
}
function summarize(values){const s=[...values].sort((a,b)=>a-b);return s.length?{n:s.length,p50:s[Math.ceil(s.length*.5)-1],p95:s[Math.ceil(s.length*.95)-1],p99:s[Math.ceil(s.length*.99)-1],max:s.at(-1)}:null;}
async function open(tag,width,height,opts={}){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:"reduce",hasTouch:width<=768});
  const p=await ctx.newPage();
  p.setDefaultTimeout(7000);
  const errors=[],requests=[],responses=[];
  p.on("pageerror",e=>errors.push("pageerror: "+e.message));
  p.on("console",e=>{if(e.type()!=="error")return;const message="console: "+e.text();const session=sessions.get(p);if((session?.screenshotState||session?.axeInjected) && message.startsWith("console: Refused to apply a stylesheet because its hash, its nonce,")){(report.instrumentationWarnings??=[]).push({source:session.screenshotState?"Playwright screenshot":"axe scan",state:session.screenshotState||session.axeState,message});return;}errors.push(message);});
  p.on("request",r=>requests.push(r.url().replace(url,"")));
  p.on("requestfailed",r=>errors.push("requestfailed: "+r.url().replace(url,"")));
  p.on("response",r=>responses.push({url:r.url().replace(url,""),status:r.status()}));
  await p.route("**/*",r=>{
    if(!r.request().url().startsWith(url))return r.abort();
    if(opts.failData && r.request().url().endsWith("/companies.json"))return r.fulfill({status:503,body:"Unavailable"});
    return r.continue();
  });
  await p.addInitScript(()=>{
    window.metrics={lcp:null,shifts:[],paint:[],ready:null};
    if(window.PerformanceObserver){
      const supported=PerformanceObserver.supportedEntryTypes||[];
      const watch=(type,fn)=>{if(supported.includes(type))new PerformanceObserver(l=>fn(l.getEntries())).observe({type,buffered:true});};
      watch("paint",e=>metrics.paint.push(...e.map(x=>({name:x.name,start:x.startTime}))));
      watch("largest-contentful-paint",e=>metrics.lcp=e.at(-1)?.startTime??metrics.lcp);
      watch("layout-shift",e=>metrics.shifts.push(...e.filter(x=>!x.hadRecentInput).map(x=>[x.startTime,x.value])));
    }
    const mo=new MutationObserver(()=>{if(document.querySelector("#examples:not([hidden])")){metrics.ready=performance.now();mo.disconnect();}});
    mo.observe(document,{childList:true,subtree:true,attributes:true});
  });
  await p.goto(url+tag+"/");
  await p.locator(opts.failData?"#failure":"#examples").waitFor({state:"visible"});
  await p.evaluate(()=>document.fonts.ready);
  await settle(p);
  const result={p,ctx,errors,requests,responses};sessions.set(p,result);return result;
}
async function close(o,expectedError=false){
  const item={url:o.p.url().replace(url,""),errors:o.errors,responses:o.responses,unexpectedRequests:o.requests.filter(x=>!x.startsWith("before/")&&!x.startsWith("candidate/"))};
  if(expectedError)report.expectedError=item;
  else {report.errors.push(...item.errors,...item.unexpectedRequests);report.lastNetwork=item;}
  save();await o.ctx.close();
}
async function geometry(p,state){
  const result=await p.evaluate(()=>{
    const visible=e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;
    const list=s=>[...document.querySelectorAll(s)].filter(visible);
    const bad=list(".company,.identity,.detail,.number,.company h3,.example,.message,.spelling").filter(e=>e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left< -1||e.scrollWidth>e.clientWidth+1).map(e=>({text:e.textContent.slice(0,70),w:e.clientWidth,scroll:e.scrollWidth}));
    const targets=list("button,input,select,summary").map(e=>({id:e.id||e.className||e.textContent.slice(0,15),w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}));
    const idwrap=list(".company .number").filter(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects().length>1;}).map(e=>e.textContent);
    return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,bad,idwrap,small:targets.filter(r=>r.h<43.5||r.w<43.5)};
  });
  const item={state,...result};report.layout.push(item);save();
  assert.ok(result.overflow<=1&&!result.bad.length&&!result.idwrap.length&&!result.small.length,JSON.stringify(item));
}
async function scan(p,state){
  const session=sessions.get(p);session.axeState=state;session.axeInjected=true;
  if(!await p.evaluate(()=>!!window.axe))await p.evaluate(axeSrc);
  const a=await p.evaluate(async()=>{const r=await axe.run({runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]}});return {version:r.testEngine.version,passes:r.passes.length,violations:r.violations.map(x=>({id:x.id,nodes:x.nodes.map(n=>n.target)})),incomplete:r.incomplete.map(x=>({id:x.id,nodes:x.nodes.map(n=>n.target)}))};});
  await settle(p);await p.waitForTimeout(60);session.axeInjected=false;
  report.axe.push({state,...a});save();
}
async function task(p,name,expected){
  const actual=await ids(p);assert.deepEqual(actual,expected,name);
  report.tasks.push({name,ids:actual});save();
}
async function fontCheck(p){
  const details=await p.evaluate(async()=>{
    const words="FileSure company search 0123456789";
    const requested=[400,500,600,700,800];
    for(const w of requested)await document.fonts.load(w+' 32px "Plus Jakarta Sans"',words);
    for(const w of [500,600])await document.fonts.load(w+' 18px "IBM Plex Mono"',"U53131KA2023PTC103014");
    await document.fonts.ready;
    const styles={};
    for(const selector of ["h1","#results h2",".company h3","#query",".filter-label","#state","#submit",".detail .number",".key"]){
      const e=document.querySelector(selector);if(!e)continue;const s=getComputedStyle(e);
      styles[selector]={family:s.fontFamily,weight:s.fontWeight,size:s.fontSize,lineHeight:s.lineHeight,synthesis:s.fontSynthesis};
    }
    const c=document.createElement("canvas");c.width=850;c.height=80;const x=c.getContext("2d");
    const raster=requested.map(w=>{x.clearRect(0,0,c.width,c.height);x.fillStyle="#000";x.font=w+' 32px "Plus Jakarta Sans"';x.fillText(words,4,50);const a=x.getImageData(0,0,c.width,c.height).data;let alpha=0;for(let i=3;i<a.length;i+=4)alpha+=a[i];return {weight:w,width:x.measureText(words).width,inkAlpha:alpha};});
    return {styles,raster,faces:[...document.fonts].map(f=>({family:f.family,weight:f.weight,status:f.status})),checks:requested.map(w=>({weight:w,loaded:document.fonts.check(w+' 32px "Plus Jakarta Sans"',words)}))};
  });
  report.font=details;save();
  const s=details.styles;
  for(const [sel,weight] of [["h1","800"],["#results h2","800"],[".company h3","800"],["#query","600"],[".filter-label","700"],["#state","600"],["#submit","700"]]){
    assert.equal(s[sel].weight,weight,sel);assert.match(s[sel].family,/Plus Jakarta Sans/);
  }
  assert.match(s[".detail .number"].family,/IBM Plex Mono/);assert.equal(s[".detail .number"].weight,"600");
  for(const w of [400,500,600,700,800])assert.ok(details.faces.some(f=>f.family==="Plus Jakarta Sans" && f.weight===String(w) && f.status==="loaded"),"Missing static Plus Jakarta Sans "+w);
  for(const w of [500,600])assert.ok(details.faces.some(f=>f.family==="IBM Plex Mono" && f.weight===String(w) && f.status==="loaded"),"Missing IBM Plex Mono "+w);
  assert.ok(details.raster.every((x,i)=>i===0 || x.inkAlpha>details.raster[i-1].inkAlpha),"Raster intensity must increase with actual weight");
}
async function performanceCheck(tag,width,height){
  const samples=[],cold=[];
  for(let i=0;i<3;i++){
    const o=await open(tag,width,height),p=o.p;
    await p.waitForTimeout(250);
    cold.push(await p.evaluate(()=>{
      const nav=performance.getEntriesByType("navigation")[0],r=performance.getEntriesByType("resource");
      const supported=window.PerformanceObserver?.supportedEntryTypes||[];
      return {ready:metrics.ready,firstPaint:metrics.paint.find(x=>x.name==="first-paint")?.start??null,fcp:metrics.paint.find(x=>x.name==="first-contentful-paint")?.start??null,lcp:metrics.lcp,cls:supported.includes("layout-shift")?metrics.shifts.reduce((s,e)=>s+e[1],0):null,fontStatus:document.fonts.status,fontReady:performance.now(),load:nav?.loadEventEnd??null,support:supported,resources:r.filter(e=>/\.(woff2|ttf)$/.test(e.name)).map(e=>({file:e.name.split("/").at(-1),duration:e.duration,bytes:e.encodedBodySize}))};
    }));
    if(i===2){
      const data=await p.evaluate(async()=>{
        const field=document.querySelector("#query"),v=["U53131KA2023PTC103014","Falconry Healthcare India Private Limited","Everline Foods Pvt Ltd","Everlne Foods","Healthcare","zxqnotacompany",""];
        const t=[];
        for(let i=0;i<42;i++){
          const start=performance.now();field.value=v[i%v.length];field.dispatchEvent(new Event("input",{bubbles:true}));
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));t.push(performance.now()-start);
        }return t;
      });
      samples.push(...data);
    }
    await close(o);
  }
  report.performance[tag+"-"+width]={cold,dispatchToFrame:summarize(samples)};save();
}
try{
  browser=await webkit.launch({headless:true,proxy:{server:"http://127.0.0.1:1",bypass:"127.0.0.1,localhost"}});
  report.version=browser.version();save();
  for(const tag of ["before","candidate"]){
    for(const [w,h] of [[1440,900],[390,844]]){
      const o=await open(tag,w,h),p=o.p;
      await shot(p,tag+"-"+w+"-home");
      await enter(p,twins);await task(p,tag+"-"+w+"-twins",twinIds);
      await shot(p,tag+"-"+w+"-comparison");
      if(tag==="candidate"){await geometry(p,"twins");await scan(p,"twins-"+w);}
      await close(o);
    }
  }
  const o=await open("candidate",1440,900),p=o.p;
  await geometry(p,"home");await scan(p,"home");
  await enter(p,old);await task(p,"former", [oldId]);await shot(p,"desktop-former");await scan(p,"former");
  await enter(p,twins);await fontCheck(p);
  await p.selectOption("#state","Karnataka");await p.selectOption("#status","Active");await task(p,"combined-filter",twinIds);await shot(p,"desktop-filtered");await scan(p,"filtered");
  await p.selectOption("#state","Delhi");await task(p,"filtered-empty",[]);await shot(p,"desktop-empty-filter");await scan(p,"filtered-empty");
  await p.click("#results .primary");await task(p,"clear-filters",twinIds);
  await enter(p,"Everlne Foods");await task(p,"offer",[]);await shot(p,"desktop-suggestion");await scan(p,"suggestion");
  await p.click(".spelling");await task(p,"accept",[oldId]);await shot(p,"desktop-correction");
  await p.click(".spelling");await task(p,"undo",[]);
  await p.click(".keep");await task(p,"reject",[]);
  await enter(p,"Healthcare");assert.equal((await ids(p)).length,20);await p.click(".more");assert.equal((await ids(p)).length,40);report.tasks.push({name:"pagination",count:40});save();
  await enter(p,"zxqnotacompany");await task(p,"no-match",[]);await shot(p,"desktop-empty");await scan(p,"empty");
  await enter(p,"x".repeat(10000));assert.match(await p.innerText("#results"),/too long/i);await shot(p,"desktop-long");
  await p.click("#clear-query");await p.locator("#examples").waitFor();assert.equal(await p.inputValue("#query"),"");
  await p.click("#tips");await p.locator("dialog[open]").waitFor();await scan(p,"tips");await p.keyboard.press("Escape");assert.equal(await p.locator("dialog[open]").count(),0);
  await close(o);
  for(const [w,h] of [[320,640],[360,800],[375,812],[390,844],[414,896],[768,1024],[1024,768],[1280,800],[1440,900],[844,390]]){
    const o=await open("candidate",w,h),p=o.p;
    await geometry(p,"home");await enter(p,twins);await task(p,"twins-"+w,twinIds);await geometry(p,"twins");
    await enter(p,longest.name);await geometry(p,"longest-name");
    await p.selectOption("#status","Under Liquidation");await geometry(p,"long-status");
    await p.selectOption("#status","");await enter(p,"Everlne Foods");await geometry(p,"suggestion");
    await enter(p,"zxqnotacompany");await geometry(p,"empty");
    if(w===320||w===390||w===844){await shot(p,"mobile-"+w+"-empty");await enter(p,twins);await shot(p,"mobile-"+w+"-twins");}
    if(w===390){await enter(p,old);await shot(p,"mobile-former");await enter(p,"Everlne Foods");await shot(p,"mobile-suggestion");}
    await close(o);
  }
  for(const [w,h] of [[1440,900],[390,844]]){
    const o=await open("candidate",w,h,{failData:true});
    await shot(o.p,"candidate-"+w+"-error");await geometry(o.p,"load-error");await scan(o.p,"load-error-"+w);await close(o,true);
  }
  for(const tag of ["before","candidate"])for(const [w,h] of [[1440,900],[390,844]])await performanceCheck(tag,w,h);
  assert.equal(report.errors.length,0,JSON.stringify(report.errors));
  assert.ok(report.axe.every(a=>!a.violations.length),JSON.stringify(report.axe));
  report.completed=true;
}catch(error){report.failure=String(error.stack||error);console.error(report.failure);process.exitCode=1;}
finally{save();await browser?.close();server.close();}
console.log(JSON.stringify({completed:report.completed,engine:report.version,layout:report.layout.length,scans:report.axe.length,tasks:report.tasks.length,screenshots:report.screenshots.length,errors:report.errors.length,failure:report.failure}));
