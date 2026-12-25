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
        g.lv=lv; g.winter=winter; g.q=q; g.W=lv['w']; g.H=lv['h']
        g.river=[Dist([catmull(r['pts'])]) for r in lv['river']]; g.rw=[r['width'] for r in lv['river']]
        g.path=Dist([catmull(p) for p in lv.get('path',[])])
        g.mats()
    def rd(g,x,y): # 岸から測った距離。負なら川の中
        return min((d(x,y)-w/2 + .09*noise.noise(Vector((x*1.3,y*1.3,3)))+.04*noise.noise(Vector((x*4,y*4,5))) for d,w in zip(g.river,g.rw)),default=9)
    def base(g,x,y,rd=None,pd=None):
        rd=g.rd(x,y) if rd is None else rd
        z=.10*noise.noise(Vector((x*.45,y*.45,1)))+.03*noise.noise(Vector((x*1.6,y*1.6,2)))
        z*=smooth(0,.8,rd)
        c=1-smooth(-.42,.06,rd); z=z*(1-c)-.52*c
        return z
    def z(g,x,y):
        z=g.base(x,y)
        if g.winter: z+=.09*smooth(.02,.35,g.rd(x,y))
        return z
    def free(g,x,y,pad=.1,path=True,obj=True):
        if not(.1<x<g.W-.1 and .1<y<g.H-.1): return False
        if g.rd(x,y)<pad: return False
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
        M['win']=mat('win',['#ffc874','#ffe3aa'],scale=3,emit='#ffb558',estr=3.5 if w else .9)
        M['stone']=[S(mat('st%d'%i,[a,b],rough=.85,scale=3,bump=.8,bscale=9,wear=.3)) for i,(a,b) in enumerate([('#77736e','#a8a39a'),('#8a8178','#bfb5a6'),('#64666a','#94969a')])]
        M['box']=mat('box',['#5b3a24','#85573a','#a8744f'],rough=.5,scale=2.2,stretch=(1,9,9),bump=.35,wear=.35)
        M['boxs']=mat('boxs',['#5b3a24','#85573a','#a8744f'],rough=.5,scale=2.2,stretch=(9,1,9),bump=.35,wear=.35)
        if w:
            M['ground']=M['snow']
        else: M['ground']=groundmat()
        M['grass']=[leafmat('g%d'%i,c,.35) for i,c in enumerate([('#5f8f33','#9cc04c'),('#76a53b','#b7cf5c'),('#4c7d33','#83ad45')])]
        M['dry']=[leafmat('d%d'%i,c,.2) for i,c in enumerate([('#8a7044','#c2a56c'),('#6f5a3a','#a68a5b')])]
        M['cherry']=leafmat('ch',('#f08fae','#ffd6e0'),.45); M['cherry2']=leafmat('ch2',('#f7b3c6','#fff0f3'),.45)
        M['leaf']=leafmat('lf',('#4f8f3a','#a3cb55'),.4); M['leaf2']=leafmat('lf2',('#6da744','#cfe07a'),.4)
        M['pet']={'w':leafmat('pw',('#f4efe2','#ffffff'),.4),'y':leafmat('py',('#f2b52e','#ffe07a'),.4),'p':leafmat('pp',('#d8628c','#f7a9c0'),.4),'b':leafmat('pb',('#6a78d6','#a9b6f5'),.4),'r':leafmat('pr',('#d9452f','#f7805a'),.4)}
        M['vine']=S(mat('vine',['#4b5a2a','#75853d'] if not w else ['#4a3a2a','#6f5a44'],rough=.8,scale=6,bump=.7))
    # ---- 地面 ----
    def ground(g):
        n=int(26*g.q); nx=int(g.W*n);ny=int(g.H*n)
        V=[];c=[]
        for j in range(ny+1):
            for i in range(nx+1):
                x=i/n;y=j/n; rd=g.rd(x,y); pd=g.path(x,y); z=g.base(x,y,rd)
                pa=1-smooth(.16,.34,pd+.07*noise.noise(Vector((x*3,y*3,9))))
                pa*=smooth(-.05,.12,rd)
                if g.winter:
                    s=smooth(-.06,.30,rd); z+=(.10+.05*noise.noise(Vector((x*.9,y*.9,7))))*s - pa*.055*s
                    z+=.012*noise.noise(Vector((x*5,y*5,7)))*s
                else: z-=pa*.03
                V.append((x,-y,z)); c.append((pa,smooth(.0,-.12,rd),0))
        F=[(j*(nx+1)+i,(j+1)*(nx+1)+i,(j+1)*(nx+1)+i+1,j*(nx+1)+i+1) for j in range(ny) for i in range(nx)]
        o=mesh('ground',V,F,M_g(g),smooth=True)
        a=o.data.color_attributes.new('zone','FLOAT_COLOR','POINT')
        a.data.foreach_set('color',np.array([(*q,1) for q in c],dtype=np.float32).ravel())
    def water(g):
        m=icemat(g) if g.winter else watermat()
        n=8;V=[];F=[];nx=int(g.W*n);ny=int(g.H*n)
        V=[(i/n,-j/n,WATER_Z+(.05 if g.winter else 0)) for j in range(ny+1) for i in range(nx+1)]
        for j in range(ny):
            for i in range(nx):
                if g.rd((i+.5)/n,(j+.5)/n)<.35: k=j*(nx+1)+i; F.append((k,k+nx+1,k+nx+2,k+1))
        o=mesh('water',V,F,m,smooth=True); o.pass_index=1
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
                if -.10<g.rd(x,y)<.03 and g.path(x,y)>.8 and all(math.dist((x,y),b[k])>1.0 for b in g.lv.get('bridges',[]) for k in 'ab'): break
            else: continue
            for i in range(16): blade(V,F,x+rr.gauss(0,.09),-y+rr.gauss(0,.06),-.25,rr.uniform(.35,.62),rr,.013)
        mesh('reed',V,F,g.M['grass'][2] if not g.winter else g.M['dry'][1])
        # 岸の小石
        rr=random.Random(g.lv['seed']+9);n=0
        proto=[rock((0,-50-k,0),(1,.85,.55),g.M['stone'][k%3],seed=60+k,sub=3,amp=.35).data for k in range(5)]
        for i in range(9000):
            x=rr.uniform(0,g.W);y=rr.uniform(0,g.H);d=g.rd(x,y)
            if not(-.34<d<.02) or n>420: continue
            n+=1; o=bpy.data.objects.new('peb',rr.choice(proto)); bpy.context.collection.objects.link(o)
            s=rr.uniform(.03,.085)*(1.3 if d>-.1 else 1); o.scale=(s,s,s); o.location=(x,-y,g.base(x,y)+s*.15); o.rotation_euler=(rr.uniform(-.3,.3),rr.uniform(-.3,.3),rr.uniform(0,6))
        # 道の飛び石
        rr=random.Random(g.lv['seed']+11)
        for p in g.lv.get('path',[]):
            cs=catmull(p,20);acc=0;last=None
            for q0 in cs:
                if last is None or (q0-last).length>.42:
                    last=q0;x,y=q0
                    if g.rd(x,y)<.12: continue
                    s=rr.uniform(.13,.19); o=rock((x+rr.uniform(-.04,.04),-y,g.z(x,y)-(.02 if not g.winter else .075)),(s*1.15,s*.95,.055),g.M['stone'][rr.randrange(3)],seed=rr.random()*50,sub=3,amp=.25)
    # ---- 木 ----
    def trees(g):
        for i,(x,y,s,kind) in enumerate(g.lv['trees']): g.tree(x,y,s,kind,i)
    def tree(g,x,y,s,kind,seed):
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
            t=a*1.57+rnd.random(); tube([(x+math.cos(t)*.02,-y+math.sin(t)*.02,z0+.16*s),(x+math.cos(t)*.13*s,-y+math.sin(t)*.13*s,z0+.06),(x+math.cos(t)*.24*s,-y+math.sin(t)*.24*s,z0)],.03*s,g.M['bark'])
        if g.winter:
            cu=bpy.data.curves.new('ts','CURVE');cu.dimensions='3D';cu.bevel_depth=1;cu.bevel_resolution=2
            for pts in segs:
                d=(pts[-1][0]-pts[0][0]).normalized()
                if d.z>.9: continue
                sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
                for q,(p,r) in zip(sp.points,pts): rr=max(r,.009); q.co=(p.x,p.y,p.z+rr*.9,1);q.radius=rr*.95+.007
            o=bpy.data.objects.new('ts',cu);bpy.context.collection.objects.link(o);cu.materials.append(g.M['snow'])
            for p,l in tips:
                if rnd.random()<.35: ball((p.x,p.y,p.z+.01),rnd.uniform(.025,.05)*s,g.M['snow'],scale=(1.3,1.1,.8),sub=2)
            return
        mats=[g.M['cherry'],g.M['cherry2']] if kind=='cherry' else [g.M['leaf'],g.M['leaf2']]
        N=int((130 if kind=='cherry' else 120)*max(.5,g.q)*(1 if g.q>.6 else 2))
        cen=sum((p for p,_ in tips),Vector())/len(tips)
        for k,m in enumerate(mats):
            V=[];F=[]
            for p,l in tips:
                for i in range(N//2):
                    q=p+Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,.8)))*.125*s
                    out=(q-cen).normalized()+Vector((rnd.uniform(-.7,.7),rnd.uniform(-.7,.7),rnd.uniform(-.2,.9)))
                    leaf(V,F,q,out.normalized(),(.030 if kind=='cherry' else .040)*rnd.uniform(.7,1.25),rnd,round_=kind=='cherry')
            mesh('leaves',V,F,m)
        if kind=='cherry': # 散った花びら
            V=[];F=[]
            for i in range(260):
                px=rnd.gauss(x+.15,.6);py=rnd.gauss(y+.15,.5)
                if g.free(px,py,.03,path=False): leaf(V,F,Vector((px,-py,g.z(px,py)+rnd.uniform(.03,.12))),Vector((rnd.uniform(-.4,.4),rnd.uniform(-.4,.4),1)).normalized(),.026,rnd,round_=True)
            mesh('fallen',V,F,mats[1])
    def rocks(g):
        for i,(x,y,r) in enumerate(g.lv['rocks']):
            m=g.M['stone'][i%3]; o=rock((x,-y,g.z(x,y)+r*.12),(r,r*.8,r*.72),m,seed=i*3+2,sub=5,amp=.42); rock((x+r*.9,-y-r*.35,g.z(x,y)),(r*.4,r*.35,r*.3),m,seed=i*3+8,sub=4,amp=.4)
    # ---- 花の橋 ----
    def bridges(g):
        for b in g.lv.get('bridges',[]):
            A=Vector((b['a'][0],-b['a'][1]));B=Vector((b['b'][0],-b['b'][1]));w=b['width'];rnd=random.Random(17)
            L=(B-A).length;d=(B-A)/L;n=Vector((-d.y,d.x)); arch=lambda t:.04+.34*math.sin(t*math.pi)
            P=lambda t,s,z=0:Vector((*(A+d*L*t+n*s),arch(t)+z))
            if b['kind']=='stone':
                for i in range(12):
                    t=(i+.5)/12; o=box(P(t,0,-.02),(L/12*1.03,w,.16),g.M['stone'][i%3],bevel=.03,rot=(0,-math.atan(.34*math.pi/L*math.cos(t*math.pi)),math.atan2(d.y,d.x)),wob=.008)
                continue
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
                continue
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
        x,y=g.lv['house']; cottage(g,x,-y,g.z(x,y)-.03)
    def build(g):
        g.ground();g.water();g.box();g.plants();g.trees();g.rocks();g.bridges();g.house()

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
    m=mat('snow',['#dfe9f6','#ffffff'],rough=.6,scale=2,bump=.22,bscale=26,sss=.35);b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Subsurface Radius'].default_value=(.4,.7,1.0);b.inputs['Subsurface Scale'].default_value=.10;return m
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
    y=n.new('ShaderNodeMixRGB');l.new(sp.outputs[1],y.inputs[0]);l.new(x.outputs[0],y.inputs[1]);l.new(w.outputs[0],y.inputs[2]);l.new(y.outputs[0],b.inputs['Base Color']);return m
def watermat():
    m=bpy.data.materials.new('water');m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;n.remove(n['Principled BSDF'])
    t=n.new('ShaderNodeBsdfTransparent');t.inputs[0].default_value=srgb('#8fdcd6');g=n.new('ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=.06
    d=n.new('ShaderNodeBsdfDiffuse');d.inputs[0].default_value=srgb('#3fa9b5')
    z=n.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=3.2;z.inputs['Detail'].default_value=3;bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.25;bp.inputs['Distance'].default_value=.05;l.new(z.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],g.inputs['Normal'])
    a=n.new('ShaderNodeMixShader');a.inputs[0].default_value=.30;l.new(t.outputs[0],a.inputs[1]);l.new(d.outputs[0],a.inputs[2])
    f=n.new('ShaderNodeFresnel');f.inputs[0].default_value=1.33;l.new(bp.outputs[0],f.inputs['Normal']);mu=n.new('ShaderNodeMath');mu.operation='MULTIPLY';mu.inputs[1].default_value=2.2;l.new(f.outputs[0],mu.inputs[0])
    x=n.new('ShaderNodeMixShader');l.new(mu.outputs[0],x.inputs[0]);l.new(a.outputs[0],x.inputs[1]);l.new(g.outputs[0],x.inputs[2]);l.new(x.outputs[0],n['Material Output'].inputs[0]);return m
def icemat(g):
    m=mat('ice',['#8fc7e2','#c4e4f2','#e8f6fc'],rough=.18,scale=1.7,bump=.12,bscale=5,sss=.4);n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF'];s=b.inputs['Base Color'].links[0].from_socket
    tc=n.new('ShaderNodeTexCoord');nz=n.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=2.5;nz.inputs['Detail'].default_value=6;l.new(tc.outputs['Object'],nz.inputs['Vector'])
    mv=n.new('ShaderNodeMixRGB');mv.blend_type='LINEAR_LIGHT';mv.inputs[0].default_value=.28;l.new(tc.outputs['Object'],mv.inputs[1]);l.new(nz.outputs[1],mv.inputs[2])
    for sc,wd,st in((1.1,.022,.95),(2.6,.016,.55)):
        v=n.new('ShaderNodeTexVoronoi');v.feature='DISTANCE_TO_EDGE';v.inputs['Scale'].default_value=sc;l.new(mv.outputs[0],v.inputs['Vector'])
        r=n.new('ShaderNodeMapRange');r.inputs[1].default_value=0;r.inputs[2].default_value=wd;r.inputs[3].default_value=st;r.inputs[4].default_value=0;l.new(v.outputs['Distance'],r.inputs[0])
        x=n.new('ShaderNodeMixRGB');l.new(r.outputs[0],x.inputs[0]);l.new(s,x.inputs[1]);x.inputs[2].default_value=srgb('#ffffff');s=x.outputs[0]
    l.new(s,b.inputs['Base Color']);b.inputs['Coat Weight'].default_value=.6;b.inputs['Coat Roughness'].default_value=.08;return m

def lights(winter):
    c=(6,-5,0)
    if winter: world('#a9c4ea',.95); light('SUN',(c[0]-6,c[1]+2.5,8),3.3,'#fff1dc',.05,c)
    else: world('#bcd6f2',.85); light('SUN',(c[0]-6,c[1]+2.5,8),4.6,'#ffe6bd',.05,c)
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
    b=n.new('ShaderNodeMapRange');b.inputs[1].default_value=-.6;b.inputs[2].default_value=3.4;l.new(s.outputs['Z'],b.inputs[0])
    c=n.new('ShaderNodeCombineColor');l.new(oi.outputs['Object Index'],c.inputs[0]);l.new(a.outputs[0],c.inputs[1]);l.new(b.outputs[0],c.inputs[2])
    e=n.new('ShaderNodeEmission');l.new(c.outputs[0],e.inputs[0]);l.new(e.outputs[0],n['Material Output'].inputs[0])
    vl=bpy.context.view_layer;vl.material_override=m
    s=bpy.context.scene;s.view_settings.view_transform='Raw';s.view_settings.look='None';s.cycles.use_denoising=False;s.cycles.pixel_filter_type='BOX';s.cycles.filter_width=.01
if __name__=='__main__':
    f,kind,ppu,q=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]);spp=int(sys.argv[5]) if len(sys.argv)>5 else 64
    lv=json.load(open(f));name=os.path.splitext(os.path.basename(f))[0]
    s=reset();s.cycles.max_bounces=6;s.cycles.transparent_max_bounces=12;s.view_settings.look='AgX - Punchy'
    winter='winter' in kind;random.seed(1);g=Garden(lv,winter,q);g.build();lights(winter);w,h=frame_cam(lv)
    if kind.startswith('data'): data_pass();spp=1
    else:
        m=mat('sc',['#fff','#fff'][:1]*2 if 0 else ['#ffffff','#ffffff']);p=mesh('table',[(-20,20,-1.12),(40,20,-1.12),(40,-40,-1.12),(-20,-40,-1.12)],[(0,3,2,1)],m);p.is_shadow_catcher=True
    shoot(f'{name}_{kind}',w,h,ppu,spp)
