"""Original stylised production meshes, weights and motion for four showcase heroes.
Run: blender -b --python tools/art/build_showcase.py
No reference export, downloaded mesh, texture or actor likeness scan is used.
"""
import bpy, math, json, hashlib, struct
from pathlib import Path
from mathutils import Vector, Matrix
ROOT=Path(__file__).resolve().parents[2]
FPS=30
CAST={
'anakin':dict(skin='#c39b7c',cloth='#3e3435',trim='#684b3b',hair='#5b3b2c',eye='#809fa4',boot='#342b29',style='bold'),
'obiwan':dict(skin='#d2ac8b',cloth='#d8c5a0',trim='#a68b65',hair='#975d36',eye='#9fb6bb',boot='#594235',style='measured'),
'ahsoka':dict(skin='#bd7951',cloth='#673f4d',trim='#3d5267',hair='#d9d9bd',eye='#83b7b4',boot='#3d4652',style='agile'),
'maul':dict(skin='#b44c3c',cloth='#292b30',trim='#3e3b40',hair='#28272a',eye='#d8b24b',boot='#29282d',style='predatory'),
}
MESHES=[];MATS={};RIG=None

def rgb(value):
    c=[int(value[i:i+2],16)/255 for i in (1,3,5)]
    return tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in c)+(1,)

def mat(name,color,rough=.8,metal=0):
    if name in MATS:return MATS[name]
    m=bpy.data.materials.new(name);m.diffuse_color=rgb(color);m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF');shader.inputs['Base Color'].default_value=rgb(color);shader.inputs['Roughness'].default_value=rough;shader.inputs['Metallic'].default_value=metal
    MATS[name]=m;return m

def weights_z(z,upper,lower,joint,width=.09):
    t=max(0,min(1,(z-joint+width)/(width*2)))
    return {upper:t,lower:1-t}

def make(name,verts,faces,material,weights):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
    obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj);obj.data.materials.append(material)
    for p in data.polygons:p.use_smooth=True
    grouped={}
    for i,v in enumerate(verts):
        w=weights(v) if callable(weights) else weights
        total=sum(w.values())
        for bone,weight in w.items():
            if weight>0:grouped.setdefault((bone,round(weight/total,5)),[]).append(i)
    for (bone,weight),indices in grouped.items():
        group=obj.vertex_groups.get(bone) or obj.vertex_groups.new(name=bone);group.add(indices,weight,'REPLACE')
    MESHES.append(obj);return obj

def ellipsoid(name,at,size,material,bone,segments=16,rings=10):
    verts=[];faces=[]
    for j in range(rings+1):
        theta=math.pi*j/rings
        for i in range(segments):
            phi=math.tau*i/segments
            verts.append((at[0]+math.sin(theta)*math.cos(phi)*size[0],at[1]+math.sin(theta)*math.sin(phi)*size[1],at[2]+math.cos(theta)*size[2]))
    for j in range(rings):
        for i in range(segments):
            a=j*segments+i;b=j*segments+(i+1)%segments
            faces.append((a,a+segments,b+segments,b))
    return make(name,verts,faces,material,{bone:1})

def loft(name,center,rings,material,weights,sides=20,fold=0):
    verts=[];faces=[]
    for z,rx,ry,cy in rings:
        for i in range(sides):
            a=math.tau*i/sides;r=1+fold*math.cos(a*6)
            verts.append((center[0]+math.cos(a)*rx*r,center[1]+cy+math.sin(a)*ry*r,z))
    for j in range(len(rings)-1):
        for i in range(sides):
            a=j*sides+i;b=j*sides+(i+1)%sides;faces.append((a,b,b+sides,a+sides))
    faces.append(tuple(reversed(range(sides))));faces.append(tuple((len(rings)-1)*sides+i for i in range(sides)))
    return make(name,verts,faces,material,weights)

def rounded(name,at,size,material,bone,bevel=.01):
    bpy.ops.mesh.primitive_cube_add(size=1,location=at);obj=bpy.context.object;obj.name=name
    obj.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    modifier=obj.modifiers.new('Tailored rounded edge','BEVEL');modifier.width=bevel;modifier.segments=3
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    # Freeze positions in armature coordinates so joined parts share one bind space.
    for v in obj.data.vertices:v.co+=obj.location
    obj.location=(0,0,0);obj.data.materials.append(material)
    for p in obj.data.polygons:p.use_smooth=True
    g=obj.vertex_groups.new(name=bone);g.add(list(range(len(obj.data.vertices))),1,'REPLACE');MESHES.append(obj);return obj

def tube(name,points,radius,material,bone,sides=12):
    verts=[];faces=[]
    for j,p in enumerate(points):
        tangent=Vector(points[min(j+1,len(points)-1)])-Vector(points[max(0,j-1)])
        tangent.normalize();axis=Vector((1,0,0))
        if abs(tangent.dot(axis))>.9:axis=Vector((0,1,0))
        u=tangent.cross(axis).normalized();v=tangent.cross(u).normalized()
        r=radius[j] if isinstance(radius,list) else radius
        for i in range(sides):
            offset=(u*math.cos(i*math.tau/sides)+v*math.sin(i*math.tau/sides))*r
            verts.append(tuple(Vector(p)+offset))
    for j in range(len(points)-1):
        for i in range(sides):
            a=j*sides+i;b=j*sides+(i+1)%sides;faces.append((a,b,b+sides,a+sides))
    faces.append(tuple(reversed(range(sides))));faces.append(tuple((len(points)-1)*sides+i for i in range(sides)))
    return make(name,verts,faces,material,{bone:1})

def armature():
    data=bpy.data.armatures.new('Showcase articulated skeleton');rig=bpy.data.objects.new('CharacterRig',data);bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
    def bone(name,head,tail,parent=None):
        b=data.edit_bones.new(name);b.head=head;b.tail=tail
        if parent:b.parent=data.edit_bones[parent]
    bone('Root',(0,0,0),(0,0,.2));bone('Hips',(0,0,1.0),(0,0,1.25),'Root');bone('Spine',(0,0,1.25),(0,0,1.58),'Hips');bone('Head',(0,0,1.61),(0,0,1.96),'Spine')
    bone('Jaw',(0,.09,1.74),(0,.14,1.67),'Head')
    for side,sign in [('L',-1),('R',1)]:
        x=sign*.31
        bone('Shoulder_'+side,(x,0,1.52),(x,0,1.16),'Spine');bone('Forearm_'+side,(x,0,1.16),(x,0,.83),'Shoulder_'+side);bone('Hand_'+side,(x,0,.83),(x,0,.69),'Forearm_'+side)
        bone('UpperLeg_'+side,(sign*.135,0,1.0),(sign*.135,0,.56),'Hips');bone('LowerLeg_'+side,(sign*.135,0,.56),(sign*.135,0,.14),'UpperLeg_'+side);bone('Foot_'+side,(sign*.135,0,.14),(sign*.135,.19,.065),'LowerLeg_'+side)
        bone('Eyelid_'+side,(sign*.065,.161,1.87),(sign*.065,.161,1.91),'Head')
        for i in range(4):
            fx=x+(-.033+i*.022)
            bone(f'Finger{i}_{side}',(fx,.013,.714),(fx,.027,.645),'Hand_'+side)
        bone('Thumb_'+side,(x-sign*.057,.006,.78),(x-sign*.071,.035,.726),'Hand_'+side)
    bpy.ops.object.mode_set(mode='OBJECT');return rig

def head(hero,p):
    skin=mat('Skin',p['skin'],.73);shade=mat('Skin shade', '#8d634f' if hero!='ahsoka' else '#a56143',.8)
    dark=mat('Eye and mouth','#18262a',.45);white=mat('Eye white','#dedccc',.3);iris=mat('Iris',p['eye'],.32)
    obj=ellipsoid('Sculpted cheek and jaw surface',(0,0,1.83),(.15,.145,.19),skin,'Head',32,20)
    for v in obj.data.vertices:
        local=(v.co.z-1.83)/.19
        if local<-.2:v.co.x*=1-(-local-.2)*.35
        if v.co.y>0:v.co.y*=.95+.06*math.cos(local*2)
    if hero=='maul':
        tattoo=mat('Dathomiri ink','#20232a',.82);obj.data.materials.append(tattoo)
        for poly in obj.data.polygons:
            c=sum((obj.data.vertices[i].co for i in poly.vertices),Vector())/len(poly.vertices)
            x=c.x/.15;z=(c.z-1.83)/.19
            ink=(c.y>.05 and ((abs(x)>.45 and -.25<z<.55) or (z>.3 and abs(x)<.17+.3*z) or (-.8<z<-.3 and abs(x)<.16) or (abs(x)>.6 and z<-.35)))
            if ink:poly.material_index=1
    loft('Neck',(0,0),[(1.53,.064,.063,0),(1.62,.065,.065,0),(1.70,.068,.066,0)],skin,{'Head':1},16)
    for sign,side in [(-1,'L'),(1,'R')]:
        if hero!='ahsoka':
            ellipsoid('Ear '+side,(sign*.15,0,1.83),(.029,.028,.052),skin,'Head')
            ellipsoid('Ear fold '+side,(sign*.167,.013,1.83),(.009,.017,.032),shade,'Head',12,8)
        ellipsoid('Eye socket '+side,(sign*.065,.139,1.87),(.036,.010,.025),shade,'Head')
        ellipsoid('Eye white '+side,(sign*.065,.147,1.87),(.027,.009,.014),white,'Head')
        ellipsoid('Iris '+side,(sign*.065,.155,1.871),(.011,.002,.011),iris,'Head',16,10)
        ellipsoid('Pupil '+side,(sign*.065,.157,1.871),(.004,.001,.008),dark,'Head',12,8)
        ellipsoid('Eye glint '+side,(sign*.060,.159,1.876),(.0024,.0015,.003),white,'Head',8,6)
        ellipsoid('Blink lid '+side,(sign*.065,.161,1.87),(.030,.004,.018),skin,'Eyelid_'+side,16,10)
        brow=rounded('Brow '+side,(sign*.067,.153,1.91),(.069,.018,.014),mat('Hair',p['hair'],.96),'Head',.006)
        # A slightly tilted brow gives each face a different relaxed expression.
        if hero=='maul':
            center=Vector((sign*.067,.153,1.91));tilt=Matrix.Rotation(sign*.12,3,'Y')
            for v in brow.data.vertices:v.co=center+tilt@(v.co-center)
    ellipsoid('Nose bridge',(0,.158,1.815),(.025,.049,.057),skin,'Head',16,12)
    ellipsoid('Nose tip',(0,.188,1.787),(.030,.030,.020),skin,'Head')
    for sign in[-1,1]:ellipsoid('Nostril',(sign*.018,.204,1.779),(.008,.004,.004),shade,'Head',10,6)
    ellipsoid('Mouth interior',(0,.146,1.735),(.044,.009,.006),dark,'Head')
    ellipsoid('Lower jaw',(0,.091,1.705),(.084,.050,.040),skin,'Jaw',20,12)
    ellipsoid('Upper lip',(0,.154,1.742),(.043,.007,.005),shade,'Head',16,8)
    ellipsoid('Lower lip',(0,.154,1.731),(.041,.007,.005),shade,'Jaw',16,8)
    hair=mat('Hair',p['hair'],.96)
    if hero in ('anakin','obiwan'):
        # Layered swept curls and a fitted back cap rather than the old single hair box.
        for i in range(19):
            a=math.tau*i/19
            at=(math.cos(a)*.12,math.sin(a)*.10-.025,1.945+.016*math.sin(i*2.1))
            ellipsoid('Swept hair lock '+str(i),at,(.046,.057,.055 if hero=='anakin' else .035),hair,'Head',12,8)
        ellipsoid('Hair crown',(0,-.025,1.985),(.108,.105,.040),hair,'Head',20,12)
        if hero=='anakin':
            tube('Eye scar',[(.061,.153,1.94),(.058,.174,1.90),(.068,.174,1.85),(.074,.143,1.81)],.0038,shade,'Head',8)
        else:
            for sign in[-1,1]:
                ellipsoid('Beard cheek',(sign*.06,.107,1.728),(.055,.049,.057),hair,'Jaw',16,10)
                ellipsoid('Moustache',(sign*.025,.167,1.756),(.032,.014,.012),hair,'Head',16,8)
            ellipsoid('Chin beard',(0,.113,1.674),(.061,.046,.034),hair,'Jaw',20,10)
    if hero=='maul':
        horn=mat('Horn ivory','#b5ad8d',.76)
        for i in range(8):
            a=math.tau*i/8
            base=(math.cos(a)*.115,math.sin(a)*.102,1.963)
            tip=(math.cos(a)*.14,math.sin(a)*.13,2.035+(i%3)*.012)
            tube('Crown horn '+str(i),[base,((base[0]+tip[0])/2,(base[1]+tip[1])/2,2.015),tip],[.022,.013,.001],horn,'Head',12)
    if hero=='ahsoka':
        blue=mat('Lekku blue','#415e83',.82);pale=mat('Lekku ivory','#d5d5c1',.82)
        def striped(name,points,radius):
            obj=tube(name,points,radius,pale,'Head',16);obj.data.materials.append(blue)
            for poly in obj.data.polygons:
                c=sum((obj.data.vertices[i].co for i in poly.vertices),Vector())/len(poly.vertices)
                if int((c.z-1.25)*18)%3==0:poly.material_index=1
        for sign in[-1,1]:
            striped('Montral',[(sign*.10,-.01,1.95),(sign*.16,-.025,2.06),(sign*.14,-.045,2.19),(sign*.095,-.055,2.24)],[.072,.060,.036,.004])
            striped('Front lekku',[(sign*.13,-.015,1.92),(sign*.20,.005,1.78),(sign*.22,.045,1.60),(sign*.18,.08,1.43)],[.071,.064,.048,.008])
            for z,x in[(1.925,.04),(1.80,.08)]:
                tube('Facial marking',[(sign*x,.132,z+.025),(sign*(x+.019),.147,z),(sign*x,.132,z-.025)],.006,pale,'Head',8)
        striped('Back lekku',[(0,-.10,1.91),(0,-.18,1.72),(0,-.21,1.48),(0,-.18,1.31)],[.081,.072,.050,.008])
        ellipsoid('Forehead jewel',(0,.124,1.969),(.013,.009,.021),mat('Steel','#bdad81',.4,.5),'Head',12,8)


def body(hero,p):
    cloth=mat('Cloth',p['cloth'],.91);trim=mat('Tabard',p['trim'],.88);leather=mat('Boot leather',p['boot'],.76)
    skin=mat('Skin',p['skin'],.73);steel=mat('Steel','#8d9998',.4,.65)
    def torso_w(v):return weights_z(v[2],'Spine','Hips',1.16,.16)
    loft('Tailored torso',(0,0),[(.98,.17,.108,0),(1.10,.175,.12,0),(1.25,.20,.135,0),(1.40,.238,.135,0),(1.51,.235,.108,0),(1.58,.12,.080,0)],cloth,torso_w,32,.018)
    loft('Tailored seat and hips',(0,0),[(.84,.19,.110,0),(.92,.20,.12,0),(1.02,.18,.119,0)],trim,{'Hips':1},28)
    loft('Utility belt',(0,0),[(.98,.181,.123,0),(1.04,.181,.124,0)],leather,{'Hips':1},32)
    rounded('Belt clasp',(0,.126,1.015),(.075,.025,.050),steel,'Hips',.007)
    for sign,side in [(-1,'L'),(1,'R')]:
        for i in range(2):rounded('Belt pouch',(sign*(.115+i*.044),.084-i*.04,1.012),(.042,.042,.076),leather,'Hips',.009)
        x=sign*.31
        ellipsoid('Rounded sleeve cap '+side,(sign*.27,0,1.49),(.12,.088,.105),cloth,'Shoulder_'+side,20,12)
        def arm_w(v,side=side):
            if v[2]<.89:return weights_z(v[2],'Forearm_'+side,'Hand_'+side,.855,.04)
            return weights_z(v[2],'Shoulder_'+side,'Forearm_'+side,1.16,.095)
        loft('Continuous sleeve '+side,(x,0),[(.86,.049,.045,0),(.96,.052,.052,0),(1.12,.065,.063,0),(1.22,.073,.069,0),(1.36,.080,.073,0),(1.48,.084,.077,0),(1.55,.066,.066,0)],cloth,arm_w,20)
        for z in[.91,.96,1.01]:loft('Forearm seam',(x,0),[(z,.054,.054,0),(z+.012,.055,.055,0)],trim,arm_w,16)
        ellipsoid('Palm '+side,(x,.004,.775),(.051,.030,.075),skin,'Hand_'+side,20,12)
        for i in range(4):
            fx=x-.033+i*.022
            tube('Articulated finger',[(fx,.013,.714),(fx,.018,.674),(fx,.041,.650),(fx,.053,.664)],[.010,.009,.008,.006],skin,f'Finger{i}_{side}',10)
            ellipsoid('Finger knuckle',(fx,.010,.711),(.012,.013,.012),skin,f'Finger{i}_{side}',10,6)
        tube('Opposed thumb',[(x-sign*.044,.006,.782),(x-sign*.067,.028,.750),(x-sign*.057,.052,.727)],[.017,.014,.010],skin,'Thumb_'+side,12)
        lx=sign*.135
        def leg_w(v,side=side):
            if v[2]<.22:return weights_z(v[2],'LowerLeg_'+side,'Foot_'+side,.18,.055)
            return weights_z(v[2],'UpperLeg_'+side,'LowerLeg_'+side,.56,.10)
        ellipsoid('Trouser hip fold '+side,(lx,0,.94),(.112,.103,.105),trim,'UpperLeg_'+side,20,12)
        loft('Continuous trouser '+side,(lx,0),[(.15,.052,.060,0),(.30,.058,.064,0),(.50,.066,.073,0),(.60,.072,.076,0),(.80,.092,.092,0),(.98,.102,.098,0)],trim,leg_w,20,.018)
        loft('Boot shaft '+side,(lx,0),[(.08,.063,.068,.012),(.18,.062,.066,0),(.37,.067,.069,0),(.46,.073,.072,0)],leather,leg_w,20)
        ellipsoid('Rounded boot toe '+side,(lx,.09,.075),(.073,.155,.073),leather,'Foot_'+side,20,12)
        rounded('Boot sole '+side,(lx,.077,.018),(.146,.287,.035),mat('Rubber sole','#222a2c',.98),'Foot_'+side,.015)
        loft('Boot cuff '+side,(lx,0),[(.43,.076,.077,0),(.455,.076,.077,0)],trim,leg_w,20)
    if hero in ('anakin','obiwan'):
        # Split, pleated tabards are weighted to the moving hips/thighs rather than rigid blocks.
        for sign,side in [(-1,'L'),(1,'R')]:
            verts=[];faces=[]
            for j,z in enumerate([.55,.68,.84,1.03,1.22,1.42,1.56]):
                width=.075 if z<1.05 else .09
                cx=sign*(.082 if z<1.1 else .12+(z-1.1)*.13)
                for k in range(5):
                    t=k/4;verts.append((cx+(t-.5)*width,.143+math.sin(t*math.tau*2)*.007,z))
            for j in range(6):
                for k in range(4):a=j*5+k;faces.append((a,a+1,a+6,a+5))
            def tab_w(v,side=side):return weights_z(v[2],'Spine','Hips',1.16,.16) if v[2]>1.04 else weights_z(v[2],'Hips','UpperLeg_'+side,.92,.18)
            make('Split pleated tabard '+side,verts,faces,trim,tab_w)
            rounded('Shoulder tailored panel',(sign*.252,0,1.48),(.125,.178,.064),trim,'Shoulder_'+side,.024)
    if hero=='ahsoka':
        for sign,side in [(-1,'L'),(1,'R')]:
            rounded('Forearm armour',(sign*.31,.052,1.03),(.095,.035,.20),trim,'Forearm_'+side,.015)
            rounded('Thigh tab',(sign*.115,.10,.82),(.14,.024,.28),cloth,'UpperLeg_'+side,.014)
    if hero=='maul':
        for z in[1.08,1.16,1.24]:loft('Ribbed waist wrap',(0,0),[(z,.18+(z-1.08)*.15,.128,0),(z+.018,.183+(z-1.08)*.15,.131,0)],leather,torso_w,28)


def animations(rig,hero):
    dur={'Idle':4,'Walk':1.1,'Run':.7,'Guard':2,'Hit':.36,'Reload':1.65,'Light1':.38,'Light2':.38,'Light3':.38,'Heavy':.72,'Jump':1,'Fire':.23}
    bold=hero=='anakin';agile=hero=='ahsoka';predator=hero=='maul'
    for name,duration in dur.items():
        action=bpy.data.actions.new(name);rig.animation_data_create();rig.animation_data.action=action
        frames=range(round(duration*FPS)+1)
        for frame in frames:
            t=frame/max(1,round(duration*FPS));phase=t*math.tau
            for bone in rig.pose.bones:
                bone.rotation_mode='XYZ';bone.rotation_euler=(0,0,0);bone.location=(0,0,0);bone.scale=(1,1,1)
            def rot(b,x=0,y=0,z=0):rig.pose.bones[b].rotation_euler=(x,y,z)
            breath=math.sin(phase)*.014
            rot('Spine',-.018+breath,0,0)
            if name=='Idle':
                rot('Shoulder_R',.58 if hero!='ahsoka' else .26,0,-.12);rot('Forearm_R',-.20)
                if hero=='maul':rot('Shoulder_L',.14,0,.10)
                if hero=='ahsoka':rot('Shoulder_L',.14,0,.14)
                if predator:
                    rot('Spine',-.065+breath);rot('UpperLeg_L',.10);rot('UpperLeg_R',.10);rot('LowerLeg_L',-.16);rot('LowerLeg_R',-.16);rig.pose.bones['Hips'].location.y=-.02
                elif agile:
                    rot('Hips',0,0,.025);rot('Head',.015,0,-.025)
                elif bold:rot('Shoulder_R',.70,0,-.08)
                else:rot('Head',.015,0,.02)
            if name in ('Walk','Run'):
                running=name=='Run';amplitude=.68 if running else .38
                rig.pose.bones['Hips'].location.y=math.cos(phase*2)*(.025 if running else .012)
                rot('Spine',-.10 if running else -.035,0,math.sin(phase)*.045)
                for side,offset,sign in [('L',0,-1),('R',math.pi,1)]:
                    wave=math.sin(phase+offset)
                    rot('UpperLeg_'+side,wave*amplitude)
                    rot('LowerLeg_'+side,-max(0,-wave)*(.95 if running else .55))
                    rot('Foot_'+side,max(0,wave)*.20-max(0,-wave)*.12)
                    rot('Shoulder_'+side,-wave*(.58 if running else .28),0,sign*.06)
                    rot('Forearm_'+side,-.8 if running else -.18)
            elif name=='Guard':
                rot('Hips',0,0,-.18 if hero=='obiwan' else .08)
                rot('Spine',-.06,0,.16 if hero=='obiwan' else -.08)
                rot('Shoulder_R',1.1 if hero=='obiwan' else 1.35,0,-.32)
                rot('Forearm_R',-.70 if hero=='obiwan' else -.35)
                rot('Shoulder_L',1.15 if agile else .85,0,.36)
                rot('Forearm_L',-.55)
                rot('UpperLeg_L',-.15);rot('UpperLeg_R',.18);rot('LowerLeg_R',-.2)
            elif name.startswith('Light') or name=='Heavy':
                chain=int(name[-1]) if name.startswith('Light') else 3
                wind=math.sin(min(1,t/.38)*math.pi/2) if t<.38 else 1
                strike=max(0,min(1,(t-.30)/.26));strike=strike*strike*(3-2*strike)
                settle=max(0,min(1,(t-.66)/.34));weight=1-settle*settle*(3-2*settle)
                direction=-1 if chain==2 else 1
                rot('Hips',0,0,direction*(.16*wind-.32*strike)*weight)
                rot('Spine',(-.08 if bold else -.04)*weight,0,direction*(.32*wind-.65*strike)*weight)
                rot('Shoulder_R',(.15+1.65*strike)*weight,.12*direction*weight,(-.9*wind+1.25*strike)*direction*weight)
                rot('Forearm_R',(-.9+.8*strike)*weight)
                rot('Hand_R',0,0,direction*(.2-.5*strike)*weight)
                rot('Shoulder_L',(.5+1.2*strike)*weight if agile else .45*weight,0,(-.25 if agile else .3)*weight)
                rot('Forearm_L',-.6*weight)
                rot('UpperLeg_L',-.15*weight);rot('UpperLeg_R',.16*weight)
                if name=='Heavy':rot('Shoulder_R',(-.35*wind+2.1*strike)*weight,0,-.3*weight);rot('Spine',(-.18*wind+.18*strike)*weight,0,-.16*weight)
                if predator:rot('Head',-.10*weight,0,direction*.12*weight)
            elif name=='Hit':
                pulse=math.sin(math.pi*t)*(1-t)
                rot('Spine',.25*pulse,0,.14*pulse);rot('Head',-.18*pulse);rot('Shoulder_L',-.3*pulse);rot('Shoulder_R',-.5*pulse)
            elif name=='Jump':
                tuck=math.sin(math.pi*t)
                rot('UpperLeg_L',.7*tuck);rot('LowerLeg_L',-1.0*tuck);rot('UpperLeg_R',.4*tuck);rot('LowerLeg_R',-.8*tuck)
                rot('Shoulder_L',-.4*tuck,0,-.15*tuck);rot('Shoulder_R',.6*tuck,0,.15*tuck);rot('Spine',-.10*tuck)
            elif name=='Reload':
                cup=math.sin(math.pi*t)
                rot('Shoulder_R',.55,0,-.2);rot('Forearm_R',-.8);rot('Shoulder_L',.7*cup,0,-.65*cup);rot('Forearm_L',-1.0*cup);rot('Head',.10*cup)
            elif name=='Fire':
                recoil=math.sin(math.pi*t)*.08
                rot('Shoulder_R',1.4-recoil,0,-.16);rot('Forearm_R',-.2);rot('Shoulder_L',.7,0,-.6);rot('Forearm_L',-.7);rot('Spine',recoil)
            for side in['L','R']:
                for i in range(4):rot(f'Finger{i}_{side}',.13 if name not in ('Idle','Walk','Run') else .03)
            for bone in rig.pose.bones:
                bone.keyframe_insert('rotation_euler',frame=frame,group=bone.name)
                if bone.name=='Hips':bone.keyframe_insert('location',frame=frame,group=bone.name)
        for curve in action.fcurves:
            for point in curve.keyframe_points:point.interpolation='LINEAR'
        track=rig.animation_data.nla_tracks.new();track.name=name
        strip=track.strips.new(name,0,action);strip.name=name
        rig.animation_data.action=None
    for bone in rig.pose.bones:bone.rotation_euler=(0,0,0);bone.location=(0,0,0);bone.scale=(1,1,1)


def build(hero,p,*,model=None,output=None):
    global MESHES,MATS,RIG
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for data in list(bpy.data.actions):bpy.data.actions.remove(data)
    MESHES=[];MATS={};RIG=armature()
    if model: model(hero,p)
    else: body(hero,p);head(hero,p)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in MESHES:obj.select_set(True)
    bpy.context.view_layer.objects.active=MESHES[0];bpy.ops.object.join();mesh=bpy.context.object;mesh.name='Authored_'+hero
    modifier=mesh.modifiers.new('Weighted deformation','ARMATURE');modifier.object=RIG;mesh.parent=RIG
    if hero=='ahsoka':
        for vertex in mesh.data.vertices:vertex.co.z*=.94
        bpy.context.view_layer.objects.active=RIG;RIG.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
        for bone in RIG.data.edit_bones:bone.head.z*=.94;bone.tail.z*=.94
        bpy.ops.object.mode_set(mode='OBJECT')
    animations(RIG,hero)
    bpy.context.scene.render.fps=FPS;bpy.context.scene.frame_start=0;bpy.context.scene.frame_end=120
    bpy.context.scene.frame_set(0)
    bpy.ops.object.select_all(action='SELECT')
    output=output or ROOT/'assets/models'/('showcase-'+hero+'.glb')
    options=dict(filepath=str(output),export_format='GLB',export_yup=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_frame_range=False,export_rest_position_armature=True,export_skins=True,export_materials='EXPORT',export_cameras=False,export_lights=False,export_extras=True)
    supported=bpy.ops.export_scene.gltf.get_rna_type().properties
    bpy.ops.export_scene.gltf(**{k:v for k,v in options.items() if k in supported})
    # Open reference eyelids; runtime drives these independent facial joints.
    raw=output.read_bytes();length=struct.unpack_from('<I',raw,12)[0]
    data=json.loads(raw[20:20+length]);lids={i for i,n in enumerate(data.get('nodes',[])) if n.get('name','').startswith('Eyelid_')}
    for i in lids:data['nodes'][i]['scale']=[1,.001,1]
    for animation in data.get('animations',[]):
        animation['channels']=[c for c in animation['channels'] if not(c['target']['node'] in lids and c['target']['path']=='scale')]
    if model:
        data['asset']['generator']='Blender / MPFB 2 / Battlefront 3 Model Lab'
        for material in data['materials']:
            if material.get('alphaMode')=='BLEND':
                material.update(alphaMode='MASK',alphaCutoff=.38)
    else: data['asset']['generator']='Original Outer Rim Blender showcase / Blender 4.3'
    encoded=json.dumps(data,separators=(',',':')).encode();encoded+=b' '*((-len(encoded))%4);binary=raw[20+length:]
    output.write_bytes(struct.pack('<III',0x46546c67,2,20+len(encoded)+len(binary))+struct.pack('<II',len(encoded),0x4e4f534a)+encoded+binary)
    print('SHOWCASE',hero,len(mesh.data.vertices),len(mesh.data.polygons),output.stat().st_size,flush=True)

if __name__=='__main__':
    for hero,profile in CAST.items():build(hero,profile)
