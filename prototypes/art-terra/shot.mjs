// node shot.mjs <場面> <出力> <JS（X を使う）> [幅 高さ 倍率]
import http from 'node:http';import{readFile}from'node:fs/promises';import{createRequire}from'node:module';import{extname}from'node:path';
const{chromium}=createRequire(import.meta.url)('playwright');const T={'.html':'text/html','.js':'text/javascript','.webp':'image/webp'};
const s=http.createServer(async(q,r)=>{let p=q.url.split('?')[0];if(p=='/')p='/index.html';try{const b=await readFile(new URL('.'+p,import.meta.url));r.writeHead(200,{'content-type':T[extname(p)]||'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}}).listen(0);
const[,,sc,out,js,w=1280,h=720,d=1]=process.argv,b=await chromium.launch(),p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:+d});p.on('pageerror',e=>console.log('ERR',e.message.slice(0,1500)));p.on('console',m=>['error','warning'].includes(m.type())&&console.log(m.text().slice(0,600)));
await p.goto(`http://localhost:${s.address().port}/?s=${sc}&still`);await p.waitForFunction(()=>window.READY,null,{timeout:30000}).catch(()=>console.log('no READY'));
console.log(await p.evaluate(`(()=>{document.querySelector('p').style.display='none';const t0=performance.now();${js};X.draw();return Math.round(performance.now()-t0)})()`));await p.waitForTimeout(300);await p.screenshot({path:out,timeout:90000});await b.close();s.close();
