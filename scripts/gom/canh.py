# Cảnh gốm men: python canh.py <mau> <ra.png> <rong> <cao> <mau_tia>
import bpy, sys, math, random
from mathutils import Vector
mau, ra, W, H, S = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]); KIEU=sys.argv[6] if len(sys.argv)>6 else 'dau'
def rgb(h): 
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c)
MEN={'trang':('#eef4fa','#c4d8ec'),'lam':('#1f5fc4','#0b2f7c'),'luc':('#1fa582','#07604c'),'do':('#d8323c','#7d0f1e'),'vang':('#f2b52e','#b06a08')}
NEN={'trang':('trang',['lam','do','luc','vang','trang']),'lam':('lam',['trang','vang','do','luc','lam']),'luc':('luc',['trang','vang','do','lam','luc']),'do':('do',['trang','vang','luc','lam','do']),'vang':('vang',['trang','do','lam','luc','vang'])}[mau]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def men(ten, k, ran=True):
    sang,dam=MEN[k]; m=bpy.data.materials.new(ten); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    b.inputs['Roughness'].default_value=.16; b.inputs['Coat Weight'].default_value=1; b.inputs['Coat Roughness'].default_value=.03; b.inputs['Coat IOR'].default_value=1.55
    if k=='trang': b.inputs['Subsurface Weight'].default_value=.15; b.inputs['Subsurface Radius'].default_value=(.1,.1,.12)
    # men đọng: chỗ lõm đậm, chỗ gờ mỏng lộ nhạt
    g=n.new('ShaderNodeNewGeometry'); r=n.new('ShaderNodeValToRGB'); l.new(g.outputs['Pointiness'],r.inputs['Fac'])
    e=r.color_ramp.elements; e[0].position=.46; e[0].color=(*rgb(dam),1); e[1].position=.505; e[1].color=(*rgb(sang),1)
    x=e.new(.57); x.color=(*rgb('#f7e7c8' if k!='trang' else '#ffffff'),1)
    t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=2.2; t.inputs['Detail'].default_value=3
    mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='SOFT_LIGHT'; mx.inputs['Factor'].default_value=.35
    l.new(r.outputs['Color'],mx.inputs[6]); l.new(t.outputs['Fac'],mx.inputs[7]); l.new(mx.outputs[2],b.inputs['Base Color'])
    # rạn men rất nhẹ
    v=n.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=5.5; c=n.new('ShaderNodeMapRange'); c.inputs['From Max'].default_value=.012; l.new(v.outputs['Distance'],c.inputs['Value'])
    bu=n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.10 if ran else 0; bu.inputs['Distance'].default_value=.02; l.new(c.outputs['Result'],bu.inputs['Height']); l.new(bu.outputs['Normal'],b.inputs['Normal'])
    return m
def vangkim():
    m=bpy.data.materials.new('kim'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*rgb('#f0c04a'),1); b.inputs['Metallic'].default_value=1; b.inputs['Roughness'].default_value=.18; return m
KIM=vangkim()
def sau(m):
    n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; f=b.inputs['Base Color'].links[0].from_socket
    t=n.new('ShaderNodeTexCoord'); v=n.new('ShaderNodeVectorMath'); v.operation='LENGTH'; l.new(t.outputs['Object'],v.inputs[0])
    r=n.new('ShaderNodeValToRGB'); l.new(v.outputs['Value'],r.inputs['Fac']); e=r.color_ramp.elements; e[0].position=0; e[0].color=(.50,.50,.56,1); e[1].position=.95; e[1].color=(1,1,1,1)
    x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs['Factor'].default_value=.9; l.new(f,x.inputs[6]); l.new(r.outputs['Color'],x.inputs[7]); l.new(x.outputs[2],b.inputs['Base Color']); return m
def tron(ten, prof, mat, vt, xoay=(0,0,0), s=1, seg=128):
    vs=[];fs=[];N=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in prof: vs.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        for j in range(N-1): fs.append((i*N+j,((i+1)%seg)*N+j,((i+1)%seg)*N+j+1,i*N+j+1))
    me=bpy.data.meshes.new(ten); me.from_pydata(vs,[],fs); me.polygons.foreach_set('use_smooth',[True]*len(fs)); o=bpy.data.objects.new(ten,me); sc.collection.objects.link(o); o.location=vt; o.rotation_euler=xoay; o.scale=(s,)*3; me.materials.append(mat); return o
def dia(mat, vt, xoay, s, kim=True):
    # đĩa gốm lòng nông, vành tròn, vài vòng tay chuốt
    p=[(0.001,.05)]
    for i in range(1,60):
        r=i/60*1.0; z=.05+.16*max(0,(r-.55)/.45)**2+.0035*math.sin(r*30+.6*math.sin(r*9))*(.12<r<.8); p.append((r,z))
    for i in range(13): a=math.pi*i/12; p.append((1.03-.045*math.cos(a)+.015,.225+.05*math.sin(a)))
    for i in range(1,14): r=1.08-i/14*.6; p.append((r,.2-.26*(1-(r-.48)/.6)**.7))
    p.append((.45,-.1)); p.append((.001,-.1))
    o=tron('dia',p,mat,vt,xoay,s)
    if kim:
        q=[(1.047+.03*math.cos(a),.262+.026*math.sin(a)) for a in [2*math.pi*i/16 for i in range(17)]]; k=tron('vanh',q,KIM,vt,xoay,s)
def bi(mat,vt,s):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=s,location=vt); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(mat)
nen,ds=NEN; MEN.update({'lam_n':('#1a55bb','#0a2f80'),'luc_n':('#0f8566','#064f3e'),'do_n':('#c7232f','#6d0b19'),'vang_n':('#f7c548','#c98a16'),'trang_n':('#eef4fa','#c4d8ec')}); M={k:men(k,k,False) for k in MEN}; Đ={k:sau(men(k+'d',k)) if k!='trang' else men(k+'d',k) for k in MEN if '_' not in k}
# mặt gốm nền: lượn sóng nhẹ, gờ sóng về phía phải dưới
bpy.ops.mesh.primitive_grid_add(x_subdivisions=420,y_subdivisions=300,size=1); g=bpy.context.object; g.scale=(16,11,1); bpy.ops.object.transform_apply(scale=True)
for v in g.data.vertices:
    x,y=v.co.x,v.co.y; t=x*.32+y*.95+1.15*math.sin(x*.42+.6); k=1/(1+math.exp((y+1.1-x*.16)*2.4)); v.co.z=(.20*math.sin(t*2.6)+.03*math.sin(t*7))*k-.1
bpy.ops.object.shade_smooth(); g.data.materials.append(M[nen+'_n'])
R=lambda a,b:(math.radians(a),math.radians(b),0)
T='trang'
if KIEU=='dau':
    D=[(0,(3.05,1.05,.35),(-8,-10),1.62),(1,(1.62,.2,.85),(-14,6),.70),(2,(4.05,-.95,1.75),(-10,-14),1.0),(3,(2.5,-1.0,2.05),(-16,4),.62)]
    B=[(1,(4.35,1.95,.95),.30),(2,(1.55,1.45,.25),.22),(3,(3.1,.95,.95),.27),(T,(1.05,-.85,.2),.17)]
elif KIEU=='the':
    D=[(0,(3.5,1.75,.35),(-8,-10),1.10),(1,(2.45,1.35,.8),(-14,6),.46),(2,(4.1,.55,1.3),(-10,-14),.60),(3,(3.05,.62,1.5),(-16,4),.38)]
    B=[(3,(3.45,1.75,.8),.17),(2,(2.35,2.1,.2),.12),(T,(2.3,.55,.15),.09)]
else:
    D=[(0,(1.25,-3.35,.4),(-8,-8),1.35),(1,(-.35,-2.95,.9),(-14,6),.56),(2,(-1.45,-3.9,1.2),(-10,10),.80),(3,(.15,-3.95,1.9),(-16,4),.50),(1,(1.75,3.55,.4),(-6,-8),.72)]
    B=[(3,(1.35,-3.4,1.0),.24),(2,(.75,2.75,.2),.15),(3,(-1.35,3.3,.2),.12),(T,(-1.25,-2.35,.2),.13),(3,(1.75,3.5,.8),.15)]
for k,vt,(a,b),q in D: dia(Đ[ds[k]],vt,R(a,b),q)
for k,vt,q in B: bi(M[k if k==T else ds[k]],vt,q)
# đèn: hộp sáng lớn trên trái, hắt phải, trời
def den(vt,cs,co,mau=(1,1,1)):
    d=bpy.data.lights.new('d','AREA'); d.energy=cs; d.size=co; d.color=mau; o=bpy.data.objects.new('d',d); sc.collection.objects.link(o); o.location=vt; o.rotation_euler=(Vector((1.5,0,0))-Vector(vt)).to_track_quat('-Z','Y').to_euler()
den((-10,8.5,8),1250,3.2,(1,.97,.93)); den((9,1,7),260,3,(.92,.96,1))
if KIEU!='mo': den((2,9,5),160,3.5)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; wn=w.node_tree.nodes; wl=w.node_tree.links; wb=wn['Background']; wb.inputs[0].default_value=(.90,.94,1,1)
lp=wn.new('ShaderNodeLightPath'); mr=wn.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.62; mr.inputs['To Max'].default_value=.10; wl.new(lp.outputs['Is Glossy Ray'],mr.inputs['Value']); wl.new(mr.outputs['Result'],wb.inputs[1])
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); co.location=(0,-2.6,11.6); co.rotation_euler=(math.radians(12.5),0,0); c.lens=50 if True else 40; c.sensor_width=36; sc.camera=co
sc.render.engine='CYCLES'; sc.cycles.samples=S; sc.cycles.use_denoising=True; sc.cycles.max_bounces=6; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.render.image_settings.file_format='PNG'; sc.render.filepath=ra; sc.render.threads_mode='AUTO'
bpy.ops.render.render(write_still=True)
