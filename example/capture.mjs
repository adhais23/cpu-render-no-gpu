import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const dir=new URL('.',import.meta.url).pathname;
fs.mkdirSync(dir+'frames',{recursive:true});
const browser=await puppeteer.launch({
 executablePath:process.env.CHROME_PATH||undefined,
 headless:'new',
 args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader',
       '--enable-unsafe-swiftshader','--window-size=720,1280']});
import http from 'node:http';
const server=http.createServer((req,res)=>{
 const p=dir+decodeURIComponent(req.url.split('?')[0]).replace(/^\//,'');
 try{const data=fs.readFileSync(p);
  res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html'});res.end(data);}
 catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port=server.address().port;
const page=await browser.newPage();
await page.setViewport({width:720,height:1280});
page.on('console',m=>console.log('PAGE',m.text()));
page.on('pageerror',e=>console.log('PAGEERR',e.message));
await page.goto(`http://127.0.0.1:${port}/scene.html`,{waitUntil:'load'});
await page.waitForFunction('window.ready===true',{timeout:30000});
const gl=await page.evaluate(()=>{const c=document.createElement('canvas');
 const g=c.getContext('webgl2');const d=g.getExtension('WEBGL_debug_renderer_info');
 return d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):'unknown';});
console.log('RENDERER',gl);

// benchmark: 12 renders per stage, in-page timing (render only, no screenshot)
const bench=await page.evaluate(()=>{
 const out={};
 for(const s of [0,3,5,7,10,11]){
   window.renderFrame(s,0,'',''); // warm
   const t0=performance.now();
   for(let i=0;i<12;i++)window.renderFrame(s,i/24,'','');
   out[s]=(performance.now()-t0)/12;
 }
 return out;});
console.log('BENCH ms/frame',JSON.stringify(bench));

// timeline
const FPS=24, frames=[];
const push=(stage,dur,label,sub)=>{const n=Math.round(dur*FPS);
 for(let i=0;i<n;i++)frames.push({stage,label,sub});};
push(0,1.5,'Model sama.','before — tanpa istilah');
const steps=await page.evaluate('window.STEPS');
steps.forEach((s,i)=>push(i+1,1.1,`${String(i+1).padStart(2,'0')} / 11`,s));
push(11,2.6,'11 istilah.','CPU saja, tanpa GPU');
console.log('FRAMES',frames.length,'dur',(frames.length/FPS).toFixed(1),'s');
const t0=Date.now();const stageTime={};
const LIMIT=Number(process.env.FRAMES_LIMIT||frames.length);
for(let i=0;i<Math.min(LIMIT,frames.length);i++){
 const f=frames[i];const ts=Date.now();
 await page.evaluate((s,t,l,sub)=>window.renderFrame(s,t,l,sub),f.stage,i/FPS,f.label,f.sub);
 await page.screenshot({path:`${dir}frames/f${String(i).padStart(4,'0')}.png`});
 stageTime[f.stage]=(stageTime[f.stage]||0)+(Date.now()-ts);
 if(i%48===0)console.log(i,((Date.now()-t0)/1000).toFixed(1)+'s');
}
const total=(Date.now()-t0)/1000;
console.log('CAPTURE total s',total.toFixed(1));
console.log('STAGE capture s',JSON.stringify(stageTime));
fs.writeFileSync(dir+'bench.json',JSON.stringify({gl,bench,frames:frames.length,fps:FPS,captureTotal:total,stageTime},null,1));
await browser.close();server.close();
