"""UI の部品：木の丸ボタン、紙のメモ、木札、押し花。机の上の実物として焼く"""
from garden import *
import shutil
UI=os.path.join(OUT,'..','..','..','game','art','ui');os.makedirs(UI,exist_ok=True)
def start(w,h,ppu,shadow=True):
    s=reset();s.view_settings.look='AgX - Punchy';random.seed(3);world('#dfeaf4',1.25);d=Vector((-6,3.2,9)).normalized();light('SUN',tuple(d*20),7.5,'#fff0d8',.06,(0,0,0));light('AREA',(0,-9,9),160,'#ffffff',8,(0,0,0))
    if shadow: p=mesh('t',[(-9,9,0),(9,9,0),(9,-9,0),(-9,-9,0)],[(0,3,2,1)],mat('sc',['#ffffff','#ffffff']));p.is_shadow_catcher=True
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=max(w,h);o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=(0,0,20);s.camera=o
def out(name,w,h,ppu,spp=48):
    im=shoot('ui_'+name,w,h,ppu,spp);shutil.move(os.path.join(OUT,'ui_'+name+'.webp'),os.path.join(UI,name+'.webp'));return im
WOOD=lambda:mat('w',['#a8764a','#c89562','#dcb07c'],rough=.5,scale=2.2,stretch=(1,8,8),bump=.3,wear=.35)
def disc(name,icon):
    start(2.4,2.4,100);w=WOOD();N=72
    prof=[(0,0),(.96,0),(1.0,.04),(1.0,.20),(.95,.27),(.86,.28),(.82,.22),(.78,.20),(0,.20)]
    V=[(math.cos(i/N*6.2832)*r,math.sin(i/N*6.2832)*r,z) for r,z in prof for i in range(N)];F=[(j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i) for j in range(len(prof)-1) for i in range(N)]
    mesh('d',V,F,w,smooth=True);cream=mat('cr',['#f4e9d2','#fdf6e6'],rough=.55,scale=3,bump=.15,bscale=30);cyl((0,0,.205),.775,.03,cream,seg=72,bevel=.012)
    k=mat('ink',['#5a3a26','#7a5236'],rough=.5,scale=5,bump=.2);z=.235;t=.062
    if icon=='shelf':
        for x in(-1,1):
            for y in(-1,1): box((x*.215,y*.20,z),(.33,.30,.05),k if (x,y)!=(1,-1) else mat('pk',['#d9708c','#ee9db2'],rough=.5),bevel=.03)
    if icon=='again':
        a0=.55;tube([(math.cos(a)*.40,math.sin(a)*.40,z) for a in [a0+i/40*5.05 for i in range(41)]],t*.85,k)
        a=a0;x,y=math.cos(a)*.40,math.sin(a)*.40;V=[(x+.21,y+.06,z+.03),(x-.17,y+.12,z+.03),(x+.03,y-.24,z+.03)];mesh('ar',V,[(0,1,2)],k,solid=.06,bevel=.012)
    if icon=='sound':
        for q in((-.20,-.27),(.24,-.19)): ball((q[0],q[1],z),.135,k,scale=(1.15,.9,.45))
        for q in((-.075,-.27,.30),(.365,-.19,.38)): tube([(q[0],q[1],z),(q[0],q[2],z)],.036,k)
        tube([(-.075,.27,z),(.365,.36,z)],.062,k)
    if icon=='mute':
        for q in((-.20,-.27),(.24,-.19)): ball((q[0],q[1],z),.135,k,scale=(1.15,.9,.45))
        for q in((-.075,-.27,.30),(.365,-.19,.38)): tube([(q[0],q[1],z),(q[0],q[2],z)],.036,k)
        tube([(-.075,.27,z),(.365,.36,z)],.062,k);tube([(-.46,.44,z+.05),(.46,-.44,z+.05)],.055,mat('r',['#cf4a36','#de6a50'],rough=.5))
    out('btn_'+name,2.4,2.4,64)
def paper(name,w,h,tape):
    start(w+.5,h+.5,100);rnd=random.Random(4);n=26;nx=int(w*n);ny=int(h*n);V=[];F=[]
    for j in range(ny+1):
        for i in range(nx+1):
            x=(i/nx-.5)*w;y=(j/ny-.5)*h;e=min(w/2-abs(x),h/2-abs(y))
            jx=.018*noise.noise(Vector((y*5,1 if x>0 else 3,0)))+.010*noise.noise(Vector((y*19,1,0)));jy=.018*noise.noise(Vector((x*5,7 if y>0 else 9,0)))+.010*noise.noise(Vector((x*19,1,0)))
            c=max(0,1-math.hypot(w/2-abs(x),h/2-abs(y))/.7)
            z=.02+.16*c**2*(1 if x>0 and y<0 else .35)+.012*noise.noise(Vector((x*1.3,y*1.3,2)))*min(1,e*3);V.append((x*(1+jx/w),y*(1+jy/h),z))
    F=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]
    mesh('p',V,F,mat('pp',['#efe2c6','#f8efd9','#fdf7e8'],rough=.95,scale=1.5,bump=.35,bscale=55),smooth=True,solid=.008)
    out(name,w+.5,h+.5,100)
def plank(name,cols):
    start(5.0,1.5,100);w=mat('w',cols,rough=.5,scale=2,stretch=(1,8,8),bump=.35,wear=.4);box((0,0,.13),(4.5,1.0,.24),w,bevel=.07,wob=.012)
    for x in(-2.02,2.02): cyl((x,0,.255),.055,.03,mat('b',['#a5813f','#d9b264'],rough=.35,metal=.9),seg=20)
    out(name,5.0,1.5,64)
def tape():
    start(2.2,.8,100,False);V=[];F=[];n=40
    for i in range(n+1):
        for s in(-1,1): V.append(((i/n-.5)*1.9+(.025*s*(-1)**i if i in(0,n) else 0),s*.24,.01+.006*math.sin(i*.8)))
    F=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)];m=mat('tp',['#8fb8a8','#a9ccbd'],rough=.7,scale=4,bump=.4,bscale=60);b=m.node_tree.nodes['Principled BSDF'];b.inputs['Alpha'].default_value=.82
    mesh('t',V,F,m);wh=mat('tw',['#f7f2e2','#fffaf0'],rough=.7);
    for k in range(9): box(((k-4)*.21,0,.022),(.055,.46,.002),wh,bevel=0,rot=(0,0,-.35))
    out('tape',2.2,.8,64)
def sprig():
    start(4.2,2.0,100);rnd=random.Random(6);M={'g':leafmat('g',('#6f9a4c','#a5c56e'),.2),'p':leafmat('p',('#e27f9f','#f9c0d0'),.2),'w':leafmat('w',('#fff3e6','#ffffff'),.2),'y':leafmat('y',('#f0b637','#ffe07a'),.2),'v':mat('v',['#6b8a45','#86a55a'])}
    V=[];F=[];P={c:([],[]) for c in 'pw'};C=[];CF=[]
    for s in(-1,1):
        pts=[Vector((s*(.12+t*1.75),-.25+.42*math.sin(t*2.6)-.1*t,.03+.02*math.sin(t*9))) for t in [i/20 for i in range(21)]];tube(pts,.018,M['v'])
        for i in range(2,20):
            for q in(-1,1):
                p=pts[i];d=Vector((s*.75,q*.8,.1)).normalized();L=.30*(1.15-i/24);k=len(V);sd=Vector((-d.y,d.x,0));N=6
                for j in range(N+1): u=j/N;w=L*.24*math.sin(u*math.pi)**.8;c=p+d*L*u;V+=[tuple(c-sd*w+Vector((0,0,.03))),tuple(c),tuple(c+sd*w+Vector((0,0,.03)))]
                for j in range(N): z=k+j*3;F+=[(z,z+3,z+4,z+1),(z+1,z+4,z+5,z+2)]
    for (x,y,r,c) in((0,-.12,.30,'p'),(-.42,-.02,.21,'w'),(.42,-.02,.21,'w'),(-1.05,.20,.15,'p'),(1.05,.20,.15,'p')): flower(*P[c],C,CF,(x,y,.08),r,rnd,.12)
    mesh('l',V,F,M['g']);[mesh('f'+c,*P[c],M[c]) for c in 'pw'];mesh('c',C,CF,M['y']);out('sprig',4.2,2.0,80)
def warm(name):
    """焼いた紙を、生成りの色にそろえる"""
    import numpy as np;from PIL import Image
    p=os.path.join(UI,name+'.webp');a=np.asarray(Image.open(p).convert('RGBA')).astype(float);rgb=a[...,:3];mean=rgb[a[...,3]>250].mean(0);k=np.clip((rgb.mean(2,keepdims=True)-90)/80,0,1)
    rgb=rgb*(1-k)+np.clip(rgb-mean+np.array([250,241,221]),0,255)*k;Image.fromarray(np.dstack([rgb,a[...,3]]).clip(0,255).astype('uint8')).save(p,quality=90,method=6)
def tilt(w,h,cz):
    c=bpy.context.scene.camera;bpy.data.objects.remove(c);cam((0,0,cz),w,h,pitch=PITCH)
def vase():
    """雪の花を挿す花びん。口は暗く、花は style.css が1本ずつ立てる"""
    start(2.2,2.2,100);tilt(2.2,2.2,.42);m=mat('cel',['#7fb0b4','#a9cfcd','#cfe6e0'],rough=.18,scale=2.2,bump=.06);seg=64
    prof=[(0,.0),(.40,.0),(.46,.05),(.60,.30),(.62,.48),(.52,.70),(.36,.84),(.32,.92),(.40,1.02),(.42,1.05),(.38,1.05),(.28,.94),(.30,.82),(.30,.5),(0,.5)]
    V=[(math.cos(i/seg*6.2832)*r,math.sin(i/seg*6.2832)*r,z) for r,z in prof for i in range(seg)];F=[(j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i) for j in range(len(prof)-1) for i in range(seg)];mesh('v',V,F,m,smooth=True)
    wh=mat('gl',['#eef6f2','#ffffff'],rough=.25)
    for k in range(9): # 雪の結晶の浮き彫り
        a=k/9*6.2832
        for q in range(3): 
            t=q*1.047;ca=Vector((math.cos(a),math.sin(a),0));sa=Vector((-math.sin(a),math.cos(a),0));c=ca*.625+Vector((0,0,.42));tube([tuple(c+(sa*math.cos(t)+Vector((0,0,1))*math.sin(t))*w) for w in(-.10,.10)],.011,wh)
    ball((0,0,.62),.26,mat('dk',['#20343a','#2c464c'],rough=1),scale=(1,1,.3));out('vase',2.2,2.2,64)
def vflower():
    start(1.0,1.7,100,False);tilt(1.0,1.7,.75);rnd=random.Random(3);g=type('G',(),{})();ice=bpy.data.materials.new('ice');ice.use_nodes=True;b=ice.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=srgb('#3f8cf0');b.inputs['Roughness'].default_value=.2;b.inputs['Emission Color'].default_value=srgb('#3f8cff');b.inputs['Emission Strength'].default_value=.45
    pale=mat('pale',['#e9f6ff','#ffffff'],rough=.2,emit='#cfe8ff',estr=.5);core=mat('core',['#ffd772','#fff0b8'],emit='#ffcc55',estr=1.6);st=mat('st',['#4f8f63','#7fc08a'],rough=.6);tube([(0,0,-.35),(.03,0,.3),(-.01,0,.9),(0,-.04,1.35)],.030,st);lf=leafmat('l',('#4f8f63','#8fd09a'),.2)
    for s,z in((-1,.35),(1,.7)):
        V=[];F=[]
        for i in range(9): t=i/8;w=.07*math.sin(t*math.pi)**.8;c=Vector((s*.34*t,-.05*t,z+.26*t-.12*t*t));V+=[tuple(c+Vector((0,w,.02))),tuple(c),tuple(c+Vector((0,-w,.02)))]
        for i in range(8): k=i*3;F+=[(k,k+3,k+4,k+1),(k+1,k+4,k+5,k+2)]
        mesh('lf',V,F,lf,solid=.006)
    T=Matrix.Rotation(.5,3,'X')
    for n,L,w,up,m in((0,.42,.105,.45,ice),(.52,.30,.065,.85,pale)):
        for k in range(6):
            a=k*1.0472+n;d=Vector((math.cos(a),math.sin(a),0));s=Vector((-d.y,d.x,0));V=[];F=[]
            for i in range(9): t=i/8;ww=w*math.sin(min(1,t*1.02)*math.pi)**.7;c=d*L*t+Vector((0,0,up*L*t-.3*L*t*t));V+=[tuple(T@(c-s*ww+Vector((0,0,.025)))+Vector((0,-.05,1.36))),tuple(T@c+Vector((0,-.05,1.36))),tuple(T@(c+s*ww+Vector((0,0,.025)))+Vector((0,-.05,1.36)))]
            for i in range(8): q=i*3;F+=[(q,q+3,q+4,q+1),(q+1,q+4,q+5,q+2)]
            mesh('p',V,F,m,solid=.01)
    ball(tuple(T@Vector((0,0,.07))+Vector((0,-.05,1.36))),.065,core);out('vflower',1.0,1.7,64)
if __name__=='__main__':
  for a in sys.argv[1:] or ['btn','paper','plank','tape','sprig']:
      if a=='btn': [disc(k,k) for k in('shelf','again','sound','mute','blank')]
      if a=='paper': paper('paper',4,4,0);warm('paper')
      if a in('paper','wide'): paper('paper_wide',6.4,1.5,0);warm('paper_wide')
      if a=='plank': plank('plank',['#a8764a','#c89562','#dcb07c']);plank('plank_red',['#b04a33','#cf6a4b','#de8562'])
      if a=='tape': tape()
      if a=='sprig': sprig()
      if a=='vase': vase();vflower()
