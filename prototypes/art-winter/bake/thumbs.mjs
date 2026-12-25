// 庭を選ぶ画面の小さな絵を、本物の画面から撮る（春は水が流れている姿、冬は焼いた冬の絵）。 node thumbs.mjs
import http from 'node:http';import{readFile,writeFile,mkdtemp}from'node:fs/promises';import{createRequire}from'node:module';import{extname}from'node:path';import{execFileSync}from'node:child_process';
const{chromium}=createRequire(import.meta.url)('playwright');const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2'};
const root=new URL('../../../game/',import.meta.url).pathname;const s=http.createServer(async(q,r)=>{let p=q.url.split('?')[0];if(p.endsWith('/'))p+='index.html';try{const b=await readFile(root+p);r.writeHead(200,{'content-type':T[extname(p)]||'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}}).listen(0);
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:720}});
for(let i=1;i<=9;i++){await p.goto(`http://localhost:${s.address().port}/?l=${i}`);await p.waitForFunction(()=>window.G&&G.w&&G.scene);await p.waitForTimeout(500);
 for(const k of ['s','w']){const c=await p.evaluate((k)=>{G.manual=true;document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility='hidden');const w=G.w;w.walkers.forEach(o=>o.p=null);w.snow.fill(true);const g=w.ring;Object.assign(g,k==='s'?{x:-30,tx:-30}:{x:6,tx:6,y:5,ty:5,r:14});for(let j=0;j<40;j++){w.t+=.05;G.scene.render(w,w.t+20,null)}const v=G.scene.view;return{x:v.ox,y:v.oy,u:v.scale}},k);
  const w=c.u*11.4,h=c.u*7.98;await p.screenshot({path:`/tmp/th${i}${k}.png`,clip:{x:c.x+c.u*.3,y:c.y+c.u*.01,width:w,height:h}});
  execFileSync('python3',['-c',`from PIL import Image;Image.open('/tmp/th${i}${k}.png').convert('RGB').resize((300,210),3).save('${root}art/levels/thumb0${i}${k}.webp',quality=84)`]);}}
await b.close();s.close();
