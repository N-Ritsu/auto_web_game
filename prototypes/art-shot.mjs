// 使い方: node prototypes/art-shot.mjs <パス> <出力.png> [幅] [高さ] [倍率] [待つミリ秒] [実行するJS]
import http from 'node:http';import{readFile}from'node:fs/promises';import{createRequire}from'node:module';import{extname}from'node:path';
const{chromium}=createRequire(import.meta.url)('playwright');
const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json'};
const root=new URL('..',import.meta.url).pathname;
const s=http.createServer(async(q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';try{const b=await readFile(root+p);r.writeHead(200,{'content-type':T[extname(p)]||'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}}).listen(0);
const[,,path,out,w=1280,h=720,d=1,wait=600,js]=process.argv;
const b=await chromium.launch();const pg=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:+d});
pg.on('console',m=>['error','warning'].includes(m.type())&&console.log(m.text().slice(0,900)));pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto(`http://localhost:${s.address().port}/${path}`);await pg.waitForFunction(()=>window.READY,null,{timeout:20000}).catch(()=>console.log('no READY'));
if(js)await pg.evaluate(js);await pg.waitForTimeout(+wait);await pg.screenshot({path:out,timeout:90000});await b.close();s.close();
