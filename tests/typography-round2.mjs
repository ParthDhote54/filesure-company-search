import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
import {join,extname} from 'node:path';
import {createHash} from 'node:crypto';
const root = process.argv[2] === 'before' ? 'test-results/typography-round2-before' : 'test-results/typography-final-before';
const mode = process.argv[2] === 'before' ? 'before' : 'after';
const out = 'reports/typography-round2/replay';
mkdirSync(join(out,'screenshots'),{recursive:true});
const bundle = readdirSync(root).find(x=>x.startsWith('assets-'));
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.ttf':'font/ttf','.txt':'text/plain'};
const files = new Map([['/', readFileSync(join(root,'index.html'))]]);
for (const name of readdirSync(join(root,bundle))) files.set('/'+bundle+'/'+name, readFileSync(join(root,bundle,name)));
const server = createServer((req,res)=>{const body=files.get(req.url);if(!body)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':types[extname(req.url)]||'text/html','Cache-Control':'no-store'}).end(body)});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url=`http://127.0.0.1:${server.address().port}/`;
const browser=await chromium.launch({headless:true,proxy:{server:'http://127.0.0.1:1',bypass:'127.0.0.1,localhost'}});
const report={mode,bundle,browser:browser.version(),datasetSHA256:createHash('sha256').update(files.get('/'+bundle+'/companies.json')).digest('hex'),views:[],errors:[]};
const selectors=['.brand','h1','.intro label','#query','#state','#status','.filter-label','#submit','#examples h2','.example-value','.example-value.number','#results h2','.columns span','.identity h3','.detail .number','.detail:nth-child(3) span:last-child','.badge','.detail:last-child span:last-child','.reason','.history','.former','.hint','.extra','.progress','.key','footer span'];
const expected={'.brand':800,'h1':800,'.intro label':500,'#query':600,'#state':600,'#status':600,'.filter-label':700,'#submit':700,'#examples h2':800,'.example-value':600,'.example-value.number':600,'#results h2':800,'.columns span':700,'.identity h3':800,'.detail .number':600,'.detail:nth-child(3) span:last-child':600,'.badge':700,'.detail:last-child span:last-child':600,'.reason':700,'.history':500,'.former':600,'.hint':600,'.extra':500,'.progress':700,'.key':700,'footer span':500};
async function snapshot(page,cdp,label,check=true){
  await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const styles=await page.evaluate(selectors=>Object.fromEntries(selectors.flatMap(sel=>{const e=document.querySelector(sel);if(!e||!e.getClientRects().length||(sel==='.key'&&innerWidth>1040))return [];const s=getComputedStyle(e);let background=s.backgroundColor;for(let a=e.parentElement;background==='rgba(0, 0, 0, 0)'&&a;a=a.parentElement)background=getComputedStyle(a).backgroundColor;const luminance=rgb=>rgb.match(/[0-9.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((v,c,i)=>v+c*[.2126,.7152,.0722][i],0);const [lo,hi]=[luminance(s.color),luminance(background)].sort((a,b)=>a-b);return [[sel,{text:e.textContent?.slice(0,100)||e.value,family:s.fontFamily,weight:s.fontWeight,size:s.fontSize,lineHeight:s.lineHeight,color:s.color,background,contrast:Number(((hi+.05)/(lo+.05)).toFixed(2)),synthesis:s.fontSynthesis}]];})),selectors);
  const {root}=await cdp.send('DOM.getDocument');
  for(const [selector,s] of Object.entries(styles)){
    const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector});
    s.actualFonts=(await cdp.send('CSS.getPlatformFontsForNode',{nodeId})).fonts;
    if(mode==='after' && check){assert.equal(Number(s.weight),expected[selector],selector); assert.equal(s.synthesis,'none'); assert.ok(s.contrast>=4.5,JSON.stringify({selector,s}));const suffix={400:'Regular',500:'Medium',600:'SemiBold',700:'Bold',800:'ExtraBold'}[s.weight];if(s.actualFonts.length){assert.ok(s.actualFonts.every(f=>f.isCustomFont&&f.postScriptName.endsWith('-'+suffix)),JSON.stringify({selector,s}));}else{assert.ok(selector==='#query', 'No actual rendered font for '+selector);}}
  }
  const geometry=await page.evaluate(()=>({width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('.company,.identity,.detail,.number,.company h3,.example,.message,.spelling')].filter(e=>e.getClientRects().length&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left< -1||e.scrollWidth>e.clientWidth+1)).map(e=>({class:e.className,text:e.textContent.slice(0,80),width:e.clientWidth,scroll:e.scrollWidth}))}));
  const fonts=await page.evaluate(()=>({status:document.fonts.status,faces:[...document.fonts].map(x=>({family:x.family,weight:x.weight,status:x.status})),resources:performance.getEntriesByType('resource').filter(x=>x.name.endsWith('.woff2')).map(x=>({file:x.name.split('/').at(-1),bytes:x.encodedBodySize}))}));
  if(label.includes('results')&&page.viewportSize().width<500){await page.locator('#query').blur();await page.evaluate(()=>document.querySelector('#query').scrollLeft=0);}
  const screen=join(out,'screenshots',`${mode}-${label}.png`);await page.screenshot({path:screen,fullPage:false});
  if(label.includes('results')||label.includes('broad'))await page.screenshot({path:join(out,'screenshots',`${mode}-${label}-full.png`),fullPage:true});
  report.views.push({label,styles,geometry,fonts,screen});
  if(mode==='after'){assert.equal(fonts.status,'loaded');for(const s of Object.values(styles)){const family=s.family.startsWith('Manrope')?'Manrope':'IBM Plex Mono';assert.ok(fonts.faces.some(f=>f.family===family&&f.weight===s.weight&&f.status==='loaded'),JSON.stringify(s));}assert.equal(geometry.documentWidth,geometry.width,`${label}: horizontal overflow`);assert.deepEqual(geometry.overflow,[],label);}
}
try{
  for(const [width,height] of [[1440,900],[390,844]]){
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<500,reducedMotion:'reduce'});
    await context.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
    const page=await context.newPage();page.on('pageerror',e=>report.errors.push(String(e)));page.on('requestfailed',r=>report.errors.push(r.url()));page.on('response',r=>{if(!r.ok())report.errors.push(r.status()+': '+r.url());});
    const cdp=await context.newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('CSS.enable');
    await page.goto(url);await page.locator('#examples').waitFor();await snapshot(page,cdp,`${width}-home`);
    await page.fill('#query','Falconry Healthcare India Private Limited');await page.locator('.company').first().waitFor();assert.equal(await page.locator('.company').count(),2);await snapshot(page,cdp,`${width}-results`);
    await page.fill('#query','Healthcare');await page.locator('.company').first().waitFor();await snapshot(page,cdp,`${width}-broad`);
    await page.fill('#query','Everline Foods Pvt Ltd');await page.locator('.company').first().waitFor();await snapshot(page,cdp,`${width}-former`);
    await context.close();
  }
  assert.deepEqual(report.errors,[]);
  report.completed=true;
}finally{writeFileSync(join(out,`${mode}-browser.json`),JSON.stringify(report,null,2)+'\n');await browser.close();server.close();}
console.log(JSON.stringify({mode,browser:report.browser,views:report.views.length,completed:report.completed,datasetSHA256:report.datasetSHA256}));
