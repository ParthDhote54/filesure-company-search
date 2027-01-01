import assert from "node:assert/strict";
import {cpus,release,platform} from "node:os";

function describe(values) {
  const a = [...values].sort((a,b)=>a-b);
  const n = a.length;
  return n ? {n,median:(a[Math.floor((n-1)/2)]+a[Math.floor(n/2)])/2,p95:a[Math.ceil(n*.95)-1],p99:a[Math.ceil(n*.99)-1],max:a[n-1]} : {n:0};
}
export async function measure(browser,url,desktop,mobile) {
  const result = {host:[platform(),release(),cpus()[0].model,process.version]};
  for (const viewport of [desktop,mobile]) {
    const slow = viewport===mobile;
    const cpu = slow ? 4 : 1;
    const net = slow ? {offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750} : null;
    const cold = [];
    let p;
    for (let i=0;i<5;i++) {
      p = await browser.newPage({viewport,hasTouch:slow});
      const session = await p.context().newCDPSession(p);
      await session.send("Emulation.setCPUThrottlingRate",{rate:cpu});
      if (net) {
        await session.send("Network.enable");
        await session.send("Network.emulateNetworkConditions",net);
      }
      await p.addInitScript(()=>{
        window.long = [];
        new PerformanceObserver(list=>long.push(...list.getEntries().map(e=>[e.startTime,e.duration]))).observe({type:"longtask"});
        window.vitals={lcp:null,shifts:[],events:[]};
        const observe=(type,callback,options={})=>{
          if(PerformanceObserver.supportedEntryTypes.includes(type))
            new PerformanceObserver(list=>callback(list.getEntries())).observe({type,buffered:true,...options});
        };
        observe('largest-contentful-paint',entries=>{vitals.lcp=entries.at(-1)?.startTime??vitals.lcp;});
        observe('layout-shift',entries=>vitals.shifts.push(...entries.filter(e=>!e.hadRecentInput).map(e=>[e.startTime,e.value])));
        observe('event',entries=>vitals.events.push(...entries.filter(e=>e.interactionId).map(e=>[e.interactionId,e.duration])),{durationThreshold:16});
        const observer = new MutationObserver(()=>{
          if (document.querySelector("#examples:not([hidden])")) {
            window.ready = performance.now();
            observer.disconnect();
          }
        });
        observer.observe(document,{childList:true,subtree:true,attributes:true});
      });
      await p.goto(url);
      await p.waitForFunction(()=>window.ready);
      await p.evaluate(()=>document.fonts.ready);
      // Give buffered paint/layout records time to reach observers before first input.
      await p.waitForTimeout(500);
      cold.push(await p.evaluate(()=>{
        const resources = performance.getEntriesByType("resource");
        const data = resources.find(r=>r.name.endsWith("companies.json"));
        const fcp=performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null;
        let max=0,session=0,start=-Infinity,last=-Infinity;
        for(const [time,value] of vitals.shifts){
          if(time-last>=1000 || time-start>=5000){start=time;session=0;}
          session+=value;max=Math.max(max,session);last=time;
        }
        return {ready,load:performance.getEntriesByType("navigation")[0].loadEventEnd,
          dataset:data.duration,afterData:ready-data.responseEnd,long:[...long],
          fcp,lcp:vitals.lcp,cls:PerformanceObserver.supportedEntryTypes.includes('layout-shift')?max:null,
          // Diagnostic only: blocking time from FCP to data-ready, not Lighthouse TBT.
          blockingBeforeReady:fcp===null?null:long.filter(([t])=>t>=fcp&&t<ready).reduce((s,[t,d])=>s+Math.max(0,Math.min(d,ready-t)-50),0),
          resourceBytes:[...performance.getEntriesByType("navigation"),...resources].reduce((s,r)=>s+r.encodedBodySize,0)};
      }));
      if(i<4) await p.close();
    }
    const {samples,longTasks} = await p.evaluate(async()=>{
      const get = s=>document.querySelector(s);
      const input = v=>{get("#query").value=v;get("#query").dispatchEvent(new Event("input",{bubbles:true}));};
      const actions = [
        ["number","U53131KA2023PTC103014",1],["name","Falconry Healthcare India Private Limited",2],
        ["broad","Healthcare",20],["more",()=>get(".more").click(),40],
        ["former","Everline Foods Pvt Ltd",1],["typo","Everlne Foods Pvt Ltd",1],
        ["filter",()=>{get("#state").value="Delhi";get("#state").dispatchEvent(new Event("change"));},0],
        ["reset",()=>get("#reset").click(),1],["offer","Everlne Foods",0],
        ["accept",()=>get(".spelling").click(),1],["undo",()=>get(".spelling").click(),0],
        ["rapid",()=>["Gir","Healthcare","Everlne Foods","Chandika Textiles Private Limited"].forEach(input),3],
        ["long","x".repeat(100000),0]
      ];
      const samples=[];
      let startRun;
      for (let round=-2;round<10;round++) {
        if (!round) startRun=performance.now();
        for (const [action,run,count] of actions) {
          const dom = new Promise(done=>{
            const observer=new MutationObserver(()=>{observer.disconnect();done(performance.now());});
            observer.observe(get("#results"),{childList:true,subtree:true});
          });
          const start=performance.now();
          if (typeof run==="string") input(run); else run();
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
          const end=performance.now();
          const rows=document.querySelectorAll(".company").length;
          if (rows!==count) throw new Error(action+" stale rows "+rows);
          if (round>=0) samples.push({action,rows,dom:(await dom)-start,frames:end-start});
        }
      }
      await new Promise(done=>setTimeout(done,120));
      return {samples,longTasks:long.filter(e=>e[0]>=startRun)};
    });
    const byAction = {};
    for (const name of new Set(samples.map(x=>x.action))) {
      const entries=samples.filter(x=>x.action===name);
      byAction[name]={rows:entries[0].rows,dom:describe(entries.map(s=>s.dom)),frames:describe(entries.map(s=>s.frames))};
    }
    const metrics = {viewport,cpu,net,cold,load:describe(cold.map(x=>x.load)),ready:describe(cold.map(x=>x.ready)),
      dataset:describe(cold.map(x=>x.dataset)),afterData:describe(cold.map(x=>x.afterData)),
      dom:describe(samples.map(s=>s.dom)),frames:describe(samples.map(s=>s.frames)),byAction,longTasks,samples};
    for(const key of ['fcp','lcp','cls','blockingBeforeReady','resourceBytes'])
      metrics[key]=describe(cold.map(x=>x[key]).filter(Number.isFinite));
    // Real Playwright pointer/keyboard input, not the synthetic dispatch benchmark above.
    // This small sample is not field INP, and only reported where Event Timing is supported.
    await p.locator('#query').click();
    await p.locator('#query').press('Control+a');
    await p.keyboard.type('Everline Foods',{delay:80});
    await p.keyboard.press('Enter');
    await p.waitForTimeout(500);
    const events=await p.evaluate(()=>vitals.events);
    const interactions=new Map();
    for(const [id,duration] of events) interactions.set(id,Math.max(interactions.get(id)||0,duration));
    metrics.sampledInteractionEventTiming=describe([...interactions.values()]);
    result[viewport.width]=metrics;
    console.log(viewport,metrics.ready,metrics.frames,longTasks);
    await p.close();
    assert.ok(metrics.frames.p95<=(slow ? 500 : 250));
  }
  return result;
}
