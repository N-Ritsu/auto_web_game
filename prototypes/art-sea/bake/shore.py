from kit import *
from lights import night
def stone(name='stone',cols=('#3d3a40','#6e6a6c','#a39c92')):
    m=mat(name,list(cols),rough=.85,scale=2.2,bump=.9,bscale=9,wear=.35)
    # 上を向いた面に苔、水ぎわは濡れて暗く
    n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF']
    src=b.inputs['Base Color'].links[0].from_socket
    g=n.new('ShaderNodeNewGeometry');sp=n.new('ShaderNodeSeparateXYZ');l.new(g.outputs['Normal'],sp.inputs[0])
    nz=n.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=5;nz.inputs['Detail'].default_value=8
    ad=n.new('ShaderNodeMath');ad.operation='MULTIPLY_ADD';l.new(nz.outputs[0],ad.inputs[0]);ad.inputs[1].default_value=.9;l.new(sp.outputs['Z'],ad.inputs[2])
    r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.98;r.color_ramp.elements[1].position=1.12;l.new(ad.outputs[0],r.inputs[0])
    pz=n.new('ShaderNodeSeparateXYZ');l.new(g.outputs['Position'],pz.inputs[0])
    hi=n.new('ShaderNodeMapRange');hi.inputs[1].default_value=.35;hi.inputs[2].default_value=.7;l.new(pz.outputs['Z'],hi.inputs[0])
    mu=n.new('ShaderNodeMath');mu.operation='MULTIPLY';l.new(r.outputs[0],mu.inputs[0]);l.new(hi.outputs[0],mu.inputs[1])
    mx=n.new('ShaderNodeMixRGB');l.new(mu.outputs[0],mx.inputs[0]);l.new(src,mx.inputs[1]);mx.inputs[2].default_value=srgb('#5d7a3c')
    we=n.new('ShaderNodeMapRange');we.inputs[1].default_value=.02;we.inputs[2].default_value=.3;we.inputs[3].default_value=.6;we.inputs[4].default_value=1;l.new(pz.outputs['Z'],we.inputs[0])
    m2=n.new('ShaderNodeMixRGB');m2.blend_type='MULTIPLY';m2.inputs[0].default_value=1;l.new(mx.outputs[0],m2.inputs[1]);l.new(we.outputs[0],m2.inputs[2])
    l.new(m2.outputs[0],b.inputs['Base Color'])
    rr=n.new('ShaderNodeMapRange');rr.inputs[1].default_value=.02;rr.inputs[2].default_value=.3;rr.inputs[3].default_value=.25;rr.inputs[4].default_value=.85;l.new(pz.outputs['Z'],rr.inputs[0]);l.new(rr.outputs[0],b.inputs['Roughness'])
    return m
def grass(center,rad,n,m,h=.16,zf=None):
    v=[];f=[]
    for i in range(n):
        a=random.random()*6.28;r=rad*random.random()**.5;x=center[0]+math.cos(a)*r;y=center[1]+math.sin(a)*r*.7;z=center[2]
        if zf: z=zf(x,y)
        if z is None: continue
        hh=h*random.uniform(.5,1.2);b=random.random()*6.28;w=.012;lx=random.uniform(-.06,.06);k=len(v)
        dx=math.cos(b)*w;dy=math.sin(b)*w
        v+=[(x-dx,y-dy,z-.02),(x+dx,y+dy,z-.02),(x+lx,y,z+hh)];f.append((k,k+1,k+2))
    return mesh('grass',v,f,m)
def topz(o):
    from mathutils.bvhtree import BVHTree
    dg=bpy.context.evaluated_depsgraph_get(); ev=o.evaluated_get(dg); bv=BVHTree.FromObject(o,dg); mi=o.matrix_world.inverted()
    def f(x,y):
        p=mi@Vector((x,y,20)); d=(mi.to_3x3()@Vector((0,0,-1))).normalized(); h=bv.ray_cast(p,d)
        if h[0] is None or h[1].z<.5: return None
        return (o.matrix_world@h[0]).z
    return f
def house(x,y,z,w,d,h,wall,roof,win,wood,rot=0,chim=True):
    e=bpy.data.objects.new('h',None); bpy.context.collection.objects.link(e)
    before=set(bpy.data.objects)
    box((0,0,h/2),(w,d,h),wall,bevel=.025,wob=.012)
    rh=w*.62; ov=.09
    v=[(-w/2,-d/2,h),(w/2,-d/2,h),(0,-d/2,h+rh),(-w/2,d/2,h),(w/2,d/2,h),(0,d/2,h+rh)]
    mesh('g',v,[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2)],wall)
    # かわらを1枚ずつ並べた屋根
    sl=math.hypot(w/2+ov,rh*(1+2*ov/w)); ang=math.atan2(rh,w/2); rows=max(4,int(sl/.10)); colsn=max(4,int((d+.16)/.11))
    for s in(-1,1):
        for r in range(rows):
            for c in range(colsn):
                t=(r+.5)/rows*sl; px=s*(w/2+ov-t*math.cos(ang)); pz=h-ov*rh/(w/2)+t*math.sin(ang)+.03+random.uniform(-.006,.006)
                py=-d/2-.08+(c+.5+(r%2)*.5-.25)*(d+.16)/colsn
                box((px,py,pz),(sl/rows*1.35,(d+.16)/colsn*.93,.022),roof[random.randrange(len(roof))],bevel=.008,rot=(random.uniform(-.03,.03),s*ang+s*.10,random.uniform(-.04,.04)),name='tile')
    # 窓・扉
    def window(px,pz,ww=.17,hh=.24):
        box((px,-d/2-.005,pz),(ww,.03,hh),win,bevel=.004)
        for q in(-1,1): box((px+q*ww/2,-d/2-.025,pz),(.025,.05,hh+.05),wood,bevel=.004)
        for q in(-1,1): box((px,-d/2-.025,pz+q*hh/2),(ww+.07,.06,.028),wood,bevel=.004)
        box((px,-d/2-.02,pz),(.014,.03,hh),wood,bevel=0);box((px,-d/2-.02,pz+.03),(ww,.03,.014),wood,bevel=0)
    if h>.75: window(-w*.24,h*.75);window(w*.24,h*.75);window(-w*.24,h*.3)
    else: window(-w*.24,h*.5)
    window(0,h+rh*.35,.12,.14)
    box((w*.22,-d/2-.01,.2),(.2,.04,.4),wood,bevel=.02); 
    if chim: box((-w*.25,d*.1,h+rh*.85),(.13,.13,.4),roof[0],bevel=.015)
    for o in set(bpy.data.objects)-before-{e}: o.parent=e
    e.location=(x,y,z); e.rotation_euler=(0,0,rot)
def mats():
    M={}
    M['stone']=stone(); M['wood']=mat('wood',['#33231a','#604630','#80613f'],rough=.75,scale=4,stretch=(1,1,6),bump=.6,wear=.3)
    M['wall']=mat('wall',['#cdbfa6','#efe4cd'],rough=.9,scale=3,bump=.6,bscale=14,wear=.1)
    M['wall2']=mat('wall2',['#8fa9ab','#b9cdc8'],rough=.9,scale=3,bump=.6,bscale=14,wear=.2)
    M['wall3']=mat('wall3',['#c08e6a','#dcb088'],rough=.9,scale=3,bump=.6,bscale=14,wear=.2)
    M['r1']=[mat('ra%d'%i,[a,b],rough=.7,bump=.4,wear=.4) for i,(a,b) in enumerate([('#7c3323','#a34a30'),('#8c3d28','#b7573a'),('#6b2d22','#8f4230')])]
    M['r2']=[mat('rb%d'%i,[a,b],rough=.7,bump=.4,wear=.4) for i,(a,b) in enumerate([('#2d4152','#45607a'),('#34506a','#50708c'),('#283848','#3c556b')])]
    M['win']=mat('win',['#ffb95e','#ffe0a0'],scale=3,emit='#ffab48',estr=5)
    M['grass']=mat('gr',['#48662c','#86a04a'],rough=.8,scale=8)
    M['quay']=[mat('q%d'%i,[a,b],rough=.85,scale=3,bump=.8,bscale=12,wear=.35) for i,(a,b) in enumerate([('#5b5656','#8a8480'),('#6d655f','#a0968a'),('#4c4a50','#777277')])]
    M['white']=mat('lw',['#d9d2c4','#f6f0e4'],rough=.75,scale=3,bump=.5,bscale=14)
    M['red']=mat('lr',['#8f2f25','#bf4a36'],rough=.6,scale=3,bump=.4,bscale=14)
    M['dark']=mat('dk',['#22252c','#3b404a'],rough=.45,metal=.6)
    return M
def bush(x,y,z,r,m):
    for i in range(7):
        a=random.random()*6.28; rock((x+math.cos(a)*r*.6,y+math.sin(a)*r*.4,z+random.uniform(0,r*.5)),(r*.55,)*3,m,seed=random.random()*99,sub=3,amp=.5)
def harbor():
    random.seed(4);M=mats()
    base=rock((.35,.8,-1.3),(3.1,1.8,2.15),M['stone'],seed=5,sub=6,amp=.22,strata=.03)
    bpy.context.view_layer.update(); tz=topz(base)
    # 石を積んだ岸壁
    for r in range(9):
        x=-3.1
        while x<-.2:
            w=random.uniform(.26,.5); box((x+w/2,-.75+random.uniform(-.02,.02),-1.75+r*.25),(w-.02,.7,.235),random.choice(M['quay']),bevel=.035,wob=.012); x+=w
    for i in range(12): box((-3.05+i*.25,-.55,.42),(.235,1.0,.05),M['wood'],bevel=.01,rot=(0,0,random.uniform(-.02,.02)))
    for x in(-2.95,-1.9,-.8): cyl((x,-1.14,.0),.055,1.3,M['wood'])
    for x in(-2.95,-1.9,-.8): cyl((x,-1.14,.66),.065,.05,M['dark'])
    # 家
    house(-2.15,-.05,.44,.85,.8,.95,M['wall'],M['r1'],M['win'],M['wood'])
    house(-1.15,.0,.44,.8,.8,.62,M['wall2'],M['r2'],M['win'],M['wood'],rot=.05)
    z=tz(-.1,.5) or .8
    house(-.05,.35,z-.12,.72,.7,.8,M['wall3'],M['r1'],M['win'],M['wood'],rot=-.08)
    # 灯台
    lx,ly=1.35,.55; lz=(tz(lx,ly) or .8)-.15
    cyl((lx,ly,lz+.1),.62,.35,M['quay'][1],r2=.56,seg=24)
    H=2.5;K=5
    for i in range(K):
        r0=.44-.17*i/K; r1=.44-.17*(i+1)/K; cyl((lx,ly,lz+.25+H*(i+.5)/K),r0,H/K,M['red'] if i%2 else M['white'],r2=r1,seg=48,bevel=0)
    t=lz+.25+H
    cyl((lx,ly,t+.03),.40,.07,M['dark'],seg=32); 
    for a in range(14): 
        x=lx+math.cos(a*.449)*.37;y=ly+math.sin(a*.449)*.37; tube([(x,y,t+.05),(x,y,t+.23)],.01,M['dark'])
    tube([(lx+math.cos(a*.2)*.37,ly+math.sin(a*.2)*.37,t+.23) for a in range(32)],.013,M['dark'],True)
    glow=mat('lamp',['#fff0c8','#fff7e0'],emit='#ffdf9a',estr=14); cyl((lx,ly,t+.26),.19,.38,glow,seg=24)
    for a in range(8): 
        x=lx+math.cos(a*.785)*.21;y=ly+math.sin(a*.785)*.21; tube([(x,y,t+.05),(x,y,t+.46)],.014,M['dark'])
    cyl((lx,ly,t+.58),.31,.26,M['red'],r2=.03,seg=32); ball((lx,ly,t+.74),.05,M['dark'],sub=3)
    for k,hh in((0,.8),(0,1.65)): box((lx-.02,ly-.42+.05*hh,lz+hh),(.13,.1,.2),M['win'],bevel=.03)
    box((lx,ly-.43,lz+.45),(.22,.12,.4),M['wood'],bevel=.03)
    # 草・茂み・灯り
    grass((.6,.2,1),2.2,9000,M['grass'],.13,tz)
    bm=mat('bush',['#2e4a26','#5d7c3a'],rough=.9,scale=12,bump=1,bscale=30)
    for x,y,r in((.55,.05,.2),(.75,.2,.15),(2.0,.2,.22),(2.35,.4,.17)):
        q=tz(x,y)
        if q: bush(x,y,q,r,bm)
    for x in(-2.62,-1.62,-.62):
        cyl((x,-.7,.85),.02,.85,M['dark']); g=ball((x,-.7,1.32),.07,glow,sub=3); cyl((x,-.7,1.4),.09,.05,M['dark'],r2=.02)
        light('POINT',(x,-.95,1.25),14,'#ffa347',.08)
    light('POINT',(lx,ly-.9,t+.3),30,'#ffc470',.2)
    for x,y in((-2.75,-.35),(-2.55,-.42)): box((x,y,.56),(.2,.2,.2),M['wood'],bevel=.015,rot=(0,0,random.random()))
    night(t=(0,0,.5)); cam((-.05,0,1.15),7.2,6.9); shoot("harbor",7.2,6.9,130)
ROCKS={'rock1':(1,(.75,.6,1.55),.5),'rock2':(2,(1.25,.7,1.15),.42),'rock3':(3,(.5,.45,1.0),.5),'rock4':(9,(1.0,.65,1.9),.45)}
def rocks(k):
    seed,s,a=ROCKS[k]; random.seed(seed); reset()
    m=stone(); g=mat('gr',['#48662c','#86a04a'],rough=.8,scale=8)
    o=rock((0,0,-.35),s,m,seed=seed,sub=6,amp=a,strata=.05); rock((s[0]*.8,-.2,-1.0),(s[0]*.45,.4,.7),m,seed=seed+20,sub=5,amp=a,strata=.05)
    rock((-s[0]*.8,-.15,-1.2),(s[0]*.4,.35,.6),m,seed=seed+30,sub=5,amp=a,strata=.05)
    bpy.context.view_layer.update(); grass((0,0,1),s[0],1500,g,.12,topz(o))
    night(front=420,fill=1.5); w=s[0]*2+1.6; cam((0,0,0),w,4.2); shoot(k,w,4.2,130)
if __name__=='__main__':
    for k in sys.argv[1:]:
        if k=='harbor': reset(); harbor()
        else: rocks(k)
