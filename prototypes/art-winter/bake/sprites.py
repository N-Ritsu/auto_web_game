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
    """門：灯りのついた石の柱のあいだに、赤い杭が4本立つ。開くと杭が石の敷居に沈み、灯りがともる
    道は横向きなので、扉だと細い線にしか見えない。杭なら真上からでも「通れない」と分かる"""
    g=rig(winter);M=g.M;root,b0=group();P=.62;st=[]
    gl=bpy.data.materials.new('gl');gl.use_nodes=True;pb=gl.node_tree.nodes['Principled BSDF'];pb.inputs['Base Color'].default_value=srgb('#ffe3a6');pb.inputs['Emission Color'].default_value=srgb('#ffb648')
    iron=mat('iron',['#2d3036','#4d525a'],rough=.45,metal=.8);gold=mat('br',['#b98a3c','#f0c871'],rough=.3,metal=.75)
    red=mat('gred',['#a92f22','#d8492f'],rough=.6,scale=5,stretch=(6,6,1),bump=.5,wear=.35);cream=mat('gcr',['#e9d9b8','#fff4dc'],rough=.7,bump=.3)
    for q in(-1,1):
        y=q*P
        for k in range(5): box((random.uniform(-.012,.012),y,.06+k*.13),(.24,.21,.125),M['stone'][k%3],bevel=.028,wob=.008)
        box((0,y,.72),(.30,.27,.07),M['stone'][1],bevel=.025);ball((0,y,.875),.088,gl,sub=3);cyl((0,y,.78),.065,.04,iron,seg=14);cyl((0,y,.985),.095,.09,iron,r2=.01,seg=14)
        for a in range(4): x=math.cos(a*1.57+.78)*.095;z=math.sin(a*1.57+.78)*.095;tube([(x*.7,y+z*.7,.79),(x,y+z,.875),(x*.7,y+z*.7,.95)],.008,iron)
        if winter: ball((0,y,.765),.14,M['snow'],scale=(1.2,1.1,.35),sub=3)
    box((0,0,.02),(.36,.98,.06),M['stone'][0],bevel=.015,wob=.006)
    for s in(-1,1): box((s*.165,0,.045),(.035,.98,.035),iron,bevel=.006)
    for k in range(4):
        y=(k-1.5)*.232;h=bpy.data.objects.new('st',None);bpy.context.collection.objects.link(h);b1=set(bpy.data.objects);top=.54+.06*(k in(1,2))
        cyl((0,0,top/2),.098,top,red,seg=20,bevel=.012);cyl((0,0,top*.66),.101,.13,cream,seg=20,bevel=.006);cyl((0,0,top+.07),.098,.16,red,r2=.008,seg=20,bevel=.006);cyl((0,0,top),.104,.035,gold,seg=20,bevel=.006)
        cyl((0,0,top*.28),.101,.04,gold,seg=20,bevel=.006)
        if winter: ball((0,0,top+.12),.045,M['snow'],scale=(1,1,.7),sub=3)
        adopt(h,b1);h.parent=root;h.location=(0,y,.03);st.append((h,top,k))
    ho=bpy.data.materials.new('ho');ho.use_nodes=True;n=ho.node_tree;n.nodes.clear();e=n.nodes.new('ShaderNodeHoldout');o=n.nodes.new('ShaderNodeOutputMaterial');n.links.new(e.outputs[0],o.inputs[0])
    pl=mesh('ho',[(-2,-2,.0),(2,-2,.0),(2,2,.0),(-2,2,.0)],[(0,1,2,3)],ho);pl.visible_shadow=False;pl.visible_diffuse=False;pl.visible_glossy=False
    L=[light('POINT',(.0,q*P,.90),0,'#ffb04a',.06) for q in(-1,1)]
    for l in L: l.parent=root
    adopt(root,b0);root.rotation_euler=(0,0,.72)
    def fr(i):
        u=i/7
        for h,top,k in st: h.location.z=.03-(top+.105)*min(1,max(0,u*1.35-abs(k-1.5)*.13))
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
    bud=bpy.data.materials.new('bud');bud.use_nodes=True;bn=bud.node_tree.nodes;bl=bud.node_tree.links;bb=bn['Principled BSDF'];gm=bn.new('ShaderNodeNewGeometry');sz=bn.new('ShaderNodeSeparateXYZ');bl.new(gm.outputs['Position'],sz.inputs[0]);cr=bn.new('ShaderNodeValToRGB');mr=bn.new('ShaderNodeMapRange');mr.inputs[1].default_value=.13;mr.inputs[2].default_value=.43;bl.new(sz.outputs['Z'],mr.inputs[0]);bl.new(mr.outputs[0],cr.inputs[0])
    cr.color_ramp.elements[0].color=srgb('#1d4fc4');cr.color_ramp.elements[1].color=srgb('#eefaff');cr.color_ramp.elements.new(.55).color=srgb('#3f93f5');bl.new(cr.outputs[0],bb.inputs['Base Color']);bl.new(cr.outputs[0],bb.inputs['Emission Color']);bb.inputs['Emission Strength'].default_value=.45;bb.inputs['Roughness'].default_value=.2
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
            # つぼみ：ふっくらした雫の形。白い先と、巻いた花びらの筋
            V=[];F=[];N=30;K=22
            for j in range(K+1):
                t=j/K;rr=.088*math.sin(math.pi*min(1,t*.97+.03)**.72)**.9*(1-.25*t);
                for q in range(N): a=q/N*6.2832+t*1.5;w=1+.13*max(0,math.cos(a*5-t*7.5))**2;V.append((math.cos(a)*rr*w,math.sin(a)*rr*w,.13+.30*t))
            for j in range(K):
                for q in range(N): z=j*N;F.append((z+q,z+(q+1)%N,z+N+(q+1)%N,z+N+q))
            o=mesh('bud',V,F,bud,smooth=True);o.parent=root;st.append(o)
            for k in range(5):
                a=k*1.2566+.3;d=Vector((math.cos(a),math.sin(a),0));sd=Vector((-d.y,d.x,0));V=[];F=[]
                for j in range(6): t=j/5;ww=.030*math.sin(math.pi*min(1,t*.8+.2));c=d*(.030+.085*t-.02*t*t)+Vector((0,0,.115+.15*t));V+=[tuple(c-sd*ww),tuple(c+d*.008),tuple(c+sd*ww)]
                for j in range(5): q=j*3;F+=[(q,q+3,q+4,q+1),(q+1,q+4,q+5,q+2)]
                o=mesh('sep',V,F,stm,smooth=True,solid=.006);o.parent=root;st.append(o)
        else:
            for k in range(6): petal(k*1.0472,.29,.075,.62,ice);petal(k*1.0472+.52,.21,.045,.95,pale)
            o=ball((0,0,.255),.042,core,sub=3);o.parent=root;st.append(o)
    return root,fr
def vine(pts,r0,r1,m):
    cu=bpy.data.curves.new('v','CURVE');cu.dimensions='3D';cu.bevel_depth=1;cu.bevel_resolution=2;s=cu.splines.new('POLY');s.points.add(len(pts)-1)
    for i,(p,q) in enumerate(zip(s.points,pts)): p.co=(*q,1);p.radius=r0+(r1-r0)*i/max(1,len(pts)-1)
    o=bpy.data.objects.new('v',cu);bpy.context.collection.objects.link(o);cu.materials.append(m);return o
def bramble(winter,canes,root,knots,seed=5):
    """いばら。canes：つる1本ずつの点。コマ 0＝枯れて根元だけ、7＝とげと赤いばらで道をふさぐ"""
    cane=mat('cane',['#4a2030','#7d3a48'] if not winter else ['#4a3d3a','#7b6a62'],rough=.65,scale=8,bump=.5)
    lf=leafmat('blf',('#23472f','#4d7d45'),.2);rose=leafmat('brs',('#b3123f','#f0406a'),.3);rin=leafmat('bri',('#ff7d94','#ffc0c4'),.3);made=[];tips=None
    thorn=mat('th',['#f3dcae','#fff3d6'] if not winter else ['#b9b0a8','#e2dcd6'],rough=.4,bump=.1)
    def fr(i):
        for o in made: bpy.data.objects.remove(o)
        made.clear();u=i/7;rnd=random.Random(seed);TV=[];TF=[];LV=[];LF=[];SV=[]
        for ci,(pts,r) in enumerate(canes):
            g=max(.16,min(1,u*1.12+rnd.uniform(-.10,.10)));n=len(pts)-1;m=max(2,round(n*g));flat=.35+.65*min(1,u*1.3)
            P=[Vector((p.x,p.y,p.z*flat)) for p in pts[:m+1]];made.append(vine(P,r,r*(.35 if m<n else .30),cane))
            for k in range(1,m):
                d=(P[k+1]-P[k]).normalized();a,b=frame(d)
                for q in range(2):
                    an=k*2.4+q*3.14+ci;o=(a*math.cos(an)+b*math.sin(an));o=(o+d*.25).normalized();rr=r*(1-.65*k/n)*.9;L=(.055+.055*(1-k/n))*(.5+.5*u);w=.016;c0=P[k]+o*rr*.6;e1,e2=frame(o);j=len(TV)
                    TV+=[tuple(c0+(e1*math.cos(x)+e2*math.sin(x))*w) for x in(0,1.57,3.14,4.71)]+[tuple(c0+o*L-d*.02)];TF+=[(j+x,j+(x+1)%4,j+4) for x in range(4)]
                if not winter:
                    for _ in range(3 if u>.3 else 1): leaf(LV,LF,P[k]+Vector((rnd.gauss(0,.035),rnd.gauss(0,.035),rnd.gauss(.0,.03))),Vector((rnd.uniform(-1,1),rnd.uniform(-1,1),.8)).normalized(),.050*(.35+.65*u),rnd)
                elif rnd.random()<.06: SV.append(P[k]+Vector((0,0,r)))
        made.append(mesh('th',TV,TF,thorn))
        if LV: made.append(mesh('lf',LV,LF,lf))
        if winter:
            for p in SV: made.append(ball(tuple(p),.034,M_['snow'],scale=(1.5,1.3,.55),sub=2))
        elif u>.35:
            gg=min(1,(u-.35)/.55);RV=[];RF=[];QV=[];QF=[]
            for p in knots:
                R=.105*gg
                for k in range(26):
                    t=k/26;a=k*2.4;h=1.1-1.2*t;nn=Vector((math.cos(a)*(.2+t),math.sin(a)*(.2+t),h)).normalized();leaf(RV if t>.25 else QV,RF if t>.25 else QF,Vector(p)+nn*R*(.35+.75*t),(nn+Vector((0,0,.5))).normalized(),.062*gg,rnd)
            made.append(mesh('rs',RV,RF,rose));made.append(mesh('ri',QV,QF,rin))
        for o in made: o.parent=root
    return fr
M_={}
def bush_(winter):
    """道をふさぐ、いばら。道は横向きなので、縦（y）に長く"""
    g=rig(winter);M=g.M;M_.update(M);root,b0=group();rnd=random.Random(8);canes=[]
    for k in range(34):
        s=-1 if k%2 else 1;p=Vector((rnd.uniform(-.24,.24),s*rnd.uniform(.05,.62),0));a=(-math.pi/2 if s>0 else math.pi/2)+rnd.uniform(-.75,.75);d=Vector((math.cos(a),math.sin(a),0));L=rnd.uniform(.45,.85);h=rnd.uniform(.30,.62);sd=Vector((-d.y,d.x,0))*rnd.uniform(-.18,.18);pts=[]
        for t in[j/11 for j in range(12)]: pts.append(p+d*L*(t-.10*math.sin(t*6.28))+sd*math.sin(t*4.5)+Vector((0,0,h*math.sin(min(1,t*1.12)*math.pi*.86)+.02)))
        canes.append((pts,rnd.uniform(.020,.034)))
    for k in range(0 if winter else 5): a=k*1.26;rock((math.cos(a)*.20,math.sin(a)*.62,.0),(.10,.09,.06),M['stone'][k%3],seed=k+3,sub=3,amp=.3)
    if winter:
        for k in range(9): a=k*.7;ball((math.cos(a)*rnd.uniform(.05,.26),math.sin(a)*rnd.uniform(.3,.6),.0),rnd.uniform(.03,.055),M['snow'],scale=(1.4,1.2,.45),sub=3)
    adopt(root,b0);return root,bramble(winter,canes,root,[(.10,.05,.56),(-.12,.34,.46),(.14,-.36,.46),(-.10,-.20,.55),(.05,.52,.24),(-.02,-.60,.28),(.22,.18,.36)])
def snag(winter):
    """川の上にかぶさるいばら：両岸からつるが伸びて、水面をふさぐ。冬は根元まで枯れて、真ん中があく"""
    g=rig(winter);M=g.M;M_.update(M);root,b0=group();rnd=random.Random(12);ax=Vector((.75,.66,0)).normalized();sd=Vector((-ax.y,ax.x,0));canes=[]
    for s in(-1,1):
        base=ax*s*1.06
        for k in range(17):
            p=base+sd*rnd.uniform(-.26,.26)+ax*rnd.uniform(-.10,.10);d=(ax*-s+sd*rnd.uniform(-.28,.28)).normalized();L=rnd.uniform(.85,1.42);h=rnd.uniform(.22,.58);w=sd*rnd.uniform(-.16,.16);pts=[]
            for t in[j/14 for j in range(15)]: pts.append(p+d*L*t+w*math.sin(t*5)+Vector((0,0,h*math.sin(min(1,t*1.05)*math.pi*.88)-.03)))
            canes.append((pts,rnd.uniform(.024,.040)))
        for k in range(4): rock(tuple(base+Vector((rnd.uniform(-.2,.2),rnd.uniform(-.2,.2),0))),(.13,.11,.09),M['stone'][k%3],seed=k+s*5+9,sub=3,amp=.3)
        if winter:
            for k in range(5): ball(tuple(base+Vector((rnd.uniform(-.24,.24),rnd.uniform(-.20,.20),rnd.uniform(.02,.07)))),rnd.uniform(.05,.09),M['snow'],scale=(1.3,1.1,.5),sub=3)
    adopt(root,b0);return root,bramble(winter,canes,root,[tuple(ax*t+sd*q+Vector((0,0,z))) for t,q,z in((-.95,.05,.42),(-.62,-.16,.52),(-.30,.12,.50),(.02,-.10,.44),(.33,.13,.50),(.64,-.12,.52),(.96,.06,.40))],9)
def mitt(winter):
    """お手本の輪を動かす、毛糸の手ぶくろ"""
    g=rig(winter);M=g.M;root,b0=group();rnd=random.Random(6)
    red=mat('mr',['#b5281f','#dd4a35'],rough=.95,scale=5,bump=.5,bscale=30);wh=mat('mw',['#efe6d6','#ffffff'],rough=.95,scale=6,bump=.8,bscale=40)
    # 編み目：楕円の体を、うねのある網で作る
    def knit(c,rx,ry,rz,rot,m,taper=.0):
        V=[];F=[];N=56;K=40
        for j in range(K+1):
            t=j/K*math.pi
            for i in range(N):
                a=i/N*6.2832;w=1+.035*abs(math.sin(a*14))+.020*math.sin(j*1.9+math.pi*(i//2%2));k=math.sin(t)**.62;yy=-math.cos(t)
                v=Vector((math.cos(a)*rx*k*w*(1-taper*yy),yy*ry,math.sin(a)*rz*k*w));v.rotate(Matrix.Rotation(rot,3,'Z'));V.append(tuple(v+Vector(c)))
        for j in range(K):
            for i in range(N): F.append((j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i))
        return mesh('kn',V,F,m,smooth=True)
    knit((0,.06,.13),.150,.215,.095,0,red,.05);knit((-.155,-.02,.13),.058,.125,.055,.62,red)
    for i in range(34):
        a=i/34*6.2832
        for q in range(3): ball((math.cos(a)*.128,-.185-q*.034,.13+math.sin(a)*.085),.026,wh,sub=2)
    # 雪の結晶のししゅう
    for k in range(6):
        a=k*math.pi/3;d=Vector((math.cos(a),math.sin(a),0));e=Vector((-d.y,d.x,0));c=Vector((.005,.09,.232));dz=lambda p:Vector((p.x,p.y,.13+.100*math.sqrt(max(0,1-((p.x)/.16)**2-((p.y-.06)/.23)**2))+.004))
        tube([dz(c+d*t*.075) for t in(0,.5,1)],.0065,wh)
        for s2 in(-1,1): tube([dz(c+d*.045),dz(c+d*.066+e*s2*.022)],.0055,wh)
    adopt(root,b0);root.rotation_euler=(0,0,.45);root.scale=(1.5,1.5,1.5);return root,lambda i:None
def turn(fn,n,span):
    def f(w):
        root=fn(w);return root,lambda i:setattr(root,'rotation_euler',(0,0,i*span/n))
    return f
SIZE={'traveler':(1.1,1.1,.12),'raft':(1.7,1.5,.05),'wheel':(2.6,2.2,.3),'gate':(1.6,2.0,.3),'flag':(.9,1.3,.45),'flower':(.8,.8,.12),'bush':(1.5,1.9,.2),'snag':(3.0,2.8,.1),'mitt':(1.2,1.2,.15)}  # 幅, 高さ, 中心の高さ。scene.js の SPR と同じ
KIND={'traveler':(turn(traveler,8,2*math.pi),8),'raft':(turn(raft,8,math.pi),8),'wheel':(wheel,12),'gate':(gate,8),'flag':(flag,8),'flower':(flower_,2),'bush':(bush_,8),'snag':(snag,8),'mitt':(mitt,1)}
def sheet(name,ppu,spp):
    from PIL import Image
    fn,n=KIND[name];SO=os.environ.get('SO') or os.path.join(OUT,'..','..','..','game','art','sprites');os.makedirs(SO,exist_ok=True)
    for w in((False,True) if len(sys.argv)<5 else (sys.argv[4]=='w',)):
        root,fr=fn(w);W,H,cz=SIZE[name];root.location=(6,-5,0);bpy.context.scene.cycles.max_bounces=6;cam((6,-5,cz),W,H,pitch=PITCH);im=[]
        for i in range(n):
            fr(i);s=bpy.context.scene;s.render.resolution_x=round(W*ppu);s.render.resolution_y=round(H*ppu);s.cycles.samples=spp
            p=f'{TMP}/sp_{name}.png';s.render.filepath=p;bpy.ops.render.render(write_still=True);im.append(Image.open(p).copy())
        a=im[0];S=Image.new('RGBA',(a.width*n,a.height));[S.paste(q,(k*a.width,0)) for k,q in enumerate(im)]
        nm=f"{name}_{'winter' if w else 'spring'}";S.save(os.path.join(SO,nm+'.webp'),quality=92,method=6);S.save(f'{TMP}/{nm}.png')
if __name__=='__main__':
    ppu=float(sys.argv[2]);spp=int(sys.argv[3])
    for k in sys.argv[1].split(','): sheet(k,ppu,spp)
