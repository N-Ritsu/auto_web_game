"""谷の景色の材料を焼く： python3 bake.py tiles|sprites"""
import sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','art-winter','bake'))
from garden import *
from PIL import Image
import numpy as np
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','game','art','terra','img')
def start(winter=False,look='AgX - Punchy'):
    s=reset();s.view_settings.look=look;random.seed(3)
    g=Garden({'w':12,'h':10,'seed':1,'river':[],'trees':[],'rocks':[]},winter,1.0);lights(winter);return s,g
def snap(name,c,w,h,pitch,ppu,spp):
    s=bpy.context.scene;cam(c,w,h,pitch=pitch);s.render.resolution_x=round(w*ppu);s.render.resolution_y=round(h*ppu);s.cycles.samples=spp;s.cycles.max_bounces=5
    p=f'{TMP}/terra_{name}.png';s.render.filepath=p;bpy.ops.render.render(write_still=True);return Image.open(p).copy()
def seamless(a,m):
    """端を重ねて、縦横につながる絵にする"""
    a=np.asarray(a.convert('RGB')).astype('f4');n=a.shape[0]-m
    for ax in(0,1):
        a=np.moveaxis(a,ax,0);t=np.linspace(0,1,m)[:,None,None];b=a[:n].copy();b[:m]=a[:m]*t+a[n:n+m]*(1-t);a=np.moveaxis(b,0,ax)
    return Image.fromarray(a.clip(0,255).astype('u1'))
def tiles():
    T=3.0;E=3.6;px=512
    for name in('grass','rock','earth'):
        s,g=start();M=g.M;rnd=random.Random(5);c=(6,-5,0)
        if name=='grass':
            box((6,-5,-.1),(9,9,.2),M['soil'],bevel=0)
            for k in range(3):
                V=[];F=[]
                for i in range(30000):
                    x=6+rnd.uniform(-2.2,2.2);y=-5+rnd.uniform(-2.2,2.2);d=noise.noise(Vector((x*1.3,y*1.3,k*7)));
                    if rnd.random()>.75+d: continue
                    blade(V,F,x,y,0,rnd.uniform(.05,.13)*(1+.5*d),rnd,.013)
                mesh('g%d'%k,V,F,M['grass'][k])
        else:
            m=mat('rk',['#6f6860','#948b7e','#b3a895'] if name=='rock' else ['#5a4632','#7d6549','#9b8362'],rough=.92,scale=2.2,bump=.9,bscale=9)
            N=220;V=[];F=[]
            for j in range(N+1):
                for i in range(N+1):
                    x=(i/N-.5)*5;y=(j/N-.5)*5;p=Vector((x*1.1,y*1.1,3));
                    if name=='rock': c0=noise.voronoi(Vector((x*1.5+.4*noise.noise(p),y*2.3,1)))[0];z=.24*min(.5,c0[1]-c0[0])+.10*noise.fractal(p*2,1,2,5)
                    else: z=.05*noise.fractal(p*2,1,2,5)
                    V.append((6+x,-5+y,z))
            for j in range(N):
                for i in range(N): k=j*(N+1)+i;F.append((k,k+1,k+N+2,k+N+1))
            mesh('r',V,F,m,smooth=True)
            for i in range(260 if name=='earth' else 50): r=rnd.uniform(.02,.07);rock((6+rnd.uniform(-2.2,2.2),-5+rnd.uniform(-2.2,2.2),.03),(r*1.2,r,r*.6),M['stone'][i%3],seed=i,sub=2,amp=.3)
        im=snap(name,c,E,E,90,px*E/T/E,20);im=im.resize((round(px*E/T),)*2);im=seamless(im,round(px*(E-T)/T));im.resize((px,px)).save(os.path.join(O,name+'.webp'),quality=90);print(name,im.size)
P=48
F=.17
K0=sys.argv[2].split(',') if len(sys.argv)>2 else None
def sprites():
    def stone(g,c,s,k,rot=0): return box(c,s,g.M['stone'][k%3],bevel=.03,wob=.02,rot=(0,0,rot))
    def tower(g,x,y):
        rnd=random.Random(4);z=0;M=g.M
        for j in range(13): # 積んだ石の塔。上が崩れている
            R=.62-.012*j;n=13
            for i in range(n):
                a=(i+.5*(j%2))/n*6.283
                if j>9 and math.sin(a+.6)>.1+(12-j)*.25: continue
                if j<5 and abs(math.atan2(math.sin(a+1.57),math.cos(a+1.57)))<.42: continue
                stone(g,(x+math.cos(a)*R,-y+math.sin(a)*R,.12+j*.235),(.22,.30,.225),rnd.randrange(3),a)
        cyl((x,-y,1.6),.50,.06,M['wood'],seg=20)
        gl=mat('gl',['#ffd98a','#fff2c4'],emit='#ffc24d',estr=9);ball((x,-y,2.05),.17,gl,sub=4)
        for k in range(6): a=k*1.047;tube([(x+math.cos(a)*.22,-y+math.sin(a)*.22,1.75),(x+math.cos(a)*.24,-y+math.sin(a)*.24,2.05),(x,-y,2.38)],.018,mat('ir',['#8a6a35','#d3ae66'],rough=.35,metal=.8))
        light('POINT',(x,-y,2.05),60,'#ffbf5a',.15)
        for i in range(12): a=rnd.random()*6.283;r=rnd.uniform(.75,1.15);rock((x+math.cos(a)*r,-y+math.sin(a)*r,.02),(.13,.11,.09),M['stone'][i%3],seed=i,sub=3)
    def arch(g,x,y):
        rnd=random.Random(2)
        for s in(-1,1):
            for j in range(6 if s<0 else 4): stone(g,(x+s*.62,-y,.14+j*.25),(.34,.36,.24),rnd.randrange(3),rnd.uniform(-.08,.08))
        for k in range(5): a=math.pi*(.98-.17*k);stone(g,(x+math.cos(a)*.62,-y,1.55+math.sin(a)*.5),(.30,.34,.26),k).rotation_euler=(0,-a+1.57,0)
    def walker(g,x,y,ph=None):
        """旅人：とがった頭巾と2枚重ねの赤い外套、長い襟巻き、灯りを下げた杖。外套の下から足が出て、歩みが分かる。ph は歩みの段（0〜1）。None は立ち姿"""
        go=ph is not None;w=(ph or 0)*6.2832;S=math.sin(w) if go else 0;C=math.cos(w) if go else 0;bob=.020*abs(C) if go else 0;lean=.10 if go else .015;Y0=-y
        red=mat('cl',['#7d1a14','#bb3324','#d9583a'],rough=.95,scale=5,bump=.45,bscale=50);red2=mat('cl2',['#8e2118','#c93e2a','#e4694a'],rough=.95,scale=5,bump=.45,bscale=50);trim=mat('tr',['#b58238','#ecc673'],rough=.7,scale=9,bump=.4,bscale=60);pant=mat('pa',['#2b2a38','#454458'],rough=.95);lea=mat('lea',['#4a2f1c','#805a36'],rough=.7,bump=.4);sk=mat('sk',['#efb48c','#ffd9b4'],rough=.8,emit='#ffb487',estr=.35);sc=mat('sc',['#2c6f78','#63aeb0'],rough=.95,bump=.5,bscale=60);hair=mat('ha',['#5a3018','#8a5430'],rough=.9);eye=mat('ey',['#120c0a','#1a1210'],rough=.4)
        # 体の点：高さ z のところが、前へ傾く分だけずれる。前は -Y
        P3=lambda dx,dy,z:(x+dx,Y0+dy-lean*max(0,z-.25)*.9,z+bob)
        def lathe(prof,m,fold=0,seed=0,back=0,n=7):
            V=[];F=[];N=96;zt=max(q[1] for q in prof);zb=min(q[1] for q in prof)
            for r,z in prof:
                k=(zt-z)/(zt-zb+1e-6)
                for a in (i/N*6.2832 for i in range(N)):
                    q=1+fold*k*(math.sin(a*n+seed)*.12+math.sin(a*(n*2-1)+2)*.05);bk=max(0,math.sin(a));fr=max(0,-math.sin(a));px,py,pz=P3(math.cos(a)*r*q+S*.035*k,math.sin(a)*r*q*.90+back*k*bk*(1+.35*math.sin(2*w+1))+.03*k*fr*(1 if go else 0),z);V.append((px,py,pz+.05*k*bk*(1 if go else 0)-.03*k*fold*bk))
            for b in range(len(prof)-1):
                for i in range(N): F.append((b*N+i,b*N+(i+1)%N,(b+1)*N+(i+1)%N,(b+1)*N+i))
            return mesh('lt',V,F,m,smooth=True,solid=.012)
        def taper(pts,rs,m,flat=1):
            V=[];F=[];N=20
            for i,(p,r) in enumerate(zip(pts,rs)):
                a=Vector(pts[max(0,i-1)]);b=Vector(pts[min(len(pts)-1,i+1)]);d=(b-a).normalized();u=d.cross(Vector((0,0,1)));u=u.normalized() if u.length>.01 else Vector((1,0,0));v=d.cross(u)
                for k in range(N): t=k/N*6.2832;V.append(tuple(Vector(p)+u*math.cos(t)*r+v*math.sin(t)*r*flat))
            for i in range(len(pts)-1):
                for k in range(N): F.append((i*N+k,i*N+(k+1)%N,(i+1)*N+(k+1)%N,(i+1)*N+k))
            F.append(tuple(range(N)));F.append(tuple((len(pts)-1)*N+k for k in reversed(range(N))));return mesh('tp',V,F,m,smooth=True)
        # 足：左右が入れ替わりに出る
        for s2 in(-1,1):
            f=s2*S;up=max(0,s2*C)*.07 if go else 0;ax=x+s2*.070;ay=Y0-.20*f+.0;az=.055+up
            taper([(ax,Y0+.0,.40+bob),(ax,(Y0+ay)/2-.03*up*8,.24+up*.6),(ax,ay+.015,az+.04)],[.066,.056,.050],pant);taper([(ax,ay+.012,az+.135),(ax,ay+.010,az+.03)],[.066,.058],lea);ball((ax,ay-.030,az-.006),.060,lea,scale=(.92,1.55,.72),sub=3)
        lathe([(.196,.250),(.182,.33),(.164,.43),(.142,.54),(.116,.64),(.095,.70)],red,1,0,.13);lathe([(.201,.243),(.198,.276)],trim,1,0,.13)
        lathe([(.178,.515),(.164,.580),(.138,.645),(.104,.705)],red2,.8,1.4,.03,6);lathe([(.183,.509),(.180,.533)],trim,.8,1.4,.03,6)
        # 襟巻き。端は後ろへ長くなびく
        lathe([(.122,.655),(.142,.685),(.134,.720),(.104,.745)],sc,0)
        w1=lambda k:math.sin(w*1+k*2.2)*(.05 if go else .012)*k
        T=[P3(.085+.03*k+w1(k)*.6,.085+(.34 if go else .10)*k,.70-(.12 if go else .40)*k+w1(k)) for k in [q/9 for q in range(10)]];taper(T,[.030+.018*q/9 for q in range(10)],sc,.42);e=T[-1];taper([T[-2],e,tuple(2*e[i]-T[-2][i] for i in range(3))],[.050,.050,.046],trim,.42)
        # 頭：前髪と、小さな目。頭巾は後ろへとがって垂れる
        hz=.862;ball(P3(0,.004,hz),.108,sk,scale=(1,.96,.98),sub=4)
        ball(P3(0,.040,hz+.050),.108,hair,scale=(1.02,.98,.96),sub=4)
        for s2 in(-1,1): ball(P3(s2*.044,-.090,hz+.036),.0165,eye,scale=(.85,.6,1.45),sub=3)
        for q in range(-3,4): ball(P3(q*.028,-.074+.006*q*q*.5,hz+.092-.006*abs(q)),.024,hair,scale=(.9,.6,1.15),sub=3)
        V=[];F=[];N=48;K=22
        for b in range(K+1):
            t=b/K*2.60
            for i in range(N+1):
                op=1.12-.30*max(0,math.cos(t));a=-math.pi/2+op+i/N*(6.2832-2*op);r=.148*math.sin(min(t+.16,2.75));tp=max(0,math.cos(t))**2.2;V.append(P3(math.cos(a)*r*1.0,math.sin(a)*r*1.02+.012+.085*tp,hz+.012+.150*math.cos(t)+.030*tp))
        for b in range(K):
            for i in range(N): q=b*(N+1)+i;F.append((q,q+1,q+N+2,q+N+1))
        mesh('hood',V,F,red2,smooth=True,solid=.020)
        rim=[]
        for b in range(2,K-1):
            t=b/K*2.60;op=1.12-.30*max(0,math.cos(t));a=-math.pi/2+op;r=.150*math.sin(min(t+.16,2.75));tp=max(0,math.cos(t))**2.2;rim.append((math.cos(a)*r,math.sin(a)*r*1.02+.010+.085*tp,hz+.012+.150*math.cos(t)+.030*tp))
        tube([P3(*q) for q in rim],.011,trim);tube([P3(-q[0],q[1],q[2]) for q in rim],.011,trim);tube([P3(*rim[0]),P3(0,rim[0][1]-.022,rim[0][2]+.014),P3(-rim[0][0],rim[0][1],rim[0][2])],.011,trim)
        d=(.03*math.sin(2*w) if go else 0);taper([P3(0,.060,hz+.150),P3(0,.135,hz+.158),P3(.01,.215,hz+.120+d),P3(.02,.285,hz+.040+d*1.5)],[.092,.070,.044,.016],red2);ball(P3(.021,.292,hz+.026+d*1.5),.024,trim,sub=3)
        # 荷：腰の後ろの小さな巻き布
        cyl(P3(0,.215,.47),.052,.25,mat('ro',['#b99a68','#e6d3a4'],rough=.9),rot=(0,math.pi/2,0));[cyl(P3(q,.215,.47),.055,.018,lea,rot=(0,math.pi/2,0)) for q in(-.07,.07)]
        # 杖と灯り
        a=.10*S;lx0=x+.235;ly0=Y0-.13-.06*S;tube([(lx0,ly0+a*.4,.0+(.03*max(0,C) if go else 0)),(lx0-.004,ly0+.01,.60),(lx0-.012,ly0+.01-a*.3,1.10),(lx0+.020,ly0-.02-a*.3,1.165),(lx0+.070,ly0-.05-a*.3,1.16),(lx0+.092,ly0-.070-a*.3,1.115)],.0155,g.M['wood'])
        taper([P3(.115,-.02,.60),(lx0-.045,ly0+.035,.585+bob),(lx0-.004,ly0+.01,.590+bob)],[.046,.038,.030],red);ball((lx0-.002,ly0+.006,.592+bob),.033,sk,sub=3)
        gl=mat('gl',['#ffd98a','#fff2c4'],emit='#ffbe55',estr=9);lx,ly,lz=lx0+.092+.03*S,ly0-.070-a*.3,1.00;box((lx,ly,lz),(.060,.060,.080),gl,bevel=.012);box((lx,ly,lz+.052),(.086,.086,.020),trim,bevel=.008);box((lx,ly,lz-.050),(.080,.080,.018),trim,bevel=.006);tube([(lx,ly,lz+.06),(lx0+.092,ly0-.070-a*.3,1.115)],.006,trim);light('POINT',(lx,ly-.05,lz),5,'#ffb04a',.05)
    def hut(g,x,y):
        from house import cottage
        g.M['brass']=mat('brass',['#8a6a35','#c79f5a'],rough=.35,metal=.9)
        cottage(g,x,-y,0)
    def crate(g,x,y):
        M=g.M;br=mat('cb',['#6b4526','#8f6238'],rough=.7,scale=4,bump=.5,wear=.3)
        box((x,-y,.40),(.72,.72,.72),M['wood'],bevel=.02)
        for a in(-1,1):
            for b in(-1,1): box((x+a*.36,-y+b*.36,.40),(.13,.13,.82),br,bevel=.02);box((x,-y+a*.36,.40+b*.36),(.80,.13,.12),br,bevel=.02);box((x+a*.36,-y,.40+b*.36),(.13,.80,.12),br,bevel=.02)
        box((x,-y-.375,.40),(.10,.05,.92),br,bevel=.01,rot=(0,.78,0))
    def stone_(g,x,y):
        m=mat('sm',['#5d6068','#858993','#a6a8ab'],rough=.8,scale=2,bump=.9,bscale=8,wear=.4);o=box((x,-y,.86),(.98,.92,1.72),m,bevel=.10,wob=.05);ca=mat('ca',['#2f5f78','#4f90a8'],emit='#63c8e8',estr=1.2)
        for r in(.12,.22): tube([(x+math.cos(a)*r,-y-.485,1.12+math.sin(a)*r) for a in [i*.2618 for i in range(24)]],.018,ca,True)
    def lantern(g,x,y):
        M=g.M;st=mat('ls',['#6f6d6b','#9b9891','#bdb8ac'],rough=.85,scale=3,bump=.8,bscale=9,wear=.35);dk=mat('dk',['#17130f','#221b15'],rough=.9)
        box((x,-y,.07),(.62,.58,.14),st,bevel=.03);box((x,-y,.19),(.44,.42,.12),st,bevel=.03);cyl((x,-y,.50),.125,.55,st,r2=.105,seg=16);box((x,-y,.81),(.46,.44,.10),st,bevel=.03)
        for a in(-1,1):
            for c in(-1,1): box((x+a*.155,-y+c*.145,1.02),(.075,.075,.34),st,bevel=.012)
        ball((x,-y,.98),.11,dk,scale=(1,1,.8),sub=3);mesh('rf',[(x-.36,-y-.34,1.18),(x+.36,-y-.34,1.18),(x+.36,-y+.34,1.18),(x-.36,-y+.34,1.18),(x-.09,-y-.09,1.44),(x+.09,-y-.09,1.44),(x+.09,-y+.09,1.44),(x-.09,-y+.09,1.44),(x-.31,-y-.29,1.24),(x+.31,-y-.29,1.24),(x+.31,-y+.29,1.24),(x-.31,-y+.29,1.24)],[(0,3,2,1),(0,1,9,8),(1,2,10,9),(2,3,11,10),(3,0,8,11),(8,9,5,4),(9,10,6,5),(10,11,7,6),(11,8,4,7),(4,5,6,7)],st,bevel=.015);ball((x,-y,1.51),.075,st,scale=(1,1,1.25),sub=3)
    def camp(g,x,y):
        M=g.M;rnd=random.Random(4)
        for k in range(11): a=k/11*6.283;rock((x+math.cos(a)*.44,-y+math.sin(a)*.42,.05),(.12,.10,.10),M['stone'][k%3],seed=k,sub=3,amp=.3)
        ch=mat('ch',['#1d1612','#4a3222'],rough=.95,scale=5,bump=.8)
        for k in range(5): a=k*1.257+.3;cyl((x+math.cos(a)*.13,-y+math.sin(a)*.13,.20),.055,.55,ch,rot=(math.sin(a)*.95,-math.cos(a)*.95,0),seg=10,bevel=0)
    def tuft(kind):
        def f(g):
            rnd=random.Random({'lush':1,'bloom':2,'straw':3,'shrub':4}[kind]);M=g.M;V=[];F=[]
            if kind=='shrub':
                for (dx,dy,dz,r) in((0,0,.20,.24),(.24,.05,.15,.18),(-.22,.02,.16,.19)):
                    ball((6+dx,-5+dy,dz),r*.8,mat('in',['#1d2c17','#2c4020'],rough=1),sub=3)
                    for i in range(700): n=Vector((rnd.gauss(0,1),rnd.gauss(0,1),abs(rnd.gauss(.3,1)))).normalized();leaf(V,F,Vector((6+dx,-5+dy,dz))+n*r*rnd.uniform(.85,1.12),(n+Vector((rnd.uniform(-.5,.5),rnd.uniform(-.5,.5),.3))).normalized(),.036,rnd)
                mesh('sh',V,F,M['leaf']);return
            m=leafmat('sw',('#c9a65a','#f2dca0'),.35) if kind=='straw' else M['grass'][0]
            for i in range({'lush':240,'bloom':130,'straw':170}[kind]):
                a=rnd.random()*6.283;q=rnd.random()**.6;x=6+math.cos(a)*q*.34;y=-5+math.sin(a)*q*.26;h=rnd.uniform(.16,.44)*(1.15-q*.6);b=Vector((x,y,0));d=Vector((math.cos(a)*q*.5+rnd.uniform(-.2,.2),math.sin(a)*q*.4+rnd.uniform(-.2,.2),1)).normalized();sd=Vector((-d.y,d.x,0));sd=(sd if sd.length>.01 else Vector((1,0,0))).normalized()*.012;k=len(V);md=b+d*h*.6;tp=b+d*h+Vector((d.x,d.y,-.25))*h*.30
                V+=[tuple(b-sd),tuple(b+sd),tuple(md+sd*.8),tuple(md-sd*.8),tuple(tp)];F+=[(k,k+1,k+2,k+3),(k+3,k+2,k+4)]
            mesh('tu',V,F,m)
            if kind=='bloom':
                for c,cc in(('w',7),('b',6),('y',5)):
                    P=[];PF=[];C=[];CF=[]
                    for i in range(cc): flower(P,PF,C,CF,(6+rnd.uniform(-.34,.34),-5+rnd.uniform(-.24,.24),rnd.uniform(.20,.40)),.058,rnd,.6)
                    mesh('pf',P,PF,M['pet'][c]);mesh('pc',C,CF,M['pet']['y' if c!='y' else 'r'])
            if kind=='straw':
                for i in range(12): p0=(6+rnd.uniform(-.25,.25),-5+rnd.uniform(-.2,.2),rnd.uniform(.32,.5));ball(p0,.022,m,scale=(1,1,2.6),sub=2);tube([(p0[0]*.98+6*.02,p0[1]*.98-5*.02,0),p0],.006,m)
        return f
    def hexa(x,y,prof,m,n=6,rot=.26,bevel=.012,up=0,uw=1):
        """多角形の輪を積んだ形。prof は（半径, 高さ）を下から。up は軒の角の反り"""
        V=[];F=[];N=n*2
        for r,z in prof:
            for i in range(N): a=i/N*6.2832+rot;c=i%2==0;q=r if c else r*math.cos(math.pi/n);k=(r/prof[0][0])**3;V.append((x+math.cos(a)*q,-y+math.sin(a)*q,z+(up*k if c else 0)))
        for j in range(len(prof)-1):
            for i in range(N): F.append((j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i))
        F.append(tuple(range(N))[::-1]);F.append(tuple((len(prof)-1)*N+i for i in range(N)));return mesh('hx',V,F,m,bevel=bevel)
    def lantern2(lit):
        def f(g,x=6,y=5):
            W=g.winter;Sn=(lambda m:snow_mix(m)) if W else (lambda m:m);st=Sn(mat('ls',['#4d4a46','#7d776c','#a69c88'],rough=.88,scale=4,bump=.9,bscale=14,wear=.45));dk=Sn(mat('ld',['#3c3b3a','#5f5b54','#7d766a'],rough=.9,scale=5,bump=.9,bscale=16,wear=.35));ms=Sn(mat('mo',['#2f3d1c','#566b2c','#7d7a52'],rough=1,scale=9,bump=1,bscale=26))
            hexa(x,y,[(.44,0),(.44,.10),(.40,.13)],ms);hexa(x,y,[(.33,.13),(.33,.22),(.24,.30)],dk);hexa(x,y,[(.135,.28),(.115,.52),(.125,.80)],st);hexa(x,y,[(.155,.50),(.155,.56)],dk);hexa(x,y,[(.13,.78),(.25,.88),(.31,.90),(.31,.96),(.27,.98)],st)
            for i in range(6): a=i*1.0472+.26;box((x+math.cos(a)*.235,-y+math.sin(a)*.235,1.27),(.05,.05,.60),dk,bevel=.01,rot=(0,0,a))
            if lit:
                gl=mat('gl',['#ffb04a','#ffe2a0'],emit='#ff8a1c',estr=3.2);hexa(x,y,[(.18,.98),(.205,1.25),(.18,1.55)],gl,bevel=0);light('POINT',(x,-y-.45,1.2),7,'#ff9a35',.12);light('POINT',(x+.3,-y-.25,.75),5,'#ff9a35',.12)
            else: hexa(x,y,[(.18,.98),(.205,1.25),(.18,1.55)],mat('gd',['#141b26','#26323f'],rough=.25),bevel=0)
            hexa(x,y,[(.37,1.55),(.365,1.59),(.25,1.67),(.15,1.77),(.08,1.88)],st,up=.06,bevel=.015);hexa(x,y,[(.07,1.87),(.10,1.91),(.07,1.95)],dk);ball((x,-y,2.03),.085,st,scale=(1,1,1.25),sub=3)
        return f
    def lighthouse(lit):
        def f(g,x=6,y=5):
            W=g.winter;Sn=(lambda m:snow_mix(m)) if W else (lambda m:m);rnd=random.Random(9);wh=[Sn(mat('w%d'%i,c,rough=.85,scale=3,bump=.8,bscale=12,wear=.4)) for i,c in enumerate((['#8d8778','#b6ae9c','#d2c8b2'],['#7c776b','#a59d8d','#c2b8a4'],['#99907e','#c0b59f','#dacfb8']))];dk=Sn(mat('ld',['#4a4640','#6e685e','#8c8475'],rough=.9,scale=5,bump=.9,bscale=16,wear=.35));cu=Sn(mat('cu',['#2c4a44','#4d7c70','#7fa899'],rough=.6,scale=6,bump=.4,metal=.4));br=mat('br',['#7a5a2a','#c39a50'],rough=.35,metal=.9)
            cyl((x,-y,.14),1.02,.28,dk,seg=16,bevel=.04);cyl((x,-y,.36),.86,.18,dk,seg=16,bevel=.03)
            z=.46;j=0
            while z<3.2:
                R=.68-.26*(z-.46)/2.75;n=14;h=.20
                for i in range(n):
                    a=(i+.5*(j%2))/n*6.2832
                    if j<5 and abs(math.atan2(math.sin(a+1.45),math.cos(a+1.45)))<.30: continue
                    if j in(9,10) and abs(math.atan2(math.sin(a+1.75),math.cos(a+1.75)))<.18: continue
                    box((x+math.cos(a)*R,-y+math.sin(a)*R,z+h/2),(.16,2*R*math.pi/n*.97,h*.97),wh[rnd.randrange(3)],bevel=.018,wob=.008,rot=(0,0,a))
                z+=h;j+=1
            cyl((x,-y,1.8),.45,2.6,mat('in',['#14110f','#201a16'],rough=1),r2=.28,seg=20,bevel=0)
            for zz,r in((1.45,.66),(2.45,.555)): cyl((x,-y,zz),r,.07,dk,seg=28,bevel=.015)
            cyl((x,-y,3.30),.42,.16,dk,r2=.62,seg=24,bevel=.02);cyl((x,-y,3.42),.64,.08,wh[0],seg=24,bevel=.02)
            for i in range(14): a=i/14*6.2832;cyl((x+math.cos(a)*.58,-y+math.sin(a)*.58,3.58),.015,.26,br,seg=8,bevel=0)
            for zz in(3.60,3.71): tube([(x+math.cos(i/40*6.2832)*.58,-y+math.sin(i/40*6.2832)*.58,zz) for i in range(40)],.016,br,True)
            for i in range(8): a=i/8*6.2832+.2;cyl((x+math.cos(a)*.33,-y+math.sin(a)*.33,3.85),.028,.82,cu,seg=8,bevel=0)
            if lit: gl=mat('gl',['#ffd98a','#fff2c4'],emit='#ffc060',estr=9);cyl((x,-y,3.85),.27,.76,mat('gg',['#ffb04a','#ffd080'],emit='#ff9426',estr=2.6),seg=24,bevel=0);light('POINT',(x,-y-.75,3.75),40,'#ffab45',.2)
            else: cyl((x,-y,3.85),.27,.76,mat('gd',['#101824','#243444'],rough=.2),seg=24,bevel=0)
            cyl((x,-y,4.30),.46,.08,cu,seg=24,bevel=.02);cyl((x,-y,4.53),.42,.40,cu,r2=.09,seg=24,bevel=.02);ball((x,-y,4.80),.085,br,sub=3);cyl((x,-y,4.98),.014,.32,br,seg=8,bevel=0)
            for i in range(16): a=rnd.random()*6.283;r=rnd.uniform(1.0,1.3);rock((x+math.cos(a)*r,-y+math.sin(a)*r,.02),(.16,.13,.11),dk,seed=i,sub=3)
        return f
    def heatstone(g,x=6,y=5):
        """熱をためる石：黒い玄武岩。winter の絵は、熱をためて割れ目が光った姿"""
        hot=g.winter;m=mat('bs',['#23252b','#3d4149','#61656c'],rough=.75,scale=3,bump=1,bscale=10,wear=.5);o=rock((x,-y,.80),(.56,.50,.84),m,seed=5,sub=6,amp=.16);ca=mat('ca',['#ff7a1e','#ffc060'],emit='#ff7a1c',estr=3) if hot else mat('ca',['#0f1013','#1a1c20'],rough=1)
        for r,z0 in((.13,1.02),(.24,1.02),(.35,1.02)): tube([(x+math.cos(a)*r,-y-.62+.55*r*r*1.6,z0+math.sin(a)*r) for a in [i*.1309 for i in range(5 if r>.3 else 0,48-(5 if r>.3 else 0))]],.024,ca,r<.3)
        if hot: light('POINT',(x,-y-1.0,.9),14,'#ff7a22',.2)
    def turned(f,a):
        """少し斜めに向けて、奥行きが見えるようにする"""
        def q(g):
            b=set(bpy.data.objects);f(g);r=bpy.data.objects.new('r',None);bpy.context.collection.objects.link(r);r.location=(6,-5,0);bpy.context.view_layer.update()
            for o in [o for o in set(bpy.data.objects)-b-{r} if not o.parent]: o.parent=r;o.matrix_parent_inverse=r.matrix_world.inverted()
            r.rotation_euler=(0,0,a)
        return q
    def crate2(g,x=6,y=5):
        """木箱：乾いた薪を組んだ箱。winter の絵は、燃えて炭になった姿"""
        b=g.winter;w1=mat('c1',['#1b1310','#3a2216','#8a3a12'] if b else ['#7a5230','#a87843','#c99a5e'],rough=.8,scale=4,bump=.7,bscale=18,stretch=(1,1,6),wear=.3);w2=mat('c2',['#120d0b','#2a1a12'] if b else ['#54341d','#7c5230'],rough=.75,scale=4,bump=.6,wear=.3);ro=mat('ro',['#b99c63','#e2cc98'],rough=.95,bump=.8,bscale=70)
        for k in range(5):
            for s in(-1,1): box((x-.32+k*.16,-y+s*.33,.44),(.15,.05,.70),w1,bevel=.012,wob=.004);box((x+s*.35,-y-.28+k*.14,.44),(.05,.13,.70),w1,bevel=.012,wob=.004)
        for k in range(5): box((x-.32+k*.16,-y,.80),(.15,.72,.05),w1,bevel=.012,wob=.004)
        for z in(.12,.76):
            for s in(-1,1): box((x,-y+s*.37,z),(.86,.07,.12),w2,bevel=.015);box((x+s*.40,-y,z),(.07,.80,.12),w2,bevel=.015)
        for a in(-1,1):
            for c in(-1,1): box((x+a*.40,-y+c*.37,.44),(.10,.10,.86),w2,bevel=.015)
        if b: light('POINT',(x,-y-.8,.5),10,'#ff6a1a',.3)
        else: tube([(x-.41,-y-.42,.50),(x-.1,-y-.435,.47),(x+.2,-y-.435,.49),(x+.41,-y-.42,.47)],.030,ro);tube([(x+.05,-y-.40,.82),(x+.05,-y-.44,.60),(x+.05,-y-.435,.10)],.030,ro);ball((x+.05,-y-.45,.49),.06,ro,sub=3)
    def hut2(roof,wall):
        def q(g):
            Sn=(lambda m:snow_mix(m)) if g.winter else (lambda m:m)
            g.M['roof']=[Sn(mat('rf%d'%i,c,rough=.8,scale=5,bump=.6,wear=.3)) for i,c in enumerate(roof)];g.M['wall']=mat('wl',wall,rough=.95,scale=3,bump=.5,bscale=22);hut(g,6,5)
        return turned(q,.38)
    def well(g,x=6,y=5):
        """水のそばの家のしるし：桶をつるした井戸"""
        rnd=random.Random(6);sd=[mat('s%d'%i,c,rough=.9,scale=4,bump=.9,bscale=14,wear=.4) for i,c in enumerate((['#5b574f','#8b8578'],['#6b6156','#9a8d7a'],['#4d4c4b','#7a7974']))];wd=mat('wd',['#4a2f1c','#7c5532','#9a6d42'],rough=.8,scale=4,bump=.6,stretch=(6,1,1),wear=.3);bl=mat('bl',['#2f7fc0','#7fd0f4'],rough=.1,emit='#3aa0e8',estr=.5)
        for j in range(3):
            for i in range(11): a=(i+.5*(j%2))/11*6.2832;box((x+math.cos(a)*.34,-y+math.sin(a)*.34,.08+j*.15),(.13,.185,.145),sd[rnd.randrange(3)],bevel=.025,wob=.012,rot=(0,0,a))
        cyl((x,-y,.30),.29,.06,bl,seg=24,bevel=0)
        for s in(-1,1): box((x+s*.42,-y,.55),(.075,.09,1.1),wd,bevel=.012)
        cyl((x,-y,.98),.045,.92,wd,seg=12,rot=(0,math.pi/2,0));tube([(x,-y,.96),(x,-y,.66)],.014,mat('ro',['#b99c63','#e2cc98']));cyl((x,-y,.58),.10,.18,wd,r2=.125,seg=14,bevel=.01)
        rf=mat('rr',['#7a3322','#b05238','#c96d4a'],rough=.8,scale=5,bump=.6,wear=.3)
        for s in(-1,1):
            for k in range(3): box((x,-y+s*(.07+.10*k),1.36-.073*k),(.98,.13,.04),rf,bevel=.012,rot=(-s*.63,0,0))
    def dead(g,x=6,y=5):
        """水を待つ土地の、枯れ木"""
        rnd=random.Random(11);m=mat('dw',['#4c443b','#857a6c','#a89c8a'],rough=.95,scale=5,bump=.9,bscale=30,stretch=(1,1,.3))
        def grow(p,d,L,r,n):
            q=[p]
            for i in range(4): d=(d+Vector((rnd.uniform(-.22,.22),rnd.uniform(-.22,.22),rnd.uniform(-.02,.12)))).normalized();p=p+d*L/4;q.append(p)
            for i in range(4): tube([tuple(q[i]),tuple(q[i+1])],r*(1-.14*i),m);ball(tuple(q[i+1]),r*(1-.14*(i+1)),m,sub=2)
            if n:
                for k in range(3 if n>2 else 2): a=rnd.uniform(0,6.283);grow(p if k<2 else q[2],(d*.75+Vector((math.cos(a),math.sin(a),.25))*.8).normalized(),L*rnd.uniform(.6,.78),r*.56,n-1)
        grow(Vector((x,-y,0)),Vector((.1,0,1)),.85,.085,3)
        for k in range(5): a=k*1.257+.4;tube([(x,-y,.12),(x+math.cos(a)*.10,-y+math.sin(a)*.10,.02),(x+math.cos(a)*.17,-y+math.sin(a)*.17,-.05)],.036,m)
    def mill(g):
        """水が来た土地に建つ、水車のある家"""
        hut2((['#2f5a4a','#5f9478'],['#3b6a57','#74a78a'],['#28503f','#50836a']),['#cdbd9c','#f1e6cc'])(g);wd=mat('wd2',['#4a2f1c','#7c5532','#9a6d42'],rough=.8,scale=4,bump=.6,wear=.3);c=(6.92,-5.30,.52);R=.60
        for z0 in(-.10,.10):
            tube([(c[0]+math.cos(i/28*6.2832)*R,c[1]+z0-.10*math.cos(i/28*6.2832),c[2]+math.sin(i/28*6.2832)*R) for i in range(28)],.034,wd,True)
        for k in range(10):
            a=k*.62832;px,pz=math.cos(a),math.sin(a);tube([(c[0],c[1],c[2]),(c[0]+px*R,c[1]-.10*px,c[2]+pz*R)],.020,wd);box((c[0]+px*R*1.04,c[1]-.10*px,c[2]+pz*R*1.04),(.19,.30,.035),wd,bevel=.006,rot=(0,-a,0))
        cyl(c,.07,.34,wd,rot=(math.pi/2,0,0),seg=14)
    def cloud(g,x=6,y=5):
        """輪の上に浮かぶ雪雲"""
        rnd=random.Random(5);m=mat('cl',['#aebfd8','#e6eefb','#ffffff'],rough=1,scale=2.2,bump=.7,bscale=7,sss=.4)
        for i in range(34):
            a=rnd.random()*6.283;q=rnd.random()**.6;px=math.cos(a)*q*.95;py=math.sin(a)*q*.55;r=(.20+.24*(1-q))*rnd.uniform(.8,1.2);rock((x+px,-y+py,.55+.28*(1-q)+rnd.uniform(-.05,.10)),(r,r,r*.86),m,seed=i,sub=4,amp=.16)
    def sunny(g,x=6,y=5):
        gl=mat('sg',['#ffb43a','#ffe08a'],emit='#ffb030',estr=1.6);rf=mat('rf',['#c98a2c','#f0c465'],rough=.35,metal=.6);ball((x,-y,.85),.42,gl,sub=5)
        for k in range(12):
            a=k*.5236;c,s=math.cos(a),math.sin(a);L=.92 if k%2 else .80;w=.075;up=Vector((0,-math.sin(math.radians(48)),math.cos(math.radians(48)))) if 0 else Vector((0,.743,.669))
            o=Vector((x,-y,.85));X=Vector((1,0,0));d=X*c+up*s;n=X*(-s)+up*c;mesh('ry',[tuple(o+d*.52-n*w),tuple(o+d*.52+n*w),tuple(o+d*L)],[(0,1,2)],rf,solid=.04)
    def boulder(g,x=6,y=5):
        """池のふちの岩。ここから先は削れない、のしるし"""
        Sn=(lambda m:snow_mix(m)) if g.winter else (lambda m:m);m=[Sn(mat('bo%d'%i,c,rough=.85,scale=3,bump=1,bscale=11,wear=.45)) for i,c in enumerate((['#4d4b4c','#7c7873','#a39c90'],['#403f43','#6d6a69','#928c83']))]
        for i,(dx,dy,r) in enumerate(((0,0,.40),(.42,-.10,.26),(-.36,-.16,.22),(.16,-.34,.17))): rock((x+dx,-y+dy,r*.55),(r*1.15,r*.95,r*.95),m[i%2],seed=i+3,sub=5,amp=.32)
    def camp2(g,x=6,y=5):
        rnd=random.Random(4);sd=[mat('s%d'%i,c,rough=.9,scale=4,bump=.9,bscale=14,wear=.4) for i,c in enumerate((['#4b4743','#757068'],['#5b5148','#8a7d6c'],['#3f3f42','#66666a']))]
        for k in range(13): a=k/13*6.283;rock((x+math.cos(a)*.56,-y+math.sin(a)*.52,.07),(.15,.125,.12),sd[k%3],seed=k,sub=4,amp=.25)
        ch=mat('ch',['#120d0a','#2e1d14','#6b4427'],rough=.95,scale=5,bump=1,bscale=20)
        for k in range(7): a=k*.898+.3;cyl((x+math.cos(a)*.17,-y+math.sin(a)*.17,.24),.062,.66,ch,rot=(math.sin(a)*.95,-math.cos(a)*.95,0),seg=12,bevel=.01)
        em=mat('em',['#3a0f05','#ff6a1a'],emit='#ff5a14',estr=2.2,scale=14)
        for k in range(14): a=rnd.random()*6.28;r=rnd.uniform(0,.36);rock((x+math.cos(a)*r,-y+math.sin(a)*r,.04),(.06,.05,.04),em,seed=k,sub=2)
        light('POINT',(x,-y,.45),9,'#ff7a22',.15)
    K={**{k:(1.1,.9,tuft(k)) for k in('lush','bloom','straw','shrub')},'lantern':(1.4,2.7,lantern2(False)),'lanternlit':(1.4,2.7,lantern2(True)),'light':(3.0,6.2,lighthouse(False)),'lightlit':(3.0,6.2,lighthouse(True)),'camp':(1.7,2.7,camp2),'crate':(1.5,1.9,turned(crate2,.42)),'stone':(1.7,2.5,heatstone),'walker':(1.0,1.4,None),'hut':(2.2,3.3,hut2((['#8a3322','#c05a3c'],['#a34530','#d27650'],['#7a2c20','#b04c34']),['#cdbd9c','#f1e6cc'])),'hut2':(2.2,3.3,hut2((['#2f4a63','#5b7f9c'],['#3b5a76','#6f94ae'],['#28405a','#4d6f8c']),['#c9c2b0','#efe9da'])),'hut3':(2.2,3.3,hut2((['#8a6a2c','#c9a24e'],['#a07d38','#dcb962'],['#75591f','#b48c3e']),['#bfa684','#e8d6b4'])),'dead':(2.0,2.6,dead),'mill':(3.7,3.4,mill),'boulder':(1.7,1.9,boulder),'cloud':(3.0,2.2,cloud),'sunny':(2.4,2.9,sunny),'well':(1.4,2.2,turned(well,.5)),'pine':(1.9,3.3,lambda g:g.pine(6,5,1.0,3)),'round':(2.4,3.0,lambda g:g.tree(6,5,1.0,'round',4)),'cherry':(2.4,3.0,lambda g:g.tree(6,5,1.0,'cherry',2)),'tower':(2.6,3.3,lambda g:tower(g,6,5)),'arch':(2.0,2.4,lambda g:arch(g,6,5))}
    for k,(w,h,f) in K.items():
        if K0 and k not in K0: continue
        if k=='walker': # 8つの向き × （立ち姿1＋歩み6）
            fr=[];Q=os.environ.get('QUICK')
            for i in range(8):
                for st in ((0,2) if Q else range(7)):
                    s,g=start(False);b0=set(bpy.data.objects);walker(g,0,0,None if st==0 else (st-1)/6);r=bpy.data.objects.new('r',None);bpy.context.collection.objects.link(r)
                    for o in set(bpy.data.objects)-b0-{r}: o.parent=r
                    r.location=(6,-5,0);r.rotation_euler=(0,0,i*math.pi/4);ph=math.radians(P);up=(.5-F)*h/math.cos(ph);fr.append(snap(k,(6,-5,up),w,h,P,160,24))
            if Q:
                S=Image.new('RGBA',(fr[0].width*8,fr[0].height*2),(64,84,128,255));[S.paste(a,(i//2*a.width,i%2*a.height),a) for i,a in enumerate(fr)];S.save('/tmp/w.png');continue
            S=Image.new('RGBA',(fr[0].width*56,fr[0].height));[S.paste(a,(i*fr[0].width,0)) for i,a in enumerate(fr)];S.save(os.path.join(O,'walker_spring.webp'),quality=92)
            continue
        for q in(False,True):
            s,g=start(q);f(g);ph=math.radians(P)
            # 足元が下から F の割合に来るように
            up=(-.0+.5-F)*h/math.cos(ph);im=snap(k,(6,-5,up),w,h,P,{'tower':130,'light':100,'lightlit':100}.get(k,130),28);n=f"{k}_{'winter' if q else 'spring'}.webp";im.save(os.path.join(O,n),quality=90);print(n,im.size)
{'tiles':tiles,'sprites':sprites}[sys.argv[1]]()
