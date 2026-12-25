// 庭の絵を描く。焼いておいた春と冬の2枚の絵を重ね、輪の中だけ冬を見せる。水はここで描く。
// 呼び方は src/scene-plain.js と同じ：createScene(canvas, levels) → { load, resize, toGround, toScreen, render }
// 座標は地面の座標（左上が 0,0、右へ x、手前へ y）。画面の縦 = y*.8 - 高さ*.6
import { shown } from '../src/sim.js';
const YS = .8, ZS = .6, WATER = -.17, BED = -.5;
const PAD = { side: .9, top: 2.2, bottom: 1.5 }; // 焼いた絵の余白（1マス = 1）
const ART = new URL('./', import.meta.url).href;
// 動く物の絵：1コマの幅・高さ・中心の高さ（1マス = 1）、コマ数。焼くときの値（bake/sprites.py）と同じ
const SPR = { traveler: { w: 1.1, h: 1.1, cz: .12, n: 8 }, raft: { w: 1.7, h: 1.5, cz: .05, n: 8 }, wheel: { w: 2.6, h: 2.2, cz: .3, n: 12 }, gate: { w: 1.6, h: 2.0, cz: .3, n: 8 }, flag: { w: .9, h: 1.3, cz: .45, n: 8 }, flower: { w: .8, h: .8, cz: .12, n: 2 }, bush: { w: 1.5, h: 1.9, cz: .2, n: 8 }, snag: { w: 3, h: 2.8, cz: .1, n: 8 }, mitt: { w: 1.2, h: 1.2, cz: .15, n: 1 } };

// 庭が進むと、朝 → 夕方 → 夜になる。mul：動く物と水の色、sky：水に映る空、gli：きらめき
const MOODS = [
  { name: 'morning', gain: [1, 1, 1], mul: [1, 1, 1], sky: [.50, .76, .84], gli: [1, .97, .86], rim: [.70, .90, 1] },
  { name: 'evening', gain: [1.24, 1.26, 1.22], mul: [1.06, .82, .74], sky: [1, .62, .42], gli: [1, .78, .46], rim: [.86, .86, 1] },
  { name: 'night', gain: [1.08, 1.08, 1.08], mul: [.64, .76, 1.08], sky: [.24, .38, .78], gli: [.80, .90, 1], rim: [.62, .82, 1] },
];

const NOISE = `
uniform sampler2D noiseT; // 計算で乱数を作ると弱い端末で重いので、256×256 の乱数の絵を引く
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(noiseT,(i+f+.5)/256.,0.).r;}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
`;

// 輪の内側か。x: 冬の濃さ、y: 外へ伸びる霜の濃さ、z: 輪の線からの距離
const RING = `
uniform vec4 ring; uniform sampler2D frostT; uniform float grow;
vec3 season(vec2 g){
  vec2 d=g-ring.xy; float L=length(d), e=L-ring.z, reach=.62*grow, a=atan(d.y,d.x)/6.2831853+.5;
  float f=texture(frostT,vec2(a*2.,clamp(e/reach,0.,1.))).r*step(0.,e)*step(e,reach);
  return vec3(abs(e)>.12?step(e,0.):smoothstep(.03,-.03,e+(fbm(d*5.+ring.xy)-.5)*.08),f,e)*vec3(vec2(1.-ring.w),1.);
}`;
const VS = `#version 300 es
in vec2 p;uniform vec4 box;uniform vec2 res;out vec2 v;void main(){v=p;vec2 q=box.xy+p*box.zw;gl_Position=vec4(q.x/res.x*2.-1.,1.-q.y/res.y*2.,0,1);}`;
const FS_BG = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec2 res,bgs;uniform sampler2D bg;uniform float al;
void main(){vec2 p=v*res;float k=max(res.x/bgs.x,res.y/bgs.y);vec3 c=texture(bg,(p-res*.5)/(k*bgs)+.5).rgb;
vec2 q=(v-.5)*vec2(1.,.92);c*=1.-.34*smoothstep(.30,.80,length(q)*1.12);o=vec4(c,1)*al;}`;
const FS_SCENE = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D spr,win,dawnT,data,flow,wet,stat,chill,tile,crackT;uniform vec4 world,bridge[4];uniform vec2 land,wither;uniform float T;uniform vec3 mul,sky,gliC,rimC,gain;
${NOISE}${RING}
void main(){
  vec2 s=world.xy+v*world.zw, g=vec2(s.x,s.y/.8);
  vec3 D=texture(data,v).rgb; float zz=D.b*4.-1., gy=D.g*13.-.5;
  vec3 m=season(g); float inside=m.x;
  float land01=step(0.,g.x)*step(g.x,land.x)*step(-.7,g.y)*step(g.y,land.y);
  // 橋は、輪が少しでも触れると全体が枯れる
  if(D.r>.35){float k=wither.x;if(wither.y>-.5){vec2 q=vec2(s.x,gy);k=distance(q,bridge[0].xy)+distance(q,bridge[0].zw)<distance(q,bridge[1].xy)+distance(q,bridge[1].zw)?wither.x:wither.y;}
    float n=fbm(g*7.),in0=m.x;m.x=smoothstep(n-.12,n+.12,k*1.3-.15);m.y=0.;
    if(m.x>0.&&in0<1.){float e=0.;for(int i=0;i<8;i++){float a=float(i)*.785;e+=step(.35,texture(data,v+vec2(cos(a),sin(a))*(.055+.03*float(i%2))/world.zw).r);}m.x*=max(in0,smoothstep(.45+.35*n,1.05,e*.125));}} // 輪の外では、枯れた橋の縁を草になじませる
  // ---- 水の様子（春と冬で共通）
  float WL=${WATER.toFixed(2)};
  vec2 gw=vec2(s.x,(s.y+${ZS}*WL)/.8);
  vec4 fl=texture(flow,gw/land),wt=vec4(0),st=vec4(0);vec2 jig=vec2(0);float hw=1.,lat=9.,film=0.,fast=0.,edge=-9.,level=-9.,depth=-9.,near=0.,isW=0.;
  bool wtr=land01>0.&&zz<.30&&D.r<.35&&abs(fl.y)<1.6&&gw.y>-.05&&gw.y<land.y+.02;
  if(wtr){ // ここから、川のそばの画素だけ
  jig=(vec2(ns(g*2.6),ns(g*2.6+9.))-.5)*.55+(vec2(ns(g*9.+T*3.),ns(g*9.-T*3.))-.5)*.14;
  jig*=texture(stat,gw/land).a; // 合流点では、となりの川を拾わない
  wt=texture(wet,(gw+jig)/land);vec4 w0=texture(wet,gw/land);wt.b=w0.b;st=vec4(texture(stat,gw/land).rg,texture(stat,(gw+jig*.5)/land).ba);hw=st.r*3.;lat=fl.y*hw;vec2 oA=gw+fl.zw*.5,oB=gw-fl.zw*.5;vec4 sA=texture(stat,oA/land),sB=texture(stat,oB/land);
  fast=smoothstep(.12,.88,(st.g*2.+sA.g+sB.g+texture(stat,(gw+fl.zw*.9)/land).g+texture(stat,(gw-fl.zw*.9)/land).g)/6.+(ns(g*4.)-.5)*.3);
  // 川の幅が変わる所で、水面が切れないようにつなぐ
  edge=wt.b*3.-abs(lat);float eA=texture(wet,oA/land).b*3.-abs(texture(flow,oA/land).y*sA.r*3.),eB=texture(wet,oB/land).b*3.-abs(texture(flow,oB/land).y*sB.r*3.);
  if(abs(sA.r-sB.r)>.02||sA.g!=sB.g)edge=max(edge,max(eA,eB)-.05);
  level=mix(${BED.toFixed(2)}-.12,WL,smoothstep(0.,1.,wt.r))+fast*.04;depth=min(level-zz,(edge+.07+(ns(g*5.)-.5)*.16)*.9); // 水の幅は、当たり判定（sim.js の shown）に合わせる
 
  near=step(abs(fl.y),1.5)*(1.-step(.35,D.r))*land01*step(-.02,gw.y)*step(gw.y,land.y);isW=smoothstep(.0,.07,depth)*near;
  if(wtr&&wt.a>.02){ // 波より先に、薄い水の筋が川底を走って濡らす
    vec4 ah=texture(wet,(gw-fl.zw*(.42+.45*texture(tile,vec2(fl.x*.16,lat*.75)).b))/land);film=smoothstep(.05,.5,ah.r)*ah.a*smoothstep(wt.b*3.+.12,wt.b*3.-.06,abs(lat))*smoothstep(-.02,-.10,zz)*near*(1.-smoothstep(.25,.5,wt.r)); }
  if(wt.a>.02&&isW>0.){ // 押し寄せる水の先頭は、丸い舌の形で前へ出る
    vec4 e=texture(tile,vec2(fl.x*.30-T*.9,lat*.48)),e2=texture(tile,vec2(fl.x*.8-T*2.1,lat*1.15+.4));
    isW*=mix(1.,smoothstep(.20,.30,wt.r+(e.b-.5)*.55+(e2.b-.5)*.30),min(1.,wt.a*2.));}
  }
  // 水面：流れにそって動く波の傾き（tile の rg）と高さ（b）、泡の網目（a）を重ね、光の当たり方で見せる
  float mv=max(smoothstep(.05,.45,wt.g),wt.a),ff=0.,foam=0.,flit=1.,spec=0.,refl=0.,caus=0.,front=0.;vec2 bend=vec2(0);
  if(isW>0.){
    vec2 P=vec2(fl.x,lat),dir=fl.zw,sd=vec2(-dir.y,dir.x);ff=clamp((st.g-.55)/.45,0.,1.)*step(.3,fast);
    vec4 k0=texture(tile,vec2(P.x-T*.35,P.y*1.5)*.085+vec2(.13,.41));vec2 wp=(k0.rg-.5);
    vec4 a1=texture(tile,vec2((P.x-T*.62)*.095,P.y*.31)+wp*.13),a2=texture(tile,vec2((P.x-T*.95)*.21,P.y*.74+.37)+wp*.17);
    vec4 q1=texture(tile,gw*.13+vec2(T*.006,-T*.004)),q2=texture(tile,gw*.31-vec2(T*.010,T*.007));
    vec2 sl=(mix((q1.rg-.5)*.16+(q2.rg-.5)*.10,(a1.rg-.5)*.52+(a2.rg-.5)*.46,mv));sl=mix(sl,dir*sl.x*.55+sd*sl.y,mv);
    caus=mix(q2.a,mix(a1.a,a2.a,.5),.5*mv+.3);
    foam=smoothstep(.80,.98,a2.a*.62+a1.a*.30+k0.b*.22)*.42*mv+smoothstep(.34,.0,edge)*smoothstep(.40,.75,a2.a*.6+a1.b*.5)*.55*mv;
    float rk=smoothstep(.22,.03,depth);
    if(ff>.0){
      vec2 u=vec2((P.x-T*2.5)*.10,P.y*.62+.03*sin(P.x*1.2-T*1.9))+wp*.15;vec4 r1=texture(tile,u),r2=texture(tile,vec2((P.x-T*3.1)*.21,P.y*1.45+.21)+wp*.24+(r1.rg-.5)*.10),r3=texture(tile,vec2((P.x-T*3.6)*.46,P.y*3.1)+(r2.rg-.5)*.12);
      float hh=r1.b*.36+r2.b*.38+r3.b*.26,lc=r1.a*.20+r2.a*.42+r3.a*.38;vec2 rs=(r1.rg-.5)*1.1+(r2.rg-.5)*1.3+(r3.rg-.5)*.7;rs=dir*rs.x+sd*rs.y;
      sl=mix(sl,rs,ff);float fo=smoothstep(.36,.74,hh*.80+lc*.34+rk*.14+smoothstep(.30,.0,edge)*.12-(1.-ff)*.16);
      foam=mix(foam,fo,ff*mv);flit=clamp(.50+dot(rs,vec2(-.95,-.75))*1.25+(hh-.5)*1.5,0.,1.);
    }
    front=wt.a*smoothstep(.02,.25,wt.r)*(1.-.75*smoothstep(.75,1.,wt.r));
    if(wt.a>.02){vec4 e1=texture(tile,vec2((P.x-T*2.2)*.42,P.y*.62)+wp*.3),e2=texture(tile,vec2((P.x-T*2.9)*.95,P.y*1.4));float fr=smoothstep(.30,.62,e1.b*.6+e2.b*.3+front*.55);foam=max(foam,fr*smoothstep(.0,.35,front));flit=mix(flit,clamp(.60+dot((e1.rg-.5)*1.2+(e2.rg-.5)*1.1,vec2(-.9,-.6))+(e1.b-.5)*.8,0.,1.),smoothstep(.1,.5,front));}
    vec3 N=normalize(vec3(-sl*1.15,1.));spec=pow(max(dot(N,vec3(-.375,.205,.904)),0.),95.)*(.15+.55*mv)*(1.-.8*ff);
    refl=clamp(.10+.95*sl.y*.6+.30*(a1.b-.5)*mv,0.,.55);
    bend=isW*sl*vec2(.10,.08)*smoothstep(0.,.25,depth)/world.zw;
  }
  #define WATERON(C) {float d=max(depth,0.);vec3 bed=C.rgb*(1.+.75*smoothstep(.45,.95,caus)*smoothstep(.34,.05,d));\
    vec3 c=bed*exp(-d*vec3(4.8,1.55,1.25))+mul*mix(vec3(.040,.31,.31),vec3(.010,.145,.205),smoothstep(.10,1.2,edge))*(1.-exp(-d*4.4));\
    c=mix(c,sky,refl*smoothstep(.02,.25,d));\
    {float still=(1.-mv)*(1.-wt.a)*smoothstep(.85,1.,wt.r);c=mix(c,mix(mix(sky,vec3(.62,.74,.92)*mul,.6)*.55,mix(sky,vec3(.80,.88,1.)*mul,.6),smoothstep(.42,.60,fbm(gw*vec2(.55,1.1)+vec2(T*.015,2.)))),still*.42*smoothstep(.03,.18,d));}\
    c=mix(c,mix(c,vec3(.34,.62,.68)*mix(mul,vec3(1.),.2),.55),ff*mv);\
    c+=gliC*min(spec*1.5,1.1)*smoothstep(.02,.12,d);\
    float shore=smoothstep(.09,.02,d)*smoothstep(.0,.02,d)*smoothstep(.35,.62,caus+.12*sin(fl.x*4.-T*2.))*(.30+.35*mv);\
    vec3 fc=mix(vec3(.36,.60,.70),mix(vec3(.97,.99,1.),gliC,.30),smoothstep(.12,.88,flit+(caus-.5)*.18))*mix(vec3(1.),mul,.30+.35*step(gain.r,1.1))*mix(1.,.80,step(1.1,gain.r));\
    c=mix(c,fc,clamp(max(foam*.95,shore),0.,1.));\
    C.rgb=mix(C.rgb,c*C.a,isW);}
  // ---- 春
  vec2 uv=v+bend;if(isW<=0.&&zz>.12&&D.r<.35){float k=clamp(zz*.5,0.,1.);uv.x+=sin(T*1.3+s.x*1.7+s.y*.9)*(.003+.016*k*k)/world.z;}
  vec4 S=texture(spr,uv);if(ring.w>0.)S=mix(S,texture(dawnT,uv),ring.w);
  S.rgb*=1.-.35*smoothstep(.10,-.05,zz-level)*(1.-isW)*step(abs(fl.y),1.4)*land01*wt.r; // 濡れた岸は少し暗い
  if(wtr&&isW<1.){ vec4 up=texture(wet,(gw+jig-fl.zw*.30)/land); // 迫ってくる波の先が、川底に影を落とす
    S.rgb*=1.-.42*smoothstep(.1,.9,up.r)*up.a*near*(1.-isW)*(1.-smoothstep(.2,.6,wt.r))*smoothstep(wt.b*3.+.25,wt.b*3.-.05,abs(lat)); }
  if(wtr&&isW<1.&&st.b>.02){ float dm=st.b*smoothstep(-.12,-.34,zz)*smoothstep(hw+.22,hw+.02,abs(lat))*near*(1.-isW), pd=smoothstep(.62,.68,fbm(gw*2.1+3.)+dm*.12-.10)*smoothstep(.25,.7,dm)*smoothstep(-.34,-.46,zz); // 引いたばかりの川底は濡れて暗く、くぼみに水が残る
    S.rgb*=1.-.34*dm; vec3 pc=S.rgb*.55+mul*vec3(.02,.13,.15)+sky*.30*(.6+.4*ns(gw*6.+T*.3)); S.rgb=mix(S.rgb,pc*S.a,pd*.85); }
  { float ab=1.-.62*smoothstep(-.60,-.92,zz)*land01*step(.02,D.g)*step(0.,g.y);S.rgb*=ab; } // 谷の底は暗く
  if(film>.01)S.rgb=mix(S.rgb,S.rgb*.55+mul*vec3(.03,.13,.15)+sky*.20*smoothstep(.50,.75,texture(tile,vec2(fl.x*.12-T*.5,lat*.55)).b)*S.a,film*.85*(1.-isW));vec4 dryS=S;if(isW>0.&&m.x<1.)WATERON(S)
  float ch=texture(chill,g/land).r*land01*smoothstep(0.,.08,g.y)*(1.-isW)*smoothstep(.13,.05,zz)*step(-.10,zz);if(ch>.02)S.rgb=mix(S.rgb,vec3(.84,.92,.96)*mix(mul,vec3(1.),.3)*S.a,.46*smoothstep(0.,.30,ch-.12-.70*fbm(g*6.5))*(.55+.45*smoothstep(.35,.6,ns(g*31.)))); // 輪が通ったあとの、溶けかけの霜
  // ---- 冬
  vec4 W=texture(win,v+bend*fast);
  float riv=smoothstep(.02,-.06,zz-WL)*step(abs(fl.y),1.35)*(1.-step(.35,D.r))*land01*step(-.02,gw.y)*step(gw.y,land.y);
  if(m.x<=0.){}else if(fast>.5){if(isW>0.)WATERON(W)} // 急流は、輪の中でも凍らずに流れる
  else if(riv>0.){ // 水が来ていない所には氷がなく、雪をかぶった川底が見える
    vec3 dry=mix(vec3(dot(dryS.rgb,vec3(.33))),vec3(.80,.87,.95)*mul,.48+.42*smoothstep(.42,.62,fbm(g*4.)));
    W.rgb=mix(W.rgb,dry*W.a,riv*(1.-smoothstep(.2,.6,wt.r)));
    float ice=riv*smoothstep(.55,.9,wt.r)*smoothstep(.0,.10,edge); // 氷：真ん中ほど青く深い。ひび、白い気泡、輪と一緒に動く照り
    if(ice>.0){vec4 i1=texture(tile,gw*.115+.3),i2=texture(tile,gw*.27+(i1.rg-.5)*.10+.7);float deep=smoothstep(.05,.95,edge+(i1.b-.5)*.5);
      vec3 ic=mix(vec3(.74,.86,.94),mix(vec3(.36,.60,.76),vec3(.19,.43,.62),smoothstep(.40,.72,i1.b)),deep*.86);
      float ck=texture(crackT,gw/5.).r+.35*texture(crackT,gw/5.+vec2(.012,.018)).r;ic=mix(ic,vec3(.93,.98,1.),clamp(ck*1.5,0.,1.)*.85);
      float gl=dot(gw-ring.xy,vec2(.80,.60))+(i1.b-.5)*.35;ic+=vec3(.95,.98,1.)*(.20*smoothstep(.22,.0,abs(gl+.35))+.12*smoothstep(.07,.0,abs(gl-.05)))*(.45+.55*deep);
      float sh=clamp(dot(W.rgb,vec3(.33))/.76,.45,1.);W.rgb=mix(W.rgb,min(ic*sh,1.)*mix(mul,vec3(1.),.25)*W.a,ice*.88);}
  }
  float rvd=wtr?max(riv,smoothstep(1.02,.90,abs(fl.y))*smoothstep(.02,-.05,zz)*land01):0.;
  if(m.x>0.&&rvd>0.){ // 凍る川と急流の境は、氷の堰になる（盛り上がった氷の壁）
    float nz=fbm(gw*4.),q=fast+(nz-.5)*.22,dam=smoothstep(.04,.12,q)*smoothstep(1.,.97,fast+(nz-.5)*.04)*smoothstep(.05,.3,max(st.b,wt.r))*rvd;
    float cr=fbm(vec2(fl.y*7.,fl.x*2.2)),lt=smoothstep(.85,.15,q); // 上は雪、急流の側は青い氷柱
    vec3 ic=mix(mix(vec3(.30,.55,.78),vec3(.72,.88,.97),smoothstep(.35,.62,cr)),vec3(.90,.95,1.)*(.86+.28*nz),lt);W.rgb=mix(W.rgb,ic*mix(mul,vec3(1.),.35)*W.a,dam);
  }
  W.rgb=min(W.rgb*mix(vec3(1.10,1.13,1.17),vec3(.86,1.02,1.12),riv*smoothstep(.2,.6,wt.r)),W.a);if(m.x>0.)W.rgb+=smoothstep(.82,.97,ns(g*26.+sin(T*.7)*.4)*ns(g*17.-T*.12))*.45*W.a*(1.-isW*fast);
  m.y*=1.-.8*isW*fast;
  vec4 c=mix(S,W,m.x);
  c.rgb=min(c.rgb*mix(gain,vec3(gain.r>1.02&&gain.r<1.15?1.12:.98),m.x),c.a*1.05);c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),.10*step(1.1,gain.r));
  // ---- 輪の縁
  float ongr=land01*step(0.,g.y)*(1.-.6*step(.35,D.r));
  c.rgb=mix(c.rgb,vec3(.92,.98,1.)*mix(mul,vec3(1.),.45)*c.a,m.y*.92*ongr);
  float ang=atan(g.y-ring.y,g.x-ring.x),bd=m.z/.062,on=(1.-ring.w)*mix(.0,1.,ongr>.01?1.:0.);
  float rim=exp(-abs(m.z)*11.)*.30+exp(-max(-m.z,0.)*5.)*step(m.z,0.)*.07;
  c.rgb+=(1.-ring.w)*rimC*rim*c.a*mix(.12,1.,land01)*.6;
  c.rgb*=1.-.26*(1.-ring.w)*smoothstep(.40,.0,m.z)*step(0.,m.z)*(1.-m.y)*land01;
  if(abs(bd)<1.){ float prof=sqrt(max(0.,1.-bd*bd)), lit=clamp(-cos(ang+.75)*bd*.55+prof*.75,0.,1.), body=smoothstep(1.,.80,abs(bd));
    vec3 h=mix(vec3(.30,.50,.70),vec3(.86,.96,1.),lit)*mix(rimC,vec3(1.),.55); h+=pow(clamp(1.-abs(bd+.30),0.,1.),5.)*(.35+.65*pow(.5+.5*cos(ang*2.+1.4),3.)); h=mix(h,vec3(.97,1.,1.),.75*smoothstep(.52,.70,fbm(vec2(ang*9.,bd*1.2)+7.)));
    c.rgb=mix(c.rgb,h*mix(mul,vec3(1.),.6),body*(1.-ring.w)*step(.5,c.a+land01)); c.a=max(c.a,body*(1.-ring.w)*land01); }
  vec2 ed=min(v,1.-v)*world.zw;float box=step(-.36,s.x)*step(s.x,land.x+.36)*step(-.45,s.y)*step(s.y,land.y*.8+.92);
  if(box<.5){float f=smoothstep(0.,.62,min(ed.x,ed.y));c.a=mix(min(c.a,max(c.r,max(c.g,c.b))*1.25),c.a,f);} // 影だけを、絵の端に向けて薄くする
  o=c;
}`;
const FS_SPR = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D a,b,data;uniform vec4 world,box,sheet;uniform vec3 at;uniform float shadow,alpha,sink,scale,mixw;uniform vec2 org,cut;uniform float cutx;uniform vec3 mul,tint;
${NOISE}${RING}
void main(){
  vec2 s=(box.xy+v*box.zw-org)/scale, uv=(s-world.xy)/world.zw;
  vec3 m=season(shadow>.5||mixw<-1.5?vec2(s.x,s.y/.8):vec2(s.x,at.y)); float w=mixw<0.?m.x:mixw;
  vec3 D=texture(data,uv).rgb; float wy=D.g*13.-.5,wz=D.b*4.-1.;
  float hide=smoothstep(.12,.25,wy-at.y)*smoothstep(.14,.24,wz-max(at.z,0.));
  if(shadow>.5){float d=length((v-.5)*2.);o=vec4(0,0,0,smoothstep(1.,.1,d)*.45*alpha*(1.-hide));return;}
  vec2 tq=vec2((clamp(v.x,.004,.996)+sheet.x)/sheet.y,v.y);
  vec4 c=mix(texture(a,tq),texture(b,tq),w);
  c*=smoothstep(sink,sink-.05,v.y)*step(cut.x,v.y)*step(v.y,cut.y)*step(cutx,v.x);
  c.rgb*=mix(vec3(1.),tint,smoothstep(.35,.62,(c.r-c.b)/max(c.r,.01))*step(c.g,c.r)*smoothstep(.12,.25,c.r));
  float lum=dot(c.rgb,vec3(.33));c.rgb*=mix(mix(mul,vec3(1.),.35*w),vec3(1.),smoothstep(.80,.97,lum)*step(.02,c.r-c.b)); // 灯りの色は暗くしない
  o=c*(1.-hide)*alpha;
}`;
const FS_PT = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec4 col;uniform vec2 kind;
void main(){float d=length((v-.5)*2.);if(kind.y>0.){float e=abs(d-(1.-kind.y));float dash=kind.x>1.?smoothstep(.25,.35,abs(fract((atan(v.y-.5,v.x-.5)/6.28318+kind.x*.01)*14.)-.5)*2.):1.;o=col*smoothstep(kind.y,kind.y*.35,e)*dash;}else o=col*smoothstep(1.,kind.x,d);}`;

const image = (src) => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error('読めない画像: ' + src)); i.src = src; });

// 霜の結晶：横が角度、縦が輪からの距離。木の枝のように伸びる結晶を描いておく
function frostStrip() {
  const W = 2048, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.lineCap = 'round';
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const needle = (x, y, a, L, w, lv) => {
    const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L;
    for (const o of [-W, 0, W]) { const gr = g.createLinearGradient(x + o, y, x2 + o, y2); gr.addColorStop(0, `rgba(255,255,255,${lv ? .85 : 1})`); gr.addColorStop(1, 'rgba(255,255,255,.12)'); g.strokeStyle = gr; g.lineWidth = w; g.beginPath(); g.moveTo(x + o, y); g.lineTo(x2 + o, y2); g.stroke(); }
    if (lv > 1) return;
    const n = Math.floor(L / (lv ? 9 : 11));
    for (let i = 1; i < n; i++) { const t = i / n, l = L * (lv ? .26 : .36) * (1 - t) * (.7 + R() * .6); for (const q of [-1, 1]) needle(x + Math.cos(a) * L * t, y + Math.sin(a) * L * t, a + q * 1.02, l, w * .62, lv + 1); }
  };
  for (let i = 0; i < 120; i++) { const big = R() < .33; needle(R() * W, -6, Math.PI / 2 + (R() - .5) * 1.1, big ? 120 + R() * 120 : 34 + R() * 60, big ? 3.6 : 2.4, 0); }
  const gr = g.createLinearGradient(0, 0, 0, 40); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 40);
  return c;
}

// 氷のひび（縦横につながる）。割れ目の中心から、細く枝分かれしながら伸びる
function cracks() {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = g.lineJoin = 'round'; let s = 41; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const go = (x, y, a, L, w) => { const p = [[x, y]]; let n = Math.ceil(L / 22); for (let i = 0; i < n; i++) { a += (R() - .5) * .75; x += Math.cos(a) * 22; y += Math.sin(a) * 22; p.push([x, y]); if (w > .8 && R() < .30) go(x, y, a + (R() < .5 ? -1 : 1) * (.5 + R() * .6), L * (1 - i / n) * .55, w * .6); }
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) for (let i = 1; i < p.length; i++) { const k = 1 - i / p.length; g.strokeStyle = `rgba(255,255,255,${.25 + .7 * k})`; g.lineWidth = .7 + w * k; g.beginPath(); g.moveTo(p[i - 1][0] + ox, p[i - 1][1] + oy); g.lineTo(p[i][0] + ox, p[i][1] + oy); g.stroke(); } };
  for (let i = 0; i < 9; i++) { const x = (i % 3 + .2 + R() * .6) * N / 3, y = (Math.floor(i / 3) + .2 + R() * .6) * N / 3, n = 3 + Math.floor(R() * 3), a = R() * 6; for (let k = 0; k < n; k++) go(x, y, a + k * 6.283 / n + (R() - .5) * .5, 90 + R() * 200, 2.6); }
  return c;
}
// 水面の材料（縦横につながる 256×256）。rg：波の傾き、b：波の高さ、a：泡の網目
function waterTile() {
  const N = 256, h = new Float32Array(N * N), lace = new Float32Array(N * N), px = new Uint8Array(N * N * 4); let s = 99; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [per, amp] of [[4, 1], [8, .55], [16, .30], [32, .13]]) { const g = Array.from({ length: per * per }, () => { const a = R() * 6.2832; return [Math.cos(a), Math.sin(a)]; }), q = N / per; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / q, v = y / q, i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, e = (a, b) => { const k = g[((j + b) % per) * per + (i + a) % per]; return k[0] * (fx - a) + k[1] * (fy - b); }, sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10), sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10), m = (a, b, t) => a + (b - a) * t; h[y * N + x] += amp * m(m(e(0, 0), e(1, 0), sx), m(e(0, 1), e(1, 1), sx), sy); } }
  for (const [per, amp] of [[7, .6], [15, .4]]) { const p = Array.from({ length: per * per }, () => [R(), R()]), q = N / per; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / q + h[y * N + x] * .5, v = y / q + h[((y + 90) % N) * N + x] * .5, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9; for (let k = -1; k < 2; k++) for (let l = -1; l < 2; l++) { const c = p[((j + k + per) % per) * per + (i + l + per) % per], d = Math.hypot(i + l + c[0] - u, j + k + c[1] - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; } lace[y * N + x] += amp * (1 - Math.min(1, (b - a) * 2.1)); } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = y * N + x, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x], c = (v) => Math.max(0, Math.min(255, v * 255)); px[o * 4] = c(.5 + dx * 5); px[o * 4 + 1] = c(.5 + dy * 5); px[o * 4 + 2] = c(.5 + h[o] * .62); px[o * 4 + 3] = c(lace[o]); }
  return px;
}
const image0 = (src) => image(src).catch(() => null);

// 地面の各点が、どの川のどの区切りにあたるか。下流への距離・岸からの位置・流れの向き
function flowMap(w) {
  const n = 14, W = w.lv.w * n, H = w.lv.h * n, a = new Float32Array(W * H * 4), id = new Int32Array(W * H), id2 = new Int32Array(W * H), mixT = new Float32Array(W * H), base = [];
  w.rv.forEach((r, i) => { const f = w.lv.river[i].from; base[i] = f == null ? 0 : base[f] + w.rv[f].L; });
  const river = new Map(); w.rv.forEach((r, i) => r.ids.forEach((k) => river.set(k, i)));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i + .5) / n, y = (j + .5) / n; let bd = 1e9, bk = 0;
    w.cells.forEach((c, k) => { const d = Math.hypot(c.x - x, c.y - y) / c.r.width; if (d < bd) { bd = d; bk = k; } });
    const c = w.cells[bk], ca = Math.cos(c.a), sa = Math.sin(c.a), dx = x - c.x, dy = y - c.y, o = (j * W + i) * 4; { const u = dx * ca + dy * sa, cl = w.rv[river.get(bk)].L / w.rv[river.get(bk)].n, nb = u > 0 ? (c.down.find((q) => w.cells[q].r === c.r) ?? c.down[0]) : c.up; id2[j * W + i] = nb == null || nb < 0 ? bk : nb; mixT[j * W + i] = Math.min(.5, Math.abs(u) / cl); } id[j * W + i] = bk;
    a[o] = base[river.get(bk)] + c.s + dx * ca + dy * sa; a[o + 1] = (dy * ca - dx * sa) / (c.r.width / 2); a[o + 2] = ca; a[o + 3] = sa;
  }
  const st = new Uint8Array(W * H * 4); id.forEach((k, i) => { st[i * 4] = w.cells[k].r.width / 2 * 85; const ck = w.cells[k], ri = river.get(k); st[i * 4 + 1] = ck.r.fast ? 255 * (.55 + .45 * Math.max(0, Math.min(1, (a[i * 4] - base[ri] + .15) / .9))) : 0; const x = (i % W + .5) / n, y = (Math.floor(i / W) + .5) / n; st[i * 4 + 3] = w.cells.some((c) => c.r !== w.cells[k].r && Math.hypot(c.x - x, c.y - y) < 1) ? 0 : 255; });
  return { a, id, id2, mixT, W, H, st, px: new Uint8Array(W * H * 4) };
}
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return [Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t), t]; };
const along = (pl, s) => { for (let i = 1; i < pl.length; i++) { const dx = pl[i][0] - pl[i - 1][0], dy = pl[i][1] - pl[i - 1][1], L = Math.hypot(dx, dy); if (s <= L || i === pl.length - 1) { const t = Math.max(0, Math.min(1, s / L)); return [pl[i - 1][0] + dx * t, pl[i - 1][1] + dy * t, Math.atan2(dy, dx)]; } s -= L; } };

export async function createScene(canvas, levels) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false }); if (!gl) throw new Error('WebGL2 が使えない');
  const program = (fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name, type } = gl.getActiveUniform(p, i); u[name.replace('[0]', '')] = { at: gl.getUniformLocation(p, name), n: { [gl.FLOAT_VEC2]: 2, [gl.FLOAT_VEC3]: 3, [gl.FLOAT_VEC4]: 4 }[type] || 1 }; } return { p, u }; };
  const P = { bg: program(FS_BG), sc: program(FS_SCENE), sp: program(FS_SPR), pt: program(FS_PT) };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const par = (mip, wrap = gl.CLAMP_TO_EDGE) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
  const tex = (src, { pre = true, mip = true, wrap } = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D); par(mip, wrap); return t; };
  const upload = (t, W, H, px, float) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, float ? gl.RGBA16F : gl.RGBA, W, H, 0, gl.RGBA, float ? gl.FLOAT : gl.UNSIGNED_BYTE, px); par(false); };
  const noiseT = (() => { const px = new Uint8Array(256 * 256 * 4); let r = 12345; for (let i = 0; i < px.length; i++) { r = (r * 1103515245 + 12345) % 2147483648; px[i] = r >> 16; } const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); par(false, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); return t; })(), tileT = (() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, waterTile()); gl.generateMipmap(gl.TEXTURE_2D); par(true, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); return t; })(), kinds = Object.keys(SPR), sp = {}, all = await Promise.all(kinds.flatMap((k) => [image0(ART + 'sprites/' + k + '_spring.webp'), image0(ART + 'sprites/' + k + '_winter.webp')]));
  kinds.forEach((k, i) => { if (all[i * 2]) sp[k] = [tex(all[i * 2], { mip: true }), tex(all[i * 2 + 1] || all[i * 2])]; });
  const bgs = {}, frost = tex(frostStrip(), { wrap: gl.REPEAT }), crack = (() => { const t = tex(cracks(), { wrap: gl.REPEAT }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); return t; })(), wetT = gl.createTexture(), chT = gl.createTexture(), CW = 72, CH = 60, chill = new Float32Array(CW * CH), chPx = new Uint8Array(CW * CH * 4);
  async function table(m) { const k = m + (innerWidth / innerHeight < .8 ? '_tall' : ''); if (!bgs[k]) { const im = await image0(ART + 'table_' + k + '.webp') || await image0(ART + 'table_' + m + '.webp'); bgs[k] = im && { t: tex(im), s: [im.width, im.height] }; } return bgs[k]; }
  let bg = null, morn = null, mood = MOODS[0], lt = null, lv = levels[0], flow = null, world, land, plain = null, glow = [], look = {}, rise = [], dawn = 0;
  const view = { scale: 60, ox: 0, oy: 0, w: 1, h: 1, dpr: 1 };
  async function load(i, w) {
    const b = ART + 'levels/' + String(i + 1).padStart(2, '0'), im = await Promise.all(['_spring', '_winter', '_data_spring'].map((s) => image0(b + s + '.webp'))), dawnI = i === levels.length - 1 ? await image0(b + '_dawn.webp') : null; dawn = 0; morn = dawnI ? await table('morning') : null;
    if (im.some((q) => !q)) { // まだ絵のない庭は、色だけで描く
      if (!plain) { const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none'; canvas.after(c); plain = await (await import('../src/scene-plain.js')).createScene(c); plain.cv = c; plain.resize(); }
      plain.cv.style.display = ''; plain.on = true; return;
    }
    mood = MOODS[Math.min(2, Math.floor(i / 3))]; bg = await table(mood.name); for (const m of MOODS) document.documentElement.classList.toggle('mood-' + m.name, m === mood);
    if (plain) { plain.on = false; plain.cv.style.display = 'none'; }
    if (lt) for (const k in lt) if (lt[k]) gl.deleteTexture(lt[k]);
    lv = w.lv; world = [-PAD.side, -PAD.top, lv.w + PAD.side * 2, lv.h * YS + PAD.top + PAD.bottom]; land = [lv.w, lv.h];
    lt = { dawn: dawnI && tex(dawnI), spr: tex(im[0]), win: tex(im[1]), data: tex(im[2], { pre: false, mip: false }), flow: gl.createTexture(), stat: gl.createTexture() }; flow = flowMap(w); upload(lt.flow, flow.W, flow.H, flow.a, true); upload(lt.stat, flow.W, flow.H, flow.st); chill.fill(0); look = {}; rise = [];
    glow = (lv.gates || []).flatMap((q, gi) => { const h = lv.wheels[q.wheel], a = along(lv.river[h.river].pts, h.s), L = Math.hypot(q.at[0] - a[0], q.at[1] - a[1]), k = Math.floor(L / .42), o = []; for (let j = 2; j < k; j++) { const p = [a[0] + (q.at[0] - a[0]) * j / k, a[1] + (q.at[1] - a[1]) * j / k]; if ([...lv.river, ...(lv.gaps || [])].every((r) => r.pts.slice(1).every((e, m) => segD(p, r.pts[m], e)[0] > r.width / 2 + .06))) o.push({ p, g: gi, u: j / k }); } return o; });
  }
  let tall = null;
  function resize() {
    const nt = innerWidth / innerHeight < .8; if (tall !== null && nt !== tall && bg) table(mood.name).then((b) => { if (b) bg = b; }); tall = nt; // 画面の向きが変わったら、机の絵も替える
    if (plain) plain.resize(); view.dpr = Math.min(devicePixelRatio || 1, 2) * (api.quality || 1); view.w = innerWidth; view.h = innerHeight; canvas.width = Math.round(view.w * view.dpr); canvas.height = Math.round(view.h * view.dpr);
    // 横長の画面では庭を大きく置き、案内は左右の空いた机に。縦長では上下に
    const wide = view.w / view.h > 1.4, W = 13.1, H = 10.3, top = wide ? 4 : 66, bot = wide ? 2 : Math.min(190, view.h * .24), side = wide ? Math.min(150, view.w * .17) : 4, css = document.documentElement;
    view.scale = Math.min((view.w - side * 2) / W, (view.h - top - bot) / H); view.ox = view.w / 2 - 6 * view.scale; view.oy = top + (view.h - top - bot - H * view.scale) / (wide ? 2 : 2.6) + 1.25 * view.scale;
    css.classList.toggle('wide', wide); css.style.setProperty('--u', view.scale + 'px'); css.style.setProperty('--front', view.oy + 8.52 * view.scale + 'px');
  }
  const toScreen = (x, y, z = 0) => plain && plain.on ? plain.toScreen(x, y) : [view.ox + x * view.scale, view.oy + (y * YS - z * ZS) * view.scale];
  const toGround = (px, py) => plain && plain.on ? plain.toGround(px, py) : [(px - view.ox) / view.scale, (py - view.oy) / view.scale / YS];
  const use = (k, o) => { const { p, u } = P[k]; gl.useProgram(p); let n = 0; for (const q in u) { const v = o[q]; if (v === undefined) continue; if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u[q].at, n++); } else if (typeof v === 'number') gl.uniform1f(u[q].at, v); else gl['uniform' + u[q].n + 'fv'](u[q].at, v); } };
  const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const flakes = Array.from({ length: 80 }, (_, i) => ({ a: i * 2.399, r: Math.sqrt((i + .5) / 80), s: .4 + (i * 7 % 10) / 14, p: i * .37 % 1 }));
  const petals = Array.from({ length: 24 }, (_, i) => ({ x: (i * 5.37) % 14, y: (i * 3.71) % 11, p: i * .61 % 1, s: .5 + (i % 5) / 6 }));
  let grow = 0, last = null;
  function render(w, t, ghost) {
    if (plain && plain.on) return plain.render(w, t, ghost); if (!lt) return;
    const S = view.scale, R = w.ring, dt = last === null ? .016 : Math.min(.05, Math.max(0, t - last)); last = t;
    const mv = Math.hypot(R.tx - R.x, R.ty - R.y); grow += ((mv > .08 ? .5 : 1) - grow) * Math.min(1, dt * (mv > .08 ? 8 : 1.8));
    // 水の量・流れを地面の絵に写す
    const { id, id2, mixT, px, W, H } = flow, C = w.cells; C.forEach((c, i) => { const u = (rise[i] ||= { w: c.wet, k: 0 }), d = c.wet - u.w; u.k += ((d > .002 ? 1 : 0) - u.k) * Math.min(1, dt * (d > .002 ? 30 : 4)); u.w = c.wet; u.d = Math.max(c.wet, (u.d ?? c.wet) - dt / 6); }); { const st = flow.st; for (let i = 0; i < id.length; i++) st[i * 4 + 2] = Math.min(1, rise[id[i]].d * 1.25) * 255; upload(lt.stat, flow.W, flow.H, st); } for (let i = 0; i < id.length; i++) { const c = C[id[i]], e = C[id2[i]], f = mixT[i], o = i * 4; px[o] = (c.wet + (e.wet - c.wet) * f) * 255; px[o + 1] = Math.min(1, c.q + (e.q - c.q) * f) * 255; px[o + 2] = (c.r === e.r ? shown(c) + (shown(e) - shown(c)) * f : shown(c)) * 85; px[o + 3] = (rise[id[i]].k + (rise[id2[i]].k - rise[id[i]].k) * f) * 255; } upload(wetT, W, H, px);
    for (let j = 0, i = 0; j < CH; j++) for (let k = 0; k < CW; k++, i++) { const d = dawn > .02 ? 9 : Math.hypot((k + .5) / CW * 12 - R.x, (j + .5) / CH * 10 - R.y) - R.r; chill[i] = Math.max(d < 0 ? Math.min(1, .35 - d * 1.1) : 0, chill[i] - dt * .75); chPx[i * 4] = chill[i] * 255; chPx[i * 4 + 3] = 255; } upload(chT, CW, CH, chPx);
    // 最後の庭に着くと、夜が明ける
    if (lt.dawn && w.done) dawn = Math.min(1, dawn + dt / 5); const dk = dawn * dawn * (3 - 2 * dawn), M0 = MOODS[0], _ = document.documentElement.classList.toggle('dawn', dk > .3), mm = (k) => mood[k].map((v, j) => v + (M0[k][j] - v) * dk);
    const res = [view.w, view.h], cm = { res, noiseT, ring: [R.x, R.y, R.r, dk], frostT: frost, grow, T: t % 1000, data: lt.data, world, land, scale: S, org: [view.ox, view.oy], mul: mm('mul'), gain: mm('gain'), sky: mm('sky'), gliC: mm('gli'), rimC: mm('rim') }, night = mood.name === 'night';
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(.62, .60, .55, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (bg) { use('bg', { box: [0, 0, ...res], res, bg: bg.t, bgs: bg.s, al: 1 }); quad(); if (dk > 0 && morn) { use('bg', { box: [0, 0, ...res], res, bg: morn.t, bgs: morn.s, al: dk }); quad(); } }
    const br = lv.bridges || [], pm = mm('mul').map((v) => Math.min(1.1, v)); use('sc', { ...cm, box: [view.ox + world[0] * S, view.oy + world[1] * S, world[2] * S, world[3] * S], spr: lt.spr, win: lt.win, dawnT: lt.dawn || lt.spr, flow: lt.flow, wet: wetT, stat: lt.stat, chill: chT, tile: tileT, crackT: crack, wither: [w.wither[0] || 0, br.length > 1 ? w.wither[1] : -1], bridge: [0, 1].flatMap((i) => br[i] ? [...br[i].a, ...br[i].b] : [0, 0, 0, 0]).concat(Array(8).fill(0)) }); quad();
    const dot = (x, y, z, r, col, kind = [.0, 0], sq = 1) => { const [a, b] = toScreen(x, y, z), q = r * S; use('pt', { res, box: [a - q, b - q * sq, q * 2, q * 2 * sq], col, kind }); quad(); };
    const put = (kind, x, y, z, f, { alpha = 1, sink = 2, sx = 1, sy = 1, mixw = -1, tint, cut = [0, 1], cutx = 0 } = {}) => { const k = SPR[kind]; if (!sp[kind]) return; const v0 = .5 + k.cz * ZS / k.h, [cx, gy] = toScreen(x, y, z), ww = k.w * S, h = k.h * S; use('sp', { ...cm, box: [cx - ww * sx / 2, gy - h * sy * v0, ww * sx, h * sy], cut, cutx, a: sp[kind][0], b: sp[kind][1], sheet: [((Math.round(f) % k.n) + k.n) % k.n, k.n, k.w, k.h], at: [x, y, z], alpha, sink, shadow: 0, mixw, tint: tint || [1, 1, 1] }); quad(); };
    const shade = (x, y, rx, ry, al) => { const [a, b] = toScreen(x, y, 0); use('sp', { ...cm, box: [a - rx * S, b - ry * S, rx * 2 * S, ry * 2 * S], at: [x, y, 0], alpha: al, shadow: 1, mixw: -1, sheet: [0, 1, 1, 1], sink: 2, a: frost, b: frost }); quad(); };
    // 流れこむ水の先頭に、しぶき
    C.forEach((c, i) => { const k = rise[i].k; if (k < .35 || c.frozen || c.y > 9.6) return; for (let j = 0; j < 6; j++) { const u = (t * 2.6 + i * .37 + j / 3) % 1, a = (i * 2.4 + j * 2.1 + Math.floor(t * 2.6 + i * .37 + j / 3) * 1.7), r = c.r.width * .36 * Math.sin(a * 5); dot(c.x - Math.sin(c.a) * r + Math.cos(c.a) * u * .55, c.y + Math.cos(c.a) * r + Math.sin(c.a) * u * .55, WATER + .05 + (1.3 + (j % 3) * .7) * u * (1 - u), .055 * (1 - u) + .012, [k * (1 - u), k * (1 - u), k * (1 - u), k * (1 - u)], [.3, 0]); } });
    // 水車から門まで灯る石
    for (const q of glow) { const h = w.wheels[lv.gates[q.g].wheel].spin, on = h * (.65 + .35 * Math.sin(t * 6 - q.u * 14)); if (on > .02) { dot(q.p[0], q.p[1], .06, .22, [on * .55, on * .36, on * .10, 0]); dot(q.p[0], q.p[1], .07, .075, [on, on * .85, on * .45, on], [.3, 0], .8); } }
    // 乗りもの・仕掛け・旅人を、奥から順に
    const list = [];
    w.wheels.forEach((h) => { const c = along(lv.river[h.river].pts, h.s); list.push({ y: c[1], f: () => put('wheel', c[0], c[1], 0, h.a / (Math.PI / 4) * 12) });
      const roof = Math.abs(c[0] - lv.goal[0]) < 1.3 && lv.goal[1] > c[1] && lv.goal[1] - c[1] < 3; // 家の屋根に重なる水車は、しぶきを描かない
      if (mood.name !== 'morning' && h.spin > .05) list.push({ y: c[1] + .2, f: () => { const g = h.spin * (night ? 1 - dk : .55) * (.9 + .1 * Math.sin(t * 8)); dot(c[0] + .1, c[1], .62, 1.05, [.40 * g, .25 * g, .08 * g, 0]); } });
      if (h.spin > .2 && !roof) list.push({ y: c[1] + .3, f: () => { for (let k = 0; k < 26; k++) { const u = (t * (1.5 + (k % 4) * .2) + k * .173) % 1, e = k % 2 ? 1 : -1, x = c[0] - .12 + e * (.05 + .30 * (k % 5) / 4) + Math.cos(c[2]) * u * .45, y = c[1] + .46 + e * .10 + Math.sin(c[2]) * u * .45, a = h.spin * (1 - u) * .92; dot(x, y, WATER + 1.9 * u * (1 - u), .030 + .030 * (k % 3) * (1 - u), [a * (.75 + .25 * pm[0]), a * (.8 + .2 * pm[1]), a * (.85 + .15 * pm[2]), a], [.35, 0]); } } }); });
    // いばら：輪で枯れると根元だけになる。k が .6 を切ると道をふさぐので、その手前では芽が伸びながら震えて、残り時間を知らせる
    (lv.bushes || []).forEach((q, i) => {
      const k = w.bush[i], fr = k > .6 ? (1 - k) / .4 * 3.4 : 4 + Math.min(1, (.6 - k) / .22) * 3, held = Math.hypot(q[0] - R.x, q[1] - R.y) < R.r, warn = held ? 0 : Math.max(0, Math.min(1, (.88 - k) / .2)) * (k > .55 ? 1 : 0), j = warn * .035 * Math.sin(t * 46), pop = k < .6 ? 1 + .16 * Math.max(0, 1 - Math.abs(k - .5) / .1) : 1;
      const over = lv.river.some((r) => r.pts.slice(1).some((e, m) => segD(q, r.pts[m], e)[0] < r.width * .3));
      if (over) { const sh = w.rafts.some((f) => f.stuck) ? .03 * Math.sin(t * 13) : 0; list.push({ y: k > .6 ? -.5 : q[1] + .35, f: () => put('snag', q[0] + j + sh, q[1], WATER + .12, fr, { mixw: -2 }) }); return; }
      list.push({ y: k > .5 ? q[1] - .7 : q[1] + .1, f: () => { shade(q[0] + .15, q[1], .62, .60, .85 * Math.min(1, fr / 5)); put('bush', q[0] + j, q[1], 0, fr, { sx: pop, sy: pop }); } });
    });
    w.gates.forEach((q) => { const fr = Math.min(7, Math.max(0, q.open) * 7.4); list.push({ y: q.at[1] - .4, f: () => { shade(q.at[0] + .2, q.at[1] + .05, .66, .55, .7); put('gate', q.at[0], q.at[1], 0, fr); } }); list.push({ y: q.at[1] + .3, f: () => { put('gate', q.at[0], q.at[1], 0, fr, { cutx: .635 }); const g = Math.max(0, q.open - .25) * (.92 + .08 * Math.sin(t * 7)); if (g > .02) for (const u of [-1, 1]) { dot(q.at[0] + .41 * u, q.at[1] + .466 * u, .90, .55, [.46 * g, .29 * g, .09 * g, 0]); dot(q.at[0] + .41 * u, q.at[1] + .466 * u, .90, .07, [g, .82 * g, .42 * g, g], [.3, 0]); } } }); });
    lv.path.forEach((leg, i) => { if (leg.raft == null) return; const r = lv.river[w.rafts[leg.raft].river].pts, o = along(r, leg.off), n = lv.path[i + 1].pts[0], on = w.walkers.some((k) => k.on);
      const hw = lv.river[w.rafts[leg.raft].river].width * .40, f = w.rafts[leg.raft], inside = f.s > leg.off - 1 && f.s < leg.off + 1.5 && w.walkers.some((k) => k.state === 'ride'); // 降りられる範囲（sim.js と同じ）を、紅白の浮きで囲む。入ると光る
      list.push({ y: -1, f: () => { const pt = []; for (let k = 0; k <= 11; k++) for (const e of [-1, 1]) { const q = along(r, leg.off - 1.25 + k * .25); pt.push([q[0] - Math.sin(q[2]) * hw * e, q[1] + Math.cos(q[2]) * hw * e, k]); } for (const d of [-1.36, 1.86]) for (const e of [-.62, -.2, .2, .62]) { const q = along(r, leg.off + d); pt.push([q[0] - Math.sin(q[2]) * hw * e, q[1] + Math.cos(q[2]) * hw * e, d < 0 ? 0 : 11]); }
        for (const [i, q] of pt.entries()) { const u = inside ? 1 : .5 + .5 * Math.sin(t * 2.6 - q[2] * .5), z = WATER + .03 + .02 * Math.sin(t * 2.2 + i * 1.7); dot(q[0] + .05, q[1] + .06, WATER, .12, [0, .03, .05, .5], [0, 0], .7); if (u > .02) dot(q[0], q[1], z, inside ? .30 : .20, inside ? [.60 * u, .42 * u, .10 * u, 0] : [.30 * u, .10 * u, .05 * u, 0]); dot(q[0], q[1], z, .082, [.72 * pm[0], .13 * pm[1], .08 * pm[2], 1], [.75, 0], .9); dot(q[0], q[1], z + .075, .055, [.98 * pm[0], .93 * pm[1], .82 * pm[2], 1], [.7, 0], .75); dot(q[0] - .02, q[1] - .02, z + .10, .02, [1, 1, 1, 1], [.2, 0]); }
        } }); list.push({ y: n[1] - .55, f: () => put('flag', n[0] + .1, n[1] - .55, .05, t * (on ? 9 : 6)) }); });
    w.rafts.forEach((f) => { const q = along(lv.river[f.river].pts, f.s), e = lv.river[f.river], L = w.rv[f.river].L, al = Math.min(1, (L - .3 - f.s) * 1.6, 1); list.push({ y: q[1] - .3, f: () => put('raft', q[0] + (f.stuck ? .025 * Math.sin(t * 13) : 0), q[1], WATER + (f.still ? 0 : .015 * Math.sin(t * 2.4)), -q[2] / Math.PI * 8, { alpha: Math.max(0, al) }) }); });
    (lv.snow || []).forEach((q, i) => { if (w.snow[i]) return; const on = Math.hypot(q[0] - R.x, q[1] - R.y) < R.r; look[i] = (look[i] || 0) + ((on ? 1 : 0) - (look[i] || 0)) * Math.min(1, dt * 7); const k = look[i]; list.push({ y: q[1], f: () => { const seen = w.walkers.some((o) => o.state === 'look' && Math.hypot(o.p[0] - q[0], o.p[1] - q[1]) < 1.2), g = .30 + .12 * Math.sin(t * 2.6) + .7 * k + (seen ? .55 + .25 * Math.sin(t * 9) : 0); if (lv.river.some((e) => e.fast && e.pts.slice(1).some((p, m) => segD(q, e.pts[m], p)[0] < e.width / 2))) { dot(q[0], q[1], .02, .50, [0, .05, .13, .62], [0, 0], .8); const u = (t * .5) % 1; dot(q[0], q[1], -.05, .28 + .40 * u, [.55 * (1 - u), .85 * (1 - u), 1 - u, .5 * (1 - u)], [0, .10], YS); } // 白波に紛れないように、まわりを沈めて波紋を出す
        dot(q[0], q[1], .2, .62, [.13 * g, .32 * g, .62 * g, 0]); shade(q[0] + .05, q[1] + .02, .26, .17, .8); put('flower', q[0], q[1], .02, on ? 1 : 0, { sx: 1.55 + .05 * k * Math.sin(t * 3), sy: 1.55 - .05 * (1 - k), mixw: 1 }); for (let j = 0; j < 3; j++) { const u = (t * .45 + j / 3) % 1, a = j * 2.1 + Math.floor(t * .45 + j / 3) * 1.3, e = Math.sin(u * Math.PI); dot(q[0] + Math.cos(a) * .2, q[1], .15 + u * .6, .028 * e + .006, [.7 * e, .9 * e, e, e], [.1, 0]); } } }); });
    w.walkers.forEach((o, i) => { if (!o.p) return; const m = look['w' + i] ||= { z: 0, a: o.dir || 0, h: 0, gone: 0 };
      let z = o.f === 'ice' ? WATER + .02 : o.f === 'dry' ? BED + .04 : 0; if (o.f === 'bridge') { const b = br.map((q) => [q, segD(o.p, q.a, q.b)]).sort((a, c) => a[1][0] - c[1][0])[0]; z = .04 + .34 * Math.sin(b[1][1] * Math.PI); } if (o.state === 'ride') z = WATER + .15; if (o.state === 'swim') z = WATER - .10; if (o.state === 'hop') z = (o.z || 0) - .02;
      m.z += (z - m.z) * Math.min(1, dt * 14); const d = o.state === 'ride' ? Math.PI / 2 : o.dir ?? 0; m.a += Math.atan2(Math.sin(d - m.a), Math.cos(d - m.a)) * Math.min(1, dt * 9); if (o.state === 'home') m.gone += dt;
      const walk = o.state === 'walk', gaze = o.state === 'look', ph = t * (o.run ? 13 : 8.4), hop = walk ? Math.abs(Math.sin(ph)) * .15 : gaze ? Math.max(0, Math.sin(t * 9)) * .09 : 0, sq = walk ? 1 + .07 * Math.sin(ph * 2 - .8) : gaze ? 1.07 + .05 * Math.sin(t * 9) : 1 + .025 * Math.sin(t * 2.6), al = Math.max(0, 1 - Math.max(0, m.gone - .5) * 2.5), swim = o.state === 'swim';
      const dn = Math.atan2(Math.sin(Math.PI / 2 - m.a), Math.cos(Math.PI / 2 - m.a)), face = m.a + dn * (o.state === 'wait' ? .75 : Math.abs(dn) < 1.9 ? .42 : 0), // 顔が見えるように、少し手前を向かせる
        fr = (Math.PI / 2 - face) / (Math.PI / 4), at = o.p;
      list.push({ y: at[1] + .02, f: () => { if (al <= 0) return; if (!swim) { const gy = at[1] - m.z * .75; shade(at[0] + .16 + hop * .4, gy + .06, .50 * (1 - hop), .30 * (1 - hop), .9 * al); shade(at[0] + .02 + hop * .2, gy + .10, .30 * (1 - hop * 2), .17 * (1 - hop * 2), 1.9 * al); }; put('traveler', at[0], at[1], m.z + hop, fr, { alpha: al, sx: 1.5 * (2 - sq), sy: 1.5 * sq, sink: swim ? .62 : 2, tint: i % 2 ? [1.02, 1.45, 1.5] : null });
        if (o.carry && !swim) put('flower', at[0] + .02, at[1] + .01, m.z + hop + 1.02 * sq, 1, { alpha: al, sx: .62, sy: .62, mixw: 1 });
        if (mood.name !== 'morning' && !swim) { const g = (night ? 1 - dk : .4) * al * (.9 + .1 * Math.sin(t * 9)); dot(at[0], at[1], .15, 1.15, [.34 * g, .20 * g, .07 * g, 0], [0, 0], .85); }
        if (swim) { const e = m.sw = (m.sw || 0) + dt; for (let k = 0; k < 22; k++) { const u = (e * 1.5 + k * .137) % 1, a = k * 2.4, v = .28 + (k * 7 % 10) / 22, h = u * (1 - u) * (2.2 + (k * 3 % 7) * .35), f = (1 - u) * Math.min(1, (1.25 - e) * 4), c = .92 * Math.max(0, f); if (c <= 0) continue; dot(at[0] + Math.cos(a) * v * (.4 + u), at[1] + .05 + Math.sin(a) * v * (.4 + u) * .8, WATER + h, .035 + .035 * (k % 3) * (1 - u), [c * .92, c * .97, c, c], [.35, 0]); } for (let k = 0; k < 9; k++) { const a = k * .7 + e, q = .30 + .06 * Math.sin(e * 9 + k * 2); dot(at[0] + Math.cos(a) * q, at[1] + .08 + Math.sin(a) * q * .8, WATER, .13, [.62, .68, .70, .70], [.1, 0], .75); } } else m.sw = 0;
        if (o.state === 'home' && m.gone < 1.6) for (let k = 0; k < 9; k++) { const u = m.gone / 1.6, a = k * .698; dot(at[0] + Math.cos(a) * u * .9, at[1] - .1, .3 + Math.sin(a) * u * .8 + u * .5, .06 * (1 - u) + .01, [1 - u, .8 * (1 - u), .35 * (1 - u), 0]); } } }); });
    list.sort((a, b) => a.y - b.y).forEach((q) => q.f());
    // お手本の輪
    if (ghost) {
      const [gx, gy, ga] = ghost, d = Math.hypot(gx - R.x, gy - R.y); dot(gx, gy, 0, R.r, [.28 * ga, .35 * ga, .42 * ga, .36 * ga], [.96, 0], YS); dot(gx, gy, 0, R.r * 1.02, [ga, ga, ga, ga * .9], [1, .045], YS);
      if (d > R.r) for (let k = 1; k < 14; k++) { const u = k / 14, px = R.x + (gx - R.x) * u, py = R.y + (gy - R.y) * u; if (Math.hypot(px - R.x, py - R.y) < R.r + .1 || Math.hypot(px - gx, py - gy) < R.r + .1) continue; dot(px, py, .02, .085, [0, .04, .08, .35 * ga], [.2, 0], YS); dot(px, py, .05, .058, [ga, ga, ga, ga], [.6, 0], YS); }
      const near = Math.min(1, d * 2), pr = 1 - .10 * near; put('mitt', gx + .72, gy + 1.32, .5 - .10 * near, 0, { alpha: Math.min(1, ga * 1.35), sx: 1.7 * pr, sy: 1.7 * pr, mixw: 0 });
    }
    // 輪の中の雪、外の花びら
    for (const f of flakes) { const fall = (f.p + t * .16 * f.s) % 1, al = Math.min(1, fall * 6, (1 - fall) * 8) * .9 * (1 - dk); dot(R.x + Math.cos(f.a) * f.r * R.r + Math.sin(t * .8 + f.a * 3) * .08, R.y + Math.sin(f.a) * f.r * R.r, (1 - fall) * 1.6, .016 + .020 * f.s, [al, al, al, al], [.2, 0]); }
    if (night && dk < .5) for (const f of petals) { const x = f.x * .9 + .5 * Math.sin(t * .35 * f.s + f.p * 9), y = f.y * .95 + .4 * Math.cos(t * .3 * f.s + f.x), g = Math.max(0, Math.sin(t * 1.1 * f.s + f.p * 20)) ** 2; if (x < .2 || x > 11.8 || y < .4 || y > 9.8 || Math.hypot(x - R.x, y - R.y) < R.r + .2) continue; dot(x, y, .45, .16, [.30 * g, .34 * g, .08 * g, 0]); dot(x, y, .45, .032, [g, g, .55 * g, g], [.2, 0]); }
    if (dk > .05) for (let k = 0; k < 90; k++) { const sp = .10 + (k * 7 % 10) / 90, u = (k * .377 + t * sp) % 1, x = -1.5 + u * 15.5, y = (k * 2.71 % 12) - 1 + 1.3 * Math.sin(u * 6 + k) + u * 1.5, z = .4 + 1.6 * Math.abs(Math.sin(u * 5 + k * 1.3)), a = dk * Math.min(1, u * 10, (1 - u) * 10), q = .045 + .035 * (k % 4) / 3; dot(x, y, z, q, [a, a * (.70 + .05 * (k % 4)), a * (.80 + .04 * (k % 3)), a], [.6, 0], .3 + .6 * Math.abs(Math.sin(t * 2.4 + k))); } // 夜明けの花吹雪
    if (!(night && dk < .5)) for (const f of petals) { const u = (f.p + t * .035 * f.s) % 1, x = (f.x + u * 5) % 14 - 1, y = (f.y + u * 2) % 11 - .5; if (Math.hypot(x - R.x, y - R.y) < R.r + .3) continue; const a = Math.min(1, u * 8, (1 - u) * 8) * .95; dot(x, y, .25 + (1 - u) * 1.3 + .12 * Math.sin(t * 1.4 + f.x), .045, [a, a * .78, a * .85, a], [.7, 0], .35 + .5 * Math.abs(Math.sin(t * 2 + f.y * 3))); }
  }
  const api = { load, resize, toGround, toScreen, render, view, quality: 1 };
  return api;
}
