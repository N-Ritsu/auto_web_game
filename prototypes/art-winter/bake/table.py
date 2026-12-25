"""箱庭を置く机。朝の窓の光と、庭いじりの道具。画面いっぱいに敷く"""
from garden import *
from sprites import mat
W,Hh=22.0,13.75
TW,TH=13.4,29.0 # 縦長の画面用。庭の大きさと同じ縮尺
def run(ppu,spp,mood,tall=False):
    s=reset();s.view_settings.look='AgX - Punchy';random.seed(5);rnd=random.Random(5)
    g=Garden({'w':12,'h':10,'seed':1,'river':[],'trees':[],'rocks':[]},False,.5);M=g.M
    pl=[mat('pl%d'%i,c,rough=.62,scale=1.3,stretch=(1,7,7),bump=.5,bscale=18,wear=.25) for i,c in enumerate([['#7f9a92','#93ada3','#a6bdb1'],['#76928c','#8aa59d','#9fb8ad'],['#88a29a','#9bb4aa','#aec3b7']])]
    y=-14 if not tall else -20.2
    k=0
    while y<(14 if not tall else 21):
        h=1.55;x=-14+rnd.uniform(-3,0)
        while x<14:
            L=rnd.uniform(6,10);b=box((x+L/2,y+h/2,-.1+rnd.uniform(-.008,.008)),(L-.03,h-.035,.2),pl[k%3],bevel=.03);k+=1
            for q in(.18,L-.18):
                for r in(.3,h-.3): cyl((x+q,y+r,.001),.035,.012,M['stone'][2],bevel=.004,seg=12)
            x+=L
        y+=h
    terr=mat('terr',['#b5623f','#cf7f58','#dd9870'],rough=.85,scale=3,bump=.4,bscale=20,wear=.3)
    def lathe(c,prof,m,seg=48):
        V=[];F=[]
        for r,z in prof:
            for i in range(seg): a=i/seg*6.2832;V.append((c[0]+math.cos(a)*r,c[1]+math.sin(a)*r,c[2]+z))
        for j in range(len(prof)-1):
            for i in range(seg): F.append((j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i))
        return mesh('la',V,F,m,smooth=True)
    def pot(x,y,r,kind,sd):
        q=random.Random(sd);h=r*1.7
        lathe((x,y,0),[(0,.02),(r*.68,.02),(r*.70,.05),(r*.92,h*.72),(r*1.06,h*.74),(r*1.10,h*.78),(r*1.10,h*.98),(r*1.04,h),(r*.92,h*.98),(r*.88,h*.80),(0,h*.80)],terr)
        ball((x,y,h*.74),r*.90,M['soil'],scale=(1,1,.16))
        V=[];F=[];S=[];SF=[];P=[];PF=[];C=[];CF=[]
        n={'sprout':9,'tulip':7,'bush':0}[kind]
        for i in range(n):
            a=q.random()*6.28;rr=r*.6*q.random()**.5;b=Vector((x+math.cos(a)*rr,y+math.sin(a)*rr,h*.8));hh=q.uniform(.35,.7)*r*2;t=b+Vector((q.uniform(-.1,.1),q.uniform(-.1,.1),hh));tube([b,(b+t)/2+Vector((.02,0,0)),t],.018,M['vine'])
            for s1 in(-1,1):
                for lv in range(2):
                    c=b.lerp(t,.45+.45*lv) if kind=='sprout' else b.lerp(t,.25+.2*lv);d=Vector((math.cos(a+s1*1.57),math.sin(a+s1*1.57),.45)).normalized();Lf=r*(.42 if kind=='sprout' else .75);N=6;k0=len(V);sd2=d.cross(Vector((0,0,1))).normalized()
                    for j in range(N+1):
                        u=j/N;w=Lf*.24*math.sin(u*math.pi)**.8;p=c+d*Lf*u+Vector((0,0,-.25*Lf*u*u));V+=[tuple(p-sd2*w+Vector((0,0,w*.4))),tuple(p),tuple(p+sd2*w+Vector((0,0,w*.4)))]
                    for j in range(N): z=k0+j*3;F+=[(z,z+3,z+4,z+1),(z+1,z+4,z+5,z+2)]
            if kind=='tulip':
                col=M['pet'][q.choice('pry')]
                for j in range(6):
                    aa=j*1.047;ball((t.x+math.cos(aa)*.055,t.y+math.sin(aa)*.055,t.z+.10),.075,col,scale=(.8,.8,1.7),sub=3)
        if kind=='bush':
            for i in range(2600):
                n1=Vector((q.gauss(0,1),q.gauss(0,1),abs(q.gauss(0,1)))).normalized();leaf(V,F,Vector((x,y,h*.85))+n1*r*q.uniform(.75,1.15),(n1+Vector((q.uniform(-.6,.6),q.uniform(-.6,.6),.2))).normalized(),.075,q)
            for i in range(60):
                n1=Vector((q.gauss(0,1),q.gauss(0,1)-.4,abs(q.gauss(0,1))+.2)).normalized();flower(P,PF,C,CF,tuple(Vector((x,y,h*.85))+n1*r*1.17),.10,q,.8)
            mesh('pf',P,PF,M['pet']['w']);mesh('pc',C,CF,M['pet']['y'])
        mesh('pv',V,F,M['leaf'])
    def twine(x,y,r):
        m=mat('tw',['#a88a5c','#d2b684'],rough=.95,scale=10,bump=1,bscale=90);q=random.Random(3)
        for i in range(34):
            n=Vector((q.gauss(0,1),q.gauss(0,1),q.gauss(0,1))).normalized();u,v=frame(n);tube([(x+(u.x*math.cos(a)+v.x*math.sin(a))*r,y+(u.y*math.cos(a)+v.y*math.sin(a))*r,r+(u.z*math.cos(a)+v.z*math.sin(a))*r) for a in [k*.2094 for k in range(30)]],.024,m,True)
        ball((x,y,r),r*.97,m);pts=[(x+r*.9,y-.1,.2)]
        for k in range(40): t=k/39;pts.append((x+r+t*1.7,y-.35+.35*math.sin(t*9)-.5*t,.024))
        tube(pts,.022,m)
    def trowel(x,y,rot):
        e=bpy.data.objects.new('tr',None);bpy.context.collection.objects.link(e);b0=set(bpy.data.objects);st=mat('steel',['#8d979c','#c3ccd0'],rough=.28,metal=.95,scale=6,bump=.2,wear=.3)
        V=[];F=[];N=16;K=8
        for i in range(N+1):
            t=i/N;w=.26*(min(1,t*6)**.5)*(1-t**3.2)**.6
            for j in range(K+1): s=j/K*2-1;V.append((t*1.15,s*w,.10+.13*s*s*(1-t*.6)-.05*t))
        for i in range(N):
            for j in range(K): k=i*(K+1)+j;F.append((k,k+K+1,k+K+2,k+1))
        mesh('b',V,F,st,smooth=True,solid=.02);tube([(.05,0,.12),(-.18,0,.26),(-.40,0,.17)],.04,st);cyl((-.86,0,.16),.085,.92,mat('hd',['#b9452f','#d9694c'],rough=.45,scale=4,bump=.2,wear=.5),r2=.105,rot=(0,-math.pi/2,0),bevel=.03)
        for o in set(bpy.data.objects)-b0-{e}: o.parent=e
        e.location=(x,y,.02);e.rotation_euler=(0,0,rot)
    def packet(x,y,rot,col,fl):
        e=bpy.data.objects.new('pk',None);bpy.context.collection.objects.link(e);b0=set(bpy.data.objects);pm=mat('pk'+col,[col,col],rough=.85,scale=4,bump=.25,bscale=40);cr=mat('cr',['#f3e8d0','#fbf4e4'],rough=.9,bump=.3,bscale=50)
        box((0,0,.03),(.95,1.35,.05),cr,bevel=.015);box((0,-.12,.058),(.80,.92,.008),pm,bevel=.003);box((0,.50,.058),(.70,.12,.006),pm,bevel=.002)
        V=[];F=[];C=[];CF=[];q=random.Random(9)
        for p in((0,.02,.075),(-.2,-.28,.075),(.2,-.30,.075)):
            for i in range(6):
                a=i*1.047;k=len(V);d=Vector((math.cos(a),math.sin(a),0));s1=Vector((-math.sin(a),math.cos(a),0));r=.17 if p[0]==0 else .12;V+=[tuple(Vector(p)+d*r*.12),tuple(Vector(p)+d*r*.65+s1*r*.36),tuple(Vector(p)+d*r),tuple(Vector(p)+d*r*.65-s1*r*.36)];F.append((k,k+3,k+2,k+1))
            cyl((p[0],p[1],p[2]+.004),.035,.008,M['pet']['y'],bevel=0,seg=16)
        mesh('pp',V,F,M['pet'][fl])
        for o in set(bpy.data.objects)-b0-{e}: o.parent=e
        e.location=(x,y,0);e.rotation_euler=(0,0,rot)
    # 左下：鉢とスコップ、右下：種の袋と麻ひも
    if not tall:
        pot(-9.3,-3.0,.80,'bush',1);pot(-7.75,-4.1,.52,'sprout',2);trowel(-9.0,-6.1,.35)
        pot(9.2,-4.6,.70,'tulip',4);packet(8.0,-6.6,.22,'#e6b84c','w');packet(9.35,-7.0,-.18,'#7fa7c9','p');twine(8.0,-3.2,.42)
        pot(-9.6,6.6,.62,'sprout',7);pot(9.7,6.4,.9,'bush',8);pot(-.5,8.2,.6,'tulip',9);packet(-3,-8.2,.4,'#d98a9a','w')
    else: # 画面の縦の位置（上から0〜29）を、机の y に直して置く。庭は 9〜20.5、案内の紙は 21.5〜26
        Y=lambda v:(14.5-v)/.8
        pot(-5.0,Y(6.2),.92*1.25,'bush',1);pot(-2.7,Y(7.2),.78,'sprout',2);pot(4.9,Y(6.6),.95*1.2,'tulip',4);pot(2.9,Y(4.5),.80,'sprout',7);twine(1.6,Y(7.0),.42);packet(-.6,Y(5.6),.30,'#e6b84c','w');packet(-1.5,Y(6.9),-.16,'#7fa7c9','p')
        trowel(3.4,Y(28.0),.30);pot(5.2,Y(26.8),1.05,'bush',8);packet(-.2,Y(28.6),.22,'#d98a9a','w')
    V=[];F=[]
    for i in range(150 if not tall else 170): leaf(V,F,Vector((rnd.uniform(-11,11) if not tall else rnd.uniform(-7,7),rnd.uniform(-9,8.5) if not tall else rnd.uniform(-18,18),.02)),Vector((rnd.uniform(-.35,.35),rnd.uniform(-.35,.35),1)).normalized(),.075,rnd,True)
    mesh('pet',V,F,M['cherry'])
    # 窓の光：窓枠と、外の木の影を落とす板
    if mood=='morning': world('#c4d6e8',.75);d=Vector((-6,2.5,7)).normalized();light('SUN',tuple(d*20),7.0,'#ffdfae',.022,(0,0,0));light('AREA',(0,-14 if not tall else -20,12),650,'#ffeedd',12,(0,0,0))
    if mood=='evening': world('#b59ab8',.62);d=Vector((-9,2.6,5.6)).normalized();light('SUN',tuple(d*20),8.5,'#ff9a50',.022,(0,0,0));light('AREA',(0,-14 if not tall else -20,12),430,'#ffc4a4',12,(0,0,0))
    if mood=='night': world('#2c4688',.75);d=Vector((-5,4,8)).normalized();light('SUN',tuple(d*20),2.6,'#9dbcff',.022,(0,0,0));light('AREA',(0,-14 if not tall else -20,12),160,'#5f86d8',12,(0,0,0));light('POINT',(12.5,-7.5,4.5),1500,'#ffae5a',.6);light('POINT',(-12.5,-8.5,4),700,'#ffa04c',.6)
    blk=mat('blk',['#222222','#222222']);u=d.cross(Vector((0,1,0))).normalized();v=d.cross(u)
    R=Matrix((u,v,d)).transposed();c0=d*16
    def pane(cx,cy,w,h): o=box((0,0,0),(w,h,.05),blk,bevel=0);o.matrix_world=Matrix.Translation(c0+R@Vector((cx,cy,0)))@R.to_4x4();o.visible_camera=False;o.visible_diffuse=False;o.visible_glossy=False
    for x in(-12.5,-4.1,4.3,12.7): pane(x,0,1.0 if abs(x)<9 else 5,40)
    for y in((-13,-3.6,5.6,13) if not tall else (-23,-13,-3.6,5.6,14.6,24)): pane(0,y,40,.6 if abs(y)<(9 if not tall else 20) else 5)
    V=[];F=[];q=random.Random(2)
    for c in range(16):
        cx,cy=q.choice([(q.uniform(-10,-5),q.uniform(1,9)),(q.uniform(4,10),q.uniform(-9,-2)),(q.uniform(3,10),q.uniform(4,10))]) if not tall else (q.uniform(-7,7),q.choice([q.uniform(5,16),q.uniform(-16,-7)]))
        for i in range(60): leaf(V,F,c0+R@Vector((cx+q.gauss(0,.8),cy+q.gauss(0,.8),q.uniform(-2,0))),(d+Vector((q.uniform(-.5,.5),)*3)).normalized(),.30,q)
    o=mesh('shade',V,F,blk);o.visible_camera=False;o.visible_diffuse=False;o.visible_glossy=False
    cam((0,0,0),*((TW,TH) if tall else (W,Hh)),pitch=PITCH);s=bpy.context.scene;s.render.film_transparent=False;shoot('table',*((TW,TH) if tall else (W,Hh)),ppu,spp)
    # 箱庭を前に出すため、机はすこしぼかして保存する
    from PIL import Image,ImageFilter;Image.open(os.path.join(OUT,'table.webp')).convert('RGB').filter(ImageFilter.GaussianBlur(1.5 if tall else 1.9)).save(os.path.join(OUT,'table.webp'),quality=88,method=6)
    import shutil;shutil.move(os.path.join(OUT,'table.webp'),os.path.join(OUT,'..','..','..','game','art','table_'+mood+('_tall' if tall else '')+'.webp'))
run(float(sys.argv[1]),int(sys.argv[2]),sys.argv[3],len(sys.argv)>4)
