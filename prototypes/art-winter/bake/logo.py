"""題字：木から切り出した字。左は春の花、右へ行くほど雪が積もる。 python3 logo.py 字 字体.ttf 出力名 幅"""
from ui import start,out,UI,WOOD
from garden import *
def run(txt,font,name,W,size=1.0,H=1.9):
    start(W,H,100);rnd=random.Random(5);w=mat('lw',['#6e3323','#944a33','#b0644a'],rough=.5,scale=2,stretch=(1,6,6),bump=.3,wear=.5)
    cu=bpy.data.curves.new('t','FONT');cu.body=txt.replace('|','\n');cu.space_line=.92;cu.font=bpy.data.fonts.load(font);cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=.09;cu.bevel_depth=.018;cu.bevel_resolution=3;cu.space_character=1.12
    o=bpy.data.objects.new('t',cu);bpy.context.collection.objects.link(o);o.location=(0,0,.11);cu.materials.append(w)
    bpy.context.view_layer.update();me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));from mathutils.bvhtree import BVHTree
    bv=BVHTree.FromPolygons([v.co+o.location for v in me.vertices],[tuple(p.vertices) for p in me.polygons]);xs=[v.co.x for v in me.vertices];ys=[v.co.y for v in me.vertices];x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys)
    top=lambda x,y:(lambda h:h[0].z if h[0] is not None else None)(bv.ray_cast(Vector((x,y,5)),Vector((0,0,-1))))
    snow=snowmat();V=[];F=[];P={c:([],[]) for c in 'pwy'};C=[];CF=[];LV=[];LF=[]
    proto=ball((0,-60,0),1,snow,sub=2).data
    n=0
    for i in range(60000): # 右側：字の上側の縁に雪
        x=x0+(x1-x0)*(1-rnd.random()**1.5);y=rnd.uniform(y0,y1);z=top(x,y)
        if z is None or z<.15: continue
        up=next((k for k in range(1,7) if (top(x,y+k*.012) or 0)<.15 and all((top(x,y+k*.012+e) or 0)<.15 for e in(.04,.08,.13))),None); u=(x-x0)/(x1-x0)
        if up is None or rnd.random()>smooth(.40,.75,u): continue
        r=rnd.uniform(.026,.046);b=bpy.data.objects.new('s',proto);bpy.context.collection.objects.link(b);b.location=(x,y+.01,z+.005);b.scale=(r*1.2,r,r*.8);n+=1
        if n>900: break
    n=0
    for i in range(20000): # 左側：花と葉
        x=x0+(x1-x0)*rnd.random()**1.6;y=rnd.uniform(y0,y1);z=top(x,y);u=(x-x0)/(x1-x0)
        if z is None or z<.15 or rnd.random()>1-smooth(.25,.62,u): continue
        edge=any((top(x+a,y+b) or 0)<.15 for a,b in((.05,0),(-.05,0),(0,.05),(0,-.05)))
        if not edge: continue
        n+=1
        if n%3==0: flower(*P[rnd.choice('ppwwy')],C,CF,(x,y,z+.03),rnd.uniform(.045,.07),rnd,.4)
        else: leaf(LV,LF,Vector((x,y,z+.02)),Vector((rnd.uniform(-.5,.5),rnd.uniform(-.5,.5),1)).normalized(),rnd.uniform(.04,.065),rnd)
        if n>int(26*(x1-x0)): break
    pm={'p':leafmat('p',('#e7809f','#ffc3d3'),.2),'w':leafmat('w',('#fff3e6','#ffffff'),.2),'y':leafmat('y',('#f0b637','#ffe07a'),.2)}
    for c in 'pwy': mesh('f'+c,*P[c],pm[c])
    mesh('c',C,CF,pm['y']);mesh('l',LV,LF,leafmat('g',('#5f8f3c','#a5c56e'),.2));out(name,W,H,150,48)
if __name__=='__main__': run(sys.argv[1],sys.argv[2],sys.argv[3],float(sys.argv[4]),float(sys.argv[5]) if len(sys.argv)>5 else 1,float(sys.argv[6]) if len(sys.argv)>6 else 1.9)
