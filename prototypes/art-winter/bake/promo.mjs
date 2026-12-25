// 宣伝用の画像を、本物のゲーム画面から撮る。 node promo.mjs [名前…] → promo/*.jpg
// 表紙は庭に寄って撮る。[名前, 幅, 高さ, 面, 進める秒数, 輪の動き [秒,x,y]…, 寄り {u: 1マスの画素数, x, y: 画面の中心に置く庭の座標}, 題字 {lang, left, top, width}（%）]
import http from 'node:http';import{readFile,mkdir}from'node:fs/promises';import{createRequire}from'node:module';import{extname}from'node:path';import{execFileSync}from'node:child_process';
const{chromium}=createRequire(import.meta.url)('playwright');const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2'};
const top=new URL('../../../',import.meta.url).pathname,root=top+'game/';await mkdir(top+'promo',{recursive:true});
const s=http.createServer(async(q,r)=>{let p=q.url.split('?')[0];if(p.endsWith('/'))p+='index.html';try{const b=await readFile(root+p);r.writeHead(200,{'content-type':T[extname(p)]||'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}}).listen(0);
const L1=[1,4.9,[[0,3.8,5],[2.6,6.75,5.05]]];
const SH=[
 ['cover_wide_ja',960,540,...L1,{u:86,x:6.8,y:4.1},{lang:'ja',left:3,top:4,width:46}],
 ['cover_wide_en',960,540,...L1,{u:86,x:6.8,y:4.1},{lang:'en',left:3,top:4,width:40}],
 ['cover_square_ja',600,600,...L1,{u:84,x:7.4,y:3.8},{lang:'ja',left:15,top:3,width:70}],
 ['cover_square_en',600,600,...L1,{u:84,x:7.4,y:3.8},{lang:'en',left:20,top:3,width:60}],
 ['cover_tall_ja',600,900,...L1,{u:104,x:7.3,y:3.7},{lang:'ja',left:7,top:4,width:86}],
 ['cover_tall_en',600,900,...L1,{u:104,x:7.3,y:3.7},{lang:'en',left:13,top:4,width:74}],
 ['shot_1_morning',1280,720,1,5.4,[[0,3.8,5],[2.4,6.8,5],[4.2,8.1,5]]],
 ['shot_2_wave',1280,720,4,3.75,[[0,5,1.7],[2.7,7.5,7.1]]],
 ['shot_3_night',1280,720,7,5.6,[[0,1.4,8.7],[4,5.4,3.55]]],
 ['shot_4_gates',1280,720,8,5,[[0,1.4,8.7],[3,6.2,.7]]],
];
const only=process.argv.slice(2),b=await chromium.launch();
for(const[n,W,H,l,sec,mv,near,logo]of SH){if(only.length&&!only.some(o=>n.startsWith(o)))continue;
 const p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:2,locale:'ja-JP'});await p.goto(`http://localhost:${s.address().port}/?l=${l}`);await p.waitForFunction(()=>window.G&&G.w&&G.scene);
 await p.evaluate(([sec,mv,near,logo])=>{G.manual=true;const g=G.w.ring,v=G.scene.view;if(near)Object.assign(v,{scale:near.u,ox:innerWidth/2-near.x*near.u,oy:innerHeight/2-near.y*.8*near.u});[,g.x,g.y]=mv[0];g.tx=g.x;g.ty=g.y;for(let i=0;i<sec*60;i++){for(const[t,x,y]of mv)if(i/60>=t){g.tx=x;g.ty=y}G.tick();if(i%5==0||i>sec*60-30)G.draw()}
  const S=document.createElement('style');S.textContent='#tip,#btn-hint,#logo'+(near?',#hud,#vase':'')+'{display:none!important}';document.head.append(S);
  if(logo){const i=new Image();i.src=`art/ui/logo_${logo.lang}.webp`;i.style.cssText=`position:fixed;left:${logo.left}%;top:${logo.top}%;width:${logo.width}%;filter:drop-shadow(0 8px 14px #0008)`;document.body.append(i);return i.decode()}},[sec,mv,near,logo]);
 await p.waitForTimeout(400);await p.screenshot({path:`/tmp/promo.png`,timeout:90000});execFileSync('python3',['-c',`from PIL import Image;Image.open('/tmp/promo.png').convert('RGB').save('${top}promo/${n}.jpg',quality=90)`]);await p.close();console.log(n)}
await b.close();s.close();
