// node shot2.mjs <ページ> <出力> <JS> [幅 高さ 倍率]   prototypes/ を根にして開く
import http from 'node:http';import{readFile}from'node:fs/promises';import{createRequire}from'node:module';import{extname}from'node:path';
const{chromium}=createRequire(import.meta.url)('playwright');const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2'},root=new URL('../../',import.meta.url).pathname;
const s=http.createServer(async(q,r)=>{try{const p=q.url.split('?')[0],b=await readFile(root+p);r.writeHead(200,{'content-type':T[extname(p)]||'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}}).listen(0);
const[,,page,out,js,w=1280,h=720,d=1]=process.argv,b=await chromium.launch(),p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:+d});p.on('pageerror',e=>console.log('ERR',e.message.slice(0,1500)));p.on('console',m=>m.type()=='error'&&console.log(m.text().slice(0,600)));
await p.goto(`http://localhost:${s.address().port}/prototypes/art-terra/${page}`);await p.waitForFunction(()=>window.READY,null,{timeout:40000}).catch(()=>console.log('no READY'));
console.log(JSON.stringify(await p.evaluate(js)));await p.waitForTimeout(400);await p.screenshot({path:out,timeout:90000});await b.close();s.close();
