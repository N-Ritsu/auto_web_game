// 宣伝用の画像を、本物のゲーム画面から撮る。 node promo.mjs → promo/*.png
import http from 'node:http';import{readFile,mkdir}from'node:fs/promises';import{createRequire}from'node:module';import{extname}from'node:path';
const{chromium}=createRequire(import.meta.url)('playwright');const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2'};
const top=new URL('../../../',import.meta.url).pathname,root=top+'game/';await mkdir(top+'promo',{recursive:true});
const s=http.createServer(async(q,r)=>{let p=q.url.split('?')[0];if(p.endsWith('/'))p+='index.html';try{const b=await readFile(root+p);r.writeHead(200,{'content-type':T[extname(p)]||'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}}).listen(0);
const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1.5,locale:'ja-JP'}),p=await ctx.newPage();
// [名前, 面, 進める秒数, 輪の動き [秒,x,y]…, 題字]
const SH=[['main',4,3.25,[[0,5,1.7],[3.1,5,1.7]],true],['night',9,6,[[0,2.4,1.6]],false],['spring',2,4.6,[[0,3.4,4.95],[2.2,4.0,4.95]],false],['wave',4,4.75,[[0,5,1.7],[3.7,7.5,7.1]],false]];
for(const[n,l,sec,mv,logo]of SH){await p.goto(`http://localhost:${s.address().port}/?l=${l}`);await p.waitForFunction(()=>window.G&&G.w&&G.scene);
 await p.evaluate(([sec,mv,logo])=>{G.manual=true;const g=G.w.ring;[,g.x,g.y]=mv[0];g.tx=g.x;g.ty=g.y;for(let i=0;i<sec*60;i++){for(const[t,x,y]of mv)if(i/60>=t){g.tx=x;g.ty=y}G.tick();if(i%6==0||i>sec*60-40)G.draw()}
  for(const q of['#hud','#tip','#btn-hint','#vase'])document.querySelector(q).style.display='none';const L=document.getElementById('logo');if(L){if(logo){L.className='';L.hidden=false;L.style.cssText='animation:none;transition:none;left:24%;top:6%;width:33%;filter:drop-shadow(0 0 4px #2a140c) drop-shadow(0 10px 18px #000a)'}else L.remove()}},[sec,mv,logo]);
 await p.waitForTimeout(800);await p.screenshot({path:`${top}promo/${n}.png`,timeout:90000});}
await b.close();s.close();
