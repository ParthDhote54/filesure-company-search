import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
import {join,extname} from 'node:path';
import {createHash} from 'node:crypto';
// Historical typography stage: the results redesign has its own browser suite.
const out=process.env.FILESURE_TYPOGRAPHY_OUT||'reports/typography-final/replay';mkdirSync(join(out,'screenshots'),{recursive:true});
const roots={before:'test-results/typography-final-before',after:process.env.FILESURE_TYPOGRAPHY_DIST||'test-results/results-redesign-before'};
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.ttf':'font/ttf','.woff2':'font/woff2','.txt':'text/plain'};
const families={before:'Manrope',after:'Plus Jakarta Sans'};
const files=new Map(), bundles={};
for(const [mode,root] of Object.entries(roots)){const bundle=readdirSync(root).find(x=>x.startsWith('assets-'));bundles[mode]=bundle;for(const name of readdirSync(join(root,bundle)))files.set('/'+mode+'/'+bundle+'/'+name,readFileSync(join(root,bundle,name)));files.set('/'+mode+'/',readFileSync(join(root,'index.html')));files.set('/'+mode+'/404.html',readFileSync(join(root,'404.html')).toString().replaceAll('/'+bundle+'/', '/'+mode+'/'+bundle+'/'));}
const server=createServer((req,res)=>{const content=files.get(req.url);if(!content)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':types[extname(req.url)]||'text/html','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(content)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
const browser=await chromium.launch({headless:true,proxy:{server:'http://127.0.0.1:1',bypass:'127.0.0.1,localhost'}});
const report={browser:browser.version(),bundles,views:[],network:[],failures:[],raster:null,assetParity:{}};
const hash=b=>createHash('sha256').update(b).digest('hex');
for(const name of ['companies.json','search.js','main.js','data.js','view.js','ibm-plex-mono-600.woff2','ibm-plex-mono-license.txt']){const before=hash(files.get('/before/'+bundles.before+'/'+name)),after=hash(files.get('/after/'+bundles.after+'/'+name));assert.equal(before,after,name);report.assetParity[name]={before,after};}
const roles={'.brand':800,'#sample-text':600,'#tips':700,'h1':800,'.intro label':500,'#query':600,'#state':600,'#status':600,'.filter-label':700,'#submit':700,'#examples h2':800,'.example .kind':700,'.example .example-value':600,'#results h2':800,'.columns span':700,'.identity h3':800,'.detail .number':600,'.detail:nth-child(3) span:last-child':600,'.badge':700,'.detail:last-child span:last-child':600,'.reason':700,'.key':700,'.history':500,'.former':600,'.hint':600,'.warning':600,'.extra':500,'.progress':700,'.more':700,'summary':700,'#filter-values':700,'#reset':700,'.message h2':800,'.message p:not(.warning):not(:has(a))':500,'.message .warning':600,'.message button':700,'.undo span':500,'.undo button':700,'footer span':500,'dialog h2':800,'dialog h3':800,'dialog p':500,'.message h1':800,'.message a':700,'#boot':500,'#loading':500};
const mono=s=>s.classList.contains('number');
const settle=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const twins='Falconry Healthcare India Private Limited';
async function inspect(page,cdp,mode,label,{full=false,focused=false}={}){
  await page.evaluate(()=>document.fonts.ready);await settle(page);
  const details=await page.evaluate(roles=>{
    const lum=rgb=>rgb.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((v,c,i)=>v+c*[.2126,.7152,.0722][i],0);
    const describe=(e,pseudo)=>{const s=getComputedStyle(e,pseudo);let bg=s.backgroundColor;for(let a=pseudo?e:e.parentElement;bg==='rgba(0, 0, 0, 0)'&&a;a=a.parentElement)bg=getComputedStyle(a).backgroundColor;const [l,h]=[lum(s.color),lum(bg)].sort((a,b)=>a-b);return {text:e.textContent.trim().replace(/\s+/g,' ').slice(0,150)||e.value||e.placeholder,family:s.fontFamily,weight:s.fontWeight,size:s.fontSize,lineHeight:s.lineHeight,letterSpacing:s.letterSpacing,color:s.color,background:bg,contrast:+((h+.05)/(l+.05)).toFixed(2),synthesis:s.fontSynthesis,identifier:e.classList.contains('number')}};
    const isVisible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return e.getClientRects().length&&r.width>1&&r.height>1&&s.visibility!=='hidden'&&s.clipPath==='none'};
    const styles=Object.fromEntries(Object.keys(roles).map(selector=>[selector,[...document.querySelectorAll(selector)].filter(isVisible).map(e=>describe(e))]).filter(([_,v])=>v.length));
    const query=document.querySelector('#query');const placeholder=query&&isVisible(query)&&!query.value?describe(query,'::placeholder'):null;
    const geometry={width:innerWidth,height:innerHeight,docWidth:document.documentElement.scrollWidth,overflows:[...document.querySelectorAll('.company,.identity,.detail,.number,.example,.message,.spelling,.kind,.example-value')].filter(isVisible).filter(e=>e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>innerWidth+1).map(e=>({text:e.textContent.slice(0,70),class:e.className,width:e.clientWidth,scroll:e.scrollWidth}))};
    const faces=[...document.fonts].map(f=>({family:f.family,weight:f.weight,status:f.status}));
    const resources=performance.getEntriesByType('resource').filter(e=>/\.(woff2|ttf)$/.test(e.name)).map(e=>({file:e.name.split('/').at(-1),bytes:e.encodedBodySize}));
    return {styles,placeholder,geometry,faces,resources,fontStatus:document.fonts.status};
  },roles);
  // Inspect the actually used platform font for every visible instance of each role.
  const {root}=await cdp.send('DOM.getDocument');
  for(const [selector,entries] of Object.entries(details.styles)){
    const {nodeIds}=await cdp.send('DOM.querySelectorAll',{nodeId:root.nodeId,selector});
    const nodeVisibility=await page.locator(selector).evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return e.getClientRects().length&&r.width>1&&r.height>1&&s.visibility!=='hidden'&&s.clipPath==='none'}));
    const used=nodeIds.filter((_,i)=>nodeVisibility[i]);
    assert.equal(entries.length,used.length,selector);
    for(let i=0;i<entries.length;i++){
      const s=entries[i];s.actualFonts=(await cdp.send('CSS.getPlatformFontsForNode',{nodeId:used[i]})).fonts;
      if(mode==='after'){
        const required=s.identifier?'IBM Plex Mono':'Plus Jakarta Sans';
        assert.ok(s.family.includes(required),`${selector}: ${s.family}`);assert.equal(+s.weight,roles[selector],`${selector}: weight`);assert.equal(s.synthesis,'none');assert.ok(s.contrast>=4.5,`${selector}: contrast ${s.contrast}`);
        const actualWeight=selector==='#query'&&details.placeholder?'500':s.weight;
        if(s.actualFonts.length)assert.ok(s.actualFonts.every(f=>f.isCustomFont&&f.familyName.includes(required)&&f.postScriptName.endsWith('-'+({400:'Regular',500:'Medium',600:'SemiBold',700:'Bold',800:'ExtraBold'}[actualWeight]))),`${selector}: ${JSON.stringify(s.actualFonts)}`);
        else if(['.brand','#sample-text','#tips','h1','.intro label','#state','#status','#submit','#examples h2','.example .kind','.example .example-value','.identity h3','.detail .number','.columns span'].includes(selector))throw Error(`No actual platform font for ${selector}`);
      }
    }
  }
  if(mode==='after'){
    assert.equal(details.fontStatus,'loaded');assert.ok(details.faces.some(f=>f.family==='Plus Jakarta Sans'&&f.weight==='800'&&f.status==='loaded'));for(const [selector,styles] of Object.entries(details.styles))for(const s of styles){const weight=selector==='#query'&&details.placeholder?'500':s.weight;const family=s.identifier?'IBM Plex Mono':'Plus Jakarta Sans';assert.ok(details.faces.some(f=>f.family===family&&f.weight===weight&&f.status==='loaded'),`Unloaded face ${selector} ${family} ${weight}`);}
    if(details.placeholder){assert.ok(details.placeholder.family.includes('Plus Jakarta Sans'));assert.equal(details.placeholder.weight,'500');assert.ok(details.placeholder.contrast>=4.5)}
    if(details.styles['.detail .number']||details.styles['.example .example-value']?.some(s=>s.identifier))assert.ok(details.faces.some(f=>f.family==='IBM Plex Mono'&&f.weight==='600'&&f.status==='loaded'));
    assert.equal(details.geometry.width,details.geometry.docWidth,label);assert.deepEqual(details.geometry.overflows,[],label);
  }
  if(!focused&&await page.locator('#query').count()){await page.locator('#query').blur();await page.evaluate(()=>{const q=document.querySelector('#query');if(q)q.scrollLeft=0});}
  const screenshot=join(out,'screenshots',`${mode}-${label}.png`);await page.screenshot({path:screenshot});if(full)await page.screenshot({path:join(out,'screenshots',`${mode}-${label}-full.png`),fullPage:true});
  report.views.push({mode,label,screenshot,...details});writeFileSync(join(out,'computed-styles.json'),JSON.stringify(report,null,2)+'\n');
}
async function open(mode,width,height,failData=false){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<500,reducedMotion:'reduce'});const page=await ctx.newPage();const cdp=await ctx.newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  const requests=[],errors=[];page.on('request',r=>requests.push(r.url()));page.on('requestfailed',r=>errors.push('requestfailed '+r.url()));page.on('pageerror',e=>errors.push(String(e)));page.on('console',e=>{if(e.type()==='error')errors.push('console '+e.text())});
  await ctx.route('**/*',route=>{if(!route.request().url().startsWith(url))return route.abort();if(failData&&route.request().url().endsWith('/companies.json'))return route.fulfill({status:503,body:'unavailable'});return route.continue()});
  const close=async()=>{report.network.push({mode,width,failData,requests,errors});if(!failData)assert.deepEqual(errors,[]);assert.ok(requests.every(x=>x.startsWith(url)));await ctx.close()};
  return {page,cdp,close,ctx};
}
async function enter(page,value){await page.fill('#query',value);await settle(page);await page.locator('#results').waitFor();}
try{
  for(const mode of ['before','after'])for(const [width,height] of [[1440,900],[390,844]]){
    const o=await open(mode,width,height),{page,cdp}=o;
    await page.goto(url+mode+'/');await page.locator('#examples').waitFor();await inspect(page,cdp,mode,`${width}-home`,{full:true});
    await enter(page,twins);assert.equal(await page.locator('.company').count(),2);await inspect(page,cdp,mode,`${width}-comparison`,{full:true});
    await enter(page,'Healthcare');assert.equal(await page.locator('.company').count(),20);await inspect(page,cdp,mode,`${width}-broad`,{full:false});
    if(mode==='after'){
      await page.click('.more');assert.equal(await page.locator('.company').count(),40);await enter(page,'Everline Foods Pvt Ltd');await inspect(page,cdp,mode,`${width}-former`,{full:true});
      await enter(page,'Everlne Foods');await inspect(page,cdp,mode,`${width}-suggestion`,{full:true});await page.locator('.spelling').first().click();await inspect(page,cdp,mode,`${width}-undo`,{full:true});
      await enter(page,'zxqnotacompany');await inspect(page,cdp,mode,`${width}-empty`,{full:true});
      await page.click('#tips');await page.locator('dialog[open]').waitFor();await inspect(page,cdp,mode,`${width}-tips`,{full:false});await page.keyboard.press('Escape');
      if(width===1440){
        report.raster=await page.evaluate(async()=>{const weights=[400,500,600,700,800],text='FileSure 600 companies — Falconry Healthcare';const c=document.createElement('canvas');c.width=1400;c.height=90;const x=c.getContext('2d');const results=[];for(const weight of weights){const spec=weight+' 36px "Plus Jakarta Sans"';await document.fonts.load(spec,text);x.clearRect(0,0,c.width,c.height);x.font=spec;x.fillStyle='#000';x.fillText(text,5,62);const pixels=x.getImageData(0,0,c.width,c.height).data;let alpha=0;for(let i=3;i<pixels.length;i+=4)alpha+=pixels[i];results.push({weight,inkAlpha:alpha,width:x.measureText(text).width,loaded:document.fonts.check(spec,text)})}return results});
        assert.ok(report.raster.every((x,i)=>x.loaded&&(i===0||x.inkAlpha>report.raster[i-1].inkAlpha)),JSON.stringify(report.raster));
      }
    }
    await o.close();
  }
  for(const width of [320,360,768,1024,1280]){
    const {page,cdp,close}=await open('after',width,800);await page.goto(url+'after/');await page.locator('#examples').waitFor();await page.selectOption('#status','Under Liquidation');await inspect(page,cdp,'after',`${width}-long-status`,{full:width<=360});await page.selectOption('#status','');await enter(page,twins);await inspect(page,cdp,'after',`${width}-comparison`,{full:width<=360});await close();
  }
  for(const width of [1440,390]){
    const {page,cdp,close}=await open('after',width,844,true);await page.goto(url+'after/');await page.locator('#failure').waitFor();await inspect(page,cdp,'after',`${width}-failure`,{full:true});await close();
    const f=await open('after',width,844);await f.page.goto(url+'after/404.html');await f.page.locator('.message h1').waitFor();await inspect(f.page,f.cdp,'after',`${width}-404`,{full:false});await f.close();
  }
  report.completed=true;
}catch(error){report.failures.push(String(error.stack||error));console.error(error);process.exitCode=1}
finally{writeFileSync(join(out,'computed-styles.json'),JSON.stringify(report,null,2)+'\n');await browser.close();server.close()}
console.log(JSON.stringify({completed:report.completed,views:report.views.length,networkSessions:report.network.length,failures:report.failures,raster:report.raster}));
