import bpy, json, math, random, os
from mathutils import Vector
random.seed(44)
D=json.load(open('/tmp/yarvika-render-data.json'))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
S=.10
def w(x,y,z=0):return ((x-690)*S,(610-y)*S,z*S)
def rgb(s):
 s=s.lstrip('#');return tuple((int(s[i:i+2],16)/255)**2.2 for i in (0,2,4))
cache={}
def mat(c,noise=0,rough=.83):
 key=(c,noise,rough)
 if key in cache:return cache[key]
 m=bpy.data.materials.new(c);m.diffuse_color=(*rgb(c),1);m.use_nodes=True;n=m.node_tree.nodes;links=m.node_tree.links;bs=n.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgb(c),1);bs.inputs['Roughness'].default_value=rough
 if noise:
  nt=n.new('ShaderNodeTexNoise');nt.inputs['Scale'].default_value=12 if noise==1 else 24;nt.inputs['Detail'].default_value=4;nt.inputs['Roughness'].default_value=.72
  tex=n.new('ShaderNodeTexCoord');links.new(tex.outputs['Object'],nt.inputs['Vector'])
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.2;ramp.color_ramp.elements[0].color=(*(x*.52 for x in rgb(c)),1);ramp.color_ramp.elements[1].position=.83;ramp.color_ramp.elements[1].color=(*(min(1,x*1.35) for x in rgb(c)),1);links.new(nt.outputs['Fac'],ramp.inputs['Fac']);links.new(ramp.outputs['Color'],bs.inputs['Base Color'])
  bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.23 if noise==1 else .12;bump.inputs['Distance'].default_value=.07;links.new(nt.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],bs.inputs['Normal'])
 cache[key]=m;return m
def mesh_obj(name,verts,faces,m):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);me.materials.append(m);return o
def surf(name,pts,z,c,noise=0):
 return mesh_obj(name,[w(p[0],p[1],z) for p in pts],[tuple(range(len(pts)))],mat(c,noise))
def cube(name,x,y,z,sz,c):
 # shared unit cube mesh, per-color material
 m=mat(c)
 key='box'+c
 if key not in geom:
  me=bpy.data.meshes.new(key);me.from_pydata([(-.5,-.5,-.5),(.5,-.5,-.5),(.5,.5,-.5),(-.5,.5,-.5),(-.5,-.5,.5),(.5,-.5,.5),(.5,.5,.5),(-.5,.5,.5)],[],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]);me.materials.append(m);geom[key]=me
 o=bpy.data.objects.new(name,geom[key]);bpy.context.collection.objects.link(o);o.location=w(x,y,z);o.scale=tuple(v*S for v in sz);return o
geom={}
def inset(pts,f):
 cx=sum(p[0] for p in pts)/len(pts);cy=sum(p[1] for p in pts)/len(pts)
 return [[cx+(p[0]-cx)*f,cy+(p[1]-cy)*f] for p in pts]
def strip(a,b,width):
 dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy);nx=-dy/l*width/2;ny=dx/l*width/2;return [[a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[a[0]-nx,a[1]-ny]]
surface=surf
surf('Surrounding terrain',[[-1000,-1000],[2500,-1000],[2500,2300],[-1000,2300]],-3,'#738951',1)
surf('Site foundation',D['footprint'],.1,'#b7b39d')
surf('Asphalt proposed road',inset(D['footprint'],.996),1,'#464b49',2)
for r in D['roads']:
 surf('Concrete internal road',r['points'],1.3,'#777c73',2)
 a,b=r['center'];length=math.dist(a,b)
 for t in range(16,int(length),25):
  f=t/length;x=a[0]+(b[0]-a[0])*f;y=a[1]+(b[1]-a[1])*f
  if abs(b[1]-a[1])>abs(b[0]-a[0]):surf('Concrete slab joint',[[x-r['width']/2+4,y-.3],[x+r['width']/2-4,y-.3],[x+r['width']/2-4,y+.3],[x-r['width']/2+4,y+.3]],1.6,'#5e655b')
  else:surf('Concrete slab joint',[[x-.3,y-15],[x+.3,y-15],[x+.3,y+15],[x-.3,y+15]],1.6,'#5e655b')
for i,g in enumerate(D['greens']):
 surf('Landscape kerb',g,3,'#cabda2');surf('Park lawn',inset(g,.98),4.2,'#527941',1)
surf('Utility area',[[1040,289],[1072,289],[1068,343],[1040,343]],4.5,'#bfc2ad',2)
for p in D['plots']:
 surf('Plot curb',p['points'],3.4,'#e0d6bd')
 surf('Plot '+str(p['n']),inset(p['points'],.967),4.2,random.choice(['#72994e','#7ca253','#729c50','#7ba452','#82a45a']),1)
 # plot numbers are physical ground labels, maintain the exact source identifiers
 cu=bpy.data.curves.new('No '+str(p['n']),'FONT');cu.body=str(p['n']);cu.align_x='CENTER';cu.align_y='CENTER';cu.size=1.55;cu.extrude=.002
 o=bpy.data.objects.new('Plot number '+str(p['n']),cu);bpy.context.collection.objects.link(o);o.location=w(*p['center'],4.35);cu.materials.append(mat('#f9f5e6'))
for d in D['drains']:surf('Drain channel',d['points'],d['height']+.3,d['color'])
for a,b in zip(D['path'],D['path'][1:]):surf('Garden walk',strip(a,b,8.5),4.7,'#cbb994',2)
for bed in D['beds']:surf('Flowerbed',bed,4.8,'#686441',1)
for a,b in D['walls']:
 x,y=(a[0]+b[0])/2,(a[1]+b[1])/2;o=cube('Compound wall',x,y,3.8,(math.dist(a,b),3.0,7.5),'#b6ad96');o.rotation_euler.z=-math.atan2(b[1]-a[1],b[0]-a[0])
for m in D['fixtures']:cube('Amenity fixture',m['x'],m['y'],m['base']+m['h']/2,(m['w'],m['d'],m['h']),m['color'])
for r in D['roofs']:
 x,y,wid,dep,z,h=r['x'],r['y'],r['w'],r['d'],r['base'],r['peak'];verts=[w(x-wid/2,y-dep/2,z),w(x+wid/2,y-dep/2,z),w(x+wid/2,y+dep/2,z),w(x-wid/2,y+dep/2,z),w(x,y-dep/2,z+h),w(x,y+dep/2,z+h)];mesh_obj('Pitched roof',verts,[(0,1,4),(3,5,2),(0,4,5,3),(4,1,2,5)],mat(r['color'],2))
for sl in D['slides']:
 x,y,ww,dd,z,hi,lo=sl['x'],sl['y'],sl['w'],sl['d'],sl['base'],sl['high'],sl['low'];surfpts=[(x-ww/2,y-dd/2,z+hi),(x+ww/2,y-dd/2,z+hi),(x+ww/2,y+dd/2,z+lo),(x-ww/2,y+dd/2,z+lo)];mesh_obj('Playground slide',[w(*p) for p in surfpts],[(0,1,2,3)],mat(sl['color'],0,.4))
# Realistic multi-lobed leafy crowns with trunk and varied tones.
palette=['#315e28','#52773a','#426b2f','#658b42','#3c6935']
def leaf_mesh(color):
 key='leaf'+color
 if key in geom:return geom[key]
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1);tmp=bpy.context.object;me=tmp.data;tmp.data.materials.append(mat(color,1));[setattr(p,'use_smooth',True) for p in me.polygons];bpy.data.objects.remove(tmp,do_unlink=True);geom[key]=me;return me
def sphere(name,x,y,z,sc,c):
 o=bpy.data.objects.new(name,leaf_mesh(c));bpy.context.collection.objects.link(o);o.location=w(x,y,z);o.scale=tuple(v*S for v in sc);return o
def tree(x,y,h=26):
 cube('Tree trunk',x,y,h*.34,(2.2,2.2,h*.68),'#67543a')
 color=random.choice(palette);r=h*.37
 for k in range(6):
  a=k*2.399;rr=r*(.3 if k==0 else .56);sx=x+math.cos(a)*rr;sy=y+math.sin(a)*rr
  sphere('Tree foliage',sx,sy,h*(.74+.06*(k%3)),(r*.7,r*.72,r*(.83+random.random()*.2)),random.choice(palette))
def along(a,b,step=22):
 n=max(1,int(math.dist(a,b)/step))
 for i in range(n):
  t=(i+.4)/n;tree(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,random.uniform(20,34))
segments=[[[46,467],[46,751],[143,751],[143,1083],[299,1083],[299,975],[750,1020],[1044,1048]],[[46,456],[303,456],[331,371],[776,371],[776,83],[930,83],[930,60],[1098,91],[1037,885]],[[978,480],[978,865]],[[1046,477],[1014,866]],[[970,115],[970,325]],[[1068,112],[1056,280]]]
for ln in segments:
 for a,b in zip(ln,ln[1:]):along(a,b)
# flower blossoms and shrub groupings inside landscaped open space
for bed in D['beds']:
 xmin=min(x for x,y in bed);xmax=max(x for x,y in bed);ymin=min(y for x,y in bed);ymax=max(y for x,y in bed)
 for y in range(int(ymin+3),int(ymax),8):
  sphere('Flower shrub',(xmin+xmax)/2,y,8,(3.5,3.5,4),random.choice(['#447c3b','#527c40']))
  for a in [0,2.1,4.2]:sphere('Flower', (xmin+xmax)/2+math.cos(a)*2.2,y+math.sin(a)*2.2,11,(1.2,1.2,1.2),random.choice(['#e4b1ae','#c76b77','#e4d093']))
# Long arterial road markings
for i in range(18):
 x=260+i*48;y=877+(x-260)*.105;surf('Road marking',strip([x-15,y-1.5],[x+15,y+1.5],1.4),1.7,'#d8d4bd')
for i in range(18):
 y=190+i*54;x=1252-(y-190)*.055;surf('Road marking',strip([x+1,y-16],[x-1,y+16],1.4),1.7,'#d8d4bd')
# Conceptual surrounding tree clusters, kept outside the numbered site
for x,y in [(9,415),(14,384),(25,355),(99,404),(180,398),(250,397),(299,335),(437,330),(600,319),(734,332),(738,191),(733,136),(748,65),(822,32),(986,20),(1100,31),(1114,75),(1135,185),(1113,320),(1100,477),(1106,644),(1085,735),(1089,820),(40,805),(56,875),(75,960),(110,1110),(300,1119),(471,1067),(629,1080),(817,1102),(1017,1110)]:
 tree(x,y,random.uniform(25,45))
# Warm daylight and physically rendered shadows.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.cycles.max_bounces=5
world=bpy.data.worlds.new('Soft sky');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.56,.7,.85,1);world.node_tree.nodes['Background'].inputs[1].default_value=.6
bpy.ops.object.light_add(type='SUN',location=(0,0,70));sun=bpy.context.object;sun.rotation_euler=(math.radians(27),math.radians(-29),math.radians(-35));sun.data.energy=2.6;sun.data.angle=.095
bpy.ops.object.camera_add(location=(72,-125,155));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,0))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=166;scene.camera=cam
scene.render.resolution_x=1500;scene.render.resolution_y=1080;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=92;scene.render.filepath='/tmp/yarvika-architectural.jpg'
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.render.threads_mode='FIXED';scene.render.threads=8

# Nighttime lighting: soft blue moonlight, individually illuminated lamp heads,
# entrance downlights and warm landscaping lights.
world.node_tree.nodes['Background'].inputs[0].default_value=(.17,.26,.48,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.30
sun.data.energy=.35;sun.data.color=(.57,.72,1.0);sun.data.angle=.20
def point(name,x,y,height,power,color,radius=.23):
 bpy.ops.object.light_add(type='POINT',location=w(x,y,height))
 o=bpy.context.object;o.name=name;o.data.energy=power;o.data.color=color;o.data.shadow_soft_size=radius
for l in D['lights']:
 point('Streetlight',l['x']+l['dx']*8.5,l['y']+l['dy']*8.5,26.3,55,(1,.68,.34),.32)
for x in [865,873,881,890]:point('Gate downlight',x,856,40,23,(1,.62,.25),.18)
for x,y in [(1018,255),(1007,171),(1004,527),(1007,649),(1004,736),(991,857)]:point('Park light',x,y,14,20,(1,.74,.39),.24)
for c in ['#ffe093','#ffde92']:
 for key,m in cache.items():
  if key[0]==c:
   bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Emission Color'].default_value=(1,.65,.28,1);bs.inputs['Emission Strength'].default_value=2.8
scene.cycles.samples=32;scene.cycles.use_denoising=False;scene.render.filepath='/tmp/yarvika-night.jpg'
scene.view_settings.exposure=.55
bpy.ops.render.render(write_still=True)
