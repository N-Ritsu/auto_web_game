from kit import *
from lights import night
def sail_mat(name,base,stripe):
    m=mat(name,[base,base],rough=.9,scale=3,bump=.25,bscale=90,trans=0)
    n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    # 裏からの光を少し透かす
    tr=n.new('ShaderNodeBsdfTranslucent'); mx=n.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.4
    out=n['Material Output'];
    tc=n.new('ShaderNodeTexCoord'); sp=n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'],sp.inputs[0])
    wv=n.new('ShaderNodeMath'); wv.operation='PINGPONG'; wv.inputs[1].default_value=.27; l.new(sp.outputs['Z'],wv.inputs[0])
    gt=n.new('ShaderNodeMath'); gt.operation='GREATER_THAN'; gt.inputs[1].default_value=.17; l.new(wv.outputs[0],gt.inputs[0])
    nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=4; nz.inputs['Detail'].default_value=8
    l.new(tc.outputs['Object'],nz.inputs['Vector'])
    c=n.new('ShaderNodeMixRGB'); c.inputs[1].default_value=srgb(base); c.inputs[2].default_value=srgb(stripe); l.new(gt.outputs[0],c.inputs[0])
    d=n.new('ShaderNodeMixRGB'); d.blend_type='MULTIPLY'; d.inputs[0].default_value=.45; l.new(c.outputs[0],d.inputs[1]); l.new(nz.outputs['Color'] if 0 else nz.outputs[0],d.inputs[2])
    l.new(d.outputs[0],b.inputs['Base Color']); l.new(d.outputs[0],tr.inputs[0])
    l.new(b.outputs[0],mx.inputs[1]); l.new(tr.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],out.inputs[0])
    return m

def hull(m_list,L=1.5,W=.52,D=.55,strakes=6):
    def sec(t,a):  # t:-1..1 船首尾  a:0(竜骨)..1(縁)
        k=max(0,1-abs(t)**2.6)
        sheer=.34*abs(t)**2.2+(.10 if t>0 else 0)*abs(t)**3
        half=W*k**.6*(math.sin(a*math.pi/2)**.75)
        z=-D+ (D+sheer)*a**1.25 + .42*(abs(t)**5)*(1-a)
        return Vector((t*L*(1+.10*a*abs(t)),half,z))
    N=40
    for side in(-1,1):
        for s in range(strakes):
            a0=s/strakes; a1=(s+1.16)/strakes
            v=[];f=[]
            for i in range(N+1):
                t=-1+2*i/N
                p=sec(t,min(a0,1)); q=sec(t,min(a1,1.02)); out=.012*side
                v+=[(p.x,p.y*side+0,p.z),(q.x,q.y*side+out,q.z)]
            for i in range(N): f.append((2*i,2*i+2,2*i+3,2*i+1))
            mesh('strake',v,f,m_list[s%len(m_list)],smooth=True,solid=.03)
    rail=[[sec(-1+2*i/N,1.0)*1 for i in range(N+1)]]
    for side in(-1,1):
        tube([(p.x,p.y*side,p.z+.015) for p in rail[0]],.032,m_list[-1])
    return sec

def build(kind,seed):
    random.seed(seed)
    pal={'red':(['#5d2a20','#8d3f2c','#a65138'],'#ead9b8','#b5452f'),
         'teal':(['#1f4a4c','#2d6a6a','#3f8380'],'#eee2c6','#2f7f86'),
         'gold':(['#7a5220','#a9762c','#c4923d'],'#f0e4c8','#d79a35')}[kind]
    paint=mat('paint',pal[0],rough=.55,scale=5,stretch=(1,4,8),bump=.35,wear=.5)
    wood=mat('wood',['#4a2f1c','#7a5232','#96693f'],rough=.65,scale=4,stretch=(1,8,8),bump=.5,wear=.3)
    white=mat('white',['#cfc3a8','#efe5cf'],rough=.6,scale=6,stretch=(1,5,5),bump=.3,wear=.2)
    dark=mat('dark',['#2a1a10','#463020'],rough=.7,scale=8)
    hull([wood,wood,wood,paint,paint,white] ,strakes=6)
    # 内側の板と腰掛け
    box((0,0,-.12),(2.3,.62,.04),wood)
    for x in(-.75,.55): box((x,0,.02),(.2,.86,.05),wood)
    # 帆柱と帆
    cyl((.12,0,1.12),.04,2.5,wood,r2=.026)
    tube([(-1.12,-.03,.36),(.1,-.03,.42)],.028,wood)
    tube([(-.72,-.02,2.02),(.16,-.02,2.28)],.024,wood)
    sm=sail_mat('sail',pal[1],pal[2]); N=24; v=[];f=[]
    A=Vector((-1.08,0,.42));B=Vector((.07,0,.48));C=Vector((-.70,0,1.98));Dd=Vector((.08,0,2.22))
    for j in range(N+1):
        for i in range(N+1):
            a=i/N;b=j/N; p=(A*(1-a)+B*a)*(1-b)+(C*(1-a)+Dd*a)*b
            belly=math.sin(a*math.pi)**.8*math.sin(b*math.pi*.92+.12)
            p.y=-.34*belly+.012*math.sin(b*40)*belly; p.x+=-.05*math.sin(b*math.pi)*(1-a)
            v.append(p)
    for j in range(N):
        for i in range(N): k=j*(N+1)+i; f.append((k,k+1,k+N+2,k+N+1))
    mesh('sail',v,f,sm,smooth=True,solid=.012)
    v=[];f=[]
    A=Vector((.24,0,.55));B=Vector((1.42,0,.55));C=Vector((.17,0,2.02))
    for j in range(N+1):
        for i in range(N+1):
            a=i/N;b=j/N; p=(A*(1-a)+B*a)*(1-b)+C*b
            p.y=-.22*math.sin(a*math.pi)*(1-b)**.7*math.sin(min(1,b*1.4+.25)*math.pi*.8); v.append(p)
    for j in range(N):
        for i in range(N): k=j*(N+1)+i; f.append((k,k+1,k+N+2,k+N+1))
    mesh('jib',v,f,mat('jib',[pal[1],pal[1]],rough=.9,bump=.2,bscale=80),smooth=True,solid=.01)
    rope=mat('rope',['#8b7350','#b39a70'],bump=.6,bscale=80)
    tube([(1.5,0,.5),(.13,0,2.3)],.008,rope); tube([(-1.5,0,.4),(.13,0,2.32)],.007,rope)
    # 旗
    v=[(.14+.42*i/10,.05*math.sin(i*.9),2.36+.06*math.sin(i*.7)+dz*(1-i/14)) for i in range(11) for dz in(0,.16)]
    mesh('flag',v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(10)],mat('fl',[pal[2],pal[2]],rough=.8),smooth=True,solid=.008)
    # 船尾の灯り
    tube([(-1.38,-.05,.36),(-1.42,-.05,.86),(-1.3,-.05,.98),(-1.18,-.05,.95)],.018,dark)
    glow=mat('glow',['#ffcf7a','#ffe3a6'],emit='#ffb14e',estr=9)
    ball((-1.18,-.05,.74),.11,glow,scale=(1,1,1.15),sub=3)
    for z in(.60,.88): cyl((-1.18,-.05,z),.075,.04,dark)
    for a in range(6): 
        x=math.cos(a*1.047)*.118;y=math.sin(a*1.047)*.118
        tube([(-1.18+x*.6,-.05+y*.6,.61),(-1.18+x,-.05+y,.74),(-1.18+x*.6,-.05+y*.6,.87)],.006,dark)
    light('POINT',(-1.1,-.35,.72),16,'#ff9d3f',.12)
    # 荷物
    if kind!='teal':
        box((.62,-.05,.17),(.34,.34,.28),wood,rot=(0,0,.3)); box((.95,.05,.14),(.24,.24,.22),white,rot=(0,0,-.2))
    else:
        for x,y in((.55,-.1),(.82,.08)):
            cyl((x,y,.2),.14,.32,wood); 
            for z in(.1,.3): tube([(x+.145*math.cos(k),y+.145*math.sin(k),z) for k in [i*.35 for i in range(18)]],.012,dark,True)

if __name__=='__main__':
    for i,k in enumerate(sys.argv[1:] or ['red','teal','gold']):
        reset(); build(k,i)
        night()
        cam((0,0,.95),3.9,3.9); shoot('boat_'+k,3.9,3.9,130)
