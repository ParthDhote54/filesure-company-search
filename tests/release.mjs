import {chromium, webkit, firefox} from "playwright";
import {createServer} from "node:http";
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from "node:fs";
import {extname,join} from "node:path";
import {createRequire} from "node:module";
import assert from "node:assert/strict";

const out=process.env.FILESURE_OUT || "test-results/release";
mkdirSync(out,{recursive:true});
const asset=readdirSync("dist").find(s=>s.startsWith("assets-"));
const entries=["index.html",...readdirSync("dist/"+asset).map(n=>asset+"/"+n)];
assert.deepEqual(new Set(entries),new Set(["index.html",...["main.js","data.js","search.js","view.js","styles.css","plus-jakarta-sans-400.woff2", "plus-jakarta-sans-500.woff2", "plus-jakarta-sans-600.woff2", "plus-jakarta-sans-700.woff2", "plus-jakarta-sans-800.woff2","plus-jakarta-sans-license.txt","ibm-plex-mono-500.woff2","ibm-plex-mono-600.woff2","ibm-plex-mono-license.txt","companies.json"].map(n=>asset+"/"+n)]));
const files=new Map(entries.map(n=>[n,readFileSync("dist/"+n)]));
const mime={".html":"text/html",".js":"text/javascript",".svg":"image/svg+xml",".json":"application/json",".css":"text/css",".woff2":"font/woff2",".ttf":"font/ttf",".txt":"text/plain"};
const server=createServer((req,res)=>{
  const path=req.url.replace(/^\/(FileSure\/)?/,"") || "index.html";
  if(!files.has(path)) return res.writeHead(404).end();
  res.writeHead(200,{"Content-Type":mime[extname(path)],"Cache-Control":"max-age=300"}).end(files.get(path));
});
await new Promise(done=>server.listen(0,"127.0.0.1",done));
const url="http://127.0.0.1:"+server.address().port+"/";
const proxy={server:"http://127.0.0.1:1",bypass:"127.0.0.1,localhost"};
const save=(name,value)=>writeFileSync(join(out,name+".json"),JSON.stringify(value,null,2)+"\n");
const settle=p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
async function input(p,value) {
  await p.fill("#query",value);
  await settle(p);
}
// CSV observations recorded before running the browser. Only visible primary rows count.
const foods = "U33615TN2016PTC143566";
const electric = ["U98362GJ2011PTC102877", "U52013DL2011PTC154526"];
const alias = ["U95186RJ1992PTC115207", "U60065GJ2012PTC149868"];
const health = ["U24696KA2011PTC105754","U29338KA2014PTC124523","U93119GJ2020PTC148909"];
const cases = [
  ["exact", "u33615tn2016ptc143566", [foods], "Exact number"],
  ["former peers", "Lotusfield Healthcare Pvt Ltd", alias, "Exact former name"],
  ["former typo and normalized peer", "Lotusfied Healthcare Pvt Ltd", [...alias,"U90022DL2017PTC126578"],"Similar spelling"],
  ["former vs current", "Lotusfield Software Pvt Ltd", ["U53389TG2014PTC159869"],"Exact former name"],
  ["suffix distinction", "Zephyrus Electricals Limited", ["U38706TN2009PLC115618"], "Exact name"],
  ["identical", "Zephyrus Healthcare India Private Limited", health, "Exact name"],
  ["partial", "U33615TN2016P", [foods], "Partial number"],
  ["short number", "U33615TN20", [], "more of the number"],
  ["digit swap", "U33615TN2016PTC143656", [foods], "Possible number match"],
  ["typo", "Zephyrus Foodz Private Limited", [foods], "Similar spelling"],
  ["adjacent swap", "Zephyurs Foods Private Limited", [foods],"Similar spelling"],
  ["suffix abbreviation", "Zephyrus Electricals Pvt Ltd", electric, "Name variant"],
  ["reordered", "Electricals Zephyrus", [...electric,"U38706TN2009PLC115618","U28743DL2016PLC178501"],"Contains your words"],
  ["combined", "Zephyrus Healthcare India Private Limited", [health[1]],"Exact name","Karnataka","Active"],
  ["conflict", "Lotusfield Healthcare Pvt Ltd", [],"filters hide","Gujarat","Active"],
  ["ambiguous", "Zephyrus Steels", ["U30110DL2009PTC144936","U67848KL2024PTC159732"],"Starts with your text"],
  ["absent", "Marsupial Observatory Holdings", [], "No match"],
  ["extreme", "Z".repeat(100000), [], "too long"],
  ["rapid", foods, [foods],"Exact number","Tamil Nadu","Active"],
  ["unicode control", foods.slice(0,7)+"\u200b"+foods.slice(7), [], "Check the company number"]
];
async function probe(engine) {
  let browser;
  try {
    browser=await engine.launch({proxy,timeout:15000});
  } catch(error) {
    if(engine!==firefox) throw error;
    const diagnostic=error.message.split("\n").filter(s=>/exitCode|InstallerPrefs|NS_ERROR/.test(s))
      .slice(0,2).map(s=>s.slice(s.indexOf("]")+1).trim());
    return {launch:"failed before navigation",diagnostic};
  }
  const report={version:browser.version(),paths:{},errors:[]};
  try {
    for(const prefix of ["","FileSure/"]) {
      const p=await browser.newPage();
      const base=url+prefix;
      p.on("pageerror",e=>report.errors.push(e.message));
      p.on("request",r=>{if(!r.url().startsWith(base)||r.url().includes("?"))report.errors.push("off-path request");});
      p.on("response",r=>{if(!r.ok())report.errors.push(r.status());});
      await p.goto(base);
      await p.locator("#examples").waitFor();
      const results=[];
      for (const [name,query,expected,reason,state="",status=""] of cases) {
        if(name==="rapid") {
          await p.evaluate(q=>{
            for (const [selector,value] of [["#query","Zephyrus"],["#state","Delhi"],["#query","Lotusfield Healthcare"],["#status","Active"],["#state","Tamil Nadu"],["#query",q]]) {
              const el=document.querySelector(selector);
              el.value=value;
              el.dispatchEvent(new Event(selector==="#query"?"input":"change",{bubbles:true}));
            }
          },query);
          await settle(p);
        } else {
          await p.selectOption("#state",state);
          await p.selectOption("#status",status);
          await input(p,query);
        }
        const seen=await p.locator(".company:visible .number").allTextContents();
        const text=await p.innerText("#results");
        const pass=JSON.stringify([...seen].sort())===JSON.stringify([...expected].sort()) && text.includes(reason) &&
          await p.inputValue("#query")===query && await p.inputValue("#state")===state && await p.inputValue("#status")===status;
        results.push({name,seen,pass,...(!pass && {expected,reason,text})});
      }
      await p.reload();
      await p.locator("#examples").waitFor();
      assert.equal(await p.inputValue("#query"),"");
      report.paths["/"+prefix]={refresh:true,results};
      await p.close();
    }
    return report;
  } finally {await browser.close();}
}

async function checkRelease(){
  const report={asset};
  for(const engine of [chromium,webkit,firefox]){
    const r=report[engine.name()]=await probe(engine);
    save("browser",report);
    console.log(engine.name(),r.version||r.launch,r.errors,Object.values(r.paths||{}).map(x=>x.results.filter(c=>!c.pass)));
  }
  for(const r of [report.chromium,report.webkit,report.firefox]) if(r.paths) {
    assert.deepEqual(r.errors,[]);
    for(const x of Object.values(r.paths)) assert.ok(x.results.every(c=>c.pass));
  }
}
try {
  if(process.argv[2]==="contrast") await contrast();
  else if(process.argv[2]==="trace") await trace();
  else await checkRelease();
} finally {server.close();}

// Inspect each axe exception on this build. Sample the composited background with glyph fill hidden.
async function contrast() {
  const browser=await chromium.launch({proxy});
  const report={asset,version:browser.version(),scans:{}};
  try {
    for(const name of ["start","uncertain","collision","filtered","twins","empty","offer","tips","expanded"]) {
      const p=await browser.newPage({viewport:name==="twins"?{width:360,height:800}:{width:1366,height:840}});
      await p.goto(url);
      await p.locator("#examples").waitFor();
      if(["collision","filtered","expanded"].includes(name)) await input(p,"Kaveriya Chemicals Private Limited");
      if(name==="filtered") await p.selectOption("#state","Gujarat");
      if(name==="expanded") {await p.click("summary");await p.locator(".other .company").first().waitFor();}
      if(["twins","empty"].includes(name)) await input(p,"Falconry Healthcare India Private Limited");
      if(name==="empty") {await p.selectOption("#state","Kerala");await p.selectOption("#status","Active");}
      if(name==="uncertain") await input(p,"Everline Floods");
      if(name==="offer") await input(p,"Indrayani Foos");
      if(name==="tips") await p.click("#tips");
      await p.evaluate(readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"),"utf8"));
      const scan=await p.evaluate(async()=>{
        const r=await axe.run({runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]}});
        const nodes=r.incomplete.find(rule=>rule.id==="color-contrast")?.nodes||[];
        return {version:r.testEngine.version,violations:r.violations.map(x=>x.id),
          exceptions:nodes.map(n=>({target:n.target[0],reason:n.failureSummary}))};
      });
      for(const item of scan.exceptions) {
        const el=p.locator(item.target);
        const info=await el.evaluate(e=>{
          const s=getComputedStyle(e);
          const rect=e.getBoundingClientRect();
          const range=document.createRange();
          range.selectNodeContents(e);
          const boxes=[...range.getClientRects()].filter(r=>r.width && r.height).map(r=>[r.x-rect.x,r.y-rect.y,r.width,r.height]);
          const data={fg:s.color,css:s.backgroundColor,font:parseFloat(s.fontSize),weight:+s.fontWeight,boxes};
          e.style.webkitTextFillColor="transparent";
          return data;
        });
        const buffer=await el.screenshot();
        await el.evaluate(e=>e.style.removeProperty("-webkit-text-fill-color"));
        const sampled=await p.evaluate(async({png,info})=>{
          const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:"image/png"}));
          const {width:w,height:h}=bitmap;
          const ctx=new OffscreenCanvas(w,h).getContext("2d");
          ctx.drawImage(bitmap,0,0);
          const pixels=ctx.getImageData(0,0,w,h).data;
          const colors=new Set();
          for(const [x,y,width,height] of info.boxes.length?info.boxes:[[0,0,w,h]]) {
            for(let j=Math.max(1,Math.ceil(y));j<Math.min(h-1,y+height);j++) {
              for(let i=Math.max(1,Math.ceil(x));i<Math.min(w-1,x+width);i++) {
                const start=(j*w+i)*4;
                colors.add(pixels.slice(start,start+3).join(","));
              }
            }
          }
          function luminance(rgb) {
            return rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
              .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
          }
          const fore=luminance(info.fg.match(/\d+/g).slice(0,3));
          const ratios=[...colors].map(rgb=>{
            const bg=luminance(rgb.split(","));
            return {rgb,ratio:+((Math.max(fore,bg)+.05)/(Math.min(fore,bg)+.05)).toFixed(3)};
          }).sort((a,b)=>a.ratio-b.ratio);
          return {worst:ratios[0],best:ratios.at(-1),colors:colors.size};
        },{png:buffer.toString("base64"),info});
        const minimum=info.font>=24 || (info.font>=18.667 && info.weight>=700)?3:4.5;
        Object.assign(item,{fg:info.fg,css:info.css,font:info.font,weight:info.weight,minimum,...sampled});
      }
      report.scans[name]=scan;
      save("contrast",report);
      assert.deepEqual(scan.violations,[]);
      for (const sample of scan.exceptions) assert.ok(sample.worst?.ratio >= sample.minimum,sample.target);
      console.log(name,scan.exceptions.map(x=>[x.target,x.worst]),scan.violations);
      await p.close();
    }
  } finally {await browser.close();}
}


// Diagnostic only. Preserve the Phase 5 timing gate separately.
async function trace(){
  const browser=await chromium.launch({proxy});
  const report={asset,version:browser.version(),profiles:[]};
  try {
    for(const instrumented of [false,true]) {
      const p=await browser.newPage({viewport:{width:360,height:800},hasTouch:true});
      const cdp=await p.context().newCDPSession(p);
      await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});
      await p.addInitScript(()=>{
        window.busy=[];
        new PerformanceObserver(entries=>{
          busy.push(...entries.getEntries().map(e=>({at:Math.round(e.startTime),ms:e.duration})));
        }).observe({type:"longtask"});
        const observer=new MutationObserver(()=>{
          if(document.querySelector("#examples:not([hidden])")){
            window.ready=performance.now();
            observer.disconnect();
          }
        });
        observer.observe(document,{subtree:true,attributes:true,childList:true});
      });
      const profile={instrumented,loads:[]};
      for(const load of ["cold","warm"]) {
        await p.goto(url);
        await p.waitForFunction(()=>window.ready);
        await p.waitForTimeout(400);
        profile.loads.push(await p.evaluate(load=>{
          const resources=performance.getEntriesByType("resource");
          const data=resources.find(r=>r.name.endsWith("companies.json"));
          return {load,ready:Math.round(ready),dataStart:Math.round(data.startTime),duration:Math.round(data.duration),
            post:Math.round(ready-data.responseEnd),cached:resources.filter(r=>!r.transferSize).length,busy};
        },load));
      }
      const timeline=[];
      if(instrumented) {
        cdp.on("Tracing.dataCollected",e=>timeline.push(...e.value));
        await cdp.send("Tracing.start",{categories:"devtools.timeline,blink.user_timing",transferMode:"ReportEvents"});
      }
      await p.evaluate(()=>{
        window.steps=[];
        window.anchor=performance.mark("release-start").startTime;
        window.mark=name=>steps.push({name,at:Math.round(performance.now())});
      });
      async function step(name,act) {
        await p.evaluate(n=>mark(n),name);
        await act();
        await p.waitForTimeout(420);
      }
      await step("type",()=>p.locator("#query").pressSequentially("Zephyrus",{delay:160}));
      await step("broad",()=>input(p,"Healthcare"));
      await step("more",()=>p.locator(".more").tap());
      await step("filter",()=>p.selectOption("#state","Kerala"));
      await step("reset",()=>p.locator("#reset").tap());
      await step("offer",()=>input(p,"Everlne Foods"));
      await step("accept",()=>p.locator(".spelling").tap());
      await step("undo",()=>p.locator(".spelling").tap());
      await step("number",()=>input(p,"U33615TN2016PTC143566"));
      await p.evaluate(async()=>{
        const q=document.querySelector("#query");
        const set=v=>{q.value=v;q.dispatchEvent(new Event("input",{bubbles:true}));};
        for(let i=0;i<5;i++){
          for(const [name,value] of [["broad","Healthcare"],["more",null],["former","Everline Foods Pvt Ltd"],["huge","x".repeat(100000)],["number","U33615TN2016PTC143566"]]){
            mark("stress-"+name);
            if(value) set(value); else document.querySelector(".more").click();
            await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
          }
        }
        mark("tail");
      });
      await p.waitForTimeout(500);
      const data=await p.evaluate(()=>({steps,busy,anchor}));
      if(instrumented) {
        const done=new Promise(resolve=>cdp.once("Tracing.tracingComplete",resolve));
        await cdp.send("Tracing.end");
        await done;
      }
      const sync=timeline.find(e=>e.name==="release-start");
      if(instrumented) assert.ok(sync);
      profile.steps=data.steps;
      profile.tasks=data.busy.filter(b=>b.at>=data.steps[0].at).map(b=>{
        const {name}=data.steps.findLast(s=>s.at<=b.at);
        if(!sync)return {...b,name};
        const start=sync.ts+(b.at-data.anchor)*1000;
        const events=timeline.filter(e=>e.tid===sync.tid && e.pid===sync.pid && e.dur && e.ts>=start-1200 && e.ts<start+b.ms*1000 &&
          ["Layout","Paint","UpdateLayoutTree","FunctionCall","EventDispatch","FireAnimationFrame","PrePaint","EvaluateScript"].includes(e.name));
        const slices={};
        for(const e of events) slices[e.name]=(slices[e.name]||0)+e.dur;
        return {...b,name,slicesMs:Object.fromEntries(Object.entries(slices).map(([k,v])=>[k,Math.round(v/100)/10]))};
      });
      report.profiles.push(profile);
      save("trace",report);
      console.log(instrumented,profile.loads,profile.tasks.map(t=>t.name+" "+t.ms));
      await p.close();
    }
  } finally {await browser.close();}
}
