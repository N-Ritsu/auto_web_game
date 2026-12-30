// 升目の値（地面の高さ・水・氷・雪）から、谷の景色を描く。焼いた面の絵は使わないので、地形をどう変えてもそのまま描ける
// createTerra(canvas, { w, h, nx, ny, img }) → { set(fields), render(t, {props, fires, ring, cam}) , toGround(px, py) , cam }
//   w,h：広さ（1 = 1マス分の長さ）、nx,ny：升目の数。fields：H 地面 / S 雪 / W 水 / I 氷 / VX VY 流れ / G 草（0〜1）。どれも Float32Array(nx*ny)、高さの単位は広さと同じ
//   props：[{ k:'pine', x, y, s, f, z }]、fires：[{ x, y, s }]、ring：{ x, y, r }
const V = `#version 300 es
precision highp float;precision highp sampler2D;
uniform mat4 VP;uniform vec2 size,ext;uniform sampler2D A,B;uniform vec2 grid;`;
const COMMON = `
#define SEAZ -.14

vec4 cub(sampler2D t,vec2 uv,vec2 n){vec2 p=uv*n-.5,f=fract(p);p-=f;vec2 f2=f*f,f3=f2*f,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,s0=w0+w1,s1=w2+w3,o0=(p-.5+w1/s0)/n,o1=(p+1.5+w3/s1)/n;
return (texture(t,vec2(o0.x,o0.y))*s0.x+texture(t,vec2(o1.x,o0.y))*s1.x)*s0.y+(texture(t,vec2(o0.x,o1.y))*s0.x+texture(t,vec2(o1.x,o1.y))*s1.x)*s1.y;}
uniform sampler2D tile;uniform float sea;
float hill(vec2 p){float a=0.,k=1.;for(int i=0;i<4;i++){a+=k*(textureLod(tile,p*.028,0.).b-.5);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;k*=.5;}return a;}
// 升目の外は、遠くの山なみへ続く
uniform float isle;
float far2(vec2 g,vec2 c,vec2 k,float t){float d=length((g-c)*k)+hill(g*1.5+c)*.22;float h=t*smoothstep(1.,.12,d);float q=h*.95,f=fract(q);return d>1.15?0.:(floor(q)+smoothstep(.55,.95,f))/.95+smoothstep(1.12,.96,d)*1.15;}
float outer(vec2 g){if(sea>.5)return isle>0.&&g.y<-3.?max(far2(g,vec2(3.5,-14.),vec2(.125,.24),3.9),far2(g,vec2(23.,-20.),vec2(.12,.24),2.7)):0.;vec2 o=max(max(-g,g-size),0.);float back=max(-g.y,0.),side=o.x,front=max(g.y-size.y,0.);float d=length(vec2(side,back));
 return smoothstep(0.,9.,d)*(4.6+9.*hill(g*.55))*(.35+.65*smoothstep(0.,10.,back+side*.7))+back*.16-front*.35+smoothstep(0.,3.,side)*.6;}
`;
const VS_G = V + COMMON + `in vec2 p;uniform float water;uniform sampler2D P0;out vec3 P;out vec2 uv;
void main(){vec2 g=mix(-ext,size+ext,p);if(sea<.5){g.y=max(g.y,-13.);g.x=clamp(g.x,-15.,size.x+15.);}uv=g/size;vec4 a=textureLod(P0,clamp(uv,.004,.996),0.);float inn=step(0.,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
 float away=(1.-sea)*smoothstep(0.,2.4,length(max(max(-g,g-size),0.)));a.r=mix(a.r,1.6+(size.y-clamp(g.y,0.,size.y))*.05,away);a.gba*=(1.-sea)<.5?1.:step(max(max(-g.x,g.x-size.x),max(-g.y,g.y-size.y)),0.);float z=a.r+a.g+outer(g);if(water>.5&&sea>.5){float zl=a.r+a.g+a.b+a.a;z=a.b+a.a>.012?max(zl,SEAZ):SEAZ;}else if(water>.5)z=a.r+a.g+a.b+a.a-.012-(1.-smoothstep(.0,.05,a.b+a.a))*.06+(sea>.5?0.:outer(g));P=vec3(g.x,z,g.y);gl_Position=VP*vec4(P,1.);}`;
const LIGHT = `
uniform vec2 res;uniform vec3 eye,sun,sunC,skyC,fogC;uniform float T;uniform vec4 ring;uniform vec3 ringC;uniform vec4 fire[12];uniform float nfire,clear,fogk;
float hgt(vec2 g){vec2 q=clamp(g/size,.004,.996);vec4 a=textureLod(A,q,0.);float away=(1.-sea)*smoothstep(0.,2.4,length(max(max(-g,g-size),0.)));return mix(a.r+a.g,1.6+(size.y-clamp(g.y,0.,size.y))*.05,away)+outer(g);}
float shade(vec3 P){float s=1.;for(int i=1;i<=14;i++){float d=.10*float(i)*(1.+.17*float(i));vec3 q=P+sun*d;float k=(q.y-hgt(q.xz))/d;s=min(s,.5+k*(1.6+5.4/(1.+float(i)*.35)));}return smoothstep(0.,1.,s);}
vec3 glow(vec3 P,vec3 N){vec3 c=vec3(0);for(int i=0;i<int(nfire);i++){vec3 d=fire[i].xyz-P;float r=length(d);c+=vec3(1.,.36,.08)*abs(fire[i].w)*.62*max(0.,dot(N,d/r)*.6+.4)/(1.+r*r*(fire[i].w<0.?.22:1.6));}return c;}
vec3 fin(vec3 c,vec3 P){float d=length(P-eye)/fogk;float far=max(smoothstep(27.,50.,d)*(1.-.62*clear),smoothstep(46.,84.,d)),mist=smoothstep(1.6,-.6,P.y-.25*textureLod(tile,P.xz*.03+vec2(T*.004,0.),0.).b*4.)*smoothstep(21.,38.,d);vec3 v=normalize(P-eye);
 vec3 fc=mix(fogC,sunC*.42,pow(max(dot(v,sun),0.),3.)*.8);c=mix(c,fc,clamp(far*.97+mist*.10,0.,.985));c*=1.05;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));vec2 q=gl_FragCoord.xy/res;c+=sunC*vec3(.060,.045,.030)*smoothstep(.95,.0,length((q-vec2(.02,1.02))*vec2(1.,.9)));c*=1.-.38*smoothstep(.42,.98,length((q-.5)*vec2(1.05,1.15))*1.2);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.04);return c;}`;
// 下ごしらえ：なめらかにした値・傾き・影を、升目の上でまとめて計算しておく（画面の1点ごとに計算すると重い）
const VS_P = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p*2.-1.,0.,1.);}`;
const FS_P = V + COMMON + LIGHT + `uniform vec2 pre;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;layout(location=3) out vec4 o3;
void main(){vec2 q=gl_FragCoord.xy/pre,g=q*size;q=clamp(q,.004,.996);vec4 a=cub(A,q,grid);float e=.09;vec2 qe=vec2(e)/size;
 #define HH(d) cub(A,clamp(q+d*qe,.004,.996),grid)
 vec4 l=HH(vec2(-1,0)),r=HH(vec2(1,0)),u=HH(vec2(0,-1)),d=HH(vec2(0,1));vec3 N0=normalize(vec3(l.r-r.r,2.*e,u.r-d.r)),Ns=normalize(vec3(l.r+l.g-r.r-r.g,2.*e,u.r+u.g-d.r-d.g));
 float sh=shade(vec3(g.x,a.r+a.g+a.b*.6+a.a+.04,g.y));o0=a;o1=vec4(N0.xz,sh,(l.r+r.r+u.r+d.r)*.25-a.r);o2=vec4(Ns.xz,(dot(r,vec4(1.))-dot(l,vec4(1.)))/(2.*e),(dot(d,vec4(1.))-dot(u,vec4(1.)))/(2.*e));o3=cub(B,q,grid);}`;
const FS_G = V + COMMON + LIGHT + `in vec3 P;in vec2 uv;uniform sampler2D grass,rock,earth,P0,P1,P2,P3;out vec4 o;
void main(){vec2 g=P.xz,q=clamp(uv,.004,.996);vec4 a=texture(P0,q);if(sea>.5&&P.y<-.88)discard;vec2 px=max(abs(dFdx(g)),abs(dFdy(g)));float LD=log2(max(px.x,px.y)*512./3.+.0001)-.6;vec4 b=texture(P3,q),n0=texture(P1,q),ns=texture(P2,q);float away=(1.-sea)*smoothstep(0.,2.4,length(max(max(-g,g-size),0.))),keep=1.-away;a.gba*=sea>.5?1.:step(max(max(-g.x,g.x-size.x),max(-g.y,g.y-size.y)),0.);b.w*=keep;b.z=mix(b.z,.75,away);
 vec3 N0=vec3(n0.x,sqrt(max(.01,1.-dot(n0.xy,n0.xy))),n0.y),Ns=vec3(ns.x,sqrt(max(.01,1.-dot(ns.xy,ns.xy))),ns.y);float sh=n0.z,cav=n0.w;
 if(max(max(-g.x,g.x-size.x),max(-g.y,g.y-size.y))>0.){float e=.2;N0=normalize(vec3(outer(g-vec2(e,0))-outer(g+vec2(e,0)),2.*e,outer(g-vec2(0,e))-outer(g+vec2(0,e))));Ns=N0;sh=1.;cav=0.;}
 vec4 n1=texture(tile,g*.19),n2=texture(tile,g*.83+.3);
 float sl=1.-N0.y,rk=smoothstep(.20,.36,sl+(n1.b-.5)*.16+(n2.b-.5)*.10);
 vec3 gr=vec3(0),gr2=vec3(0);if(rk<1.){gr=textureLod(grass,g/3.,LD).rgb;gr*=gr;gr2=textureLod(grass,g/6.1+.37,LD-1.).rgb;gr2*=gr2;}gr=mix(gr,gr2,.5);gr=mix(gr,vec3(.075,.115,.022),.45)*1.75;float big=texture(tile,g*.045).b;gr*=mix(vec3(1.22,1.06,.80),vec3(.72,.92,.86),smoothstep(.36,.66,big));float dry=1.-clamp(b.z,0.,1.);gr=mix(gr,mix(gr,vec3(dot(gr,vec3(.4,.6,.1))),.35)*vec3(2.15,1.42,.62),smoothstep(.12,.85,dry+(n2.b-.5)*.35)*step(b.z,1.));float cold=smoothstep(.25,-.75,b.z);
 vec3 ea=vec3(0);if(b.w>.05&&rk<1.){ea=textureLod(earth,g/3.,LD).rgb;ea*=ea;if(sea>.5){float sd=smoothstep(.40,.56,texture(tile,g*.075+.15).b+.10*n2.b);vec4 rp=texture(tile,vec2(g.x*.30,g.y*1.3));ea=mix(ea,vec3(.33,.245,.155)*(.80+.42*rp.b),sd*.92);}ea*=mix(1.22,.78,clamp(b.z,0.,1.));}
 vec3 w3=pow(abs(N0),vec3(3.));w3/=w3.x+w3.y+w3.z;vec3 ro=vec3(0);if(rk>0.){vec3 r1=vec3(0),r2=r1,r3=r1;if(w3.y>.03)r1=textureLod(rock,g/3.2,LD).rgb;if(w3.x>.03)r2=textureLod(rock,vec2(g.y,P.y*1.25)/3.2,LD).rgb;if(w3.z>.03)r3=textureLod(rock,vec2(g.x,P.y*1.25)/3.2,LD).rgb;ro=r1*r1*w3.y+r2*r2*w3.x+r3*r3*w3.z;}float band=texture(tile,vec2((g.x+g.y)*.022,P.y*.55)).b;ro*=.55+.80*smoothstep(.3,.7,band);ro*=vec3(1.04,.97,.88);ro*=mix(vec3(1.),vec3(.80,.95,.62),smoothstep(.5,.75,n1.b)*.6);
 float wet=smoothstep(.0,.05,a.b+a.a),near=smoothstep(.02,.0,abs(a.b-.0))*0.;
 float bank=clamp(b.w,0.,1.);
 vec3 c=mix(gr,ea,smoothstep(.35,.65,bank+(n2.b-.5)*.5));c=mix(c,ro,rk);c*=mix(1.,.55,max(wet,bank*.6));c*=mix(vec3(1.),vec3(.62,.66,.74),smoothstep(.05,.35,cav)*1.6*(1.-rk));
 float burn=0.;for(int i=0;i<int(nfire);i++)burn=max(burn,step(0.,fire[i].w)*smoothstep(1.,.25,length(fire[i].xz-g)+(n2.b-.5)*.7));c*=mix(vec3(1.),vec3(.16,.12,.10),burn*.9);
 c=mix(c,dot(c,vec3(.3,.5,.2))*vec3(.62,.86,1.25),cold*.85);
 vec3 N=N0;N=normalize(N+vec3(n2.r-.5,0.,n2.g-.5)*mix(.35,1.1,rk));
 float sn=smoothstep(.015,.07,a.g-(n2.b-.5)*.05-(1.-smoothstep(.55,.8,N0.y))*.10);
 float peak=smoothstep(6.0,8.2,P.y+(n1.b-.5)*2.4)*smoothstep(.55,.80,N0.y+.1*n2.b)*step(.0,length(max(max(-g,g-size),0.))-.4);sn=max(sn,peak);
 vec4 s3=texture(tile,g*1.9+.2),s4=texture(tile,vec2(g.x*.35+g.y*.12,g.y*1.1));vec3 sc=mix(vec3(.30,.37,.50),vec3(.52,.55,.60),smoothstep(.30,.70,s4.b*.6+n2.b*.4))*(.80+.40*s3.b);N=normalize(mix(N,Ns+vec3(n1.r-.5,0.,n1.g-.5)*.55+vec3(s4.r-.5,0.,s4.g-.5)*1.3+vec3(s3.r-.5,0.,s3.g-.5)*.55,sn));c=mix(c,sc,sn);
 float nl=max(dot(N,sun),0.);
 float ao=clamp(1.-cav*7.,.45,1.15);
 vec3 lit=sunC*nl*sh+skyC*(.55+.45*N.y)*ao+sunC*.10*max(0.,dot(N,normalize(vec3(-sun.x,.2,-sun.z))))+glow(P,N);
 c*=lit;c+=sn*sunC*.55*pow(max(0.,dot(N,normalize(sun+normalize(eye-P)))),24.)*sh*smoothstep(.62,.9,texture(tile,g*3.1).a);
 c+=(1.-rk)*(1.-sn)*gr*sunC*.35*pow(max(0.,dot(normalize(P-eye),sun)),2.)*sh; // 逆光で草が透ける
 if(ring.z>0.){float m=length(g-ring.xy)-ring.z;c=mix(c,ringC*2.6,exp(-abs(m)*16.)*.8*ring.w+smoothstep(0.,-.8,m)*.02);}
 o=vec4(fin(c,P),1.);}`;
const FS_W = V + COMMON + LIGHT + `in vec3 P;in vec2 uv;out vec4 o;uniform sampler2D crackT,P0,P1,P2,P3;
void main(){if(sea<.5&&min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y))<0.)discard;vec2 g=P.xz,q0=clamp(uv,.004,.996);vec4 a=texture(P0,q0);float w=a.b,ic=smoothstep(.02,.08,a.a),D=w+a.a,os=0.;if(sea>.5&&(D<.012||a.r+a.g+D<SEAZ)){os=1.;w=SEAZ-a.r-a.g;D=w;ic*=step(a.r,-.6);}if(D<.010)discard;vec4 b=texture(P3,q0),ns=texture(P2,q0);
 vec2 v=b.xy;float sp=length(v);vec2 dv=v*.55;float ph=fract(T*.55),ph2=fract(T*.55+.5),mx=abs(ph*2.-1.);
 #define FL(s,o1) mix(texture(tile,(g-dv*ph*1.8)*s+o1),texture(tile,(g-dv*ph2*1.8)*s+o1+.37),mx)
 vec4 n1=FL(.16,.0),n2=FL(.42,.21),n3=FL(1.05,.6);
 vec2 gr=ns.zw*(1.-os);
 float rough=smoothstep(.55,2.6,sp),drop=smoothstep(.16,.75,length(gr));
 float open=os*smoothstep(.35,.75,w);if(open>0.){vec4 s1=texture(tile,g*.055+vec2(T*.010,T*.006)),s2=texture(tile,g*.13-vec2(T*.014,-T*.010));gr+=open*((s1.rg-.5)*.55+(s2.rg-.5)*.40);}
 vec2 rip=(n1.rg-.5)*.45+(n2.rg-.5)*.40+(n3.rg-.5)*.18;vec3 N=normalize(vec3(-gr.x,1.,-gr.y)+vec3(-rip.x,0.,-rip.y)*mix(.35,1.3,rough));
 vec3 E=normalize(eye-P);float fr=.03+.97*pow(1.-max(dot(N,E),0.),5.);vec3 R=reflect(-E,N);
 vec3 sky=mix(fogC*.85,skyC*1.1,smoothstep(.0,.8,R.y))+sunC*.35*pow(max(dot(R,sun),0.),6.);
 vec2 sr=vec2(.30)/size;float sh=mix((texture(P1,q0).z*2.+texture(P1,q0+sr*vec2(1.,.4)).z+texture(P1,q0+sr*vec2(-.4,1.)).z+texture(P1,q0-sr*vec2(1.,.4)).z+texture(P1,q0-sr*vec2(-.4,1.)).z)/6.,1.,sea*smoothstep(.0,1.6,length(max(max(-g,g-size),0.))));
 float al=1.-exp(-w*4.2);vec3 deep=mix(vec3(.020,.115,.115),vec3(.006,.045,.070),smoothstep(.2,1.4,w));deep=mix(deep,mix(vec3(.012,.13,.15),vec3(.004,.040,.075),smoothstep(.6,1.,w)),open);vec3 body=deep*(sunC*.55*sh+skyC*1.5);
 vec3 c=body*al;float A1=al;
 c=mix(c,sky,fr);A1=max(A1,fr);float spc=pow(max(dot(N,normalize(sun+E)),0.),260.)*7.*sh;c+=sunC*spc;A1=max(A1,min(1.,spc));
 float foam=smoothstep(.50,.86,(n2.a*.45+n3.a*.25+n1.b*.30)+rough*.30+drop*.40-.20)*max(rough,drop);
 float surf=os*smoothstep(.75,.25,w)*smoothstep(.03,.12,w)*smoothstep(.45,.75,.5+.5*sin(w*16.-T*1.3+n1.b*5.))*smoothstep(.35,.65,n2.a+.2);foam=max(foam,surf*.8);float shore=smoothstep(.10,.02,w)*smoothstep(.01,.03,w)*smoothstep(.35,.7,n2.a+.15*sin(T*2.+w*60.));foam=max(foam,shore*.55);
 float fs=clamp(.55+dot(n2.rg-.5,-sun.xz)*1.6+(n3.b-.5)*.9,0.,1.);vec3 fc=mix(vec3(.32,.42,.50),vec3(.92,.95,.97),fs)*(sunC*.62*max(.25,dot(N,sun))*sh+skyC*.9+glow(P,N));
 c=mix(c,fc,foam);A1=max(A1,foam);
 if(ic>0.){float ck=texture(crackT,g/5.).r;float dp=smoothstep(.05,.7,D+(n1.b-.5)*.3);vec4 t1=texture(tile,g*.21);vec3 ib=mix(vec3(.42,.58,.70),vec3(.07,.20,.32),dp)*(.75+.5*t1.b);ib=mix(ib,vec3(.80,.90,.97),clamp(ck*2.2,0.,1.)*.85);ib*=.80+.45*smoothstep(.55,.9,texture(tile,g*.30).a);
  vec3 Ni=normalize(vec3(-gr.x,1.,-gr.y)+vec3(t1.r-.5,0.,t1.g-.5)*.10);float f2=.05+.6*pow(1.-max(dot(Ni,E),0.),4.);vec3 R2=reflect(-E,Ni);vec3 cc=ib*(sunC*max(dot(Ni,sun),0.)*sh+skyC*1.1+glow(P,Ni));cc=mix(cc,mix(fogC,skyC,.5)*1.1,f2);cc+=sunC*pow(max(dot(Ni,normalize(sun+E)),0.),90.)*1.8*sh;
  float ws=smoothstep(.55,.80,texture(tile,g*.33+.5).b+.15*texture(tile,g*1.1).b);cc=mix(cc,vec3(.55,.62,.72)*(sunC*max(dot(Ni,sun),0.)*sh+skyC),ws*.38);c=mix(c,cc,ic);A1=mix(A1,1.,ic*.96);}
 vec2 nn=texture(P1,q0).xy;float edge=smoothstep(.010,.035,D)*mix(1.,smoothstep(.30,1.0,sp),(1.-os)*(1.-ic)*smoothstep(.35,.62,length(nn))); // 崖に貼りついて見える水は、本当に流れ落ちている所だけ残す
 c=fin(c/max(A1,.001),P);
 if(ring.z>0.){float m=length(g-ring.xy)-ring.z;c=mix(c,ringC,exp(-abs(m)*16.)*.8*ring.w);}
 o=vec4(c,1.)*A1*edge;}`;
const VS_S = `#version 300 es
in vec2 p;uniform mat4 VP;uniform vec3 at,rx,ry;uniform float foot,upr;out vec2 v;out vec3 P;void main(){v=vec2(p.x,1.-p.y);P=at+rx*(p.x-.5)+ry*(p.y-foot);gl_Position=VP*vec4(P,1.);if(upr>.5){vec4 q=VP*vec4(at+rx*(p.x-.5)+vec3(0.,length(ry)*(p.y-foot),.22),1.);gl_Position.z=q.z/q.w*gl_Position.w;}}`;
const FS_S = V + COMMON + LIGHT + `in vec2 v;in vec3 P;uniform sampler2D a,b;uniform float mixw,mode,lit,warm;uniform vec2 sheet;uniform vec3 at;out vec4 o;
void main(){vec2 q=vec2((v.x+sheet.x)/sheet.y,v.y);vec4 c=mix(texture(a,q),texture(b,q),mixw);if(mode>.5){o=vec4(0.,0.,0.,c.a*.50*lit*(1.-v.y*.0));return;}
 if(c.a<.02)discard;vec3 k=pow(c.rgb/max(c.a,.01),vec3(2.2));k*=mix(skyC*.95,sunC*.36+skyC*.60,lit*smoothstep(1.15,.35,v.y+.0))+glow(at+vec3(0,.4,0),vec3(0,1,0))*.8;k+=pow(c.rgb/max(c.a,.01),vec3(2.2))*sunC*.22*lit*smoothstep(.55,.0,v.x)*smoothstep(1.,.3,v.y);
 if(warm>0.){vec3 cl=c.rgb/max(c.a,.01);float rd=smoothstep(.08,.30,cl.r-cl.g);k+=mix(cl*vec3(.8,.35,.12),vec3(2.6,.62,.10)*(.35+cl.r),rd)*warm*(.55+.6*smoothstep(1.,.3,v.y));}
 o=vec4(fin(k,P),1.)*c.a;}`;
const FS_F = `#version 300 es
precision highp float;in vec2 v;in vec3 P;out vec4 o;uniform float T,seed,kind,violet;uniform sampler2D tile;
void main(){vec2 u=vec2(v.x-.5,1.-v.y);if(kind>.5){float d=length(vec2(u.x,u.y-.5))*2.;float k=smoothstep(1.,0.,d);float nn=texture(tile,v*.30+vec2(seed,T*.09)).b*.65+texture(tile,v*.7+vec2(seed*3.,T*.16)).b*.35;k*=smoothstep(.22,.62,nn+k*.42-.12);o=vec4(mix(vec3(.98,.80,.62),vec3(.80,.86,.94),smoothstep(.75,.2,v.y)),1.)*k*(kind-1.);return;}
 float n=texture(tile,vec2(u.x*.30+seed,u.y*.22-T*.55)).b,n2=texture(tile,vec2(u.x*.8+seed*2.,u.y*.62-T*1.05)).b;
 float y=u.y,w=.30*sqrt(clamp(y*5.,0.,1.))*pow(clamp(1.-y,0.,1.),.75)+.02;float d=abs(u.x+(n-.5)*.55*y)/w;float f=clamp(1.15-d+(n2-.5)*1.5*(.35+y),0.,1.)*smoothstep(.0,.07,y)*smoothstep(1.,.65,y+(n2-.5)*.5);
 float hot=clamp(f*1.25-y*.62,0.,1.);vec3 c=mix(vec3(.62,.05,.01),vec3(1.,.36,.04),smoothstep(.05,.45,hot));c=mix(c,vec3(1.,.80,.36),smoothstep(.42,.80,hot));c=mix(c,vec3(1.,.96,.80),smoothstep(.85,1.,hot));if(violet>.5)c=mix(c.bgr,c,.12)*vec3(1.35,.75,1.1)+vec3(.25,0.,.12)*f;float k=smoothstep(.02,.35,f);o=vec4(c*k,k*.72);}`;
const FS_K = V + COMMON + LIGHT + `out vec4 o;uniform vec3 R,U,D;uniform float asp,tanf;
void main(){vec2 q=gl_FragCoord.xy/res*2.-1.;vec3 v=normalize(D+R*q.x*tanf*asp+U*q.y*tanf);vec3 c=mix(fogC,skyC*.85,smoothstep(.0,.40,v.y));vec3 s2=normalize(vec3(sun.x*.5,.05,-1.));float g=max(dot(v,s2),0.);c+=sunC*(.20*pow(g,6.)+.35*pow(g,60.));float cl=textureLod(tile,vec2(v.x/(v.y+.18)*.10+T*.002,.30/(v.y+.18)),0.).b;c=mix(c,fogC*1.25+sunC*.10,smoothstep(.50,.72,cl)*.55*smoothstep(.0,.08,v.y));
 c*=1.05;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`;
const VS_D = `#version 300 es
in vec2 p;uniform mat4 VP;uniform vec3 at,rx,ry;out vec2 v;void main(){v=p;gl_Position=VP*vec4(at+rx*(p.x-.5)+ry*(p.y-.5),1.);}`;
const FS_D = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec4 col;void main(){o=col*smoothstep(1.,.2,length(v-.5)*2.);}`;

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
  dusk: { sun: [-.86, .22, -.40], sunC: [3.4, 1.62, .84], skyC: [.27, .31, .52], fogC: [.52, .34, .38] },
};
// 絵：幅・高さ・足元の位置（下から）・コマ数。焼いたときの値（bake/bake.py）と同じ
const SPR = { pine: [1.7, 2.7, .17], round: [2.4, 3.0, .17], cherry: [2.4, 3.0, .17], tower: [2.6, 3.3, .17], arch: [2, 2.4, .17], hut: [2.2, 2.2, .17], walker: [1, 1.3, .17, 8], crate: [1.5, 1.9, .17], stone: [1.7, 2.9, .17], lantern: [1.4, 2.0, .17], camp: [1.5, 1.3, .17], lush: [1.1, .9, .17], bloom: [1.1, .9, .17], straw: [1.1, .9, .17], shrub: [1.1, .9, .17] };

export async function createTerra(canvas, o) {
  const gl = canvas.getContext('webgl2', { antialias: !new URLSearchParams(location.search).has("noaa"), alpha: false }); if (!gl) throw new Error('WebGL2 が使えない'); const linear = gl.getExtension('OES_texture_float_linear');
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); p.nm = vs === VS_G ? (fs === FS_G ? 'ground' : 'water') : fs === FS_P ? 'pre' : fs === FS_K ? 'sky' : fs === FS_S ? 'spr' : fs === FS_F ? 'fire' : 'dot'; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name, type } = gl.getActiveUniform(p, i); u[name.replace('[0]', '')] = { at: gl.getUniformLocation(p, name), type }; } return { p, u }; };
  const P = { pre: prog(VS_P, FS_P), sky: prog(VS_P, FS_K), ground: prog(VS_G, FS_G), water: prog(VS_G, FS_W), spr: prog(VS_S, FS_S), fire: prog(VS_S, FS_F), dot: prog(VS_D, FS_D) };
  let cur = null; const bound = []; // 同じ値は送り直さない（絵の数が多いので効く）
  const use = (k, v) => { const { p, u } = P[k]; if (cur !== k) { gl.useProgram(p); cur = k; } let n = 0; for (const q in u) { const x = v[q]; if (x === undefined) continue; const { at, type } = u[q]; if (type === gl.SAMPLER_2D) { if (bound[n] !== x) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); bound[n] = x; } if (u[q].last !== n) { gl.uniform1i(at, n); u[q].last = n; } n++; continue; } if (u[q].last === x) continue; u[q].last = x; if (0) ; else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(at, false, x); else if (type === gl.FLOAT) gl.uniform1f(at, x); else gl[{ [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv' }[type]](at, x); } };
  const tex = (src, { wrap, mip = true, w, h, pre = false } = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); return t; };
  const load = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = (o.img || new URL('./img/', import.meta.url).href) + n + '.webp'; });
  const tile = tex(waterTile(), { wrap: true, w: 256, h: 256 }), crackT = tex(cracks(), { wrap: true }), [grass, rock, earth] = (await Promise.all(['grass', 'rock', 'earth'].map(load))).map((i) => tex(i, { wrap: true })), sp = {};
  await Promise.all(Object.keys(SPR).map(async (k) => { const [a, b] = await Promise.all([load(k + '_spring'), load(k + '_winter')]); if (a) sp[k] = [tex(a, { pre: true }), tex(b || a, { pre: true })]; }));
  gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); const PW = 448, PH = Math.round(448 * o.h / o.w), PT = [0, 1, 2, 3].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, PW, PH, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); return t; }), fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); PT.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers([0, 1, 2, 3].map((i) => gl.COLOR_ATTACHMENT0 + i)); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const quadB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const ext = o.sea ? [70, 60] : [18, 34], MX = 320, MY = 240, vb = gl.createBuffer(), ib = gl.createBuffer(), vs = new Float32Array((MX + 1) * (MY + 1) * 2), ix = new Uint32Array(MX * MY * 6);
  { // 升目の中は細かく、外の山は粗く
    const warp = (t, s, e) => { const c = .14; const a = e / (s + 2 * e); return t < c ? t / c * a : t > 1 - c ? 1 - (1 - t) / c * a : a + (t - c) / (1 - 2 * c) * (1 - 2 * a); };
    for (let j = 0, k = 0; j <= MY; j++) for (let i = 0; i <= MX; i++) { vs[k++] = warp(i / MX, o.w, ext[0]); vs[k++] = warp(j / MY, o.h, ext[1]); } for (let j = 0, k = 0; j < MY; j++) for (let i = 0; i < MX; i++) { const a = j * (MX + 1) + i; ix.set([a, a + 1, a + MX + 1, a + 1, a + MX + 2, a + MX + 1], k); k += 6; }
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, vs, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); }
  gl.enableVertexAttribArray(0); const bind = (b) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); };
  const { nx, ny } = o, TA = gl.createTexture(), TB = gl.createTexture(), pa = new Float32Array(nx * ny * 4), pb = new Float32Array(nx * ny * 4), wetness = new Float32Array(nx * ny); let F = null;
  const up = (t, px) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, nx, ny, 0, gl.RGBA, gl.FLOAT, px); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); };
  const cam = { x: o.w / 2, y: o.h * .52, z: .6, dist: 30, pitch: 40, fov: 27, light: 'dawn', ...o.cam }; let VP, eye, right, upv, fwd;
  function view() { const a = canvas.width / canvas.height, p = cam.pitch * Math.PI / 180, k = Math.max(1, 1.80 / a); eye = [cam.x, cam.z + Math.sin(p) * cam.dist * k, cam.y + Math.cos(p) * cam.dist * k]; fwd = norm([0, -Math.sin(p), -Math.cos(p)]); right = [1, 0, 0]; upv = cross(right, fwd);
    const f = 1 / Math.tan(cam.fov * Math.PI / 360), n = 1, z = 140, pr = new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]);
    const vw = new Float32Array([right[0], upv[0], -fwd[0], 0, right[1], upv[1], -fwd[1], 0, right[2], upv[2], -fwd[2], 0, -dot3(right, eye), -dot3(upv, eye), dot3(fwd, eye), 1]); VP = mul(pr, vw); }
  const at = (a, x, y) => { const u = Math.max(0, Math.min(nx - 1.001, x / o.w * nx - .5)), v = Math.max(0, Math.min(ny - 1.001, y / o.h * ny - .5)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * nx + i; return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + nx] * (1 - f) + a[k + nx + 1] * f) * g; };
  // 画面に見えているのと同じ、なめらかにした高さ（地面＋雪＋氷）
  const smooth = (x, y) => { if (!F) return 0; const u = Math.max(.004, Math.min(.996, x / o.w)) * nx - .5, v = Math.max(.004, Math.min(.996, y / o.h)) * ny - .5, i = Math.floor(u), j = Math.floor(v), w4 = (f) => [(1 - f) ** 3 / 6, (4 - 6 * f * f + 3 * f ** 3) / 6, 0, f ** 3 / 6], a = w4(u - i), b = w4(v - j); a[2] = 1 - a[0] - a[1] - a[3]; b[2] = 1 - b[0] - b[1] - b[3]; let s = 0; for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) { const k = Math.max(0, Math.min(ny - 1, j + q - 1)) * nx + Math.max(0, Math.min(nx - 1, i + p - 1)); s += (F.H[k] + F.S[k] + F.I[k]) * a[p] * b[q]; } return s; };
  // 画面の点 → 高さ z の水平な面との交点
  const toPlane = (px, py, z) => { view(); const a = canvas.clientWidth / canvas.clientHeight, f = Math.tan(cam.fov * Math.PI / 360), X = (px / canvas.clientWidth * 2 - 1) * f * a, Y = (1 - py / canvas.clientHeight * 2) * f, d = [0, 1, 2].map((i) => fwd[i] + right[i] * X + upv[i] * Y), s = (z - eye[1]) / d[1]; return [eye[0] + d[0] * s, eye[2] + d[2] * s]; };
  const top = (x, y) => F ? at(F.H, x, y) + at(F.S, x, y) : 0;
  function set(f) { F = f; bound.length = 0; for (let i = 0; i < nx * ny; i++) { wetness[i] = Math.max(f.W[i] > .02 ? 1 : 0, wetness[i] - .004, o.sea ? Math.max(0, Math.min(1, 1.3 - (f.H[i] - (o.shore ?? 0)) * 4)) : 0); pa[i * 4] = f.H[i]; pa[i * 4 + 1] = f.S[i]; pa[i * 4 + 2] = f.W[i]; pa[i * 4 + 3] = f.I[i]; pb[i * 4] = f.VX ? f.VX[i] : 0; pb[i * 4 + 1] = f.VY ? f.VY[i] : 0; pb[i * 4 + 2] = f.G ? f.G[i] : 1; pb[i * 4 + 3] = wetness[i]; } up(TA, pa); up(TB, pb); bound.length = 0; }
  const inSun = (x, y, z, s) => { for (let i = 1; i < 14; i++) { const d = .25 * i; if (top(x + s[0] * d, y + s[2] * d) > z + .35 + s[1] * d) return .15; } return 1; };
  function render(t, { props = [], fires = [], ring, dots = [], lights = [] } = {}) {
    const dpr = Math.min(devicePixelRatio || 1, 2) * (api.quality || 1), W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } view();
    const L0 = LIGHTS[cam.light], L1 = LIGHTS[cam.to] || L0, L = Object.fromEntries(Object.keys(L0).map((k) => [k, L0[k].map((v, i) => v + (L1[k][i] - v) * (cam.mix || 0))])), sun = norm(L.sun), fl = new Float32Array(48); lights.forEach((q, i) => fl.set([q.x, q.z, q.y, -q.w], i * 4)); const hot = fires.filter((f) => !f.steam).sort((a, b) => b.s - a.s).slice(0, 12 - lights.length); hot.forEach((f, i) => fl.set([f.x, (f.z ?? top(f.x, f.y)) + .4 * f.s, f.y, f.s * (1.7 + .35 * Math.sin(t * 11 + i * 2.1))], (i + lights.length) * 4));
    const cm = { VP, nfire: lights.length + hot.length, isle: o.sea ? 1 : 0, clear: cam.clear || 0, fogk: Math.max(1, cam.dist * Math.max(1, 1.80 / (W / H)) / 27), res: [W, H], size: [o.w, o.h], ext, grid: [nx, ny], A: TA, B: TB, tile, crackT, grass, rock, earth, eye, sun, sunC: L.sunC, skyC: L.skyC, fogC: L.fogC, T: t % 600, fire: fl, ring: ring ? [ring.x, ring.y, ring.r, ring.a ?? 1] : [0, 0, 0, 0], ringC: ring?.hot ? [1, .62, .25] : [.80, .94, 1], sea: o.sea ? 1 : 0, pre: [PW, PH], P0: PT[0], P1: PT[1], P2: PT[2], P3: PT[3] };
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, PW, PH); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); bind(quadB); use('pre', cm); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H); gl.clearColor(L.fogC[0] * .8, L.fogC[1] * .8, L.fogC[2] * .8, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); bind(quadB); use('sky', { ...cm, R: right, U: upv, D: fwd, asp: W / H, tanf: Math.tan(cam.fov * Math.PI / 360) }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    bind(vb); use('ground', { ...cm, water: 0 }); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_INT, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const list = props.filter((q) => sp[q.k]).sort((a, b) => a.y - b.y); bind(quadB);
    // 影：太陽と反対へ、絵の形のまま地面に倒す
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-14, -4200); const sl = Math.min(2.2, Math.hypot(sun[0], sun[2]) / sun[1] * .72), sd = norm([-sun[0], 0, -sun[2]]);
    for (const q of list) { const [w, h, f, n = 1] = SPR[q.k], s = q.s || 1, z = q.z ?? top(q.x, q.y), b = [q.x + sd[0] * h * sl * s, q.y + sd[2] * h * sl * s], ze = top(...b); q.l = inSun(q.x, q.y, z, sun); if (q.l < .5 || q.y < 0 || q.low) continue; const w2 = w * s * .92; use('spr', { ...cm, at: [q.x, z + .03, q.y], rx: [-sd[2] * w2, 0, sd[0] * w2].map((v) => -v), ry: [sd[0] * h * sl * s, Math.max(-1.2, Math.min(1.2, ze - z)), sd[2] * h * sl * s], foot: f, a: sp[q.k][0], b: sp[q.k][1], mixw: 0, mode: 1, upr: 0, lit: 1, sheet: [(((q.f || 0) % n) + n) % n, n] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    bind(vb); use('water', { ...cm, water: 1 }); gl.depthMask(true); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_INT, 0); gl.depthMask(false); bind(quadB);
    const items = [...list.map((q) => ({ y: q.y, f: () => { const [w, h, f, n = 1] = SPR[q.k], s = q.s || 1, z = q.z ?? top(q.x, q.y); use('spr', { ...cm, at: [q.x, z, q.y], rx: right.map((v) => v * w * s), ry: upv.map((v) => v * h * s), foot: f, a: sp[q.k][0], b: sp[q.k][1], mixw: q.snow ?? Math.min(1, at(F.S, q.x, q.y) * 9), mode: 0, upr: 1, lit: q.l, warm: q.warm || 0, sheet: [(((Math.round(q.f || 0)) % n) + n) % n, n] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } })),
      ...fires.map((q, i) => ({ y: q.y, f: () => { const s = q.s, z = q.z ?? top(q.x, q.y); use('fire', { VP, upr: 1, tile, T: t + i * 3.7, seed: i * .137, violet: q.violet ? 1 : 0, kind: q.steam ? 1 + q.steam : 0, at: [q.x, z, q.y], rx: right.map((v) => v * 1.5 * s), ry: upv.map((v) => v * 1.7 * s), foot: q.steam ? .3 : .06 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } })),
      ...dots.map((q) => ({ y: q.y + .01, f: () => { const soft = q.r > .3; if (soft) gl.disable(gl.DEPTH_TEST); use('dot', { VP, at: [q.x, q.z, q.y], rx: right.map((v) => v * q.r * 2), ry: upv.map((v) => v * q.r * 2), col: q.c }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (soft) gl.enable(gl.DEPTH_TEST); } }))].sort((a, b) => a.y - b.y);
    items.forEach((q) => q.f()); gl.depthMask(true);
  }
  // 画面の点 → 地面の点（高さをたどって求める）
  function toGround(px, py) { view(); const a = canvas.clientWidth / canvas.clientHeight, f = Math.tan(cam.fov * Math.PI / 360), X = (px / canvas.clientWidth * 2 - 1) * f * a, Y = (1 - py / canvas.clientHeight * 2) * f, d = norm([0, 1, 2].map((i) => fwd[i] + right[i] * X + upv[i] * Y)); let s = (eye[1] - 7) / -d[1]; for (let i = 0; i < 400; i++) { const p = eye.map((v, k) => v + d[k] * s); if (p[1] <= top(p[0], p[2])) return [p[0], p[2]]; s += .06; } return [cam.x, cam.y]; }
  const isleTop = () => 2.75; const api = { smooth, toPlane, set, render, cam, isleTop, toGround, top, quality: +(new URLSearchParams(location.search).get('q') || 1) }; return api;
}
