# blender -b --python banner.py -- <1|2|3> <out.png> [scale%]
import bpy, bmesh, math, random, sys
from mathutils import Vector
a=sys.argv[sys.argv.index("--")+1:]; N=int(a[0]); OUT=a[1]; SC=int(a[2]) if len(a)>2 else 100
random.seed(7+N)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; S.render.engine="CYCLES"; C=S.cycles
C.samples=30; C.use_denoising=True; C.max_bounces=10; C.transmission_bounces=10; C.caustics_refractive=False; C.caustics_reflective=False
S.render.resolution_x=2000; S.render.resolution_y=800; S.render.resolution_percentage=SC
S.view_settings.view_transform="Standard"; S.render.threads_mode="FIXED"; S.render.threads=5
def rgb(h): 
    c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
def mat(name,col,rough=.4,metal=0,trans=0,ior=1.5,emit=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"].inputs
    b["Base Color"].default_value=rgb(col); b["Roughness"].default_value=rough; b["Metallic"].default_value=metal
    b["Transmission Weight"].default_value=trans; b["IOR"].default_value=ior
    if emit: b["Emission Color"].default_value=rgb(col); b["Emission Strength"].default_value=emit
    return m
def ob(name,me,m,loc=(0,0,0),rot=(0,0,0),s=1):
    o=bpy.data.objects.new(name,me); S.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=(s,s,s)
    if m: o.data.materials.append(m) if not o.data.materials else None
    return o
def gem_mesh():
    bm=bmesh.new()
    def ring(r,z,n,off=0): [bm.verts.new((r*math.cos(2*math.pi*(i+off)/n),r*math.sin(2*math.pi*(i+off)/n),z)) for i in range(n)]
    ring(.56,.36,8); ring(.83,.2,8,.5); ring(1,0,16); ring(.62,-.42,8,.5); bm.verts.new((0,0,-.92))
    bmesh.ops.convex_hull(bm,input=bm.verts); bmesh.ops.dissolve_limit(bm,angle_limit=.02,verts=bm.verts,edges=bm.edges)
    me=bpy.data.meshes.new("gem"); bm.to_mesh(me); return me
def gem(m,loc,rot,s):
    me=gem_mesh(); o=ob("gem",me,m,loc,rot,s); b=o.modifiers.new("b","BEVEL"); b.width=.012; b.segments=1; return o
def box(m,size,loc,rot=(0,0,0),r=.05):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=size; bpy.ops.object.transform_apply(location=False,rotation=False)
    o.location=loc; o.rotation_euler=rot; o.data.materials.append(m); b=o.modifiers.new("b","BEVEL"); b.width=r; b.segments=5
    return o
def coin(m,loc,rot,r=.4):
    bpy.ops.mesh.primitive_cylinder_add(vertices=72,radius=r,depth=r*.22,location=loc,rotation=rot); o=bpy.context.object
    bm=bmesh.new(); bm.from_mesh(o.data)
    top=[f for f in bm.faces if abs(f.normal.z)>.9]; bmesh.ops.inset_individual(bm,faces=top,thickness=r*.16,depth=-r*.045); bm.to_mesh(o.data)
    o.data.materials.append(m); b=o.modifiers.new("b","BEVEL"); b.width=r*.03; b.segments=2; return o
def area(loc,size,power,col="ffffff",to=(3,0,.8)):
    l=bpy.data.lights.new("a","AREA"); l.energy=power; l.size=size; l.color=rgb(col)[:3]; o=bpy.data.objects.new("a",l); S.collection.objects.link(o)
    o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat("-Z","Y").to_euler()
def backdrop(col):
    m=mat("bg",col,.55); t=m.node_tree; pb=t.nodes["Principled BSDF"]; lp=t.nodes.new("ShaderNodeLightPath"); em=t.nodes.new("ShaderNodeEmission"); mx=t.nodes.new("ShaderNodeMixShader")
    em.inputs[0].default_value=(.45,.78,1,1); em.inputs[1].default_value=.75; mth=t.nodes.new("ShaderNodeMath"); mth.operation="MULTIPLY"; mth.inputs[1].default_value=.8
    t.links.new(lp.outputs["Is Transmission Ray"],mth.inputs[0]); t.links.new(mth.outputs[0],mx.inputs[0]); t.links.new(pb.outputs[0],mx.inputs[1]); t.links.new(em.outputs[0],mx.inputs[2]); t.links.new(mx.outputs[0],t.nodes["Material Output"].inputs[0]); v=[];f=[]; prof=[(-9,0)]+[(3,0)]+[(3+2*math.sin(t*math.pi/16),2-2*math.cos(t*math.pi/16)) for t in range(1,9)]+[(5,12)]
    for y,z in prof: v+=[(-22,y,z),(26,y,z)]
    for i in range(len(prof)-1): f.append((2*i,2*i+1,2*i+3,2*i+2))
    me=bpy.data.meshes.new("bd"); me.from_pydata(v,[],f); me.shade_smooth(); ob("bd",me,m)
W=bpy.data.worlds.new("w"); S.world=W; W.use_nodes=True; nt=W.node_tree
bgn=nt.nodes["Background"]; tc=nt.nodes.new("ShaderNodeTexCoord"); sep=nt.nodes.new("ShaderNodeSeparateXYZ"); wv=nt.nodes.new("ShaderNodeTexWave"); rp=nt.nodes.new("ShaderNodeValToRGB")
wv.inputs["Scale"].default_value=1.3; wv.inputs["Distortion"].default_value=3
nt.links.new(tc.outputs["Generated"],wv.inputs["Vector"]); nt.links.new(wv.outputs["Fac"],rp.inputs[0]); nt.links.new(rp.outputs[0],bgn.inputs[0])
rp.color_ramp.elements[0].color=(.02,.02,.03,1); rp.color_ramp.elements[1].color=(1.3,1.3,1.4,1); bgn.inputs[1].default_value=.55
cam=bpy.data.cameras.new("c"); cam.lens=54; co=bpy.data.objects.new("c",cam); S.collection.objects.link(co); S.camera=co
co.location=(1.0,-13.5,2.6); co.rotation_euler=(Vector((1.0,0,1.38))-co.location).to_track_quat("-Z","Y").to_euler()
gold=mat("gold","e6ac3f",.2,1)
ICE=mat("ice","a8e6ff",.0,0,1,1.9); DEEP=mat("deep","45b4ff",.0,0,1,1.85)
def heap(cx,n,mats,spread,h,smin,smax,avoid=None):
    pts=[]
    for i in range(n*30):
        if len(pts)>=n: break
        s=random.uniform(smin,smax); x=random.gauss(0,spread); y=random.uniform(-1.3,1.2)
        top=max(0,h*(1-abs(x)/(spread*2.2))); z=.35*s+random.uniform(0,top)
        if all((Vector((x,y,z))-p).length>(s+q)*.72 for p,q in pts):
            pts.append((Vector((x,y,z)),s)); gem(random.choice(mats),(cx+x,y,z),(random.uniform(-.9,.9),random.uniform(-.9,.9),random.uniform(0,6)),s)
if N==1:
    backdrop("dca544"); 
    gem(ICE,(3.05,-.5,1.72),(math.radians(62),math.radians(-14),.25),1.38)
    heap(3.1,30,[ICE,DEEP,DEEP],1.75,.9,.24,.5)
    for p in [(5.6,-.3,2.7,.3),(1.0,.2,2.75,.24),(4.9,.4,3.3,.2)]: gem(DEEP,p[:3],(1.1,.3,p[0]),p[3])
    area((-3,-6,7),4,900,"fff1d6"); area((8,-3,5),2.5,650); area((3,2.6,6),3,500,"cfeaff")
if N==2:
    backdrop("8f2f3c"); cream=mat("cr","f6e7cc",.45); red=mat("rd","d8503f",.4); CG=mat("cg","2f9dff",.06,.35); plate=mat("pl","f0bb55",.5); dk=mat("dk","3a1118",.5)
    for i,(x,z,r,y) in enumerate([(1.9,1.35,.30,.5),(4.35,1.4,-.26,.35),(3.1,1.62,.03,-.35)]):
        c=box([red,red,cream][i],(1.95,.12,2.6),(x,y,z),(math.radians(-7),r,0),.1)
        b=box(plate,(1.62,.05,1.45),(0,0,0),r=.05); b.parent=c; b.location=(0,-.065,.38)
        g=gem(CG,(0,-.32,.42),(math.radians(72),.0,.2),.5); g.parent=c
        for k in range(7):
            d=box(gold if k<5 else dk,(.17,.05,.17),(0,0,0),r=.03); d.parent=c; d.location=(-.69+k*.23,-.07,-.78)
    for p in [(.55,-.9,.12,.36),(5.5,-.8,.12,.38),(5.0,-1.5,.1,.28),(1.25,-1.4,.1,.26)]: coin(gold,p[:3],(random.uniform(-.2,.2),random.uniform(-.2,.2),0),p[3])
    for p in [(5.9,0,2.6,.26),(.5,0,2.55,.24)]: gem(ICE,p[:3],(1,.3,1),p[3])
    area((-3,-6,7),4,1000,"ffe9d6"); area((8,-3,5),2.5,700); area((3,2.6,6),3,450,"ffc6b0")
if N==3:
    backdrop("1c6b5c"); body=mat("bd2","16201d",.25,.6); scr=mat("scr","f4f1e6",.5,0,0,1.4,.12); ink=mat("ink","12302a",.6); mint=mat("mint","7fe0b4",.4)
    p=box(body,(1.6,.16,2.78),(3.0,-.2,1.5),(math.radians(-8),math.radians(9),math.radians(-14)),.17)
    s=box(scr,(1.42,.04,2.6),(0,0,0),r=.1); s.parent=p; s.location=(0,-.075,0)
    q=box(mint,(1.2,.04,.34),(0,0,0),r=.08); q.parent=p; q.location=(0,-.11,-.95)
    n=11
    for i in range(n):
        for j in range(n):
            f=[(1,1),(1,9),(9,9)]; dd=min(max(abs(i-ci),abs(j-cj)) for ci,cj in f); on=dd<=1 or (dd>2 and random.random()<.5)
            if on:
                d=box(ink,(.1,.03,.1),(0,0,0),r=.012); d.parent=p; d.location=(-.55+i*.11,-.1,-.36+j*.11)
    for i in range(6): coin(gold,(4.75+random.uniform(-.05,.05),-.3+random.uniform(-.05,.05),.06+i*.115),(0,0,i),.5)
    for i in range(3): coin(gold,(1.25+random.uniform(-.05,.05),-.5,.06+i*.1),(0,0,i),.42)
    coin(gold,(5.6,-.9,.42),(math.radians(80),0,.5),.42); coin(gold,(4.5,.2,2.9),(1.2,.4,.3),.36); coin(gold,(1.2,.2,2.5),(1.3,-.5,.3),.3)
    gem(DEEP,(5.35,.1,2.05),(1,.4,.6),.42); gem(ICE,(.75,-.4,1.35),(1.1,-.3,.6),.33)
    area((-3,-6,7),4,900,"fff4dd"); area((8,-3,5),2.5,650); area((3,2.6,6),3,450,"baffe0")
S.render.image_settings.file_format="PNG"; S.render.filepath=OUT; bpy.ops.render.render(write_still=True)
