"""「熱を運ぶ」の計器と玉を焼く： python3 ui.py [名前,…]。真上（正面）から写す"""
import sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','art-winter','bake'))
from garden import *
from PIL import Image
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','game','art','ui')
def go(name,f,size,px,spp=64):
    s=reset();s.view_settings.look='AgX - Punchy';random.seed(2);world('#8fa4c8',.55);light('AREA',(-5,6,9),900,'#ffe9cc',4);light('AREA',(6,-4,7),260,'#9fc0ff',5);f()
    cam((0,0,0),size,size,pitch=90);s.render.resolution_x=s.render.resolution_y=px;s.cycles.samples=spp;p=f'/tmp/bake/ui_{name}.png';s.render.filepath=p;bpy.ops.render.render(write_still=True);Image.open(p).save(os.path.join(O,name+'.webp'),quality=92);print(name)
def ringpts(r,z=0,n=96): return [(math.cos(i/n*6.2832)*r,math.sin(i/n*6.2832)*r,z) for i in range(n)]
def brass(): return mat('br',['#5b4120','#a47c3a','#dcb869'],rough=.38,scale=5,bump=.35,bscale=40,metal=.85,wear=.3)
def iron(): return mat('ir',['#1d2027','#3b4049','#5d636d'],rough=.55,scale=6,bump=.5,bscale=40,metal=.6)
def orb(): # 熱をためる玉の枠。中は透明で、画面の側で火を入れる
    b=brass();i=iron();tube(ringpts(1.0),.10,b,True);tube(ringpts(.90,.05),.035,i,True);tube(ringpts(1.10,-.02),.03,i,True)
    for k in range(6):
        a=k*1.0472+.5236;c,s=math.cos(a),math.sin(a);box((c*1.0,s*1.0,.06),(.20,.24,.18),b,bevel=.04,rot=(0,0,a));ball((c*1.02,s*1.02,.17),.055,i,sub=3)
    tube([(-.16,1.12,0),(-.13,1.30,.02),(0,1.38,.03),(.13,1.30,.02),(.16,1.12,0)],.045,b)
def crystal(on):
    def f():
        b=brass();tube(ringpts(1.0),.13,b,True)
        if not on: cyl((0,0,-.12),.95,.1,mat('dk',['#0c121c','#1b2533'],rough=.8),seg=48);return
        ic=mat('ice',['#2f86c9','#8fd4ff','#eefaff'],rough=.12,scale=3,bump=.2,emit='#3aa0e8',estr=.55);cyl((0,0,-.12),.95,.1,mat('dk',['#0b2a46','#174a72'],rough=.5),seg=48)
        for k in range(6):
            a=k*1.0472+.5236;c,s=math.cos(a),math.sin(a);tube([(0,0,.08),(c*.74,s*.74,.05)],.065,ic)
            for q in(-1,1):
                for r in(.34,.54): d=a+q*.95;tube([(c*r,s*r,.07),(c*r+math.cos(d)*.20,s*r+math.sin(d)*.20,.05)],.042,ic)
        ball((0,0,.08),.13,ic,sub=3)
    return f
def ember(on):
    def f():
        b=brass();tube(ringpts(1.0),.13,b,True)
        if not on: cyl((0,0,-.12),.95,.1,mat('dk',['#150d0a','#2a1a14'],rough=.8),seg=48);return
        cyl((0,0,-.12),.95,.1,mat('dk',['#3a1006','#6e220a'],rough=.5),seg=48)
        def fl(sx,x0,y0,h,m,z):
            V=[(x0,y0,z+.10)];n=40;P=[]
            for i in range(n):
                t=i/n*6.2832;y=-math.cos(t);w=math.sin(t)*(1-.42*(y+1)/2)*(1 if y<.1 else max(0,1-(y-.1)/.9)**.75);P.append((x0+sx*w+.10*sx*math.sin(y*2.6),y0+h*(y+.15),z))
            V+=P;mesh('fl',V,[(0,1+i,1+(i+1)%n) for i in range(n)],m,smooth=True,solid=.05)
        fl(.62,0,-.02,.72,mat('f1',['#d5380c','#ff7a1c'],rough=.3,emit='#ff4a0a',estr=.9),.0);fl(.38,.02,-.20,.46,mat('f2',['#ff9a2a','#ffd060'],rough=.3,emit='#ff9a20',estr=1.1),.08);fl(.18,.02,-.32,.26,mat('f3',['#ffe9a0','#fff6d8'],rough=.3,emit='#ffe08a',estr=1.3),.16)
    return f
def gift(kind): # 里ができると使える力の玉
    def f():
        b=brass();tube(ringpts(1.0),.13,b,True);cyl((0,0,-.12),.95,.1,mat('dk',['#0d2f3a','#1f5f6a'] if kind!='cloud' else ['#22304a','#4a6186'],rough=.5),seg=48);w=mat('w',['#a9dcec','#f4fdff'],rough=.25,scale=3,bump=.2,emit='#8fd8f0',estr=.4)
        if kind=='cloud': # 同時どけ：2つの日が、弧で結ばれて同時に照る
            y=mat('su',['#f0a030','#ffe08a'],rough=.35,scale=3,bump=.2,emit='#ffb040',estr=.9)
            for cx,cy,q in ((-.38,-.22,1.0),(.38,-.22,1.0)):
                ball((cx,cy,.10),.17*q,y,scale=(1,1,.7),sub=4)
                for k in range(8): a=k*.7854;tube([(cx+math.cos(a)*.24,cy+math.sin(a)*.24,.10),(cx+math.cos(a)*.33,cy+math.sin(a)*.33,.10)],.028,y)
            tube([(math.cos(t)*.40,.10+math.sin(t)*.40,.10) for t in [math.pi*(.90-.80*k/16) for k in range(17)]],.040,w)
            return
        if kind=='ring':
            gr=mat('gr',['#3f6d78','#6a9aa4'],rough=.6);mesh('m1',[(-.80,-.50,.02),(.62,-.50,.02),(-.14,.62,.02)],[(0,1,2)],gr,solid=.08);mesh('m2',[(-.62,-.24,.10),(-.40,-.32,.10),(-.24,-.18,.10),(-.06,-.34,.10),(.12,-.20,.10),(.34,-.30,.10),(.43,-.22,.10),(-.14,.62,.10)],[tuple(range(8))],w,solid=.05)
            tube([(.60,.42,.12),(.60,-.02,.12)],.055,w);mesh('ar',[(.60,-.24,.14),(.42,.04,.14),(.78,.04,.14)],[(0,2,1)],w,solid=.06) # 雪の積もる高さが、下がる
        elif kind=='wind':
            for y0,L,r in((.32,.95,.17),(.02,1.25,.20),(-.30,.80,.15)):
                P=[(-.62+L*i/12,y0+.03*math.sin(i*.8),.05) for i in range(13)];x1=P[-1][0];P+=[(x1+math.sin(a)*r,y0+r-math.cos(a)*r,.05) for a in [k*.35 for k in range(1,13)]];tube(P,.055,w)
        elif kind=='ice':
            rnd=random.Random(3)
            for x0,h0,r in((-.34,.55,.17),(.0,.86,.22),(.36,.62,.17)): cyl((x0,-.42+h0*.45,.05),r,h0*.9,w,r2=r*.8,seg=6,rot=(math.pi/2,0,0),smooth=False,bevel=.015);cyl((x0,-.42+h0*.9+.11,.05),r*.8,.22,w,r2=.01,seg=6,rot=(-math.pi/2,0,0),smooth=False,bevel=0)
            box((0,-.50,.03),(1.15,.12,.2),w,bevel=.04)
        else:
            for x0,y0,r in((-.34,.10,.25),(.0,.24,.33),(.36,.10,.24),(.0,.04,.28)): ball((x0,y0,0),r,w,scale=(1,1,.5),sub=4)
            tube([(math.cos(a)*.62,-.52+math.sin(a)*.17,.03) for a in [k*.1571 for k in range(40)]],.04,w,True) # 置いた所に残る
            for x0,y0 in((-.26,-.26),(.24,-.26)):
                for k in range(3): a=k*1.0472+.5236;c,s=math.cos(a)*.11,math.sin(a)*.11;tube([(x0-c,y0-s,.05),(x0+c,y0+s,.05)],.028,w)
    return f
L={'orb':(orb,2.9,320),'cold1':(crystal(True),2.4,120),'cold0':(crystal(False),2.4,120),'warm1':(ember(True),2.4,120),'warm0':(ember(False),2.4,120),**{'gift_'+k:(gift(k),2.4,150) for k in('ring','wind','ice','cloud')}}
for k in (sys.argv[1].split(',') if len(sys.argv)>1 else L): go(k,*L[k])
