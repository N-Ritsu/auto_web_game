"""動く物：旅人、丸太、いかだ。春と冬の2種類を、8方向ぶん1枚に並べて焼く"""
import sys
from garden import *
def rig(winter):
    s=reset();s.view_settings.look='AgX - Punchy';lights(winter);light('AREA',(6.5,-13,6),260,'#fff0dd',4,(6,-5,.2))
    g=Garden({'w':12,'h':10,'seed':1,'river':[],'trees':[],'rocks':[]},winter,.5);return g
def traveler(winter):
    """苔玉の旅人：丸い体、葉っぱ2枚、荷物と小さな灯り"""
    g=rig(winter);M=g.M
    moss=mat('moss',['#c9641c','#e8872b','#f5a848'],rough=.95,scale=5,bump=.8,bscale=22);face=mat('face',['#f6e6c8','#fff3dc'],rough=.7,scale=3,bump=.1,sss=.3)
    eye=mat('eye',['#1d1712','#1d1712'],rough=.15);red=mat('scarf',['#2c5f86','#4a86ad'],rough=.9,scale=6,bump=.9,bscale=60);bag=mat('bag',['#8a5a34','#ad7a4c'],rough=.7,bump=.5)
    root=bpy.data.objects.new('root',None);bpy.context.collection.objects.link(root);b0=set(bpy.data.objects)
    r=.25;c=Vector((0,0,.25));RI=Matrix.Rotation(math.radians(30),3,'X');R=RI.inverted();b1=[]
    def fp(x,y,z): return tuple(c+R@(Vector((x,y,z))-c))
    def fb(p,q,m,scale,sub): o=ball(fp(*p),q,m,scale=scale,sub=sub);o.rotation_euler=(math.radians(-30),0,0);return o
    ball(c,r,moss,scale=(1,1,.96),sub=5)
    V=[];F=[];rnd=random.Random(3)
    for i in range(5200): # ふかふかの苔
        n=Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,1))).normalized()
        fn=RI@n
        if fn.y<-.60 and (fn.x/.66)**2+(fn.z/.52)**2<1: continue
        p=c+n*r*.98;u,v=frame(n);a=rnd.random()*6.28;w=(u*math.cos(a)+v*math.sin(a))*.007;k=len(V);t=n*rnd.uniform(.018,.040)+Vector((rnd.uniform(-.012,.012),)*3)
        V+=[tuple(p-w),tuple(p+w),tuple(p+t)];F.append((k,k+1,k+2))
    mesh('fur',V,F,leafmat('fur',('#e07a22','#ffbe5e'),.3))
    fb((0,-.045,.245),.222,face,(.93,1,.80),5)
    hl=mat('hl',['#ffffff','#ffffff'],emit='#ffffff',estr=1);chk=mat('chk',['#f2a08a','#f2a08a'],rough=.8)
    for s in(-1,1): fb((s*.085,-.250,.262),.031,eye,(.9,.6,1.3),3);fb((s*.085+.010,-.270,.277),.009,hl,(1,1,1),2);fb((s*.140,-.215,.205),.030,chk,(1,.35,.62),3)
    tube([fp(-.02,-.262,.218),fp(0,-.265,.208),fp(.02,-.262,.218)],.0065,eye)
    # 頭の葉
    lf=leafmat('lfb',('#6fae3c','#9ccf57') if not winter else ('#b98a45','#d8ab62'),.35)
    tube([(0,.02,.47),(.0,.02,.54)],.013,M['vine'])
    for s in(-1,1):
        V=[];F=[];N=10
        for i in range(N+1):
            t=i/N;w=.062*math.sin(t*math.pi)**.8*(1.1-.3*t);x=s*(.01+t*.20);z=.54+.10*math.sin(t*2.2)-.02*t
            V+=[(x,.02-w,z+.012),(x,.02,z),(x,.02+w,z+.012)]
        for i in range(N): k=i*3;F+=[(k,k+3,k+4,k+1),(k+1,k+4,k+5,k+2)]
        mesh('hl',V,F,lf,smooth=True,solid=.007)
    # えりまき・荷物・灯り
    tube([(math.cos(a)*.232,math.sin(a)*.232,.135+.008*math.sin(a*5)) for a in [i*.2618 for i in range(24)]],.036,red,True)
    tube([(.15,.17,.13),(.20,.23,.10),(.21,.28,.04)],.028,red)
    box((-.02,.26,.27),(.26,.13,.22),bag,bevel=.035);cyl((-.02,.27,.41),.05,.30,mat('roll',['#e9dcc0','#fbf3df'],rough=.9,bump=.6),rot=(0,math.pi/2,0),seg=20)
    tube([(.16,.18,.28),(.25,.12,.50),(.31,.0,.55),(.33,-.05,.53)],.010,M['bark']);gl=mat('gl',['#ffd98a','#ffe9b4'],emit='#ffbe5c',estr=7);ball((.33,-.05,.455),.040,gl,sub=3);cyl((.33,-.05,.50),.030,.018,M['bark'],seg=12);cyl((.33,-.05,.412),.026,.014,M['bark'],seg=12)
    for s in(-1,1): ball((s*.09,-.05,.015),.052,M['bark'],scale=(1,1.35,.55),sub=3)
    if winter: ball((0,.03,.475),.10,M['snow'],scale=(1.2,1.1,.38),sub=3)
    for o in set(bpy.data.objects)-b0-{root}: o.parent=root
    return root
def log(winter):
    g=rig(winter);M=g.M;root=bpy.data.objects.new('root',None);bpy.context.collection.objects.link(root);b0=set(bpy.data.objects)
    L=1.7;r=.21;V=[];F=[];N=28;K=30
    for j in range(K+1):
        for i in range(N):
            a=i/N*6.283;x=(j/K-.5)*L;q=r*(1+.06*noise.noise(Vector((x*2,math.cos(a)*2,math.sin(a)*2)))+.035*abs(math.sin(a*9+x*1.5)));V.append((x,math.cos(a)*q,.05+math.sin(a)*q))
    for j in range(K):
        for i in range(N): k=j*N;F.append((k+i,k+(i+1)%N,k+N+(i+1)%N,k+N+i))
    mesh('log',V,F,M['bark'],smooth=True)
    end=mat('end',['#c79a63','#e6c492'],rough=.8,scale=14,bump=.5)
    for s in(-1,1):
        cyl((s*L/2,0,.05),r*.99,.02,end,rot=(0,math.pi/2,0),bevel=0)
        for q in(.05,.10,.15): tube([(s*(L/2+.011),math.cos(a)*q,.05+math.sin(a)*q) for a in [i*.314 for i in range(20)]],.004,M['bark'],True)
    cyl((.35,-.12,.25),.055,.20,M['bark'],r2=.045,rot=(.7,.3,0));cyl((.38,-.19,.33),.045,.01,end,rot=(.7,.3,0),bevel=0)
    rnd=random.Random(2);Q=[];QF=[]
    if winter: 
        for i in range(12): ball((rnd.uniform(-L/2+.1,L/2-.1),rnd.uniform(-.04,.05),.05+r*.95),.1,M['snow'],scale=(1.6,1,.45),sub=3)
    else:
        for i in range(260): leaf(Q,QF,Vector((rnd.gauss(-.35,.16),rnd.gauss(0,.08),.05+r*1.02+rnd.uniform(-.02,.05))),Vector((rnd.uniform(-1,1),rnd.uniform(-1,1),1)).normalized(),.04,rnd)
        mesh('ml',Q,QF,M['leaf'])
    for o in set(bpy.data.objects)-b0-{root}: o.parent=root
    return root
def raft(winter):
    g=rig(winter);M=g.M;root=bpy.data.objects.new('root',None);bpy.context.collection.objects.link(root);b0=set(bpy.data.objects);rnd=random.Random(4)
    for i in range(6): y=(i-2.5)*.17;cyl((rnd.uniform(-.04,.04),y,.06),.088,1.15+rnd.uniform(-.08,.08),M['wood'],rot=(0,math.pi/2,0),seg=20,bevel=.015)
    rope=mat('rope',['#a98d5d','#d3b988'],bump=.8,bscale=80)
    for x in(-.36,.36):
        for q in(-.03,.0,.03): tube([(x+q,-.53,.02),(x+q,-.51,.13),(x+q,-.3,.158),(x+q,.3,.158),(x+q,.51,.13),(x+q,.53,.02)],.016,rope)
    if winter:
        for i in range(9): ball((rnd.uniform(-.5,.5),rnd.uniform(-.42,.42),.14),.12,M['snow'],scale=(1.5,1.1,.35),sub=3)
    for o in set(bpy.data.objects)-b0-{root}: o.parent=root
    return root
def group():
    root=bpy.data.objects.new('root',None);bpy.context.collection.objects.link(root);return root,set(bpy.data.objects)
def adopt(root,b0):
    for o in set(bpy.data.objects)-b0-{root}:
        if o.parent is None and o.type!='LIGHT': o.parent=root
def wheel(winter):
    """水車：川をまたぐ軸と8枚の羽根。水は奥から手前へ流れる"""
    g=rig(winter);M=g.M;root,b0=group();spin=bpy.data.objects.new('spin',None);bpy.context.collection.objects.link(spin);b1=set(bpy.data.objects)
    r=.66;wd=.27;red=mat('wred',['#a8452e','#c9634a'],rough=.7,scale=5,bump=.4,wear=.4)
    for s in(-1,1):
        for q,th in((r,.034),(r*.55,.022)): tube([(s*wd,math.cos(a)*q,math.sin(a)*q) for a in [i*.1571 for i in range(40)]],th,red if q==r else M['wood'],True)
        for k in range(8):
            a=k*math.pi/4; box((s*wd,math.cos(a)*r*.5,math.sin(a)*r*.5),(.035,r*1.0,.06),M['wood'],bevel=.008,rot=(a,0,0))
    for k in range(8):
        a=k*math.pi/4;box((0,math.cos(a)*r*.90,math.sin(a)*r*.90),(wd*2.05,.30,.035),M['wood'],bevel=.008,rot=(a,0,0))
    cyl((0,0,0),.085,wd*2+.12,M['wood'],rot=(0,math.pi/2,0),seg=16)
    adopt(spin,b1);spin.parent=root;spin.location=(0,0,.16)
    cyl((0,0,.16),.045,1.95,M['wood'],rot=(0,math.pi/2,0),seg=14);brass=mat('br',['#a5813f','#d9b264'],rough=.35,metal=.9)
    for s in(-1,1):
        for q in(-1,1): box((s*.90,q*.20,.02),(.10,.10,.62),M['wood'],bevel=.015,rot=(q*.55,0,0))
        box((s*.90,0,.21),(.15,.20,.12),M['wood'],bevel=.02);cyl((s*.99,0,.16),.065,.03,brass,rot=(0,math.pi/2,0),seg=18)
        for q in(-1,1): rock((s*.92,q*.34,-.06),(.14,.12,.09),M['stone'][(q+1)//2],seed=q+s*3+9,sub=3,amp=.3)
        if winter: ball((s*.90,0,.29),.10,M['snow'],scale=(1.0,1.2,.45),sub=3)
    adopt(root,b0)
    root.rotation_euler=(0,0,.42)
    def fr(i): spin.rotation_euler=(-i/12*math.pi/4,0,0)
    return root,fr
def gate(winter):
    """門：石の柱と両開きの木の扉。開くと柱の灯りがともる"""
    g=rig(winter);M=g.M;root,b0=group();P=.52;hin=[]
    gl=bpy.data.materials.new('gl');gl.use_nodes=True;pb=gl.node_tree.nodes['Principled BSDF'];pb.inputs['Base Color'].default_value=srgb('#ffe3a6');pb.inputs['Emission Color'].default_value=srgb('#ffb648')
    iron=mat('iron',['#2d3036','#4d525a'],rough=.45,metal=.8)
    for q in(-1,1):
        y=q*P
        for k in range(5): box((random.uniform(-.012,.012),y,.06+k*.13),(.23,.22,.125),M['stone'][k%3],bevel=.025,wob=.008)
        box((0,y,.72),(.29,.28,.06),M['stone'][1],bevel=.02);ball((0,y,.86),.075,gl,sub=3);cyl((0,y,.775),.055,.04,iron,seg=14);cyl((0,y,.955),.075,.07,iron,r2=.01,seg=14)
        for a in range(4): x=math.cos(a*1.57+.78)*.08;z=math.sin(a*1.57+.78)*.08;tube([(x*.7,y+z*.7,.79),(x,y+z,.86),(x*.7,y+z*.7,.93)],.007,iron)
        if winter: ball((0,y,.765),.12,M['snow'],scale=(1.2,1.2,.35),sub=3)
        for k in(1,2): box((0,y+q*.24*k,.17),(.07,.07,.46),M['wood'],bevel=.012)
        for z in(.14,.30): box((0,y+q*.30,z),(.035,.52,.05),M['wood'],bevel=.01)
        h=bpy.data.objects.new('hin',None);bpy.context.collection.objects.link(h);b1=set(bpy.data.objects);LL=.40
        for k in range(4): box((0,-q*(.10+LL*(k+.5)/4),.30),(.045,LL/4-.008,.50+.05*math.sin(k/3*math.pi/2)),mat('gw%d%d'%(k,q),['#7c4a2c','#a8683f'],rough=.7,scale=4,stretch=(1,8,1),bump=.4,wear=.3),bevel=.01)
        for z in(.14,.44): box((.03,-q*(.10+LL/2),z),(.03,LL,.055),iron,bevel=.006)
        box((-.03,-q*(.10+LL/2),.29),(.03,LL*1.05,.05),M['wood'],bevel=.006,rot=(q*.65,0,0))
        adopt(h,b1);h.parent=root;h.location=(0,y,0);hin.append((h,q))
    L=[light('POINT',(.0,q*P,.88),0,'#ffb04a',.06) for q in(-1,1)]
    for l in L: l.parent=root
    adopt(root,b0)
    def fr(i):
        u=i/7
        for h,q in hin: h.rotation_euler=(0,0,q*u*1.75)
        pb.inputs['Emission Strength'].default_value=.05+7*max(0,u-.3)/.7
        for l in L: l.data.energy=9*max(0,u-.3)/.7
    return root,fr
def flag(winter):
    g=rig(winter);M=g.M;root,b0=group();cyl((0,0,.42),.024,.95,M['wood'],seg=12,r2=.018);ball((0,0,.91),.036,mat('br',['#a5813f','#d9b264'],rough=.35,metal=.9),sub=3)
    for k in range(4): a=k*1.57+.4;rock((math.cos(a)*.08,math.sin(a)*.07,.01),(.075,.065,.05),M['stone'][k%3],seed=k,sub=3)
    m=mat('fl',['#cf3f2c','#ea6a4c'],rough=.8,bump=.2);wh=mat('fw',['#f5ecd8','#fffaf0'],rough=.8);st=[]
    adopt(root,b0)
    def fr(i):
        for o in st: bpy.data.objects.remove(o)
        st.clear();ph=i/8*2*math.pi;N=16
        for z0,z1,mm in((.60,.88,m),(.71,.77,wh)):
            V=[];F=[]
            for k in range(N+1):
                t=k/N;y=.055*math.sin(t*6-ph)*t**.6;zz=.015*math.sin(t*5-ph)*t;taper=(1-.55*t)
                a=.74+(z0-.74)*taper;b=.74+(z1-.74)*taper;e=-.004 if mm is wh else 0;V+=[(.02+t*.40,y+e,a+zz),(.02+t*.40,y+e,b+zz)]
            for k in range(N): F.append((2*k,2*k+2,2*k+3,2*k+1))
            o=mesh('f',V,F,mm,smooth=True,solid=.008 if mm is m else .014);o.parent=root;st.append(o)
    return root,fr
def flower_(winter):
    """雪の花：春はつぼみ、輪の中でだけ開く"""
    g=rig(winter);M=g.M;root,b0=group();stm=leafmat('fs',('#4f8f63','#7fc08a'),.2)
    tube([(0,0,0),(.01,0,.10),(0,-.01,.20)],.012,M['vine'] if not winter else stm);rnd=random.Random(3);V=[];F=[]
    for k in range(5): a=k*1.256;leaf(V,F,Vector((math.cos(a)*.06,math.sin(a)*.06,.03)),Vector((math.cos(a)*.3,math.sin(a)*.3,1)).normalized(),.06,rnd)
    mesh('l',V,F,stm);adopt(root,b0);st=[]
    ice=bpy.data.materials.new('ice');ice.use_nodes=True;b=ice.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=srgb('#4f9bf0');b.inputs['Roughness'].default_value=.15;b.inputs['Emission Color'].default_value=srgb('#3f8cff');b.inputs['Emission Strength'].default_value=.55
    pale=mat('pale',['#e9f6ff','#ffffff'],rough=.2,emit='#cfe8ff',estr=.6);core=mat('core',['#ffd772','#fff0b8'],emit='#ffcc55',estr=2.5)
    def petal(a,L,w,up,m,z=.21):
        d=Vector((math.cos(a),math.sin(a),0));s=Vector((-math.sin(a),math.cos(a),0));V=[];F=[];N=8
        for k in range(N+1):
            t=k/N;ww=w*math.sin(min(1,t*1.02)*math.pi)**.7*(1-.15*t);c=d*L*t+Vector((0,0,z+up*L*t-.35*L*t*t*(1 if up<1 else 0)))
            V+=[tuple(c-s*ww+Vector((0,0,.018))),tuple(c),tuple(c+s*ww+Vector((0,0,.018)))]
        for k in range(N): q=k*3;F+=[(q,q+3,q+4,q+1),(q+1,q+4,q+5,q+2)]
        o=mesh('p',V,F,m,solid=.008);o.parent=root;st.append(o)
    def fr(i):
        for o in st: bpy.data.objects.remove(o)
        st.clear()
        if i==0:
            for k in range(5): petal(k*1.2566,.13,.035,3.0,ice if winter else M['pet']['w'],.17)
        else:
            for k in range(6): petal(k*1.0472,.29,.075,.62,ice);petal(k*1.0472+.52,.21,.045,.95,pale)
            o=ball((0,0,.255),.042,core,sub=3);o.parent=root;st.append(o)
    return root,fr
def bush_(winter):
    """道をふさぐ茂み：春は青々と、冬は枯れ枝だけになる"""
    g=rig(winter);M=g.M;root,b0=group();rnd=random.Random(8);tips=[]
    def br(p,d,L,r,l):
        q=p+d*L;tube([p,(p+q)/2+Vector((rnd.uniform(-.02,.02),)*3),q],r,M['bark']);tips.append(q)
        if l<3:
            for _ in range(3): br(q,(d+Vector((rnd.uniform(-.8,.8),rnd.uniform(-.8,.8),rnd.uniform(-.1,.5)))).normalized(),L*.72,r*.62,l+1)
    for k in range(7):
        a=k*.8976;br(Vector((math.cos(a)*.10,math.sin(a)*.22,0)),Vector((math.cos(a)*.55,math.sin(a)*.75,.75)).normalized(),.22,.018,0)
    if winter:
        for t in tips:
            if t.z<.16: continue
            if rnd.random()<.10: ball(tuple(t),rnd.uniform(.02,.04),M['snow'],scale=(1.3,1.2,.7),sub=2)
        V=[];F=[]
        for i in range(90): leaf(V,F,rnd.choice(tips)+Vector((rnd.gauss(0,.04),rnd.gauss(0,.04),0)),Vector((rnd.uniform(-1,1),rnd.uniform(-1,1),.6)).normalized(),.03,rnd)
        mesh('d',V,F,M['dry'][1])
        for k in range(6): a=k*1.05;ball((math.cos(a)*.22,math.sin(a)*.36,.0),.12,M['snow'],scale=(1.3,1.1,.35),sub=3)
    else:
        bl=[(0,0,.26,.30),(.05,.36,.22,.26),(-.03,-.36,.22,.27),(.20,.16,.20,.23),(-.20,.14,.20,.24),(.19,-.17,.19,.23),(-.19,-.18,.20,.24),(0,.60,.14,.17),(0,-.60,.14,.17)]
        for (x,y,z,r) in bl: ball((x,y,z),r*.86,mat('in',['#2a1c3d','#432c59'],rough=1),sub=3)
        for k,m in enumerate((leafmat('ba',('#5a2f6b','#9a5a9e'),.25),leafmat('bk',('#3f2a63','#7a4a94'),.25))):
            V=[];F=[]
            for i in range(2400):
                x,y,z,r=rnd.choice(bl);n=Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(.25,1))).normalized();leaf(V,F,Vector((x,y,z))+n*r*rnd.uniform(.85,1.08),(n+Vector((rnd.uniform(-.6,.6),rnd.uniform(-.6,.6),rnd.uniform(0,.6)))).normalized(),.043,rnd)
            mesh('l%d'%k,V,F,m)
        V=[];F=[];C=[];CF=[]
        berry=mat('berry',['#d92f2a','#ff6a4a'],rough=.25,emit='#ff3a20',estr=.25)
        for i in range(60):
            x,y,z,r=rnd.choice(bl);n=Vector((rnd.gauss(0,.8),rnd.gauss(-.35,.8),abs(rnd.gauss(.5,.7)))).normalized();ball(tuple(Vector((x,y,z))+n*r*1.08),.034,berry,sub=2)
        for k in range(6): # とげのあるつる
            a=k*1.05;pts=[Vector((math.cos(a+t*2.6)*(.30-.05*t),math.sin(a+t*2.6)*(.52-.1*t),.10+.40*math.sin(t*3.1))) for t in [i/14 for i in range(15)]];tube(pts,.020,M['bark'])
            for p in pts[1::2]: d=Vector((p.x,p.y,.25)).normalized();cyl(tuple(p+d*.03),.014,.07,M['bark'],r2=.001,seg=6,bevel=0,rot=d.to_track_quat('Z','Y').to_euler())
    adopt(root,b0);return root,lambda i:None
def snag(winter):
    """川の上にかぶさる茂み：両岸から枝が伸び、水面をふさぐ。冬は枯れて真ん中があく"""
    g=rig(winter);M=g.M;root,b0=group();rnd=random.Random(12);ax=Vector((.75,.66,0)).normalized();tips=[]
    def br(p,d,L,r,l):
        q=p+d*L;tube([p,(p+q)/2+Vector((0,0,.05)),q],r,M['bark']);tips.append(q)
        if l<3:
            for _ in range(3): br(q,(d*.8+Vector((rnd.uniform(-.7,.7),rnd.uniform(-.7,.7),rnd.uniform(-.25,.30)))).normalized(),L*(.72 if not winter else .55),r*.62,l+1)
    for s in(-1,1):
        base=ax*s*1.02
        for k in range(4): br(base+Vector((rnd.uniform(-.12,.12),rnd.uniform(-.12,.12),0)),(ax*-s+Vector((rnd.uniform(-.35,.35),rnd.uniform(-.35,.35),.55))).normalized(),.33 if not winter else .22,.030,0)
        for k in range(3): rock(tuple(base+Vector((rnd.uniform(-.2,.2),rnd.uniform(-.2,.2),0))),(.13,.11,.09),M['stone'][k],seed=k+s*5+9,sub=3,amp=.3)
        if winter: ball(tuple(base+Vector((0,0,.05))),.2,M['snow'],scale=(1.4,1.2,.4),sub=3)
    if not winter:
        bl=[(tuple(ax*t+Vector((0,0,.26-.10*(1-abs(t))))),.24+.06*abs(t)) for t in(-.95,-.72,-.48,-.24,0,.24,.48,.72,.95)]+[(tuple(ax*t+Vector((.12*w,-.14*w,.16))),.18) for t in(-.6,-.2,.2,.6) for w in(-1,1)]
        for c,r in bl: ball(c,r*.82,mat('in',['#2a1c3d','#432c59'],rough=1),sub=3)
        for k,m in enumerate((leafmat('ba',('#5a2f6b','#9a5a9e'),.25),leafmat('bk',('#3f2a63','#7a4a94'),.25))):
            V=[];F=[]
            for i in range(3300):
                c,r=rnd.choice(bl);n=Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(.2,1))).normalized();leaf(V,F,Vector(c)+n*r*rnd.uniform(.85,1.12),(n+Vector((rnd.uniform(-.6,.6),rnd.uniform(-.6,.6),rnd.uniform(0,.6)))).normalized(),.045,rnd)
            mesh('l%d'%k,V,F,m)
        berry=mat('berry',['#d92f2a','#ff6a4a'],rough=.25,emit='#ff3a20',estr=.25)
        for i in range(70):
            c,r=rnd.choice(bl);n=Vector((rnd.gauss(0,.8),rnd.gauss(-.35,.8),abs(rnd.gauss(.5,.7)))).normalized();ball(tuple(Vector(c)+n*r*1.08),.034,berry,sub=2)
    else:
        for t in tips:
            if rnd.random()<.16: ball(tuple(t),rnd.uniform(.02,.04),M['snow'],scale=(1.3,1.2,.7),sub=2)
    adopt(root,b0);return root,lambda i:None
def turn(fn,n,span):
    def f(w):
        root=fn(w);return root,lambda i:setattr(root,'rotation_euler',(0,0,i*span/n))
    return f
SIZE={'traveler':(1.1,1.1,.12),'raft':(1.7,1.5,.05),'wheel':(2.6,2.2,.3),'gate':(1.6,2.0,.3),'flag':(.9,1.3,.45),'flower':(.8,.8,.12),'bush':(1.5,1.9,.2),'snag':(3.0,2.8,.1)}  # 幅, 高さ, 中心の高さ。scene.js の SPR と同じ
KIND={'traveler':(turn(traveler,8,2*math.pi),8),'raft':(turn(raft,8,math.pi),8),'wheel':(wheel,12),'gate':(gate,8),'flag':(flag,8),'flower':(flower_,2),'bush':(bush_,1),'snag':(snag,1)}
def sheet(name,ppu,spp):
    from PIL import Image
    fn,n=KIND[name];SO=os.path.join(OUT,'..','..','..','game','art','sprites');os.makedirs(SO,exist_ok=True)
    for w in(False,True):
        root,fr=fn(w);W,H,cz=SIZE[name];root.location=(6,-5,0);bpy.context.scene.cycles.max_bounces=6;cam((6,-5,cz),W,H,pitch=PITCH);im=[]
        for i in range(n):
            fr(i);s=bpy.context.scene;s.render.resolution_x=round(W*ppu);s.render.resolution_y=round(H*ppu);s.cycles.samples=spp
            p=f'{TMP}/sp_{name}.png';s.render.filepath=p;bpy.ops.render.render(write_still=True);im.append(Image.open(p).copy())
        a=im[0];S=Image.new('RGBA',(a.width*n,a.height));[S.paste(q,(k*a.width,0)) for k,q in enumerate(im)]
        nm=f"{name}_{'winter' if w else 'spring'}";S.save(os.path.join(SO,nm+'.webp'),quality=92,method=6);S.save(f'{TMP}/{nm}.png')
if __name__=='__main__':
    ppu=float(sys.argv[2]);spp=int(sys.argv[3])
    for k in sys.argv[1].split(','): sheet(k,ppu,spp)
