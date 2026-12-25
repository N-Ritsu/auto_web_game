"""旅人が帰る小さな家"""
from kit import *
def cottage(g,X,Y,Z):
    M=g.M;rnd=random.Random(5);w,d,h=1.35,1.0,.82
    e=bpy.data.objects.new('house',None);bpy.context.collection.objects.link(e);before=set(bpy.data.objects)
    for r in range(2):
        x=-w/2-.05
        while x<w/2+.02:
            q=rnd.uniform(.13,.24);box((x+q/2,-d/2-.02,.05+r*.1),(q-.012,.12,.095),rnd.choice(M['stone']),bevel=.02,wob=.006);x+=q
    box((0,0,h/2+.06),(w,d,h-.02),M['wall'],bevel=.03,wob=.01)
    rh=.72;ov=.17
    mesh('gable',[(-w/2,-d/2,h),(w/2,-d/2,h),(0,-d/2,h+rh),(-w/2,d/2,h),(w/2,d/2,h),(0,d/2,h+rh)],[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2)],M['wall'])
    ang=math.atan2(rh,w/2);sl=math.hypot(w/2,rh)+ov;rows=9;cols=11;D=d+.30
    for s in(-1,1):
        for r in range(rows):
            for c in range(cols):
                t=(r+.5)/rows*sl;px=s*(w/2+ov*math.cos(ang)-t*math.cos(ang));pz=h-ov*math.sin(ang)+t*math.sin(ang)+.035+rnd.uniform(-.008,.008);py=-D/2+(c+.5+(r%2)*.5-.25)*D/cols
                box((px,py,pz),(sl/rows*1.4,D/cols*.94,.03),rnd.choice(M['roof']),bevel=.012,rot=(rnd.uniform(-.04,.04),s*ang+s*.12,rnd.uniform(-.05,.05)),name='tile')
    for c in range(9): cyl((0,-D/2+(c+.5)*D/9,h+rh+.045),.055,D/9*1.05,rnd.choice(M['roof']),seg=12,rot=(math.pi/2,0,0))
    # 破風と柱
    for s in(-1,1):
        a=Vector((s*(w/2+.16),-d/2-.14,h-.14));b=Vector((0,-d/2-.14,h+rh+.02));c=(a+b)/2;box(tuple(c),((b-a).length,.05,.09),M['wood'],bevel=.012,rot=(0,math.atan2(-(b-a).z,(b-a).x),0))
        box((s*(w/2-.03),-d/2-.012,h/2+.05),(.075,.05,h),M['wood'],bevel=.012)
    box((0,-d/2-.012,h+.02),(w,.05,.07),M['wood'],bevel=.012)
    def window(px,pz,ww,hh):
        box((px,-d/2-.008,pz),(ww,.03,hh),M['win'],bevel=.004)
        for q in(-1,1): box((px+q*ww/2,-d/2-.03,pz),(.035,.05,hh+.07),M['wood'],bevel=.006);box((px,-d/2-.03,pz+q*hh/2),(ww+.09,.07,.035),M['wood'],bevel=.006)
        box((px,-d/2-.025,pz),(.018,.03,hh),M['wood'],bevel=0);box((px,-d/2-.025,pz),(ww,.03,.018),M['wood'],bevel=0)
    window(-.38,.47,.28,.32);window(0,h+.27,.20,.22)
    # 扉（丸い上端）と灯り
    red=mat('door',['#2d6f78','#3f8f96'],rough=.55,scale=4,stretch=(6,1,1),bump=.4,wear=.4)
    N=14;dw=.36;dh=.44
    pts=[(-dw/2,0),(dw/2,0)]+[(math.cos(a)*dw/2,dh+math.sin(a)*dw/2) for a in [math.pi*i/N for i in range(N+1)]]
    v=[(.30+x,-d/2-.05,.08+z) for x,z in pts];mesh('door',v,[tuple(range(len(v)))],red,solid=.05,bevel=.01)
    arch=[(.30-dw/2-.02,-d/2-.05,.06)]+[(.30-math.cos(a)*(dw/2+.02),-d/2-.05,.08+dh+math.sin(a)*(dw/2+.02)) for a in [math.pi*i/N for i in range(N+1)]]+[(.30+dw/2+.02,-d/2-.05,.06)];tube(arch,.032,M['wood'])
    ball((.42,-d/2-.10,.34),.022,M['brass'],sub=2);box((.30,-d/2-.17,.05),(.5,.26,.08),M['stone'][1],bevel=.03)
    # 煙突
    for k in range(5): box((-.36+rnd.uniform(-.01,.01),.12,h+.24+k*.12),(.24,.24,.115),rnd.choice(M['stone']),bevel=.025,wob=.01)
    box((-.36,.12,h+.86),(.30,.30,.06),M['stone'][0],bevel=.02)
    # 花箱
    box((-.38,-d/2-.09,.26),(.38,.13,.11),M['wood'],bevel=.015)
    from garden import leaf,flower
    V=[];F=[];P=[];PF=[];C=[];CF=[]
    for i in range(70): leaf(V,F,Vector((-.38+rnd.uniform(-.19,.19),-d/2-.09+rnd.uniform(-.06,.06),.33+rnd.uniform(0,.06))),Vector((rnd.uniform(-1,1),rnd.uniform(-1,.2),.8)).normalized(),.035,rnd)
    for i in range(22): flower(P,PF,C,CF,(-.38+rnd.uniform(-.18,.18),-d/2-.10+rnd.uniform(-.06,.05),.37+rnd.uniform(0,.05)),.04,rnd,.9)
    if g.winter: ball((-.38,-d/2-.09,.33),.1,M['snow'],scale=(1.9,.7,.5),sub=3)
    else: mesh('fl',V,F,M['leaf']);mesh('fp',P,PF,M['pet']['r']);mesh('fc',C,CF,M['pet']['y'])
    if g.winter: # 屋根に積もった雪とつらら
        for s in(-1,1):
            n=22;m=18;V=[];F=[]
            for j in range(m+1):
                for i in range(n+1):
                    a=i/n;b=j/m;t=a*(sl+.02)-.03;edge=min(1,min(b,1-b)*7,a*7)**.5
                    px=s*(w/2+ov*math.cos(ang)-t*math.cos(ang));pz=h-ov*math.sin(ang)+t*math.sin(ang);py=-D/2-.03+b*(D+.06)
                    th=.05+edge*(.10+.03*noise.noise(Vector((a*4,b*5,s))));V.append((px+s*math.sin(ang)*th,py,pz+math.cos(ang)*th))
            for j in range(m):
                for i in range(n): k=j*(n+1)+i;F.append((k,k+1,k+n+2,k+n+1) if s<0 else (k,k+n+1,k+n+2,k+1))
            mesh('rs',V,F,M['snow'],smooth=True,solid=.05)
        cap=ball((0,0,h+rh+.10),.13,M['snow'],scale=(1,D/.26,.7));ball((-.36,.12,h+.93),.17,M['snow'],scale=(1,1,.5),sub=3)
        ic=mat('icic',['#cfeaf7','#f2fbff'],rough=.1,trans=.5)
        for s in(-1,1):
            for i in range(9): cyl((s*(w/2+ov*math.cos(ang)+.02),-D/2+.08+i*D/9,h-ov*math.sin(ang)-.04-rnd.uniform(0,.05)),.001,rnd.uniform(.08,.22),ic,r2=.022,seg=8)
        light('POINT',(X-.38,Y-d/2-.35,Z+.45),7,'#ffb45e',.1)
    for o in set(bpy.data.objects)-before-{e}:
        if o.type!='LIGHT': o.parent=e
    e.location=(X,Y,Z)
