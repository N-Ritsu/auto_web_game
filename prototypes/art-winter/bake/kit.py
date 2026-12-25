"""模型を組んで、横から見た絵に焼くための道具（Blender / Cycles）"""
import bpy, math, random, os, sys
from mathutils import Vector, noise, Matrix
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img')
TMP='/tmp/bake'; os.makedirs(TMP,exist_ok=True); os.makedirs(OUT,exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.render.engine='CYCLES'; s.cycles.use_denoising=True
    s.render.film_transparent=True
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    s.render.image_settings.color_mode='RGBA'
    return s

def srgb(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]

def mat(name,cols,rough=.7,scale=6,bump=.3,bscale=30,stretch=(1,1,1),emit=None,estr=0,wear=0,metal=0,sss=0,trans=0):
    """色むら・凹凸・角のすれを持つ材質。cols は2〜4色"""
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=n.get('Principled BSDF')
    tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch
    l.new(tc.outputs['Object'],mp.inputs[0])
    nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=scale; nz.inputs['Detail'].default_value=8; nz.inputs['Roughness'].default_value=.65
    l.new(mp.outputs[0],nz.inputs['Vector'])
    cr=n.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements
    k=len(cols)
    e[0].position=.3; e[0].color=srgb(cols[0]); e[1].position=.7; e[1].color=srgb(cols[-1])
    for i,c in enumerate(cols[1:-1],1):
        q=e.new(.3+.4*i/(k-1)); q.color=srgb(c)
    l.new(nz.outputs['Fac'] if 'Fac' in nz.outputs else nz.outputs[0],cr.inputs[0])
    col=cr.outputs[0]
    if wear:
        g=n.new('ShaderNodeNewGeometry'); r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.52; r.color_ramp.elements[1].position=.6
        l.new(g.outputs['Pointiness'],r.inputs[0])
        mx=n.new('ShaderNodeMixRGB'); mx.blend_type='SCREEN'; mu=n.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=wear
        l.new(r.outputs[0],mu.inputs[0]); l.new(mu.outputs[0],mx.inputs[0]); l.new(col,mx.inputs[1]); mx.inputs[2].default_value=(.5,.45,.38,1); col=mx.outputs[0]
    l.new(col,b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Scale'].default_value=.05
    if trans: b.inputs['Transmission Weight'].default_value=trans
    n2=n.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=bscale; n2.inputs['Detail'].default_value=6
    l.new(mp.outputs[0],n2.inputs['Vector'])
    bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.03
    l.new(n2.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    if emit: b.inputs['Emission Color'].default_value=srgb(emit); b.inputs['Emission Strength'].default_value=estr
    return m

def mesh(name,verts,faces,m=None,smooth=False,bevel=0,solid=0,sub=0):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    if solid: q=o.modifiers.new('s','SOLIDIFY'); q.thickness=solid; q.offset=0
    if bevel: q=o.modifiers.new('b','BEVEL'); q.width=bevel; q.segments=3; q.limit_method='ANGLE'
    if sub: q=o.modifiers.new('u','SUBSURF'); q.levels=sub; q.render_levels=sub
    return o

def box(c,s,m,bevel=.02,rot=(0,0,0),wob=0,name='box'):
    x,y,z=[v/2 for v in s]
    v=[(a*x+random.uniform(-wob,wob),b*y+random.uniform(-wob,wob),d*z+random.uniform(-wob,wob)) for d in(-1,1) for b in(-1,1) for a in(-1,1)]
    f=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
    o=mesh(name,v,f,m,bevel=bevel); o.location=c; o.rotation_euler=rot; return o

def cyl(c,r,h,m,r2=None,seg=32,bevel=.01,rot=(0,0,0),smooth=True):
    bpy.ops.mesh.primitive_cone_add(vertices=seg,radius1=r,radius2=r if r2 is None else r2,depth=h,location=c,rotation=rot)
    o=bpy.context.object; o.data.materials.append(m)
    if bevel: q=o.modifiers.new('b','BEVEL'); q.width=bevel; q.segments=2; q.limit_method='ANGLE'
    if smooth:
        for p in o.data.polygons: p.use_smooth=len(p.vertices)==4 or (r2 is not None and len(p.vertices)<5)
    return o

def ball(c,r,m,scale=(1,1,1),sub=4):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=r,location=c); o=bpy.context.object
    o.scale=scale; o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth=True
    return o

def tube(pts,r,m,cyclic=False):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=3
    s=cu.splines.new('POLY'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_cyclic_u=cyclic
    o=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(o); cu.materials.append(m); return o

def rock(c,s,m,seed=0,sub=5,amp=.35,strata=.0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=c); o=bpy.context.object
    off=Vector((seed*7.3,seed*3.1,seed*1.7))
    for v in o.data.vertices:
        p=v.co.copy(); d=0
        q=p*1.1+off
        d+=noise.noise(q)*amp*1.2
        cell=noise.voronoi(p*1.9+off)[0]; d+=(cell[1]-cell[0])*amp*.7-amp*.2
        d+=noise.fractal(p*5+off,1,2,4)*amp*.13
        w=p*(1+d)
        if strata:
            w+=p*strata*(abs(math.sin((p.z*7+noise.noise(p*2+off)*1.5)))-.5)
        v.co=(w.x*s[0],w.y*s[1],w.z*s[2])
    o.data.materials.append(m)
    q=o.modifiers.new('b','BEVEL'); q.width=.01
    return o

def light(kind,loc,energy,col,size=1,target=(0,0,0)):
    d=bpy.data.lights.new('l',kind); d.energy=energy; d.color=srgb(col)[:3]
    if kind=='AREA': d.size=size
    elif kind=='SUN': d.angle=size
    else: d.shadow_soft_size=size
    o=bpy.data.objects.new('l',d); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o

def world(col,s=1):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True
    b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    b.inputs[0].default_value=srgb(col); b.inputs[1].default_value=s

def cam(center,width,height,pitch=12,dist=40):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=max(width,height); c.clip_end=200
    o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o)
    a=math.radians(pitch); o.location=Vector(center)+Vector((0,-math.cos(a)*dist,math.sin(a)*dist))
    o.rotation_euler=(math.radians(90-pitch),0,0); bpy.context.scene.camera=o

def shoot(name,w,h,ppu,samples=96,post=None):
    """ppu = 1単位あたりの画素数"""
    s=bpy.context.scene; s.render.resolution_x=int(w*ppu); s.render.resolution_y=int(h*ppu); s.cycles.samples=samples
    p=f'{TMP}/{name}.png'; s.render.filepath=p; bpy.ops.render.render(write_still=True)
    from PIL import Image
    im=Image.open(p)
    if '_data' in name:
        bg=Image.new('RGBA',im.size,(0,0,0,255)); bg.alpha_composite(im); im=bg.convert('RGB'); im.save(os.path.join(OUT,name+'.webp'),lossless=True); return im
    if post: im=post(im)
    im.save(os.path.join(OUT,name+'.webp'),quality=86,method=6); im.save(p); return im
