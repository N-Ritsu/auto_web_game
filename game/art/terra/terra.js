// 升目の値（地面の高さ・水・氷・雪…）から、景色を描く。焼いた面の絵は使わないので、地形をどう変えてもそのまま描ける
//   createTerra(canvas, { w, h, nx, ny, sea }) → { set(fields), render(t, {props, fires, dots, lights, ring}), toGround(px, py), toPlane, top, smooth, cam, quality }
//   w,h：広さ（1 = 1マス分の長さ）、nx,ny：升目の数。画面より広い地図は、cam.x / cam.y を動かすだけで、見えている所だけを描く
//   fields（どれも Float32Array(nx*ny)、高さの単位は広さと同じ）：H 地面 / S 雪 / W 水 / I 氷 / VX VY 流れ / G 草（1 湿った緑〜0 乾いた草〜-1 熱を奪われた青）
//     なくてもよい：L あたたかい土地 1〜凍えた土地 0 / D 砂 / C 焼け跡
//   props：[{ k:'pine', x, y, z?, s, f, snow?, warm?, sway? }]、fires：[{ x, y, z?, s, steam?, violet? }]、dots：[{ x, y, z, r, c }]、lights：[{ x, y, z, w }]、ring：{ x, y, r, a, hot }
// 描く順：①下ごしらえ（見えている範囲の値・傾き・影・明かりを、上から見た小さな絵にまとめる）②地面と水を、別の画布へ（重い端末ではここだけ粗くする）③画面へ写し、ふちをなめらかに ④物・炎・光の点を1回でまとめて描く
const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;`;
const V = HEAD + `
uniform mat4 VP;uniform vec2 size;uniform vec4 win;uniform sampler2D tile;uniform float sea,isle,T;
#define SEAZ -.14
float hill(vec2 p){float a=0.,k=1.;for(int i=0;i<4;i++){a+=k*(textureLod(tile,p*.028,0.).b-.5);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;k*=.5;}return a;}
// 升目の外は、遠くの山なみへ続く
float far2(vec2 g,vec2 c,vec2 k,float t){float d=length((g-c)*k)+hill(g*1.5+c)*.22;float h=t*smoothstep(1.,.12,d);float q=h*.95,f=fract(q);return d>1.15?0.:(floor(q)+smoothstep(.55,.95,f))/.95+smoothstep(1.12,.96,d)*1.15;}
float outer(vec2 g){if(sea>.5)return isle>0.&&g.y<-3.?max(far2(g,vec2(3.5,-14.),vec2(.125,.24),3.9),far2(g,vec2(23.,-20.),vec2(.12,.24),2.7)):0.;vec2 o=max(max(-g,g-size),0.);float back=max(-g.y,0.),side=o.x,front=max(g.y-size.y,0.);float d=length(vec2(side,back));
 return smoothstep(0.,9.,d)*(4.6+9.*hill(g*.55))*(.35+.65*smoothstep(0.,10.,back+side*.7))+back*.16-front*.35+smoothstep(0.,3.,side)*.6;}
float away(vec2 g){return (1.-sea)*smoothstep(0.,2.4,length(max(max(-g,g-size),0.)));}
`;
const LIGHT = `
uniform vec2 res;uniform vec3 eye,sun,sunC,skyC,fogC,sunW,skyW;uniform vec4 ring;uniform vec3 ringC;uniform float clear,fogk;
vec3 fin(vec3 c,vec3 P){float d=length(P-eye)/fogk;float far=max(smoothstep(27.,50.,d)*(1.-.62*clear),smoothstep(46.,84.,d)),mist=0.;if(d>21.)mist=smoothstep(1.6,-.6,P.y-.25*textureLod(tile,P.xz*.03+vec2(T*.004,0.),0.).b*4.)*smoothstep(21.,38.,d);vec3 v=normalize(P-eye);
 vec3 fc=mix(fogC,sunC*.42,pow(max(dot(v,sun),0.),3.)*.8);c=mix(c,fc,clamp(far*.97+mist*.10,0.,.985));c*=1.05;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));vec2 q=gl_FragCoord.xy/res;c+=sunC*vec3(.060,.045,.030)*smoothstep(.95,.0,length((q-vec2(.02,1.02))*vec2(1.,.9)));c*=1.-.38*smoothstep(.42,.98,length((q-.5)*vec2(1.05,1.15))*1.2);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.04);return c;}
void rings(inout vec3 c,vec2 g,float k){if(ring.z>0.){float m=length(g-ring.xy)-ring.z;if(m<.5)c=mix(c,ringC*k,exp(-abs(m)*16.)*.8*ring.w+smoothstep(0.,-.8,m)*.02);}}
`;
const VS_P = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p*2.-1.,0.,1.);}`;
// ①の1：升目の値を、見えている範囲だけなめらかにする。崖だけは、ぼかさずに切り立たせる
const FS_A = V + `uniform sampler2D A,B,C;uniform vec2 grid,pre;layout(location=0) out vec4 o0;layout(location=1) out vec4 o3;layout(location=2) out vec4 o5;
vec4 r0;vec4 cub(sampler2D t,vec2 uv,vec2 n){vec2 p=uv*n-.5,f=fract(p);p-=f;vec2 f2=f*f,f3=f2*f,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,s0=w0+w1,s1=w2+w3,o0=(p-.5+w1/s0)/n,o1=(p+1.5+w3/s1)/n;
 vec4 a=texture(t,o0),b=texture(t,vec2(o1.x,o0.y)),c=texture(t,vec2(o0.x,o1.y)),d=texture(t,o1);r0=max(max(a,b),max(c,d))-min(min(a,b),min(c,d));return (a*s0.x+b*s1.x)*s0.y+(c*s0.x+d*s1.x)*s1.y;}
void main(){vec2 g=win.xy+gl_FragCoord.xy/pre*win.zw;{vec2 m=min(g,size-g);g+=(textureLod(tile,g*.11,0.).rg-.5)*.34*WARP*smoothstep(0.,1.2,min(m.x,m.y));}vec2 q=clamp(g/size,.004,.996);vec4 c=cub(A,q,grid);float k=CRISP*smoothstep(.16,.5,r0.r);if(k>0.){vec2 p=q*grid-.5,f=fract(p);c=mix(c,texture(A,(p-f+smoothstep(0.,1.,f)+.5)/grid),k);}o0=c;o3=cub(B,q,grid);o5=cub(C,q,grid);}`;
// ①の2：傾き・影・明かり
const FS_B = V + LIGHT + `uniform sampler2D P0;uniform vec2 pre;uniform vec4 fire[12];uniform float nfire;layout(location=0) out vec4 o1;layout(location=1) out vec4 o2;layout(location=2) out vec4 o4;
float hgt(vec2 g){vec4 a=textureLod(P0,(g-win.xy)/win.zw,0.);float h=a.r+a.g;if(sea<.5&&(min(g.x,g.y)<0.||g.x>size.x||g.y>size.y))h=mix(h,1.6+(size.y-clamp(g.y,0.,size.y))*.05,away(g))+outer(g);return h;}
float shade(vec3 P){float s=1.;for(int i=1;i<=12;i++){float d=.10*float(i)*(1.+.21*float(i));vec3 q=P+sun*d;float k=(q.y-hgt(q.xz))/d;s=min(s,.5+k*(1.6+5.4/(1.+float(i)*.35)));if(s<=0.)break;}return smoothstep(0.,1.,s);}
void main(){vec2 q=gl_FragCoord.xy/pre,g=win.xy+q*win.zw,e=1./pre*1.3,E=e*win.zw*2.;vec4 a=texture(P0,q),l=texture(P0,q-vec2(e.x,0)),r=texture(P0,q+vec2(e.x,0)),u=texture(P0,q-vec2(0,e.y)),d=texture(P0,q+vec2(0,e.y));
 vec3 N0=normalize(vec3((l.r-r.r)/E.x,1.,(u.r-d.r)/E.y)),Ns=normalize(vec3((l.r+l.g-r.r-r.g)/E.x,1.,(u.r+u.g-d.r-d.g)/E.y));vec3 P=vec3(g.x,a.r+a.g+a.b*.6+a.a+.04,g.y);
 o1=vec4(N0.xz,shade(P),(l.r+r.r+u.r+d.r+l.g+r.g+u.g+d.g)*.25-a.r-a.g);o2=vec4(Ns.xz,dot(r-l,vec4(1.))/E.x,dot(d-u,vec4(1.))/E.y);
 vec3 c=vec3(0);float burn=0.;for(int i=0;i<int(nfire);i++){vec4 f=fire[i];vec3 D=f.xyz-P;float R=length(D);c+=vec3(1.,.36,.08)*abs(f.w)*.62*max(0.,dot(Ns,D/R)*.6+.4)/(1.+R*R*(f.w<0.?.22:1.6));if(f.w>0.)burn=max(burn,smoothstep(1.3,.25,length(f.xz-g)));}o4=vec4(c,burn);}`;
// ②地面。見えている所は細かい網の束（1束ごとに io だけずらす）、升目の外は粗い網
const VS_G = V + `in vec2 p;in vec2 io;uniform vec2 cs;uniform float water,far;uniform sampler2D A,P0;out vec3 P;
void main(){vec2 g=io+p*cs;vec2 bd=min(g,size-g);vec4 a=far>.5||(sea<.5&&min(bd.x,bd.y)<.001)?textureLod(A,clamp(g/size,.004,.996),0.):textureLod(P0,(g-win.xy)/win.zw,0.);float ot=0.;if(far>.5){ot=outer(g);a.r=mix(a.r,1.6+(size.y-clamp(g.y,0.,size.y))*.05,away(g));if(sea<.5&&(min(g.x,g.y)<-.001||g.x>size.x+.001||g.y>size.y+.001))a.gba=vec3(0);}
 float z=a.r+a.g+ot;if(water>.5){float zl=a.r+a.g+a.b+a.a;z=sea>.5?(a.b+a.a>.012?max(zl,SEAZ):SEAZ):zl-.012-(1.-smoothstep(.0,.05,a.b+a.a))*.06;}P=vec3(g.x,z,g.y);gl_Position=VP*vec4(P,1.);}`;
const FS_G = V + LIGHT + `in vec3 P;uniform float far,edgeL;uniform sampler2D grass,rock,earth,A,B,P0,P1,P2,P3,P4,P5;out vec4 o;
void main(){if(sea>.5&&P.y<-.88){o=vec4(.0,.05,.09,1.);return;}
 vec2 g=P.xz,q=(g-win.xy)/win.zw;vec2 px=max(abs(dFdx(g)),abs(dFdy(g)));float LD=log2(max(px.x,px.y)*512./3.+.0001)-.6;
 vec4 a,b,n0,ns,gl4=vec4(0),ex=vec4(1.,0.,0.,0.);
 if(far>.5){vec2 q1=clamp(g/size,.004,.996);a=texture(A,q1);b=texture(B,q1);float aw=away(g);if(sea<.5)a.gba=vec3(0);b.w*=1.-aw;b.z=mix(b.z,.75,aw);float e=.2;vec3 N=normalize(vec3(outer(g-vec2(e,0))-outer(g+vec2(e,0)),2.*e,outer(g-vec2(0,e))-outer(g+vec2(0,e))));n0=vec4(N.xz,1.,0.);ns=n0;}
 else{a=texture(P0,q);b=texture(P3,q);n0=texture(P1,q);ns=texture(P2,q);gl4=texture(P4,q);ex=texture(P5,q);}
 float Lt=ex.r;vec3 sC=mix(sunC,sunW,Lt),kC=mix(skyC,skyW,Lt);
 vec3 N0=vec3(n0.x,sqrt(max(.01,1.-dot(n0.xy,n0.xy))),n0.y),Ns=vec3(ns.x,sqrt(max(.01,1.-dot(ns.xy,ns.xy))),ns.y);float sh=n0.z,cav=n0.w;
 vec4 n1=texture(tile,g*.19),n2=texture(tile,g*.83+.3);
 float big=texture(tile,g*.045).b,sl=1.-N0.y,rk=smoothstep(.20,.36,sl+(n1.b-.5)*.16+(n2.b-.5)*.10);
 float sn=smoothstep(.015,.07,a.g-(n2.b-.5)*.05-(big+n1.b-1.04)*.16*smoothstep(.25,.03,a.g)-(1.-smoothstep(.55,.8,N0.y))*.10);if(P.y>5.2&&far>.5)sn=max(sn,smoothstep(6.0,8.2,P.y+(n1.b-.5)*2.4)*smoothstep(.55,.80,N0.y+.1*n2.b));
 float bank=clamp(b.w,0.,1.),eam=smoothstep(.35,.65,bank+(n2.b-.5)*.5),wet=smoothstep(.0,.05,a.b+a.a),cold=smoothstep(.25,-.75,b.z);
 vec3 gr=vec3(0),c=vec3(0);
 if(sn<.93){
  if(rk<1.){float dry=1.-clamp(b.z,0.,1.);
   if(eam<1.){gr=textureLod(grass,g/3.,LD).rgb;gr*=gr;vec3 g2=textureLod(grass,g/6.1+.37,LD-1.).rgb;gr=mix(gr,g2*g2,.5);gr=mix(gr,vec3(.075,.115,.022),.45)*1.75;gr*=mix(vec3(1.22,1.06,.80),vec3(.72,.92,.86),smoothstep(.36,.66,big));gr=mix(gr,mix(gr,vec3(dot(gr,vec3(.4,.6,.1))),.35)*vec3(2.15,1.42,.62),smoothstep(.12,.85,dry+(n2.b-.5)*.35));c=gr;}
   if(eam>0.){vec3 ea=textureLod(earth,g/3.,LD).rgb;ea*=ea;if(sea>.5){float sd=smoothstep(.40,.56,texture(tile,g*.075+.15).b+.10*n2.b);vec4 rp=texture(tile,vec2(g.x*.30,g.y*1.3));ea=mix(ea,vec3(.33,.245,.155)*(.80+.42*rp.b),sd*.92);}float ws=clamp(b.z,0.,1.);ea*=sea>.5?mix(vec3(1.12,1.10,1.06),vec3(.44,.42,.44),smoothstep(.42,.86,ws+(n2.b-.5)*.30)):vec3(mix(1.22,.78,ws));c=mix(c,ea,eam);}
   }
  if(rk>0.){vec3 w3=pow(abs(N0),vec3(3.));w3/=w3.x+w3.y+w3.z;vec3 r1=vec3(0),r2=r1,r3=r1;if(w3.y>.03)r1=textureLod(rock,g/3.2,LD).rgb;if(w3.x>.03)r2=textureLod(rock,vec2(g.y,P.y*1.25)/3.2,LD).rgb;if(w3.z>.03)r3=textureLod(rock,vec2(g.x,P.y*1.25)/3.2,LD).rgb;vec3 ro=r1*r1*w3.y+r2*r2*w3.x+r3*r3*w3.z;float band=texture(tile,vec2((g.x+g.y)*.022,P.y*.55)).b;ro*=.55+.80*smoothstep(.3,.7,band);ro*=vec3(1.04,.97,.88)*mix(vec3(1.),vec3(.80,.95,.62),smoothstep(.5,.75,n1.b)*.6);c=mix(c,ro,rk);}
  c*=mix(1.,.55,max(wet,bank*.6));c*=mix(vec3(1.),vec3(.62,.66,.74),smoothstep(.05,.35,cav)*1.6*(1.-rk));
  c*=mix(vec3(1.),vec3(.16,.12,.10),smoothstep(.25,.75,gl4.a+(n2.b-.5)*.7)*.9);
  c=mix(c,dot(c,vec3(.3,.5,.2))*vec3(.62,.86,1.25),cold*.85);
  if(Lt<.99){float fz=smoothstep(.42,.62,n1.b*.6+n2.b*.4+.10*N0.y);vec3 dk=mix(vec3(dot(c,vec3(.3,.5,.2))),c,.35)*vec3(.80,.90,1.12);dk=mix(dk,vec3(.20,.26,.36),fz*.55*(1.-.75*rk));c=mix(dk,c,smoothstep(.15,.7,Lt+(n2.b-.5)*.4));} // 凍えた土地：草は色を失い、霜がおりる
 }
 if(sea>.5&&eam>.3){float pd=smoothstep(.80,1.0,b.z+(n1.b-.5)*.5)*(1.-rk)*(1.-sn);c=mix(c,skyC*.55+sC*.10*sh,pd*.35);} // 湿った砂は黒く、水気で空を映す
 vec3 N=normalize(N0+vec3(n2.r-.5,0.,n2.g-.5)*mix(.35,1.1,rk));
 if(sn>0.){vec4 s3=texture(tile,g*1.9+.2),s4=texture(tile,vec2(g.x*.35+g.y*.12,g.y*1.1));vec3 sc=mix(vec3(.30,.37,.50),vec3(.52,.55,.60),smoothstep(.30,.70,s4.b*.6+n2.b*.4))*(.80+.40*s3.b);N=normalize(mix(N,Ns+vec3(n1.r-.5,0.,n1.g-.5)*.55+vec3(s4.r-.5,0.,s4.g-.5)*1.3+vec3(s3.r-.5,0.,s3.g-.5)*.55,sn));{float dp=smoothstep(.07,.30,a.g);sc*=mix(1.,mix(.50,1.14,smoothstep(.45,.97,Ns.y)),dp);sc=mix(sc,sc*vec3(.72,.84,1.06),dp*smoothstep(.95,.6,Ns.y));} // 積もった雪の山は、斜面を青く落として高さを見せる
 c=mix(c,sc,sn);}
 float nl=max(dot(N,sun),0.),ao=clamp(1.-cav*7.,.45,1.15);
 vec3 lit=sC*nl*sh+kC*(.55+.45*N.y)*ao+sC*.10*max(0.,dot(N,normalize(vec3(-sun.x,.2,-sun.z))))+gl4.rgb;
 c*=lit;if(sn>0.)c+=sn*sC*.55*pow(max(0.,dot(N,normalize(sun+normalize(eye-P)))),24.)*sh*smoothstep(.62,.9,texture(tile,g*3.1).a);
 if(rk<1.)c+=(1.-rk)*(1.-sn)*gr*sC*.35*pow(max(0.,dot(normalize(P-eye),sun)),2.)*sh; // 逆光で草が透ける
 if(edgeL>0.){float e=(Lt-.45)/.16;c+=vec3(1.,.50,.16)*exp(-e*e)*edgeL*(.25+.75*n2.b)*(.6+.4*sh);} // 明るい土地のふち
 rings(c,g,2.6);o=vec4(fin(c,P),1.);}`;
const FS_W = V + LIGHT + `in vec3 P;out vec4 o;uniform float far;uniform sampler2D crackT,A,B,P0,P1,P2,P3,P4,P5;
void main(){vec2 g=P.xz,q=(g-win.xy)/win.zw;float Lt=far>.5?0.:texture(P5,q).r;vec3 sC=mix(sunC,sunW,Lt),kC=mix(skyC,skyW,Lt);vec4 a,b,ns,n0=vec4(0.,0.,1.,0.);if(far>.5){if(sea<.5){o=vec4(0);return;}a=vec4(-1.,0.,0.,0.);b=vec4(.12,.08,0.,0.);ns=vec4(0);}else{a=texture(P0,q);b=texture(P3,q);ns=texture(P2,q);n0=texture(P1,q);}
 float w=a.b,ic=smoothstep(.02,.08,a.a),D=w+a.a,os=0.;if(sea>.5&&(D<.012||a.r+a.g+D<SEAZ)){os=1.;w=SEAZ-a.r-a.g;D=w;ic*=step(a.r,-.6);}if(D<.010){o=vec4(0);return;}
 float sh=n0.z,open=os*smoothstep(.35,.75,w),sp=length(b.xy)*(1.-open);vec4 n1,n2,n3;
 if(open>.99&&ic<=0.){n1=texture(tile,g*.16-vec2(T*.012,T*.007));n2=texture(tile,g*.42+vec2(.21-T*.017,T*.011));n3=texture(tile,g*1.05+vec2(T*.02,.6));}
 else{vec2 dv=b.xy*.55;float ph=fract(T*.55),ph2=fract(T*.55+.5),mx=abs(ph*2.-1.);
 #define FL(s,o1) mix(texture(tile,(g-dv*ph*1.8)*s+o1),texture(tile,(g-dv*ph2*1.8)*s+o1+.37),mx)
  n1=FL(.16,.0);n2=FL(.42,.21);n3=FL(1.05,.6);if(far<.5){vec2 sr=vec2(.30)/win.zw;sh=(sh*2.+texture(P1,q+sr*vec2(1.,.4)).z+texture(P1,q-sr*vec2(1.,.4)).z)/4.;}}
 vec2 gr=ns.zw*(1.-os);float rough=smoothstep(.55,2.6,sp),drop=smoothstep(.16,.75,-dot(gr,b.xy)/max(sp,.05))*smoothstep(.2,.8,sp);
 if(open>0.){vec4 s1=texture(tile,g*.055+vec2(T*.010,T*.006)),s2=texture(tile,g*.13-vec2(T*.014,-T*.010));gr+=open*((s1.rg-.5)*.55+(s2.rg-.5)*.40);}
 vec2 rip=(n1.rg-.5)*.45+(n2.rg-.5)*.40+(n3.rg-.5)*.18;vec3 N=normalize(vec3(-gr.x,1.,-gr.y)+vec3(-rip.x,0.,-rip.y)*mix(.35,1.3,rough));
 vec3 E=normalize(eye-P);float fr=.03+.97*pow(1.-max(dot(N,E),0.),5.);vec3 R=reflect(-E,N);vec3 glow=texture(P4,q).rgb*(1.-far);
 vec3 sky=mix(fogC*.85,kC*1.1,smoothstep(.0,.8,R.y))+sC*.35*pow(max(dot(R,sun),0.),6.);
 float al=1.-exp(-w*4.2);vec3 deep=mix(vec3(.020,.115,.115),vec3(.006,.045,.070),smoothstep(.2,1.4,w));deep=mix(deep,mix(vec3(.012,.13,.15),vec3(.004,.040,.075),smoothstep(.6,1.,w)),open);vec3 body=deep*(sC*.55*sh+kC*1.5);
 vec3 c=body*al;float A1=al;c=mix(c,sky,fr);A1=max(A1,fr);vec3 Hv=normalize(sun+E);float spc=0.,s0=max(dot(N,Hv),0.);if(s0>.9){vec4 s5=texture(tile,g*2.3+vec2(T*.03,-T*.02));vec3 N2=normalize(N+vec3(.5-n3.r-s5.r+.5,0.,.5-n3.g-s5.g+.5)*.55);spc=pow(max(dot(N2,Hv),0.),420.)*5.*sh*smoothstep(.93,.99,s0);}c+=sC*spc;A1=max(A1,min(1.,spc));
 float foam=max(rough,drop);if(foam>0.)foam*=smoothstep(.50,.86,(n2.a*.45+n3.a*.25+n1.b*.30)+rough*.30+drop*.40-.20);
 if(os>0.&&w<.75)foam=max(foam,.8*smoothstep(.75,.25,w)*smoothstep(.03,.12,w)*smoothstep(.45,.75,.5+.5*sin(w*16.-T*1.3+n1.b*5.))*smoothstep(.35,.65,n2.a+.2));if(w<.1)foam=max(foam,.55*smoothstep(.10,.02,w)*smoothstep(.01,.03,w)*smoothstep(.35,.7,n2.a+.15*sin(T*2.+w*60.)));
 if(foam>0.){float fs=clamp(.55+dot(n2.rg-.5,-sun.xz)*1.6+(n3.b-.5)*.9,0.,1.);vec3 fc=mix(vec3(.32,.42,.50),vec3(.92,.95,.97),fs)*(sC*.62*max(.25,dot(N,sun))*sh+kC*.9+glow);c=mix(c,fc,foam);A1=max(A1,foam);}
 if(ic>0.){float ck=texture(crackT,g/5.).r;float dp=smoothstep(.05,.7,D+(n1.b-.5)*.3);vec4 t1=texture(tile,g*.21);vec3 ib=mix(vec3(.42,.58,.70),vec3(.07,.20,.32),dp)*(.75+.5*t1.b);{float st=smoothstep(.5,1.6,length(gr));ib=mix(ib,mix(vec3(.16,.40,.56),vec3(.52,.76,.88),smoothstep(.35,.75,texture(tile,vec2((g.x+g.y)*.16,P.y*.05)).b*.7+t1.b*.3)),st*.8);}ib=mix(ib,vec3(.80,.90,.97),clamp(ck*2.2,0.,1.)*.85);ib*=.80+.45*smoothstep(.55,.9,texture(tile,g*.30).a);
  vec3 Ni=normalize(vec3(-gr.x,1.,-gr.y)+vec3(t1.r-.5,0.,t1.g-.5)*.10);float f2=.05+.6*pow(1.-max(dot(Ni,E),0.),4.);vec3 cc=ib*(sC*max(dot(Ni,sun),0.)*sh+kC*1.1+glow);cc=mix(cc,mix(fogC,kC,.5)*1.1,f2);cc+=sC*pow(max(dot(Ni,normalize(sun+E)),0.),90.)*1.8*sh;
  float ws=smoothstep(.55,.80,texture(tile,g*.33+.5).b+.15*texture(tile,g*1.1).b);cc=mix(cc,vec3(.55,.62,.72)*(sC*max(dot(Ni,sun),0.)*sh+kC),ws*.38);c=mix(c,cc,ic);A1=mix(A1,1.,ic*.96);}
 float edge=smoothstep(.010,.035,D)*mix(1.,smoothstep(.30,1.0,length(b.xy)),(1.-os)*(1.-ic)*smoothstep(.35,.62,length(n0.xy))); // 崖に貼りついて見える水は、本当に流れ落ちている所だけ残す
 c=fin(c/max(A1,.001),P);rings(c,g,1.);o=vec4(c,1.)*A1*edge;}`;
// 影：太陽と反対へ、絵の形のまま地面に倒す
const ATTR = `in vec2 p;layout(location=1) in vec4 i0;layout(location=2) in vec4 i1;layout(location=3) in vec4 i2;layout(location=4) in vec4 i3;layout(location=5) in vec4 i4;layout(location=6) in vec4 i5;`;
const VS_H = V + ATTR + `uniform vec3 sun;uniform sampler2D P1;out vec2 v;out float al;
void main(){al=0.;gl_Position=vec4(2.,2.,2.,1.);if(i0.w>.5)return;al=textureLod(P1,(i0.xz+vec2(0.,.12)-win.xy)/win.zw,0.).z;al=smoothstep(.02,.35,al)*i4.w;if(al<.05)return;float sl=min(2.2,length(sun.xz)/sun.y*.72);vec2 sd=normalize(-sun.xz);float X=(i1.x+p.x*i1.z)*.92,Y=i1.y+p.y*i1.w;vec2 g=i0.xz+vec2(sd.y,-sd.x)*X+sd*Y*sl;v=i2.xy+vec2(p.x,1.-p.y)*i2.zw;gl_Position=VP*vec4(g.x,i0.y+.03+Y*i4.z,g.y,1.);}`;
const FS_H = HEAD + `in vec2 v;in float al;uniform sampler2D atlas;out vec4 o;void main(){o=vec4(0.,0.,0.,texture(atlas,v,1.).a*.5*al);}`;
// ③写す。地面が粗い時も、斜めのふちが階段に見えないようにならす
const FS_C = HEAD + `uniform sampler2D col,dep;uniform vec2 res,tres;out vec4 o;float L(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){vec2 u=gl_FragCoord.xy/res,e=1./tres;vec3 m=texture(col,u).rgb;vec3 a=texture(col,u+vec2(-.5,-.5)*e).rgb,b=texture(col,u+vec2(.5,-.5)*e).rgb,c=texture(col,u+vec2(-.5,.5)*e).rgb,d=texture(col,u+vec2(.5,.5)*e).rgb;
 float la=L(a),lb=L(b),lc=L(c),ld=L(d),lm=L(m),mn=min(lm,min(min(la,lb),min(lc,ld))),mx=max(lm,max(max(la,lb),max(lc,ld)));
 if(mx-mn>max(.045,mx*.14)){vec2 dir=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld));float r=max((la+lb+lc+ld)*.03,.008),k=1./(min(abs(dir.x),abs(dir.y))+r);dir=clamp(dir*k,-6.,6.)*e;vec3 A=.5*(texture(col,u+dir*(1./3.-.5)).rgb+texture(col,u+dir*(2./3.-.5)).rgb),B=A*.5+.25*(texture(col,u-dir*.5).rgb+texture(col,u+dir*.5).rgb);float lB=L(B);m=lB<mn||lB>mx?A:B;}
 else m=clamp(m+(m-(a+b+c+d)*.25)*SHARP,0.,1.);
 o=vec4(m,1.);gl_FragDepth=texture(dep,u).r;}`;
// ④物・炎・湯気・光の点。1つずつではなく、まとめて1回で描く。i0：場所と種類　i1：板のずれと大きさ　i2 i3：絵の場所　i4：そのほか
const VS_S = V + ATTR + `uniform vec3 R,U;uniform sampler2D P1,P4,P5;out vec2 v,w;flat out vec4 f5;out vec3 P;flat out vec4 f3,f4,f0;out vec4 lt;
void main(){vec3 at=i0.xyz;float X=i1.x+p.x*i1.z,Y=i1.y+p.y*i1.w;w=vec2(p.x,1.-p.y);v=i2.xy+w*i2.zw;f3=i3;f4=i4;f5=i5;f0=vec4(at,i0.w);lt=vec4(0.,0.,0.,1.);
 if(i0.w<.5){vec4 s=textureLod(P1,(at.xz+vec2(0.,.12)-win.xy)/win.zw,0.);lt=vec4(textureLod(P4,(at.xz+vec2(0.,.05)-win.xy)/win.zw,0.).rgb*1.1,mix(.15,1.,smoothstep(.02,.4,s.z)));lt.rgb/=1.+lt.rgb*.8;f5.y=textureLod(P5,(at.xz-win.xy)/win.zw,0.).r;X+=i4.y*Y*Y*(sin(T*1.7+at.x*1.3+at.z*.7)+.5*sin(T*4.1+at.x*3.1));}
 P=at+R*X+U*Y;gl_Position=VP*vec4(P,1.);if(i0.w<2.5){vec4 q=VP*vec4(at+R*X+vec3(0.,Y,.16+.16*(i1.y+i1.w)),1.);gl_Position.z=q.z/q.w*gl_Position.w;}}`;
const FS_S = V + LIGHT + `in vec2 v,w;in vec3 P;flat in vec4 f3,f4,f5,f0;in vec4 lt;uniform sampler2D atlas;uniform float ghost;out vec4 o;
void main(){if(ghost>.5){float a=texture(atlas,v).a;vec2 e=vec2(.0016,.0016);float q=min(min(texture(atlas,v+vec2(e.x,0.)).a,texture(atlas,v-vec2(e.x,0.)).a),min(texture(atlas,v+vec2(0.,e.y)).a,texture(atlas,v-vec2(0.,e.y)).a));o=vec4(1.,.62,.30,1.)*a*mix(.95,.34,q);return;}if(f0.w>2.5){o=f3*smoothstep(1.,.2,length(w-.5)*2.);return;}
 if(f0.w<.5){vec4 c=texture(atlas,v);if(f3.z>.01)c=mix(c,texture(atlas,v+f3.xy),f3.z);if(c.a<.02)discard;c*=f5.x;vec3 sC=mix(sunC,sunW,f5.y),kC=mix(skyC,skyW,f5.y);vec3 cl=c.rgb/max(c.a,.01),k0=pow(cl,vec3(2.2)),k=k0*(mix(kC*.95,sC*.36+kC*.60,lt.w*smoothstep(1.15,.35,w.y))+lt.rgb);k+=k0*sC*.22*lt.w*smoothstep(.55,.0,w.x)*smoothstep(1.,.3,w.y);
  if(f3.w>0.){float rd=smoothstep(.08,.30,cl.r-cl.g);k+=mix(cl*vec3(.8,.35,.12),vec3(2.6,.62,.10)*(.35+cl.r),rd)*f3.w*(.55+.6*smoothstep(1.,.3,w.y));}
  float ub=smoothstep(.03,-.03,P.y-f4.x);if(ub>0.){k=mix(k,k*vec3(.25,.6,.75)+skyC*vec3(.02,.12,.16),ub*.85);c*=1.-ub*.5;}
  o=vec4(fin(k,P),1.)*c.a;return;}
 vec2 u=vec2(w.x-.5,1.-w.y);float seed=f3.x;if(f0.w>1.5){float d=length(vec2(u.x,u.y-.5))*2.;float k=smoothstep(1.,0.,d);float nn=texture(tile,w*.30+vec2(seed,T*.09)).b*.65+texture(tile,w*.7+vec2(seed*3.,T*.16)).b*.35;k*=smoothstep(.22,.62,nn+k*.42-.12);o=vec4(mix(vec3(.98,.80,.62),vec3(.80,.86,.94),smoothstep(.75,.2,w.y)),1.)*min(1.,k*f3.y*1.5);return;}
 float t=T+seed*27.,n=texture(tile,vec2(u.x*.30+seed,u.y*.22-t*.55)).b,n2=texture(tile,vec2(u.x*.8+seed*2.,u.y*.62-t*1.05)).b;
 float y=u.y,wd=.30*sqrt(clamp(y*5.,0.,1.))*pow(clamp(1.-y,0.,1.),.75)+.02;float d=abs(u.x+(n-.5)*.55*y)/wd;float f=clamp(1.15-d+(n2-.5)*1.5*(.35+y),0.,1.)*smoothstep(.0,.07,y)*smoothstep(1.,.65,y+(n2-.5)*.5);
 float hot=clamp(f*1.25-y*.62,0.,1.);vec3 c=mix(vec3(.62,.05,.01),vec3(1.,.36,.04),smoothstep(.05,.45,hot));c=mix(c,vec3(1.,.80,.36),smoothstep(.42,.80,hot));c=mix(c,vec3(1.,.96,.80),smoothstep(.85,1.,hot));if(f3.z>.5)c=mix(c.bgr,c,.12)*vec3(1.35,.75,1.1)+vec3(.25,0.,.12)*f;float k=smoothstep(.02,.35,f);o=vec4(c*k,k*.72);}`;
const FS_K = V + LIGHT + `out vec4 o;uniform vec3 R,U,D;uniform float asp,tanf;
void main(){vec2 q=gl_FragCoord.xy/res*2.-1.;vec3 v=normalize(D+R*q.x*tanf*asp+U*q.y*tanf);vec3 c=mix(fogC,skyC*.85,smoothstep(.0,.40,v.y));vec3 s2=normalize(vec3(sun.x*.5,.05,-1.));float g=max(dot(v,s2),0.);c+=sunC*(.20*pow(g,6.)+.35*pow(g,60.));float cl=textureLod(tile,vec2(v.x/(v.y+.18)*.10+T*.002,.30/(v.y+.18)),0.).b;c=mix(c,fogC*1.25+sunC*.10,smoothstep(.50,.72,cl)*.55*smoothstep(.0,.08,v.y));
 c*=1.05;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`;

export const waterTile = () => { // 波の傾き(rg)・高さ(b)・網目(a)。縦横につながる
  const N = 256, h = new Float32Array(N * N), lace = new Float32Array(N * N), px = new Uint8Array(N * N * 4); let s = 99; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [per, amp] of [[4, 1], [8, .55], [16, .30], [32, .13]]) { const g = Array.from({ length: per * per }, () => { const a = R() * 6.2832; return [Math.cos(a), Math.sin(a)]; }), q = N / per; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / q, v = y / q, i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, e = (a, b) => { const k = g[((j + b) % per) * per + (i + a) % per]; return k[0] * (fx - a) + k[1] * (fy - b); }, sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10), sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10), m = (a, b, t) => a + (b - a) * t; h[y * N + x] += amp * m(m(e(0, 0), e(1, 0), sx), m(e(0, 1), e(1, 1), sx), sy); } }
  for (const [per, amp] of [[7, .6], [15, .4]]) { const p = Array.from({ length: per * per }, () => [R(), R()]), q = N / per; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / q + h[y * N + x] * .5, v = y / q + h[((y + 90) % N) * N + x] * .5, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9; for (let k = -1; k < 2; k++) for (let l = -1; l < 2; l++) { const c = p[((j + k + per) % per) * per + (i + l + per) % per], d = Math.hypot(i + l + c[0] - u, j + k + c[1] - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; } lace[y * N + x] += amp * (1 - Math.min(1, (b - a) * 2.1)); } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = y * N + x, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x], c = (v) => Math.max(0, Math.min(255, v * 255)); px[o * 4] = c(.5 + dx * 5); px[o * 4 + 1] = c(.5 + dy * 5); px[o * 4 + 2] = c(.5 + h[o] * .62); px[o * 4 + 3] = c(lace[o]); }
  return px;
};
function cracks() { const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = 'round'; let s = 41; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const go = (x, y, a, L, w) => { const p = [[x, y]], n = Math.ceil(L / 22); for (let i = 0; i < n; i++) { a += (R() - .5) * .75; x += Math.cos(a) * 22; y += Math.sin(a) * 22; p.push([x, y]); if (w > .8 && R() < .30) go(x, y, a + (R() < .5 ? -1 : 1) * (.5 + R() * .6), L * (1 - i / n) * .55, w * .6); } for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) for (let i = 1; i < p.length; i++) { const k = 1 - i / p.length; g.strokeStyle = `rgba(255,255,255,${.25 + .7 * k})`; g.lineWidth = .7 + w * k; g.beginPath(); g.moveTo(p[i - 1][0] + ox, p[i - 1][1] + oy); g.lineTo(p[i][0] + ox, p[i][1] + oy); g.stroke(); } };
  for (let i = 0; i < 9; i++) { const x = (i % 3 + .2 + R() * .6) * N / 3, y = (Math.floor(i / 3) + .2 + R() * .6) * N / 3, n = 3 + Math.floor(R() * 3), a = R() * 6; for (let k = 0; k < n; k++) go(x, y, a + k * 6.283 / n, 90 + R() * 200, 2.6); } return c; }
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];


// 光の3つの様子。sun：太陽の向き
export const LIGHTS = {
  dawn: { sun: [-.80, .36, -.42], sunC: [3.3, 2.05, 1.10], skyC: [.30, .40, .62], fogC: [.82, .62, .50] },
  day: { sun: [-.62, .62, -.40], sunC: [2.7, 2.35, 1.85], skyC: [.42, .54, .74], fogC: [.66, .74, .82] },
  frost: { sun: [-.70, .40, -.52], sunC: [.66, .82, 1.24], skyC: [.145, .205, .37], fogC: [.165, .235, .40] },
  spring: { sun: [-.70, .40, -.52], sunC: [2.5, 1.98, 1.24], skyC: [.33, .42, .52], fogC: [.6, .55, .5] }, // 灯籠がともった、あたたかい土地
  dusk: { sun: [-.86, .22, -.40], sunC: [3.4, 1.62, .84], skyC: [.27, .31, .52], fogC: [.52, .34, .38] },
};

// 絵：幅・高さ・足元の位置（下から）・コマ数。焼いたときの値（bake/bake.py）と同じ
const SPR = { pine: [1.9, 3.3, .17], round: [2.4, 3.0, .17], cherry: [2.4, 3.0, .17], tower: [2.6, 3.3, .17], arch: [2, 2.4, .17], hut: [2.2, 2.2, .17], walker: [1, 1.3, .17, 8], crate: [1.5, 1.9, .17], stone: [1.7, 2.5, .17], lantern: [1.4, 2.7, .17], lanternlit: [1.4, 2.7, .17], light: [3, 6.2, .17], lightlit: [3, 6.2, .17], camp: [1.7, 2.7, .17], lush: [1.1, .9, .17], bloom: [1.1, .9, .17], straw: [1.1, .9, .17], shrub: [1.1, .9, .17] };

const SWAY = { pine: .010, round: .012, cherry: .012, lush: .10, bloom: .10, straw: .12, shrub: .03 }; // 風のゆれ
// 焼いた絵を1枚の大きな絵にまとめる。まわりの透明な所は切り落とす（塗る面積が減る）
function pack(gl, imgs) {
  const S = 2048, cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }), list = [], out = {};
  for (const k in imgs) { const [a, b] = imgs[k], n = SPR[k][3] || 1, W = a.width / n, H = a.height; cv.width = a.width; cv.height = H; const box = [1e9, 1e9, 0, 0];
    for (const q of [a, b]) { g.clearRect(0, 0, a.width, H); g.drawImage(q, 0, 0); const d = g.getImageData(0, 0, a.width, H).data; for (let y = 0; y < H; y++) for (let x = 0; x < a.width; x++) if (d[(y * a.width + x) * 4 + 3] > 6) { const u = x % W; if (u < box[0]) box[0] = Math.floor(u); if (u > box[2]) box[2] = Math.ceil(u); if (y < box[1]) box[1] = y; if (y > box[3]) box[3] = y; } }
    const t = [Math.max(0, box[0] - 1), Math.max(0, box[1] - 1), Math.min(W, box[2] + 2), Math.min(H, box[3] + 2)]; for (const [s, q] of [[0, a], [1, b]]) for (let i = 0; i < n; i++) list.push({ k, s, i, q, W, H, t, w: t[2] - t[0], h: t[3] - t[1] }); }
  list.sort((a, b) => b.h - a.h); let x = 8, y = 8, row = 0; cv.width = S; let need = 0; for (const q of list) { if (x + q.w + 8 > S) { x = 8; y += row + 8; row = 0; } q.x = x; q.y = y; x += q.w + 8; row = Math.max(row, q.h); need = y + row + 8; } const HH = need > 1024 ? need > 2048 ? 4096 : 2048 : 1024; cv.height = HH;
  for (const q of list) { g.drawImage(q.q, q.i * q.W + q.t[0], q.t[1], q.w, q.h, q.x, q.y, q.w, q.h); const o = out[q.k] ??= { uv: [[], []], t: [q.t[0] / q.W, 1 - q.t[3] / q.H, q.w / q.W, q.h / q.H] }; o.uv[q.s][q.i] = [q.x / S, q.y / HH, q.w / S, q.h / HH]; }
  const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); return { tx, out };
}

export async function createTerra(canvas, o) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2 が使えない'); gl.getExtension('OES_texture_float_linear'); gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const CRISP = o.crisp ?? (o.sea ? 1 : 0), WARP = o.warp ?? (o.sea ? 1 : 0), prog = (nm, vs, fs) => { const p = gl.createProgram(); p.nm = nm; for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s.replace('WARP', WARP.toFixed(2)).replace('SHARP', '.35').replace('CRISP', CRISP.toFixed(2))); gl.compileShader(h); gl.attachShader(p, h); p[t] = h; } gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, nm === 'ground' || nm === 'water' ? 1 : 9, 'io'); gl.linkProgram(p); return p; };
  const P = Object.fromEntries(Object.entries({ prea: [VS_P, FS_A], preb: [VS_P, FS_B], sky: [VS_P, FS_K], ground: [VS_G, FS_G], water: [VS_G, FS_W], shadow: [VS_H, FS_H], comp: [VS_P, FS_C], spr: [VS_S, FS_S] }).map(([n, q]) => [n, prog(n, ...q)])); // まとめて頼み、あとで結果を見る（始まるまでが早い）
  for (const n in P) { const p = P[n]; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(n + ' ' + (gl.getShaderInfoLog(p[gl.VERTEX_SHADER]) || gl.getShaderInfoLog(p[gl.FRAGMENT_SHADER]) || gl.getProgramInfoLog(p))); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name, type } = gl.getActiveUniform(p, i); u[name.replace('[0]', '')] = { at: gl.getUniformLocation(p, name), type }; } P[n] = { p, u }; }
  const use = (k, v) => { const { p, u } = P[k]; gl.useProgram(p); let n = 0; for (const q in u) { const x = v[q]; if (x === undefined) continue; const { at, type } = u[q]; if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(at, n++); } else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(at, false, x); else if (type === gl.FLOAT) gl.uniform1f(at, x); else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, x); else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, x); else gl.uniform4fv(at, x); } gl.activeTexture(gl.TEXTURE0); };
  const tex = (src, { wrap, w, h } = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); return t; };
  const load = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = (o.img || new URL('./img/', import.meta.url).href) + n + '.webp'; });
  const wt = waterTile(), tile = tex(wt, { wrap: true, w: 256, h: 256 }), crackT = tex(cracks(), { wrap: true }), [grass, rock, earth] = (await Promise.all(['grass', 'rock', 'earth'].map(load))).map((i) => tex(i, { wrap: true })), imgs = {};
  await Promise.all(Object.keys(SPR).map(async (k) => { const [a, b] = await Promise.all([load(k + '_spring'), load(k + '_winter')]); if (a) imgs[k] = [a, b || a]; })); const { tx: atlas, out: sp } = pack(gl, imgs);
  const target = (ifmt, fmt, ty, w, h, f = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, ty, null); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, f); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); return t; };
  const { nx, ny } = o, cam = { x: o.w / 2, y: o.h * .52, z: .6, dist: 30, pitch: 40, fov: 27, light: 'dawn', ...o.cam }; let VP, eye, right, upv, fwd, F = null;
  // 下ごしらえの絵。地図が画面より広い時は、見えている範囲（win）だけを受け持つ
  const small = o.w <= 26, WW = small ? o.w : Math.min(o.w, 38), WH = small ? o.h : Math.min(o.h, 27), PW = small ? 448 : 560, PH = Math.round(PW * WH / WW), fbo = (ts) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; }, PT = Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => ['P' + i, target(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, PW, PH)])), fa = fbo([PT.P0, PT.P3, PT.P5]), fb = fbo([PT.P1, PT.P2, PT.P4]);
  let win = [0, 0, WW, WH], TT = null; // TT：地面と水を描く画布
  const terrain = (w, h) => { if (TT && TT.w === w && TT.h === h) return; if (TT) { gl.deleteTexture(TT.c); gl.deleteTexture(TT.d); gl.deleteFramebuffer(TT.f); } const c = target(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, w, h), d = target(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, w, h, gl.NEAREST), f = fbo([c]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); TT = { w, h, c, d, f }; };
  const buf = (d, u = gl.STATIC_DRAW, ty = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(ty, b); gl.bufferData(ty, d, u); return b; };
  const vao = (fn) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); fn(); gl.bindVertexArray(null); return v; }, attr = (b, i, n, st = 0, off = 0, div = 0) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, off); gl.vertexAttribDivisor(i, div); };
  const quadB = buf(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])), quad = vao(() => attr(quadB, 0, 2));
  // 網の束：1束は CN×CN のマス。手前から並べて、隠れる所の塗りを減らす
  const CN = 40, CX = Math.max(1, Math.round(o.w / 4.4)), CS = o.w / CX, CY = Math.max(1, Math.round(o.h / CS)), CT = o.h / CY, cv = new Float32Array((CN + 1) ** 2 * 2); for (let j = 0, k = 0; j <= CN; j++) for (let i = 0; i <= CN; i++) { cv[k++] = i / CN; cv[k++] = j / CN; }
  const grid = (n, s) => { const a = []; for (let j = n - s; j >= 0; j -= s) for (let i = 0; i < n; i += s) { const k = j * (n + 1) + i; a.push(k, k + s, k + s * (n + 1), k + s, k + s + s * (n + 1), k + s * (n + 1)); } return new Uint16Array(a); }, ixF = grid(CN, 1), ixC = grid(CN, CN / 4), cvB = buf(cv), ioB = buf(new Float32Array(CX * CY * 2), gl.DYNAMIC_DRAW), mesh = (ix) => vao(() => { attr(cvB, 0, 2); attr(ioB, 1, 2, 0, 0, 1); buf(ix, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER); }), mF = mesh(ixF), mC = mesh(ixC);
  // 升目の外：4つの帯。地図に近いほど細かい
  const ext = o.sea ? [70, 60] : [18, 34], far = (() => { const v = [], ix = [], out2 = (e, n) => Array.from({ length: n + 1 }, (_, i) => e * (i / n) ** 1.8), CYh = o.h, strip = (xs, ys) => { const b = v.length / 2; for (const y of ys) for (const x of xs) v.push(x, y); const n = xs.length; for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < n - 1; i++) { const k = b + j * n + i; ix.push(k, k + 1, k + n, k + 1, k + n + 1, k + n); } }, nI = o.sea ? 24 : CX * CN, xi = Array.from({ length: nI + 1 }, (_, i) => o.w * i / nI), nJ = o.sea ? 16 : CY * CN, yi = Array.from({ length: nJ + 1 }, (_, i) => CYh * i / nJ), ex = out2(ext[0], 36), ey = out2(ext[1], 36), L = ex.map((e) => -e).reverse(), R = ex.map((e) => o.w + e), wide = [...L, ...xi.slice(1, -1), ...R]; strip(wide, ey.map((e) => -e).reverse()); strip(wide, ey.map((e) => CYh + e)); strip(L, yi); strip(R, yi); return { n: ix.length, v: vao(() => { attr(buf(new Float32Array(v)), 0, 2); gl.disableVertexAttribArray(1); buf(new Uint32Array(ix), gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER); }) }; })();
  const IN = 24; let cap = 1024, inst = new Float32Array(cap * IN), nI = 0; const inB = buf(inst, gl.DYNAMIC_DRAW), iV = vao(() => { attr(quadB, 0, 2); for (let i = 0; i < 6; i++) attr(inB, i + 1, 4, IN * 4, i * 16, 1); }), put = (...v) => { if (nI === cap) { cap *= 2; const n = new Float32Array(cap * IN); n.set(inst); inst = n; } inst.set(v, nI++ * IN); };
  const TA = gl.createTexture(), TB = gl.createTexture(), TC = gl.createTexture(), pa = new Float32Array(nx * ny * 4), pb = new Float32Array(nx * ny * 4), pc = new Uint8Array(nx * ny * 4), wetness = new Float32Array(nx * ny), chunk = Array.from({ length: CX * CY }, (_, i) => ({ i: i % CX, j: i / CX | 0 }));
  const up = (t, px, ty = gl.FLOAT) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ty === gl.FLOAT ? gl.RGBA16F : gl.RGBA8, nx, ny, 0, gl.RGBA, ty, px); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); };
  function view() { const a = canvas.width / canvas.height, p = cam.pitch * Math.PI / 180, k = Math.max(1, 1.80 / a); eye = [cam.x, cam.z + Math.sin(p) * cam.dist * k, cam.y + Math.cos(p) * cam.dist * k]; fwd = norm([0, -Math.sin(p), -Math.cos(p)]); right = [1, 0, 0]; upv = cross(right, fwd);
    const f = 1 / Math.tan(cam.fov * Math.PI / 360), n = 1, z = 140, pr = new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]);
    const vw = new Float32Array([right[0], upv[0], -fwd[0], 0, right[1], upv[1], -fwd[1], 0, right[2], upv[2], -fwd[2], 0, -dot3(right, eye), -dot3(upv, eye), dot3(fwd, eye), 1]); VP = mul(pr, vw); }
  const at = (a, x, y) => { const u = Math.max(0, Math.min(nx - 1.001, x / o.w * nx - .5)), v = Math.max(0, Math.min(ny - 1.001, y / o.h * ny - .5)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * nx + i; return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + nx] * (1 - f) + a[k + nx + 1] * f) * g; };
  // 画面に見えているのと同じ高さ（地面＋雪＋氷）。FS_A と同じ計算をする
  const wob = (x, y) => { const u = (((x * .11) % 1 + 1) % 1) * 256 - .5, v = (((y * .11) % 1 + 1) % 1) * 256 - .5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, P = (a, b, c) => wt[((b & 255) * 256 + (a & 255)) * 4 + c]; return [0, 1].map((c) => (((P(i, j, c) * (1 - f) + P(i + 1, j, c) * f) * (1 - g) + (P(i, j + 1, c) * (1 - f) + P(i + 1, j + 1, c) * f) * g) / 255 - .5) * .34 * WARP * sstep(0, 1.2, Math.min(x, y, o.w - x, o.h - y))); };
  const w4 = (f) => { const a = [(1 - f) ** 3 / 6, (4 - 6 * f * f + 3 * f ** 3) / 6, 0, f ** 3 / 6]; a[2] = 1 - a[0] - a[1] - a[3]; return a; }, sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const smooth = (x, y) => { if (!F) return 0; const [dx, dy] = wob(x, y), u = Math.max(.004, Math.min(.996, (x + dx) / o.w)) * nx - .5, v = Math.max(.004, Math.min(.996, (y + dy) / o.h)) * ny - .5, i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, a = w4(fx), b = w4(fy), K = (p, q) => Math.max(0, Math.min(ny - 1, j + q - 1)) * nx + Math.max(0, Math.min(nx - 1, i + p - 1)), all = (k) => F.H[k] + F.S[k] + F.I[k]; let s = 0, lo = 1e9, hi = -1e9;
    for (let q = 0; q < 4; q += 2) for (let p = 0; p < 4; p += 2) { const A = a[p] + a[p + 1], B = b[q] + b[q + 1]; let h = 0; for (let e = 0; e < 2; e++) for (let f = 0; f < 2; f++) { const k = K(p + e, q + f), w = a[p + e] * b[q + f]; s += all(k) * w; h += F.H[k] * w / (A * B); } lo = Math.min(lo, h); hi = Math.max(hi, h); }
    const k = CRISP * sstep(.16, .5, hi - lo); if (k > 0) { const f = sstep(0, 1, fx), g = sstep(0, 1, fy); s += ((all(K(1, 1)) * (1 - f) + all(K(2, 1)) * f) * (1 - g) + (all(K(1, 2)) * (1 - f) + all(K(2, 2)) * f) * g - s) * k; } return s; };
  const ray = (px, py) => { view(); const a = canvas.clientWidth / canvas.clientHeight, f = Math.tan(cam.fov * Math.PI / 360), X = (px / canvas.clientWidth * 2 - 1) * f * a, Y = (1 - py / canvas.clientHeight * 2) * f; return [0, 1, 2].map((i) => fwd[i] + right[i] * X + upv[i] * Y); };
  // 画面の点 → 高さ z の水平な面との交点
  const toPlane = (px, py, z) => { const d = ray(px, py), s = (z - eye[1]) / d[1]; return [eye[0] + d[0] * s, eye[2] + d[2] * s]; };
  // 景色の中の点 → 画面の点（案内の印や字を、物のそばに出すため）
  const toScreen = (x, y, z) => { view(); const c = [0, 1, 3].map((r) => VP[r] * x + VP[4 + r] * z + VP[8 + r] * y + VP[12 + r]); return [(c[0] / c[2] * .5 + .5) * canvas.clientWidth, (.5 - c[1] / c[2] * .5) * canvas.clientHeight]; };
  const top = (x, y) => F ? at(F.H, x, y) + at(F.S, x, y) : 0;
  function set(f) { F = f; const { H, S, W, I, VX, VY, G, L, D, C } = f;
    for (let i = 0, k = 0; i < nx * ny; i++, k += 4) { const w = W[i], h = H[i]; let q = wetness[i] - .004; if (w > .02) q = 1; if (o.sea) { const e = 1.3 - (h - (o.shore ?? 0)) * 4; if (e > q) q = e > 1 ? 1 : e; } wetness[i] = q > 0 ? q : 0; pa[k] = h; pa[k + 1] = S[i]; pa[k + 2] = w; pa[k + 3] = I[i]; pb[k] = VX ? VX[i] : 0; pb[k + 1] = VY ? VY[i] : 0; pb[k + 2] = G ? G[i] : 1; pb[k + 3] = wetness[i]; pc[k] = L ? L[i] * 255 : 255; pc[k + 1] = D ? D[i] * 255 : 0; pc[k + 2] = C ? C[i] * 255 : 0; }
    for (const c of chunk) { const e = 2, x0 = Math.max(0, Math.floor(c.i * CS / o.w * nx) - e), x1 = Math.min(nx - 1, Math.ceil((c.i + 1) * CS / o.w * nx) + e), y0 = Math.max(0, Math.floor(c.j * CT / o.h * ny) - e), y1 = Math.min(ny - 1, Math.ceil((c.j + 1) * CT / o.h * ny) + e); let lo = 1e9, hi = -1e9, wet = false, ice = false; for (let y = y0; y <= y1; y++) for (let x = x0, i = y * nx + x0; x <= x1; x++, i++) { const h = H[i], t = h + S[i] + W[i] + I[i]; if (h < lo) lo = h; if (t > hi) hi = t; if (W[i] > .008 || I[i] > .008) wet = true; if (I[i] > .008) ice = true; } c.lo = lo; c.hi = Math.max(hi, -.1); c.land = !o.sea || hi > -.9; c.wet = wet || (o.sea && lo < -.12); c.flat = !c.land && !ice; }
    up(TA, pa); up(TB, pb); up(TC, pc, gl.UNSIGNED_BYTE); }
  const seen = (x0, x1, z0, z1, y0, y1) => { let l = 1, r = 1, b = 1, t = 1, n = 1; for (const x of [x0, x1]) for (const z of [z0, z1]) for (const y of [y0, y1]) { const X = VP[0] * x + VP[4] * z + VP[8] * y + VP[12], Y = VP[1] * x + VP[5] * z + VP[9] * y + VP[13], w = VP[3] * x + VP[7] * z + VP[11] * y + VP[15]; if (X > -w) l = 0; if (X < w) r = 0; if (Y > -w) b = 0; if (Y < w) t = 0; if (w > 0) n = 0; } return !(l || r || b || t || n); };
  function render(t, { props = [], fires = [], ring, dots = [], lights = [] } = {}) {
    const dpr = Math.min(devicePixelRatio || 1, 2) * (api.scale || 1), W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr), q = Math.min(1, api.quality) * Math.min(dpr > 1.3 ? .8 : 1, Math.sqrt(1.25e6 / (W * H))), /* 広い画面では、地面だけを少し粗く描いて引きのばす */ TW = Math.max(16, Math.round(W * q)), TH = Math.max(16, Math.round(H * q)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } view();
    if (!small) { // 見えている範囲。升目の刻みにそろえて動かす（ちらつかない）
      const f = Math.tan(cam.fov * Math.PI / 360), a = W / H, c = []; for (const [X, Y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const d = [0, 1, 2].map((i) => fwd[i] + right[i] * X * f * a + upv[i] * Y * f); for (const z of [-.2, 5.5]) { const s = (z - eye[1]) / Math.min(-.12, d[1]); c.push([eye[0] + d[0] * s, eye[2] + d[2] * s]); } } const fit = (m, n, W2, full, px) => Math.round(Math.max(0, Math.min(full - W2, (m + n) / 2 - W2 / 2)) / px) * px; win = [fit(Math.min(...c.map((v) => v[0])), Math.max(...c.map((v) => v[0])), WW, o.w, WW / PW), fit(Math.min(...c.map((v) => v[1])), Math.max(...c.map((v) => v[1])), WH, o.h, WH / PH), WW, WH]; }
    const LW = LIGHTS[cam.warm], L0 = LIGHTS[cam.light], L1 = LIGHTS[cam.to] || L0, L = Object.fromEntries(Object.keys(L0).map((k) => [k, L0[k].map((v, i) => v + (L1[k][i] - v) * (cam.mix || 0))])), sun = norm(L.sun), fl = new Float32Array(48), near = (v) => v.x > win[0] - 3 && v.x < win[0] + WW + 3 && v.y > win[1] - 3 && v.y < win[1] + WH + 3; let nf = 0; for (const v of lights) if (nf < 12 && near(v)) fl.set([v.x, v.z, v.y, -v.w], nf++ * 4); const hot = fires.filter((f) => !f.steam && !f.unlit && near(f)).sort((a, b) => b.s - a.s); hot.forEach((f, i) => { if (nf < 12) fl.set([f.x, (f.z ?? top(f.x, f.y)) + .4 * f.s, f.y, f.s * (1.7 + .35 * Math.sin(t * 11 + i * 2.1))], nf++ * 4); });
    const cm = { VP, nfire: nf, isle: o.sea && o.isle !== false ? 1 : 0, clear: cam.clear || 0, fogk: Math.max(1, cam.dist * Math.max(1, 1.80 / (W / H)) / 27), res: [TW, TH], size: [o.w, o.h], win, grid: [nx, ny], A: TA, B: TB, C: TC, tile, crackT, grass, rock, earth, eye, sun, sunC: L.sunC, skyC: L.skyC, fogC: L.fogC, sunW: LW ? LW.sunC : L.sunC, skyW: LW ? LW.skyC : L.skyC, edgeL: cam.edge || 0, T: t % 600, fire: fl, ring: ring ? [ring.x, ring.y, ring.r, ring.a ?? 1] : [0, 0, 0, 0], ringC: ring?.hot ? [1, .62, .25] : [.80, .94, 1], sea: o.sea ? 1 : 0, pre: [PW, PH], ...PT, R: right, U: upv, atlas };
    const cam3 = { ...cm, R: right, U: upv, D: fwd, asp: W / H, tanf: Math.tan(cam.fov * Math.PI / 360) };
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(quad); gl.viewport(0, 0, PW, PH); gl.bindFramebuffer(gl.FRAMEBUFFER, fa); use('prea', cm); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); use('preb', cm); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    terrain(TW, TH); gl.bindFramebuffer(gl.FRAMEBUFFER, TT.f); gl.viewport(0, 0, TW, TH); gl.depthMask(true); gl.clearColor(.0, .05, .09, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (cam.pitch - cam.fov / 2 < 20) { use('sky', cam3); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.enable(gl.DEPTH_TEST);
    // 見えている束だけを、手前から
    const vis = chunk.filter((c) => c.i * CS < win[0] + WW + .01 && (c.i + 1) * CS > win[0] - .01 && c.j * CT < win[1] + WH + .01 && (c.j + 1) * CT > win[1] - .01 && seen(c.i * CS, (c.i + 1) * CS, c.lo, c.hi, c.j * CT, (c.j + 1) * CT)).sort((a, b) => b.j - a.j), nearCh = (nm, w, list) => { for (const [m, n, l] of [[mF, ixF.length, list.filter((c) => !c.flat)], [mC, ixC.length, list.filter((c) => c.flat)]]) { if (!l.length) continue; gl.bindBuffer(gl.ARRAY_BUFFER, ioB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(l.flatMap((c) => [c.i * CS, c.j * CT]))); use(nm, { ...cm, water: w, far: 0, cs: [CS, CT] }); gl.bindVertexArray(m); gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0, l.length); } };
    const c4 = [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => { const f = Math.tan(cam.fov * Math.PI / 360), d = [0, 1, 2].map((i) => fwd[i] + right[i] * (x / W * 2 - 1) * f * W / H + upv[i] * (1 - y / H * 2) * f), s = (-.2 - eye[1]) / Math.min(-.01, d[1]); return [eye[0] + d[0] * s, eye[2] + d[2] * s]; }), beyond = c4.some((c) => c[0] < 0 || c[1] < 0 || c[0] > o.w || c[1] > o.h), farMesh = (nm, w) => { if (!beyond) return; use(nm, { ...cm, water: w, far: 1, cs: [1, 1] }); gl.bindVertexArray(far.v); gl.vertexAttrib2f(1, 0, 0); gl.drawElements(gl.TRIANGLES, far.n, gl.UNSIGNED_INT, 0); };
    nearCh('ground', 0, vis.filter((c) => c.land)); if (!o.sea || cam.pitch - cam.fov / 2 < 24) farMesh('ground', 0);
    // 物を並べる：奥から手前へ。1つの表にまとめて送る
    nI = 0; let ghostI = -1; const list = []; for (const v of props) { const m = sp[v.k]; if (!m || !(v.y < 0 || near(v))) continue; list.push([v.y, 0, v, m]); } for (let i = 0; i < fires.length; i++) if (near(fires[i])) list.push([fires[i].y, fires[i].steam ? 2 : 1, fires[i], i]); const soft = []; for (const v of dots) { if (!near(v)) continue; if (v.r > .3) soft.push(v); else list.push([v.y + .01, 3, v]); } list.sort((a, b) => a[0] - b[0]);
    const sl = Math.min(2.2, Math.hypot(sun[0], sun[2]) / sun[1] * .72), sd = norm([-sun[0], 0, -sun[2]]);
    for (const [, k, v, m] of list) {
      if (k === 0) { const [w, h, ft, n = 1] = SPR[v.k], s = v.s || 1, z = v.z ?? top(v.x, v.y), fr = ((Math.round(v.f || 0) % n) + n) % n, a = m.uv[0][fr], b = m.uv[1][fr], tl = m.t, L2 = h * sl * s, ze = v.low || v.y < 0 ? z : top(v.x + sd[0] * L2, v.y + sd[2] * L2), wl = F && F.W && v.y > 0 ? at(F.W, v.x, v.y) : 0; if (v.ghost) ghostI = nI; put(v.x, z, v.y, 0, (tl[0] - .5) * w * s, (tl[1] - ft) * h * s, tl[2] * w * s, tl[3] * h * s, ...a, b[0] - a[0], b[1] - a[1], v.snow ?? Math.min(1, at(F.S, v.x, v.y) * 9), v.warm || 0, v.water ?? (wl > .04 ? at(F.H, v.x, v.y) + wl : -99), v.sway ?? (SWAY[v.k] || 0), Math.max(-1.2, Math.min(1.2, ze - z)) / (h * s), v.low || v.y < 0 || v.noshadow ? 0 : 1, v.alpha ?? 1, 0, 0, 0); }
      else if (k === 3) put(v.x, v.z, v.y, 3, -v.r, -v.r, v.r * 2, v.r * 2, 0, 0, 0, 0, ...v.c, 0, 0, 0, 0, 0, 0, 0, 0); else { const s = v.s, z = v.z ?? top(v.x, v.y), ft = v.steam ? .3 : .06; put(v.x, z, v.y, k, -.75 * s, -ft * 1.7 * s, 1.5 * s, 1.7 * s, 0, 0, 0, 0, m * .137 % 1, v.steam || 0, v.violet ? 1 : 0, 0, 0, 0, 0, 0, 0, 0, 0, 0); } }
    const n0 = nI; for (const v of soft) put(v.x, v.z, v.y, 3, -v.r, -v.r, v.r * 2, v.r * 2, 0, 0, 0, 0, ...v.c, 0, 0, 0, 0, 0, 0, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, inB); if (inB.cap !== cap) { gl.bufferData(gl.ARRAY_BUFFER, inst, gl.DYNAMIC_DRAW); inB.cap = cap; } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, nI * IN);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); if (n0) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-14, -4200); use('shadow', cm); gl.bindVertexArray(iV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n0); gl.disable(gl.POLYGON_OFFSET_FILL); }
    nearCh('water', 1, vis.filter((c) => c.wet)); if (o.sea) farMesh('water', 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.depthMask(true); gl.depthFunc(gl.ALWAYS); gl.bindVertexArray(quad); use('comp', { col: TT.c, dep: TT.d, res: [W, H], tres: [TW, TH] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND); gl.depthMask(false); gl.bindVertexArray(iV); use('spr', { ...cm, res: [W, H], ghost: 0 }); if (n0) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n0); const shift = (n) => { gl.bindBuffer(gl.ARRAY_BUFFER, inB); for (let i = 0; i < 6; i++) gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, IN * 4, i * 16 + n * IN * 4); };
    if (ghostI >= 0) { shift(ghostI); gl.depthFunc(gl.GREATER); gl.uniform1f(P.spr.u.ghost.at, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); gl.uniform1f(P.spr.u.ghost.at, 0); gl.depthFunc(gl.LEQUAL); shift(0); } // 旅人が崖や岸のかげに入ったら、姿を透かして見せる
    if (nI > n0) { gl.disable(gl.DEPTH_TEST); shift(n0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nI - n0); shift(0); gl.enable(gl.DEPTH_TEST); }
    gl.bindVertexArray(null); gl.depthMask(true);
  }
  // 画面の点 → 地面の点（高さをたどって求める）
  function toGround(px, py) { const d = norm(ray(px, py)); let s = (eye[1] - 7) / -d[1]; for (let i = 0; i < 400; i++) { const p = eye.map((v, k) => v + d[k] * s); if (p[1] <= top(p[0], p[2])) return [p[0], p[2]]; s += .06; } return [cam.x, cam.y]; }
  const isleTop = () => 2.75; const api = { smooth, toPlane, toScreen, set, render, cam, isleTop, toGround, top, SPR, quality: +(new URLSearchParams(location.search).get('q') || 1) }; return api;
}
