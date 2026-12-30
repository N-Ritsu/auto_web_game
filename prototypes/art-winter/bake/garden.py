"""面のデータ(JSON)から、箱庭の「春」と「冬」を同じカメラで焼く
 python3 garden.py ../levels/demo.json spring|winter|data_spring|data_winter 倍率 細かさ"""
import json, sys
from kit import *
import numpy as np
PITCH=math.degrees(math.asin(.8))
WATER_Z=-.20
def smooth(a,b,x):
    t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def catmull(pts,n=14):
    P=[Vector(p) for p in pts]; P=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; out=[]
    for i in range(1,len(P)-2):
        for k in range(n):
            t=k/n; a,b,c,d=P[i-1:i+3]
            out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    out.append(P[-2]); return out
class Dist:
    """折れ線までの距離"""
    def __init__(s,polys):
        s.A=np.concatenate([np.array([tuple(p) for p in q[:-1]]) for q in polys]) if polys else None
        s.B=np.concatenate([np.array([tuple(p) for p in q[1:]]) for q in polys]) if polys else None
    def __call__(s,x,y):
        if s.A is None: return 99
        d=s.B-s.A; p=np.array([x,y])-s.A; t=np.clip((p*d).sum(1)/((d*d).sum(1)+1e-9),0,1)
        return float(np.sqrt(((p-d*t[:,None])**2).sum(1).min()))
class Garden:
    def __init__(g,lv,winter,q=1.0):
        g.lv=lv; g.mood=mood_of(lv); g.winter=winter; g.q=q; g.W=lv['w']; g.H=lv['h']
        cm=(lambda p:[Vector(q) for q in p]) if lv.get('ready') else catmull; g.cm=cm
        g.river=[Dist([cm(r['pts'])]) for r in lv['river']]; g.rw=[r['width'] for r in lv['river']]; g.fast=[bool(r.get('fast')) for r in lv['river']]
        g.gap=[Dist([cm(r['pts'])]) for r in lv.get('gaps',[])]; g.gw=[r['width'] for r in lv.get('gaps',[])]
        g.path=Dist([cm(p) for p in lv.get('path',[])])
        g.decorate()
        g.mats()
    def decorate(g):
        """木・岩・家を、道と川と仕掛けを隠さない所に置く"""
        lv=g.lv
        if 'trees' in lv: return
        rnd=random.Random(lv['seed']); gx,gy=lv['goal']
        keep=[lv['start'],lv['goal']]+[tuple(w[:2]) for w in lv.get('wheels',[])]+[q['at'] for q in lv.get('gates',[])]+lv.get('bushes',[])+lv.get('snow',[])+[tuple(d[k][:2]) for d in lv.get('docks',[]) for k in('board','off')]
        # 家は道の終わりのすぐ奥
        best=None
        for dx in(0,.25,-.25,.5,-.5,.8,-.8,1.1):
            for dy in(-.5,-.75,-.9,-1.1,-1.4):
                x,y=gx+dx,gy+dy
                if not(.95<x<g.W-.95 and .9<y): continue
                c=min(g.wd(x+a,y+b) for a in(-.8,0,.8) for b in(-.7,0,.5))
                if c<.12: continue
                e=abs(dx)+abs(dy+.75)+sum(max(0,2.1-(y-w[1]))*2 for w in lv.get('wheels',[]) if abs(x-w[0])<1.6 and y>w[1]-.4) # 屋根で水車を隠さない
                if best is None or e<best[0]: best=(e,x,y)
        lv['house']=[best[1],best[2]] if best else None; hx,hy=lv['house'] or (99,99)
        T=[];R=[]
        def clear(x,y,h,w):  # 幹から上（画面では奥）を隠しても困らないか
            for k in range(int(h/.2)+1):
                yy=y-k*.2
                for a in(-w,0,w):
                    if g.path(x+a,yy)<.62: return False
                    if k*.2<h*1.05 and g.wd(x+a*1.35,yy)<.10 : return False
                    if any(math.dist((x+a,yy),q)<1.0 for q in keep): return False
            return not(abs(x-hx)<1.5 and -.3<y-hy<2.6) and not(abs(x-hx)<1.15 and -1.2<y-hy<=0)
        for want,n in((1.15,4),(.9,3),(.65,3)):
            tries=0;k=0
            while k<n and tries<700:
                tries+=1;s0=want*rnd.uniform(.9,1.1);x=rnd.uniform(.55,g.W-.55);y=rnd.uniform(.5,g.H-.3)
                if g.wd(x,y)<.35 or not clear(x,y,1.75*s0,.5*s0) or any(math.dist((x,y),t[:2])<.95*(s0+t[2])*.8 for t in T): continue
                T.append([x,y,s0,rnd.choices(['cherry','round','pine'],[.42,.30,.28])[0]]);k+=1
        for i in range(400):
            if len(R)>8: break
            r=rnd.choice([.22,.3,.4,.5]);x=rnd.uniform(.3,g.W-.3);y=rnd.uniform(.3,g.H-.3)
            if g.wd(x,y)<r*.9 or g.path(x,y)<r+.45 or any(math.dist((x,y),t[:2])<r+.45*t[2] for t in T+R) or any(math.dist((x,y),q)<1.0 for q in keep) or (abs(x-hx)<1.2 and abs(y-hy)<1.0): continue
            R.append([x,y,r])
        lv['trees']=T;lv['rocks']=R
    def gd(g,x,y):
        return min((d(x,y)-w/2+.10*noise.noise(Vector((x*1.6,y*1.6,8)))+.07*noise.noise(Vector((x*5,y*5,2))) for d,w in zip(g.gap,g.gw)),default=9)
    def wd(g,x,y): return min(g.rd(x,y),g.gd(x,y))
    def rd(g,x,y): # 岸から測った距離。負なら川の中
        return min((d(x,y)-w/2 + .09*noise.noise(Vector((x*1.3,y*1.3,3)))+.04*noise.noise(Vector((x*4,y*4,5))) for d,w in zip(g.river,g.rw)),default=9)
    def isfast(g,x,y):
        if not any(g.fast): return False
        x,y=x+.20*noise.noise(Vector((x*2.6,y*2.6,40)))+.05*noise.noise(Vector((x*11,y*11,40))),y+.20*noise.noise(Vector((x*2.6,y*2.6,50)))+.05*noise.noise(Vector((x*11,y*11,50)))
        q=[(d(x,y)/w,f) for d,w,f in zip(g.river,g.rw,g.fast)]; return min(q)[1]
    def base(g,x,y,rd=None,pd=None):
        rd=g.rd(x,y) if rd is None else rd; pd=g.path(x,y) if pd is None else pd; gd=g.gd(x,y)
        open_=smooth(.35,1.5,min(rd,gd,pd))
        z=.05*noise.noise(Vector((x*.5,y*.5,1)))+.03*noise.noise(Vector((x*1.6,y*1.6,2)))
        z+=open_*(.26+.42*noise.noise(Vector((x*.55,y*.55,4))))
        z*=smooth(0,.8,min(rd,gd))*smooth(-.05,.9,min(x,g.W-x,y,g.H-y))
        c=1-smooth(-.40,.05,rd); bed=-.50+.05*noise.noise(Vector((x*2.2,y*2.2,6)))+.02*noise.noise(Vector((x*7,y*7,6))); z=z*(1-c)+bed*c
        if gd<.3:
            c=1-smooth(-.34,.03,gd); z=z*(1-c)-(2.3+.25*noise.noise(Vector((x*3,y*3,7))))*c
        return z
    def z(g,x,y):
        z=g.base(x,y)
        if g.winter: z+=.09*smooth(.02,.35,g.wd(x,y))
        return z
    def free(g,x,y,pad=.1,path=True,obj=True):
        if not(.1<x<g.W-.1 and .1<y<g.H-.1): return False
        if g.wd(x,y)<pad: return False
        if path and g.path(x,y)<.30: return False
        if obj:
            hx,hy=g.lv['house'] if g.lv.get('house') else (99,99)
            if abs(x-hx)<.95 and hy-.95<y<hy+.45: return False
        return True
    # ---- 材質 ----
    def mats(g):
        w=g.winter; M=g.M={}
        def S(m): return snow_mix(m) if w else m
        M['snow']=snowmat()
        M['soil']=mat('soil',['#4a3423','#6d4f35','#8a6a48'],rough=.95,scale=3,bump=.9,bscale=22)
        M['wood']=S(mat('wood',['#4a3222','#7d5b3e','#a37d58'],rough=.75,scale=4,stretch=(1,1,6),bump=.6,wear=.3))
        M['bark']=S(mat('bark',['#3d2b22','#5e4636','#77604d'],rough=.9,scale=5,stretch=(1,1,.4),bump=1,bscale=16))
        M['wall']=mat('wall',['#e2d3b6','#f7ecd6'],rough=.9,scale=3,bump=.6,bscale=14)
        M['roof']=[S(mat('ra%d'%i,[a,b],rough=.7,bump=.4,wear=.3)) for i,(a,b) in enumerate([('#a4452f','#c9654a'),('#b5533a','#d9795a'),('#933c2b','#b85a43')])]
        M['win']=mat('win',['#ffc874','#ffe3aa'],scale=3,emit='#ffb558',estr={'morning':3.5 if w else .9,'evening':4,'night':7}[g.mood])
        M['stone']=[S(mat('st%d'%i,[a,b],rough=.85,scale=3,bump=.8,bscale=9,wear=.3)) for i,(a,b) in enumerate([('#77736e','#a8a39a'),('#8a8178','#bfb5a6'),('#64666a','#94969a')])]
        M['box']=mat('box',['#5b3a24','#85573a','#a8744f'],rough=.5,scale=2.2,stretch=(1,9,9),bump=.35,wear=.35)
        M['boxs']=mat('boxs',['#5b3a24','#85573a','#a8744f'],rough=.5,scale=2.2,stretch=(9,1,9),bump=.35,wear=.35)
        if w:
            M['ground']=snowmat();bedmix(M['ground']);gapmix(M['ground'])
        else: M['ground']=groundmat()
        M['grass']=[leafmat('g%d'%i,c,.35) for i,c in enumerate([('#5f8f33','#9cc04c'),('#76a53b','#b7cf5c'),('#4c7d33','#83ad45')])]
        M['dry']=[leafmat('d%d'%i,c,.2) for i,c in enumerate([('#8a7044','#c2a56c'),('#6f5a3a','#a68a5b')])]
        M['cherry']=leafmat('ch',('#f08fae','#ffd6e0'),.45); M['cherry2']=leafmat('ch2',('#f7b3c6','#fff0f3'),.45)
        M['leaf']=leafmat('lf',('#4f8f3a','#a3cb55'),.4); M['leaf2']=leafmat('lf2',('#6da744','#cfe07a'),.4)
        M['pine']=leafmat('pine',('#2f6b46','#6fae5c') if not w else ('#2c5a48','#5a8a6c'),.25)
        M['pet']={'w':leafmat('pw',('#f4efe2','#ffffff'),.4),'y':leafmat('py',('#f2b52e','#ffe07a'),.4),'p':leafmat('pp',('#d8628c','#f7a9c0'),.4),'b':leafmat('pb',('#6a78d6','#a9b6f5'),.4),'r':leafmat('pr',('#d9452f','#f7805a'),.4)}
        M['vine']=S(mat('vine',['#4b5a2a','#75853d'] if not w else ['#4a3a2a','#6f5a44'],rough=.8,scale=6,bump=.7))
    # ---- 地面 ----
    def ground(g):
        n=int(26*g.q); nx=int(g.W*n);ny=int(g.H*n)
        V=[];c=[]
        for j in range(ny+1):
            for i in range(nx+1):
                x=i/n;y=j/n; rd=g.rd(x,y); gd=g.gd(x,y); pd=g.path(x,y); z=g.base(x,y,rd,pd)
                pa=1-smooth(.16,.34,pd+.07*noise.noise(Vector((x*3,y*3,9))))
                pa*=smooth(-.05,.12,min(rd,gd))
                if g.winter:
                    s=smooth(-.06,.30,min(rd,gd)); z+=(.10+.05*noise.noise(Vector((x*.9,y*.9,7))))*s - pa*.055*s
                    z+=.012*noise.noise(Vector((x*5,y*5,7)))*s
                else: z-=pa*.03
                V.append((x,-y,z)); c.append((pa,smooth(.02,-.10,rd),smooth(.03,-.06,gd)))
        F=[(j*(nx+1)+i,(j+1)*(nx+1)+i,(j+1)*(nx+1)+i+1,j*(nx+1)+i+1) for j in range(ny) for i in range(nx)]
        o=mesh('ground',V,F,M_g(g),smooth=True)
        a=o.data.color_attributes.new('zone','FLOAT_COLOR','POINT')
        a.data.foreach_set('color',np.array([(*q,1) for q in c],dtype=np.float32).ravel())
    def water(g):
        if not g.winter: return
        m=icemat(g) if g.winter else watermat()
        n=22;V=[];F=[];nx=int(g.W*n);ny=int(g.H*n)
        V=[(i/n,-j/n,WATER_Z+(.05 if g.winter else 0)) for j in range(ny+1) for i in range(nx+1)]
        for j in range(ny):
            for i in range(nx):
                if g.rd((i+.5)/n,(j+.5)/n)<.35 and not g.isfast((i+.5)/n,(j+.5)/n): k=j*(nx+1)+i; F.append((k,k+nx+1,k+nx+2,k+1))
        o=mesh('water',V,F,m,smooth=True)
    def box(g):
        W,H=g.W,g.H;t=.30;h=1.25;top=.16; M=g.M
        def plank(c,s,m,rot=(0,0,0)): return box(c,s,m,bevel=.035,rot=rot)
        z=top-h/2
        for k in range(3):
            hh=h/3; zz=top-hh*(k+.5)
            plank((W/2,-H-t/2,zz),(W+2*t,t,hh-.012),M['box']); plank((W/2,t/2,zz),(W+2*t,t,hh-.012),M['box'])
            plank((-t/2,-H/2,zz),(t,H-.004,hh-.012),M['boxs']); plank((W+t/2,-H/2,zz),(t,H-.004,hh-.012),M['boxs'])
        plank((W/2,-H/2,top-h),(W,H,.1),M['soil'])
        # 角の金具
        br=mat('brass',['#8a6a35','#c79f5a'],rough=.35,metal=.9,scale=8,bump=.2,wear=.3); g.M['brass']=br
        for sx in(-1,1):
            x=W/2+sx*(W/2+t-.14)
            box((x,-H-t-.012,top-h/2),(.36,.03,h*.62),br,bevel=.012); box((x,-H-t/2,top+.012),(.36,t+.05,.03),br,bevel=.012)
            for q in(-.26,.26): ball((x,-H-t-.03,top-h/2+q),.035,br,sub=2)
    # ---- 草と花 ----
    def plants(g):
        rnd=random.Random(g.lv['seed']); q=g.q
        if not g.winter:
            for k in range(3):
                V=[];F=[]
                for i in range(int(26000*q)):
                    x=rnd.uniform(0,g.W);y=rnd.uniform(0,g.H)
                    if not g.free(x,y,.03,obj=False): continue
                    dens=noise.noise(Vector((x*.8,y*.8,20+k)))
                    if dens<-.25 and rnd.random()<.6: continue
                    blade(V,F,x,-y,g.z(x,y)-.01,rnd.uniform(.07,.15)*(1+.5*max(0,dens)),rnd)
                mesh('grass',V,F,g.M['grass'][k])
            # 花の群れ
            for col,p in g.M['pet'].items():
                V=[];F=[];S=[];SF=[];C=[];CF=[]
                for c in range(9):
                    for _ in range(30):
                        cx=rnd.uniform(.3,g.W-.3);cy=rnd.uniform(.3,g.H-.3)
                        if g.free(cx,cy,.15): break
                    for i in range(rnd.randint(7,20)):
                        x=rnd.gauss(cx,.28);y=rnd.gauss(cy,.22)
                        if not g.free(x,y,.06): continue
                        z=g.z(x,y);h=rnd.uniform(.12,.22); blade(S,SF,x,-y,z,h,rnd,.007)
                        flower(V,F,C,CF,(x,-y,z+h),rnd.uniform(.035,.058),rnd)
                mesh('petal',V,F,p); mesh('stem',S,SF,g.M['grass'][0]); mesh('core',C,CF,g.M['pet']['y' if col!='y' else 'r'])
        else:
            V=[];F=[]
            for i in range(int(2600*q)):
                x=rnd.uniform(0,g.W);y=rnd.uniform(0,g.H)
                if not g.free(x,y,.08) or noise.noise(Vector((x*.9,y*.9,31)))<.12: continue
                for _ in range(3): blade(V,F,x+rnd.uniform(-.03,.03),-y,g.z(x,y)-.02,rnd.uniform(.10,.24),rnd,.008)
            mesh('dry',V,F,g.M['dry'][0])
        # 川岸の葦
        V=[];F=[];rr=random.Random(g.lv['seed']+5)
        for c in range(16):
            for _ in range(200):
                x=rr.uniform(.2,g.W-.2);y=rr.uniform(.2,g.H-.2)
                if -.10<g.rd(x,y)<.03 and g.gd(x,y)>.3 and g.path(x,y)>.8 and all(math.dist((x,y),w[:2])>1.1 for w in g.lv.get('wheels',[])) and all(math.dist((x,y),b[k])>1.0 for b in g.lv.get('bridges',[]) for k in 'ab'): break
            else: continue
            for i in range(16): blade(V,F,x+rr.gauss(0,.09),-y+rr.gauss(0,.06),-.25,rr.uniform(.35,.62),rr,.013)
        mesh('reed',V,F,g.M['grass'][2] if not g.winter else g.M['dry'][1])
        # 岸の小石
        rr=random.Random(g.lv['seed']+9);n=0
        proto=[rock((0,-50-k,0),(1,.85,.55),g.M['stone'][k%3],seed=60+k,sub=3,amp=.35).data for k in range(5)]
        for i in range(9000):
            x=rr.uniform(0,g.W);y=rr.uniform(0,g.H);d=g.rd(x,y)
            if n>470: break
            if not(-.34<d<.02) and not(d<=-.34 and rr.random()<.035): continue
            n+=1; o=bpy.data.objects.new('peb',rr.choice(proto)); bpy.context.collection.objects.link(o)
            s=rr.uniform(.03,.085)*(1.3 if d>-.1 else 1); o.scale=(s,s,s); o.location=(x,-y,g.base(x,y)+s*.15); o.rotation_euler=(rr.uniform(-.3,.3),rr.uniform(-.3,.3),rr.uniform(0,6))
        rr=random.Random(g.lv['seed']+13);n=0
        for i in range(12000):
            if not g.gap or n>260: break
            x=rr.uniform(0,g.W);y=rr.uniform(0,g.H);d=g.gd(x,y)
            if not(-.16<d<.05) or g.path(x,y)<.36: continue
            n+=1;o=bpy.data.objects.new('gr',rr.choice(proto));bpy.context.collection.objects.link(o);s=rr.uniform(.06,.17);o.scale=(s,s,s*1.2);o.location=(x,-y,g.base(x,y)+s*.1);o.rotation_euler=(rr.uniform(-.4,.4),rr.uniform(-.4,.4),rr.uniform(0,6))
        # 水車から門へ続く、灯る石の台座
        for q in g.lv.get('gates',[]):
            a=Vector(g.lv['wheels'][q['wheel']][:2]);b=Vector(q['at']);L=(b-a).length;k=int(L/.42)
            for i in range(2,k):
                p=a.lerp(b,i/k)
                if g.wd(*p)<.05: continue
                o=rock((p.x,-p.y,g.z(*p)+(.0 if not g.winter else .03)),(.095,.085,.05),g.M['stone'][2],seed=i,sub=3,amp=.15)
        rr=random.Random(g.lv['seed']+17);RR=[]
        for i in range(3000):
            if len(RR)>16 or not any(g.fast): break
            x=rr.uniform(0,g.W);y=rr.uniform(0,g.H)
            if not g.isfast(x,y) or g.rd(x,y)>-.22 or g.path(x,y)<.62 or any(math.dist((x,y),q)<.62 for q in RR): continue
            RR.append((x,y));r=rr.uniform(.13,.27);rock((x,-y,-.24),(r*1.15,r*1.05,r*1.4),g.M['stone'][rr.randrange(3)],seed=rr.random()*90,sub=4,amp=.42)
            if rr.random()<.6: rock((x+r*1.1,-y-r*.7,-.30),(r*.55,r*.5,r*.7),g.M['stone'][rr.randrange(3)],seed=rr.random()*90,sub=3,amp=.4)
        # 道の飛び石
        rr=random.Random(g.lv['seed']+11)
        for p in g.lv.get('path',[]):
            cs=g.cm(p) if not g.lv.get('ready') else [Vector(p[k]).lerp(Vector(p[k+1]),t/12) for k in range(len(p)-1) for t in range(12)];acc=0;last=None
            for q0 in cs:
                if last is None or (q0-last).length>.42:
                    last=q0;x,y=q0
                    if g.wd(x,y)<.12: continue
                    s=rr.uniform(.13,.19); o=rock((x+rr.uniform(-.04,.04),-y,g.z(x,y)-(.02 if not g.winter else .075)),(s*1.15,s*.95,.055),g.M['stone'][rr.randrange(3)],seed=rr.random()*50,sub=3,amp=.25)
    # ---- 木 ----
    def trees(g):
        for i,(x,y,s,kind) in enumerate(g.lv['trees']): g.tree(x,y,s,kind,i)
    def tree(g,x,y,s,kind,seed):
        if kind=='pine': return g.pine(x,y,s,seed)
        rnd=random.Random(seed*13+7); z0=g.z(x,y)-.05; tips=[];segs=[]
        def grow(p,d,L,r,lvl):
            k=4;pts=[(p.copy(),r)]
            for i in range(k):
                d=(d+Vector((rnd.uniform(-.22,.22),rnd.uniform(-.22,.22),rnd.uniform(-.05,.15)))).normalized(); p=p+d*L/k; pts.append((p.copy(),r*(1-.45*(i+1)/k)))
            segs.append(pts)
            if lvl>=2: tips.append((p.copy(),lvl))
            if lvl<(4 if g.q>.6 else 3):
                n=3 if lvl<2 else 2
                a0=rnd.random()*6.28
                for i in range(n):
                    a=a0+i*6.28/n+rnd.uniform(-.4,.4); sp=.75 if lvl else .62
                    nd=(d*(1-.3*sp)+Vector((math.cos(a),math.sin(a),.12))*sp).normalized(); grow(p,nd,L*rnd.uniform(.66,.82),r*.56,lvl+1)
        grow(Vector((x,-y,z0)),Vector((rnd.uniform(-.1,.1),0,1)),.62*s,.095*s,0)
        cu=bpy.data.curves.new('tr','CURVE');cu.dimensions='3D';cu.bevel_depth=1;cu.bevel_resolution=3
        for pts in segs:
            sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
            for q,(p,r) in zip(sp.points,pts): q.co=(*p,1);q.radius=max(r,.007)
        o=bpy.data.objects.new('tr',cu);bpy.context.collection.objects.link(o);cu.materials.append(g.M['bark'])
        for a in range(4): # 根
            t=a*1.57+rnd.random(); tube([(x+math.cos(t)*.02,-y+math.sin(t)*.02,z0+.16*s),(x+math.cos(t)*.11*s,-y+math.sin(t)*.11*s,z0+.065),(x+math.cos(t)*.19*s,-y+math.sin(t)*.19*s,z0+.015)],.026*s,g.M['bark'])
        if g.winter:
            cu=bpy.data.curves.new('ts','CURVE');cu.dimensions='3D';cu.bevel_depth=1;cu.bevel_resolution=2
            for pts in segs:
                d=(pts[-1][0]-pts[0][0]).normalized()
                if d.z>.9: continue
                sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
                for q,(p,r) in zip(sp.points,pts): rr=max(r,.009); q.co=(p.x,p.y,p.z+rr*.75,1);q.radius=rr*.72+.004
            o=bpy.data.objects.new('ts',cu);bpy.context.collection.objects.link(o);cu.materials.append(g.M['snow'])
            # 霧氷：枝先に細い小枝を出し、氷の粒をまとわせる
            tw=bpy.data.curves.new('tw','CURVE');tw.dimensions='3D';tw.bevel_depth=1;tw.bevel_resolution=1;V=[];F=[]
            for p,l in tips:
                for i in range(5):
                    d=Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(.5,.6))).normalized();L=rnd.uniform(.08,.19)*s;q=p.copy();sp=tw.splines.new('POLY');sp.points.add(3)
                    for k in range(4):
                        sp.points[k].co=(*q,1);sp.points[k].radius=.0055*(1-.2*k);q=q+d*L/3+Vector((0,0,-.006*k))
                        for e in range(5): c=q+Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,1)))*.016*s;leaf(V,F,c,Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(.8,1))).normalized(),.013*rnd.uniform(.6,1.4),rnd,round_=True)
            o=bpy.data.objects.new('tw',tw);bpy.context.collection.objects.link(o);tw.materials.append(g.M['snow']);mesh('rime',V,F,g.M['snow'])
            return
        mats=[g.M['cherry'],g.M['cherry2']] if kind=='cherry' else [g.M['leaf'],g.M['leaf2']]
        N=int((150 if kind=='cherry' else 170)*(1 if g.q>.6 else 2))
        cen=sum((p for p,_ in tips),Vector())/len(tips)
        for k,m in enumerate(mats):
            V=[];F=[]
            for p,l in tips:
                for i in range(N//2):
                    q=p+Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,.8)))*(.125 if kind=='cherry' else .14)*s
                    out=(q-cen).normalized()+Vector((rnd.uniform(-.7,.7),rnd.uniform(-.7,.7),rnd.uniform(-.2,.9)))
                    leaf(V,F,q,out.normalized(),(.031 if kind=='cherry' else .046)*rnd.uniform(.7,1.25),rnd,round_=kind=='cherry')
            mesh('leaves',V,F,m)
        if kind=='cherry': # 散った花びら
            V=[];F=[]
            for i in range(260):
                px=rnd.gauss(x+.15,.6);py=rnd.gauss(y+.15,.5)
                if g.free(px,py,.03,path=False): leaf(V,F,Vector((px,-py,g.z(px,py)+rnd.uniform(.03,.12))),Vector((rnd.uniform(-.4,.4),rnd.uniform(-.4,.4),1)).normalized(),.026,rnd,round_=True)
            mesh('fallen',V,F,mats[1])
    def pine(g,x,y,s,seed):
        rnd=random.Random(seed*31+3);z0=g.z(x,y)-.05;H=1.75*s
        cyl((x,-y,z0+H*.4),.07*s,H*.8,g.M['bark'],r2=.02,seg=10,bevel=0)
        V=[];F=[];SV=[];SF=[];L=8
        for l in range(L):
            t=l/(L-1);zc=z0+H*(.16+.80*t);R=(.50*(1-t)**.85+.05)*s;n=int(620*(1-t*.75)*(1 if g.q>.6 else .7))
            for i in range(n):
                a=rnd.random()*6.283;r=R*rnd.random()**.45*(1+.10*math.sin(a*7+l));p=Vector((x+math.cos(a)*r,-y+math.sin(a)*r,zc-r*.55+rnd.uniform(-.03,.05)*s))
                d=Vector((math.cos(a),math.sin(a),-.35+rnd.uniform(-.2,.3))).normalized();u=Vector((-math.sin(a),math.cos(a),0))*.012;k=len(V);q=p+d*rnd.uniform(.08,.14)*s
                V+=[tuple(p-u),tuple(p+u),tuple(q)];F.append((k,k+1,k+2))
            if g.winter: # 段ごとに積もった雪
                n=30;m=5;b=len(SV)
                for j in range(m+1):
                    for i in range(n):
                        a=i/n*6.283;r=R*(.10+.88*j/m)*(1+.13*noise.noise(Vector((math.cos(a)*1.6,math.sin(a)*1.6,l+seed))) if j else 1);SV.append((x+math.cos(a)*r,-y+math.sin(a)*r,zc-r*.55+.075*s*(1-(j/m)**3)+.02))
                for j in range(m):
                    for i in range(n):
                        if j>=m-1 and noise.noise(Vector((i*.45,l*3.1,seed)))<-.05: continue
                        SF.append((b+j*n+i,b+(j+1)*n+i,b+(j+1)*n+(i+1)%n,b+j*n+(i+1)%n))
        mesh('needles',V,F,g.M['pine'])
        if g.winter: mesh('psnow',SV,SF,g.M['snow'],smooth=True,solid=.03); ball((x,-y,z0+H*.98),.05*s,g.M['snow'],sub=2)
    def rocks(g):
        for i,(x,y,r) in enumerate(g.lv['rocks']):
            m=g.M['stone'][i%3]; o=rock((x,-y,g.z(x,y)+r*.12),(r,r*.8,r*.72),m,seed=i*3+2,sub=5,amp=.42); rock((x+r*.9,-y-r*.35,g.z(x,y)),(r*.4,r*.35,r*.3),m,seed=i*3+8,sub=4,amp=.4)
    # ---- 花の橋 ----
    def bridges(g):
        for b in g.lv.get('bridges',[]):
            before=set(bpy.data.objects); g.bridge(b)
            for o in set(bpy.data.objects)-before: o.pass_index=1
    def bridge(g,b):
        if 1:
            A=Vector((b['a'][0],-b['a'][1]));B=Vector((b['b'][0],-b['b'][1]));w=b['width'];rnd=random.Random(17)
            L=(B-A).length;d=(B-A)/L;n=Vector((-d.y,d.x)); arch=lambda t:.04+.34*math.sin(t*math.pi)
            P=lambda t,s,z=0:Vector((*(A+d*L*t+n*s),arch(t)+z))
            if b['kind']=='stone':
                for i in range(12):
                    t=(i+.5)/12; o=box(P(t,0,-.02),(L/12*1.03,w,.16),g.M['stone'][i%3],bevel=.03,rot=(0,-math.atan(.34*math.pi/L*math.cos(t*math.pi)),math.atan2(d.y,d.x)),wob=.008)
                return
            # 編んだつる。冬は途中で切れて垂れる
            for s in range(9):
                off=(s/8-.5)*w; ph=rnd.random()*6
                pts=[P(t,off+.045*math.sin(t*26+ph),.03*math.cos(t*26+ph)) for t in [i/60 for i in range(61)]]
                if g.winter:
                    c1=rnd.uniform(.17,.30);c2=rnd.uniform(.70,.83)
                    for seg in ([p for i,p in enumerate(pts) if i/60<c1],[p for i,p in enumerate(pts) if i/60>c2][::-1]):
                        e=seg[-1]; dd=(seg[-1]-seg[-3]).normalized()
                        tail=[e+dd*.06*k+Vector((rnd.uniform(-.02,.02),0,-.018*k*k)) for k in range(1,6)]; tube(seg+tail,.022,g.M['vine'])
                else: tube(pts,.024,g.M['vine'])
            for side in(-1,1):
                for h in(.24,):
                    pts=[P(t,side*w/2,h+.02*math.sin(t*30)) for t in [i/40 for i in range(41)]]
                    if not g.winter: tube(pts,.02,g.M['vine'])
                    else: tube(pts[:7],.018,g.M['vine']);tube(pts[-6:],.018,g.M['vine'])
                for t in (0.02,.2,.4,.6,.8,.98):
                    if g.winter and .25<t<.75: continue
                    p=P(t,side*w/2,-.05); tube([p,p+Vector((0,0,.33))],.026,g.M['wood'])
            if g.winter:
                V=[];F=[]
                for i in range(260):
                    t=rnd.choice([rnd.uniform(0,.24),rnd.uniform(.76,1)]);p=P(t,rnd.uniform(-w/2,w/2),.04); leaf(V,F,p,Vector((rnd.uniform(-1,1),rnd.uniform(-1,1),.6)).normalized(),.035,rnd)
                mesh('dead',V,F,g.M['dry'][1]); 
                for i in range(26):
                    t=rnd.choice([rnd.uniform(0,.2),rnd.uniform(.8,1)]); ball(P(t,rnd.uniform(-w/2,w/2),.04),rnd.uniform(.04,.075),g.M['snow'],scale=(1.4,1.1,.5),sub=2)
                return
            V=[];F=[]
            for i in range(int(2600)):
                t=rnd.random();s=rnd.uniform(-.5,.5);edge=rnd.random()<.45
                if edge: s=rnd.choice([-1,1])*rnd.gauss(.5,.03)
                p=P(t,s*w,rnd.uniform(.0,.05) if not edge else rnd.uniform(-.06,.28)); leaf(V,F,p,Vector((rnd.uniform(-.6,.6),rnd.uniform(-.9,.3),1)).normalized(),rnd.uniform(.03,.05),rnd)
            mesh('bl',V,F,g.M['leaf'])
            for col,cnt in(('p',210),('w',200),('y',90),('r',60)):
                V=[];F=[];C=[];CF=[]
                for i in range(cnt):
                    t=rnd.random();edge=rnd.random()<.68;s=rnd.choice([-1,1])*rnd.gauss(.5,.04) if edge else rnd.uniform(-.45,.45)
                    p=P(t,s*w,rnd.uniform(.02,.31) if edge else .055); flower(V,F,C,CF,tuple(p),rnd.uniform(.045,.08),rnd,tilt=.9)
                mesh('bf',V,F,g.M['pet'][col]);mesh('bc',C,CF,g.M['pet']['y' if col!='y' else 'r'])
    def house(g):
        if not g.lv.get('house'): return
        from house import cottage
        x,y=g.lv['house']
        if g.mood!='morning': light('POINT',(x-.38,-y-1.0,.55),{'evening':8,'night':16}[g.mood],'#ffab4e',.1);light('POINT',(x+.35,-y-1.0,.75),{'evening':5,'night':14}[g.mood],'#ffab4e',.1)
        cottage(g,x,-y,g.z(x,y)-.03)
    def lamps(g):
        """夜の庭の道ばたに立つ、小さな灯り"""
        if g.mood!='night': return
        rr=random.Random(g.lv['seed']+23);L=[];iron=mat('iron',['#2b2d33','#4a4f58'],rough=.45,metal=.7);gl=mat('lampg',['#ffdf9a','#fff0c4'],emit='#ffb650',estr=9)
        for i in range(4000):
            if len(L)>=6: break
            x=rr.uniform(.4,g.W-.4);y=rr.uniform(.6,g.H-.4)
            if not .34<g.path(x,y)<.62 or g.wd(x,y)<.22 or any(math.dist((x,y),q)<2.0 for q in L) or any(math.dist((x,y),q[:2])<.8 for q in g.lv['trees']+g.lv['rocks']+[(*b,0) for b in g.lv.get('bushes',[])+g.lv.get('snow',[])]+[(*q['at'],0) for q in g.lv.get('gates',[])]+[(*g.lv['house'],0)]): continue
            L.append((x,y));z=g.z(x,y);cyl((x,-y,z+.22),.022,.46,iron,seg=10);cyl((x,-y,z+.45),.07,.03,iron,seg=12);ball((x,-y,z+.53),.068,gl,scale=(1,1,1.1),sub=3);cyl((x,-y,z+.625),.09,.06,iron,r2=.012,seg=12)
            rock((x+.07,-y-.03,z),(.08,.07,.05),g.M['stone'][0],seed=i,sub=3)
            if g.winter: ball((x,-y,z+.66),.06,g.M['snow'],scale=(1.2,1.2,.5),sub=2)
            light('POINT',(x,-y-.10,z+.60),20 if not g.winter else 12,'#ffa845',.07)
    def build(g,data=False):
        g.ground();g.water();g.box()
        if not data: g.plants()
        g.trees();g.rocks();g.bridges();g.house();g.lamps()

def M_g(g): return g.M['ground']
def blade(V,F,x,y,z,h,rnd,w=.011):
    b=rnd.random()*6.28;dx=math.cos(b)*w;dy=math.sin(b)*w;lx=rnd.uniform(-.45,.45)*h;ly=rnd.uniform(-.3,.3)*h;k=len(V)
    V+=[(x-dx,y-dy,z),(x+dx,y+dy,z),(x+dx*.7+lx*.4,y+dy*.7+ly*.4,z+h*.6),(x-dx*.7+lx*.4,y-dy*.7+ly*.4,z+h*.6),(x+lx,y+ly,z+h)]
    F+=[(k,k+1,k+2,k+3),(k+3,k+2,k+4)]
def frame(n):
    a=Vector((0,0,1)) if abs(n.z)<.9 else Vector((1,0,0)); u=n.cross(a).normalized(); return u,n.cross(u)
def leaf(V,F,p,n,r,rnd,round_=False):
    u,v=frame(n);a=rnd.random()*6.28;u,v=u*math.cos(a)+v*math.sin(a),v*math.cos(a)-u*math.sin(a);k=len(V)
    if round_:
        V+=[tuple(p+(u*math.cos(t)+v*math.sin(t))*r*(1 if i%2 else .82)+n*(.25*r if i%3==0 else 0)) for i,t in enumerate([j*6.283/6 for j in range(6)])]; F.append(tuple(range(k,k+6)))
    else:
        V+=[tuple(p-u*r),tuple(p+v*r*.5+n*r*.15),tuple(p+u*r),tuple(p-v*r*.5+n*r*.15)];F.append((k,k+1,k+2,k+3))
def flower(V,F,C,CF,p,r,rnd,tilt=.5):
    n=Vector((rnd.uniform(-tilt,tilt),rnd.uniform(-tilt,tilt*.3),1)).normalized();u,v=frame(n);p=Vector(p);a0=rnd.random()*6
    for i in range(5):
        a=a0+i*1.2566;d=u*math.cos(a)+v*math.sin(a);s=u*-math.sin(a)+v*math.cos(a);k=len(V)
        V+=[tuple(p+d*r*.15),tuple(p+d*r*.65+s*r*.42+n*r*.22),tuple(p+d*r*1.08+n*r*.30),tuple(p+d*r*.65-s*r*.42+n*r*.22)];F.append((k,k+1,k+2,k+3))
    k=len(C);C+=[tuple(p+(u*math.cos(t)+v*math.sin(t))*r*.24+n*r*.22) for t in [j*1.047 for j in range(6)]];CF.append(tuple(range(k,k+6)))
# ---- 特別な材質 ----
def leafmat(name,cols,trans):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF']
    g=n.new('ShaderNodeNewGeometry');r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=srgb(cols[0]);r.color_ramp.elements[1].color=srgb(cols[1])
    l.new(g.outputs['Random Per Island'],r.inputs[0]);l.new(r.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.6
    t=n.new('ShaderNodeBsdfTranslucent');l.new(r.outputs[0],t.inputs[0]);x=n.new('ShaderNodeMixShader');x.inputs[0].default_value=trans
    l.new(b.outputs[0],x.inputs[1]);l.new(t.outputs[0],x.inputs[2]);l.new(x.outputs[0],n['Material Output'].inputs[0]);return m
def snowmat():
    m=mat('snow',['#dfe9f6','#ffffff'],rough=.6,scale=2,bump=.22,bscale=26);b=m.node_tree.nodes['Principled BSDF']
    return m
def snow_mix(m,lo=.35,hi=.62):
    """上を向いた面に雪を積もらせる"""
    n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF'];s=b.inputs['Base Color'].links[0].from_socket
    g=n.new('ShaderNodeNewGeometry');sp=n.new('ShaderNodeSeparateXYZ');l.new(g.outputs['Normal'],sp.inputs[0])
    z=n.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=9;z.inputs['Detail'].default_value=5
    a=n.new('ShaderNodeMath');a.operation='MULTIPLY_ADD';l.new(z.outputs[0],a.inputs[0]);a.inputs[1].default_value=.35;l.new(sp.outputs['Z'],a.inputs[2])
    r=n.new('ShaderNodeMapRange');r.inputs[1].default_value=lo+.17;r.inputs[2].default_value=hi+.17;l.new(a.outputs[0],r.inputs[0])
    x=n.new('ShaderNodeMixRGB');l.new(r.outputs[0],x.inputs[0]);l.new(s,x.inputs[1]);x.inputs[2].default_value=srgb('#f3f8ff');l.new(x.outputs[0],b.inputs['Base Color']);return m
def groundmat():
    m=mat('ground',['#4f7a2c','#739b3b','#8fae48'],rough=.95,scale=1.6,bump=.6,bscale=24);n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF']
    s=b.inputs['Base Color'].links[0].from_socket;a=n.new('ShaderNodeVertexColor');a.layer_name='zone';sp=n.new('ShaderNodeSeparateColor');l.new(a.outputs[0],sp.inputs[0])
    z=n.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=7;z.inputs['Detail'].default_value=8
    def ramp(c0,c1):
        r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.3;r.color_ramp.elements[1].position=.7;r.color_ramp.elements[0].color=srgb(c0);r.color_ramp.elements[1].color=srgb(c1);l.new(z.outputs[0],r.inputs[0]);return r
    p=ramp('#a57f54','#d9bb8a');w=ramp('#8d7a58','#c9b78d')
    x=n.new('ShaderNodeMixRGB');l.new(sp.outputs[0],x.inputs[0]);l.new(s,x.inputs[1]);l.new(p.outputs[0],x.inputs[2])
    y=n.new('ShaderNodeMixRGB');l.new(sp.outputs[1],y.inputs[0]);l.new(x.outputs[0],y.inputs[1]);l.new(w.outputs[0],y.inputs[2]);l.new(y.outputs[0],b.inputs['Base Color']);gapmix(m,sp.outputs[2]);return m
def bedmix(m):
    n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF'];s=b.inputs['Base Color'].links[0].from_socket
    a=n.new('ShaderNodeVertexColor');a.layer_name='zone';q=n.new('ShaderNodeSeparateColor');l.new(a.outputs[0],q.inputs[0])
    z=n.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=5;z.inputs['Detail'].default_value=8;r=n.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.35;e[1].position=.62;e[0].color=srgb('#8d8676');e[1].color=srgb('#dfe6ec');l.new(z.outputs[0],r.inputs[0])
    x=n.new('ShaderNodeMixRGB');l.new(q.outputs[1],x.inputs[0]);l.new(s,x.inputs[1]);l.new(r.outputs[0],x.inputs[2]);l.new(x.outputs[0],b.inputs['Base Color'])
def gapmix(m,fac=None):
    """谷の壁：深いほど暗い岩"""
    n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF'];s=b.inputs['Base Color'].links[0].from_socket
    if fac is None:
        a=n.new('ShaderNodeVertexColor');a.layer_name='zone';q=n.new('ShaderNodeSeparateColor');l.new(a.outputs[0],q.inputs[0]);fac=q.outputs[2]
    g=n.new('ShaderNodeNewGeometry');p=n.new('ShaderNodeSeparateXYZ');l.new(g.outputs['Position'],p.inputs[0])
    z=n.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=4;z.inputs['Detail'].default_value=8
    r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=srgb('#4a4038');r.color_ramp.elements[1].color=srgb('#a08c76');r.color_ramp.elements[0].position=.3;r.color_ramp.elements[1].position=.7;l.new(z.outputs[0],r.inputs[0])
    d=n.new('ShaderNodeMapRange');d.inputs[1].default_value=-.95;d.inputs[2].default_value=.0;d.inputs[3].default_value=0;d.inputs[4].default_value=1;l.new(p.outputs['Z'],d.inputs[0])
    k=n.new('ShaderNodeMixRGB');l.new(d.outputs[0],k.inputs[0]);k.inputs[1].default_value=srgb('#0d0c10');l.new(r.outputs[0],k.inputs[2])
    x=n.new('ShaderNodeMixRGB');l.new(fac,x.inputs[0]);l.new(s,x.inputs[1]);l.new(k.outputs[0],x.inputs[2]);l.new(x.outputs[0],b.inputs['Base Color'])
def watermat():
    m=bpy.data.materials.new('water');m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;n.remove(n['Principled BSDF'])
    t=n.new('ShaderNodeBsdfTransparent');t.inputs[0].default_value=srgb('#8fdcd6');g=n.new('ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=.06
    d=n.new('ShaderNodeBsdfDiffuse');d.inputs[0].default_value=srgb('#3fa9b5')
    z=n.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=3.2;z.inputs['Detail'].default_value=3;bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.25;bp.inputs['Distance'].default_value=.05;l.new(z.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],g.inputs['Normal'])
    a=n.new('ShaderNodeMixShader');a.inputs[0].default_value=.30;l.new(t.outputs[0],a.inputs[1]);l.new(d.outputs[0],a.inputs[2])
    f=n.new('ShaderNodeFresnel');f.inputs[0].default_value=1.33;l.new(bp.outputs[0],f.inputs['Normal']);mu=n.new('ShaderNodeMath');mu.operation='MULTIPLY';mu.inputs[1].default_value=2.2;l.new(f.outputs[0],mu.inputs[0])
    x=n.new('ShaderNodeMixShader');l.new(mu.outputs[0],x.inputs[0]);l.new(a.outputs[0],x.inputs[1]);l.new(g.outputs[0],x.inputs[2]);l.new(x.outputs[0],n['Material Output'].inputs[0]);return m
def icemat(g):
    m=mat('ice',['#8fc7e2','#c4e4f2','#e8f6fc'],rough=.18,scale=1.7,bump=.12,bscale=5);n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF'];s=b.inputs['Base Color'].links[0].from_socket
    tc=n.new('ShaderNodeTexCoord');nz=n.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=2.5;nz.inputs['Detail'].default_value=6;l.new(tc.outputs['Object'],nz.inputs['Vector'])
    mv=n.new('ShaderNodeMixRGB');mv.blend_type='LINEAR_LIGHT';mv.inputs[0].default_value=.28;l.new(tc.outputs['Object'],mv.inputs[1]);l.new(nz.outputs[1],mv.inputs[2])
    for sc,wd,st in((1.1,.022,.95),(2.6,.016,.55)):
        v=n.new('ShaderNodeTexVoronoi');v.feature='DISTANCE_TO_EDGE';v.inputs['Scale'].default_value=sc;l.new(mv.outputs[0],v.inputs['Vector'])
        r=n.new('ShaderNodeMapRange');r.inputs[1].default_value=0;r.inputs[2].default_value=wd;r.inputs[3].default_value=st;r.inputs[4].default_value=0;l.new(v.outputs['Distance'],r.inputs[0])
        x=n.new('ShaderNodeMixRGB');l.new(r.outputs[0],x.inputs[0]);l.new(s,x.inputs[1]);x.inputs[2].default_value=srgb('#ffffff');s=x.outputs[0]
    l.new(s,b.inputs['Base Color']);b.inputs['Coat Weight'].default_value=.6;b.inputs['Coat Roughness'].default_value=.08;return m

def mood_of(lv): return ['morning','evening','night'][min(2,(lv.get('n',1)-1)//3)]
def lights(winter,mood='morning'):
    if mood=='evening':
        c=(6,-5,0);world('#c3a4c0' if not winter else '#b0a6dc',1.05);light('SUN',(c[0]-9,c[1]+2.6,4.6),8.0 if not winter else 5.6,'#ff9d55' if not winter else '#ffab78',.05,c)
        light('AREA',(6,-19,9),330,'#ffc9a8' if not winter else '#d8c4f0',9,c);return
    if mood=='night':
        c=(6,-5,0);world('#3a5cae',1.75 if not winter else .95);light('SUN',(c[0]-5,c[1]+4,8),4.3 if not winter else 2.3,'#a9c6ff',.05,c)
        light('AREA',(6,-19,9),330 if not winter else 170,'#6f94e0',9,c);return
    c=(6,-5,0)
    if winter: world('#a4c2f0',1.05); light('SUN',(c[0]-6,c[1]+2.5,7),4.4,'#fff1dc',.05,c)
    else: world('#c4dcf4',1.05); light('SUN',(c[0]-6,c[1]+2.5,7),6.0,'#ffe3b4',.05,c)
    light('AREA',(6,-19,9),420 if not winter else 380,'#ffeedd' if not winter else '#dfe9ff',9,c)
def frame_cam(lv):
    """画像の範囲：地面の座標で x -0.9〜W+0.9、画面の縦は上に3.0、下に1.7 の余白（倍率を掛ける前の単位）"""
    W,H=lv['w'],lv['h'];w=W+1.8;top=2.2;bot=1.5;h=H*.8+top+bot
    # 画面の縦位置 s(下向き)= y*.8 - z*.6。中心 s0
    s0=(H*.8+bot-top)/2; yc=s0/.8; cam((W/2,-yc,0),w,h,pitch=PITCH); return w,h
def data_pass():
    """R=水 G=手前方向の位置 B=高さ"""
    m=bpy.data.materials.new('data');m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;n.remove(n['Principled BSDF'])
    g=n.new('ShaderNodeNewGeometry');s=n.new('ShaderNodeSeparateXYZ');l.new(g.outputs['Position'],s.inputs[0]);oi=n.new('ShaderNodeObjectInfo')
    a=n.new('ShaderNodeMapRange');a.inputs[1].default_value=.5;a.inputs[2].default_value=-12.5;l.new(s.outputs['Y'],a.inputs[0])
    b=n.new('ShaderNodeMapRange');b.inputs[1].default_value=-1.0;b.inputs[2].default_value=3.0;l.new(s.outputs['Z'],b.inputs[0])
    c=n.new('ShaderNodeCombineColor');l.new(oi.outputs['Object Index'],c.inputs[0]);l.new(a.outputs[0],c.inputs[1]);l.new(b.outputs[0],c.inputs[2])
    e=n.new('ShaderNodeEmission');l.new(c.outputs[0],e.inputs[0]);l.new(e.outputs[0],n['Material Output'].inputs[0])
    vl=bpy.context.view_layer;vl.material_override=m
    s=bpy.context.scene;s.view_settings.view_transform='Raw';s.view_settings.look='None';s.cycles.use_denoising=False;s.cycles.pixel_filter_type='BOX';s.cycles.filter_width=.01
if __name__=='__main__':
    f,kind,ppu,q=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]);spp=int(sys.argv[5]) if len(sys.argv)>5 else 64
    lv=json.load(open(f));name=os.path.splitext(os.path.basename(f))[0]
    s=reset();s.cycles.max_bounces=6;s.cycles.transparent_max_bounces=12;s.view_settings.look='AgX - Punchy'
    winter='winter' in kind;random.seed(1);g=Garden(lv,winter,q);g.build(kind.startswith('data'));lights(winter,'morning' if kind=='dawn' else g.mood);w,h=frame_cam(lv)
    if kind.startswith('data'): data_pass();spp=1
    else:
        m=mat('sc',['#fff','#fff'][:1]*2 if 0 else ['#ffffff','#ffffff']);p=mesh('table',[(-20,20,-1.12),(40,20,-1.12),(40,-40,-1.12),(-20,-40,-1.12)],[(0,3,2,1)],m);p.is_shadow_catcher=True
    shoot(f'{name}_{kind}',w,h,ppu,spp)
