// Exercise only the published build. The before mode also works against the Phase 4 bundle.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { join, extname } from "node:path";
import { createRequire } from "node:module";
import { chromium, webkit } from "playwright";

const out = process.env.FILESURE_OUT || "test-results/experience";
const mode = process.argv[2] || "after";
const before = mode === "before";
const root = process.env.FILESURE_DIST || "dist";
const asset = readdirSync(root).find(n => n.startsWith("assets-"));
const records = JSON.parse(readFileSync(join(root, asset, "companies.json")));
const report = { mode, asset, axe: {}, trees: {}, tasks: {}, layout: [], errors: [] };
const twins = "Falconry Healthcare India Private Limited";
const pair = ["U53131KA2023PTC103014", "U86183KA1989PTC120002"];
const alias = "Everline Foods Pvt Ltd", oldID = "U91543WB1991PTC100411";
const collision = "Kaveriya Chemicals Private Limited";
const files = new Map([["/", readFileSync(join(root, "index.html"))]]);
for (const name of readdirSync(join(root, asset))) {
  files.set("/" + asset + "/" + name, readFileSync(join(root, asset, name)));
}
const types = { ".json":"application/json", ".svg":"image/svg+xml", ".js":"text/javascript", ".css":"text/css", ".woff2":"font/woff2",".ttf":"font/ttf", ".txt":"text/plain" };
const server = createServer((req, res) => {
  if (!files.has(req.url)) return res.writeHead(404).end();
  res.writeHead(200, {"Content-Type": types[extname(req.url)] || "text/html", "Cache-Control":"no-store"}).end(files.get(req.url));
});
mkdirSync(out, {recursive:true});
// Keep observed checks even if the environment interrupts a browser process.
const checkpoint = () => writeFileSync(join(out,mode+".json"),JSON.stringify(report,null,2)+"\n");
await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
const url = "http://127.0.0.1:" + server.address().port + "/";
const desktop = {width:1366, height:840}, mobile = {width:360, height:800};
const browser = await chromium.launch();
report.browser = browser.version();
const frame = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
const shot = (page, name, fullPage = true) => page.screenshot({path:join(out, (before ? "before-" : "") + name + ".png"),fullPage});
const ids = page => page.locator(".company:visible .number").allTextContents();
async function enter(page, value) {
  await page.fill("#query", value);
  await frame(page);
}
async function open(engine = browser, touch = false) {
  const p = await engine.newPage({viewport:touch ? mobile : desktop, hasTouch:touch, reducedMotion:"reduce"});
  p.setDefaultTimeout(5000);
  p.on("pageerror", e => report.errors.push(e.message));
  p.on("request", r => {if (!r.url().startsWith(url) || r.url().includes("?")) report.errors.push(r.url());});
  await p.goto(url);
  await p.locator("#examples").waitFor();
  return p;
}
async function inspect(page, name) {
  const axe = readFileSync(process.env.AXE_SOURCE || createRequire(import.meta.url).resolve("axe-core/axe.min.js"),"utf8");
  if (!await page.evaluate(() => !!window.axe)) await page.evaluate(axe);
  report.trees[name] = await page.locator("body").ariaSnapshot();
  report.axe[name] = await page.evaluate(async () => {
    const r = await window.axe.run({runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]}});
    return {version:r.testEngine.version, passed:r.passes.length, incomplete:r.incomplete.map(x => x.id),
      violations:r.violations.map(x => [x.id, x.nodes.map(n => [n.target,n.failureSummary])])};
  });
  console.log(name, JSON.stringify(report.axe[name]));
  checkpoint();
}
async function audit() {
  const p = await open();
  await shot(p,"desktop");
  await inspect(p,"start");
  await p.evaluate(() => {
    window.updates = [];
    const region = document.getElementById("announce");
    new MutationObserver(() => { if (region.textContent) updates.push(region.textContent); })
      .observe(region,{childList:true});
  });
  await p.locator("#query").pressSequentially("Everline Floods",{delay:50});
  await p.waitForTimeout(400);
  report.updates = await p.evaluate(() => window.updates);
  await shot(p,"uncertain");
  await inspect(p,"uncertain");
  await enter(p,"Healthcare");
  report.broad = {heading:await p.innerText("#results h2"), visible:(await ids(p)).length};
  await enter(p,collision);
  await shot(p,"collision");
  await inspect(p,"collision");
  await p.selectOption("#state","Gujarat");
  await shot(p,"filtered");
  await inspect(p,"filtered");
  await p.close();
  const m = await open(browser,true);
  await shot(m,"mobile");
  await enter(m,twins);
  report.numbersAt360 = await m.locator(".company .number").evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().bottom));
  await shot(m,"twins-mobile");
  await inspect(m,"twins");
  await m.close();
}

try {
  if (mode === "performance") {
    const {measure} = await import("./performance.mjs");
    report.performance = await measure(browser,url,desktop,mobile);
  } else {
    await audit();
    if (!before) await check();
    assert.deepEqual(report.errors,[]);
    if (!before) for (const scan of Object.values(report.axe)) assert.deepEqual(scan.violations,[]);
  }
  report.completed = true;
} finally {
  checkpoint();
  await browser.close();
  server.close();
}

async function check() {
  assert.equal(report.updates.length,1);
  const p = await open();
  async function task(n, expected, file, page = p) {
    const visible = await ids(page);
    assert.deepEqual(visible,expected);
    report.tasks["TASK-"+String(n).padStart(2,"0")] = {
      query:await page.inputValue("#query"),state:await page.inputValue("#state"),
      status:await page.inputValue("#status"), visible, text:await page.innerText("#results"),file
    };
    await shot(page,file);
    checkpoint();
  }
  await enter(p,oldID);
  assert.equal(await p.innerText(".reason"),"Exact number");
  assert.match(await p.innerText(".history"),/Everline Foods/);
  await task(1,[oldID],"number");
  await enter(p,alias);
  assert.equal(await p.innerText(".reason"),"Exact former name");
  assert.equal(await p.innerText("h3:visible"),"Quillon Agro India Private Limited");
  await task(2,[oldID],"former");
  await enter(p,"Everlne Foods Pvt Ltd");
  assert.match(await p.innerText(".tentative"),/Similar spelling/);
  await task(3,[oldID],"typo");
  await enter(p,"Chandika Textiles Private Limited");
  await task(4,["U48131KA2018PTC181652","U63241UP2023PTC100000","U64234WB1998PTC181515"],"same-name");
  await enter(p,twins);
  assert.match(await p.innerText(".hint"),/Same name, state and status/);
  assert.match(await p.innerText(".company:last-child"),/20 Dec 1989/);
  await task(5,pair,"twins");
  await enter(p,"Falconry India Private Limited");
  const nine = await ids(p);
  assert.equal(nine.length,9);
  assert.deepEqual([nine[4],nine[6]],pair);
  await shot(p,"ambiguous");
  await p.selectOption("#state","Karnataka");
  await p.selectOption("#status","Active");
  await task(6,pair,"short-filtered");
  await p.selectOption("#state","Kerala");
  await enter(p,twins);
  assert.match(await p.innerText("#results"),/filters hide 2/);
  await shot(p,"empty");
  await inspect(p,"empty");
  await p.click("#results .primary");
  assert.equal(await p.inputValue("#query"),twins);
  assert.equal(await p.inputValue("#state"),"");
  assert.equal(await p.inputValue("#status"),"");
  await task(7,pair,"restored");
  for (const literal of ["Everline Floods","Bluepeak Tradings","Quillon Traiding"]) {
    await enter(p,literal);
    assert.equal(await p.locator(".spelling").count(),0);
    assert.deepEqual(await ids(p),[]);
  }
  await enter(p,"Indrayani Foos");
  await p.keyboard.press("Enter");
  assert.match(await p.innerText("#results"),/different company/);
  assert.equal(await p.inputValue("#query"),"Indrayani Foos");
  await shot(p,"reject-offer");
  await inspect(p,"offer");
  await p.click(".keep");
  await p.keyboard.press("Enter");
  assert.equal(await p.inputValue("#query"),"Indrayani Foos");
  assert.equal(await p.locator("#query:focus").count(),1);
  assert.equal(await p.locator(".spelling").count(),0);
  await task(8,[],"rejected");
  await p.selectOption("#state","West Bengal");
  await p.selectOption("#status","Active");
  const original = "  Everlne   Foods ";
  await enter(p,original);
  await p.click(".spelling");
  assert.deepEqual(await ids(p),[oldID]);
  await shot(p,"accepted");
  await p.keyboard.press("Tab");
  assert.equal(await p.innerText("button:focus"),"Undo");
  await p.keyboard.press("Enter");
  assert.equal(await p.inputValue("#query"),original);
  assert.equal(await p.inputValue("#state"),"West Bengal");
  assert.equal(await p.inputValue("#status"),"Active");
  await task(9,[],"undo");
  await p.click("#reset");
  await enter(p,"U53131KA2023PTC103015");
  assert.equal(await p.innerText(".tentative"),"Possible number match");
  assert.match(await p.innerText(".hint"),/differs/);
  await task(10,[pair[0]],"tentative");
  const k = await open();
  const key = s => k.keyboard.press(s);
  await key("Tab");
  assert.ok(await k.isVisible("#tips:focus"));
  await key("Enter");
  await k.locator("dialog[open]").waitFor();
  await inspect(k,"tips");
  await key("Escape");
  assert.ok(await k.isVisible("#tips:focus"));
  await key("Tab");
  await k.keyboard.type(pair[1]);
  await key("Enter");
  assert.ok(await k.isVisible("#query:focus-visible"));
  await task(11,[pair[1]],"keyboard",k);
  await k.close();
  const m = await open(browser,true);
  await m.locator(".example").first().tap();
  assert.ok(await m.isVisible("#results:focus"));
  await m.selectOption("#state","Karnataka");
  await m.selectOption("#status","Active");
  await task(12,pair,"mobile-comparison",m);
  await m.close();
  await enter(p,collision);
  const exact = await ids(p);
  assert.equal(exact.length,4);
  await p.focus("summary");
  await p.keyboard.press("Space");
  await p.locator("details .company").first().waitFor();
  assert.deepEqual(await ids(p),[...exact,"U10886GJ2013PTC147128","U70639DL1991PTC135620"]);
  await inspect(p,"expanded");
  await p.keyboard.press("Enter");
  await p.waitForFunction(()=>document.querySelector(".extra").textContent.includes("hidden"));
  assert.deepEqual(await ids(p),exact);
  await enter(p,"Healthcare");
  for (const n of [20,40,60,65]) {
    if (n>20) await p.click(".more");
    assert.equal(await p.innerText(".progress"),"Showing "+n+" of 65");
    assert.equal((await ids(p)).length,n);
  }
  await extremes(p);
  await p.close();
  await responsive();
  await groups();
}

async function extremes(p) {
  report.inputs = [];
  for (const [raw,want] of [
    ["   ","Try an example"],["F","detail"],["Fa","detail"],["x".repeat(100000),"too long"],
    ["eVeRLiNe   FOODS   pvt Ltd",oldID],["---","letters or numbers"],["有限公司","No match"],
    ["Eve\u200brline Foods Pvt Ltd",oldID],[pair[0]+"\ufeff","Check the company number"],
    ["U53131KA2023-PTC103014","Check the company number"],["U53131KA2023","Partial number"],
    ["unrelated zzyy","No match"],[alias,oldID],[pair[0],pair[0]]
  ]) {
    await enter(p,raw);
    const result = await p.innerText(raw.trim() ? "#results" : "#examples");
    assert.ok(result.includes(want),result.slice(0,100));
    report.inputs.push([raw.length>100?raw.length:raw,result.split("\n")[0]]);
  }
  for (let i=0;i<3;i++) {
    await enter(p,alias);
    await p.selectOption("#state","Delhi");
    await p.selectOption("#status","Strike Off");
    assert.match(await p.innerText("#results"),/filters hide/);
    await p.click("#reset");
    await p.click("#clear-query");
    assert.ok(await p.isVisible("#examples"));
    assert.ok(await p.isVisible("#query:focus"));
  }
  await enter(p,"Everlne Foods");
  await p.keyboard.press("Control+a");
  await p.keyboard.press("Backspace");
  await p.keyboard.type(pair[0]);
  await p.waitForTimeout(450);
  assert.match(await p.innerText("#announce"),/1 exact match/);
  assert.deepEqual(await ids(p),[pair[0]]);
}
async function layout(p,kind) {
  const result = await p.evaluate(() => {
    const all = s => Array.from(document.querySelectorAll(s)).filter(el=>el.getClientRects().length);
    const targets = all("button, input, select, summary").map(el => el.getBoundingClientRect());
    const fields = all(".company h3, .former, .history, .badge, .company .number, .detail, .message p, .spelling");
    return {width:innerWidth,height:innerHeight,ratio:devicePixelRatio,
      overflow:document.documentElement.scrollWidth-innerWidth,
      minHeight:Math.min(...targets.map(r=>r.height)), minWidth:Math.min(...targets.map(r=>r.width)),
      clipped:fields.filter(el=>el.scrollWidth>el.clientWidth+1 && el.clientWidth || el.getBoundingClientRect().right>innerWidth+1).map(el=>el.textContent),
      wrappedIDs:all(".company .number").filter(n=>{const range=document.createRange();range.selectNodeContents(n);const rects=[...range.getClientRects()];const lines=new Set(rects.filter(r=>r.width>0).map(r=>Math.round(r.top)));const s=getComputedStyle(n);const contentHeight=n.getBoundingClientRect().height-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom)-parseFloat(s.borderTopWidth)-parseFloat(s.borderBottomWidth);return lines.size>1 || contentHeight>parseFloat(s.lineHeight)+2;}).length};
  });
  report.layout.push({kind,...result});
  checkpoint();
  assert.ok(result.overflow<=0 && !result.clipped.length && !result.wrappedIDs && result.minHeight>=44 && result.minWidth>=44,JSON.stringify(result));
}
async function responsive() {
  const p = await open(browser,true);
  for (const [width,height] of [[320,640],[360,800],[375,812],[390,844],[414,896],[430,932],[768,1024],[1024,768],[1280,800],[1440,900],[1920,1080],[844,390],[640,320],[360,420]]) {
    await p.setViewportSize({width,height});
    await enter(p,"");
    await layout(p,"start");
    for (const name of ["Orchidale Electricals (India) Private Limited","Harbourly Electricals Private Limited",collision,"Everlne Foods","x".repeat(1000)]) {
      await enter(p,name);
      await layout(p,name.slice(0,32));
      if (width===320 && name.startsWith("Harbourly")) await shot(p,"narrow");
      if (name===collision) {
        await p.locator("summary").tap();
        await p.locator("details .company").first().waitFor();
        await layout(p,"expanded");
        await p.locator("summary").tap();
        assert.equal((await ids(p)).length,4);
      }
    }
    await p.selectOption("#state","Uttar Pradesh");
    await p.selectOption("#status","Under Liquidation");
    await layout(p,"long filters");
    await p.locator("#reset").tap();
    await enter(p,twins);
    await p.locator("#submit").tap();
    assert.deepEqual(await ids(p),pair);
    await layout(p,"submitted");
    if (width===844) await shot(p,"landscape",false);
    await p.locator("#clear-query").tap();
  }
  await p.close();
  const ff = await webkit.launch();
  try {
    report.webkit=ff.version();
    const f = await open(ff);
    for (const viewport of [desktop,mobile]) {
      await f.setViewportSize(viewport);
      await enter(f,twins);
      assert.deepEqual(await ids(f),pair);
      await layout(f,"WebKit");
      await enter(f,"Everlne Foods");
      await f.click(".spelling");
      assert.deepEqual(await ids(f),[oldID]);
      await f.click(".spelling");
      assert.equal(await f.inputValue("#query"),"Everlne Foods");
    }
  } finally { await ff.close(); }
  await zoom();
}

// A temporary, permission-free test extension sets real tab zoom in an isolated Chromium profile.
async function zoom() {
  const {resolve} = await import("node:path");
  const {mkdtempSync,rmSync} = await import("node:fs");
  const {tmpdir} = await import("node:os");
  const ext = mkdtempSync(resolve(tmpdir(),"filesure-zoom-"));
  writeFileSync(join(ext,"manifest.json"),JSON.stringify({name:"Local zoom test",version:"1",manifest_version:3,
    background:{service_worker:"worker.js"}}));
  writeFileSync(join(ext,"worker.js"),"chrome.runtime.onInstalled.addListener(()=>{});");
  let ctx;
  try {
    ctx = await chromium.launchPersistentContext("",{channel:"chromium",headless:true,viewport:{width:1280,height:800},
      args:["--disable-extensions-except="+ext,"--load-extension="+ext]});
    const worker = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker",{timeout:7000});
    const p = ctx.pages()[0];
    await p.goto(url);
    await p.locator("#examples").waitFor();
    report.zoom = await worker.evaluate(async()=>{
      const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
      await chrome.tabs.setZoom(tab.id,2);
      return chrome.tabs.getZoom(tab.id);
    });
    assert.equal(report.zoom,2);
    await enter(p,twins);
    await layout(p,"200% zoom");
    // Chromium's fullPage helper clips at CSS dimensions at non-default tab zoom.
    const cdp = await ctx.newCDPSession(p);
    async function captureZoom(name) {
      const clip = await p.evaluate(()=>({x:0,y:0,scale:1,width:innerWidth*devicePixelRatio,
        height:Math.ceil(document.documentElement.scrollHeight*devicePixelRatio)}));
      const png = await cdp.send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip});
      const bytes = Buffer.from(png.data,"base64");
      assert.equal(bytes.readUInt32BE(16),clip.width);
      writeFileSync(join(out,name+".png"),bytes);
    }
    await captureZoom("zoom");
    await p.setViewportSize({width:640,height:900});
    await enter(p,alias);
    await layout(p,"200% narrow");
    await captureZoom("zoom-narrow");
  } finally {
    await ctx?.close();
    rmSync(ext,{recursive:true,force:true});
  }
}

// Use v1 membership labels, independent of the engine, to check the live disclosure boundary.
async function groups() {
  const cases = readFileSync("experiments/fixtures/queries-v1.jsonl","utf8").trim().split("\n").map(line=>JSON.parse(line))
    .filter(c=>c.category==="exact_name").map(({query,expected})=>({query,expected}));
  const p=await open();
  report.groups=await p.evaluate(async cases=>{
    const q=document.querySelector("#query");
    const numbers=()=>Array.from(document.querySelectorAll(".company .number")).filter(n=>n.checkVisibility()).map(n=>n.textContent);
    const wait=()=>new Promise(done=>requestAnimationFrame(()=>done()));
    let disclosures=0,extra=0;
    for (const {query,expected} of cases) {
      q.value=query;
      q.dispatchEvent(new Event("input"));
      await wait();
      const exact=numbers();
      if (exact.length!==expected.length || !expected.every(id=>exact.includes(id))) throw new Error(query+" identity drift");
      const summary=document.querySelector(".other summary");
      if (!summary) continue;
      disclosures++;
      summary.click();
      // Native toggle is queued separately from animation frames.
      for (let i=0;i<10 && !document.querySelector(".other .company");i++) await wait();
      const all=numbers();
      if (!exact.every((n,i)=>n===all[i]) || new Set(all).size!==all.length || all.length<=exact.length)
        throw new Error(query+" reorder");
      extra+=all.length-exact.length;
      summary.click();
      await wait();
      if (numbers().length!==exact.length) throw new Error(query+" collapse");
    }
    return {names:cases.length,disclosures,extra};
  },cases);
  assert.deepEqual(report.groups,{names:481,disclosures:215,extra:338});
  await p.close();
}
