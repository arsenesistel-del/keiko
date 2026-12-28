# 景 L'atelier des décors : matières, volumes, arbres, toits, eau, lumière, caméra et rendu en couches.
# x à droite, y vers le fond, z vers le haut. Le renard se tient à l'origine ; 1 unité = 200 px de l'image finale (960 × 480).
import bpy, math, random, json, os, sys, time
import numpy as np
from mathutils import Vector, noise
PI=math.pi; sin,cos=math.sin,math.cos
OUT='/tmp/b/out'; os.makedirs(OUT,exist_ok=True)
S=None; COUCHE='scene'; POINTS={}; R=random.Random(1); NR=np.random.default_rng(1)

def neuf(graine=1):
    global S,R,NR,COUCHE
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S=bpy.context.scene; R=random.Random(graine); NR=np.random.default_rng(graine); POINTS.clear(); _M.clear(); COUCHE='scene'
    w=bpy.data.worlds.new('w'); S.world=w
    for c in('fond','scene','avant'): S.collection.children.link(bpy.data.collections.new(c))
    cam=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',cam); S.collection.objects.link(o); S.camera=o
    o.location=(0,-9,.9); o.rotation_euler=(PI/2,0,0); cam.sensor_width=36; cam.lens=36*9/4.8; cam.shift_y=-(240-198)/960; cam.clip_end=2000
    cam.dof.use_dof=True; cam.dof.focus_distance=9.3; cam.dof.aperture_fstop=1.1
def flou(f): S.camera.data.dof.aperture_fstop=f
def couche(c):
    global COUCHE; COUCHE=c
def pose(o):
    bpy.data.collections[COUCHE].objects.link(o); return o
def point(nom,loc):
    x,y,z=loc; d=y+9; POINTS.setdefault(nom,[]).append([round(480+x/d*1800,1),round(198-(z-.9)/d*1800,1),round(9/d,3)])

# ——— matières
_M={}
def hexa(c,a=1):
    c=c.lstrip('#'); v=[int(c[i:i+2],16)/255 for i in(0,2,4)]
    return tuple((x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4) for x in v)+(a,)
def mat(c,rough=.6,metal=0,var=.18,ech=6,bump=.15,emit=0,emitc=None,trans=0,sss=0,alpha=1,coat=0,sheen=0,c2=None,etire=(1,1,1),spec=.4,ior=None):
    k=(c,rough,metal,var,ech,bump,emit,emitc,trans,sss,alpha,coat,sheen,c2,etire,spec,ior)
    if k in _M: return _M[k]
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    p=n.get('Principled BSDF')
    I=p.inputs
    I['Roughness'].default_value=rough; I['Metallic'].default_value=metal; I['Specular IOR Level'].default_value=spec
    if trans: I['Transmission Weight'].default_value=trans
    if ior: I['IOR'].default_value=ior
    if sss: I['Subsurface Weight'].default_value=sss; I['Subsurface Scale'].default_value=.12
    if alpha<1: I['Alpha'].default_value=alpha
    if coat: I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.12
    if sheen: I['Sheen Weight'].default_value=sheen
    if emit: I['Emission Color'].default_value=hexa(emitc or c); I['Emission Strength'].default_value=emit
    if var or bump or c2:
        t=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=etire; l.new(t.outputs['Object'],mp.inputs[0])
        z=n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=ech; z.inputs['Detail'].default_value=6; z.inputs['Roughness'].default_value=.62; l.new(mp.outputs[0],z.inputs['Vector'])
        r=n.new('ShaderNodeValToRGB'); l.new(z.outputs[0],r.inputs[0]); a=hexa(c); b=hexa(c2) if c2 else tuple(min(1,x*(1+var*1.6)) for x in a[:3])+(1,)
        r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.68
        r.color_ramp.elements[0].color=tuple(x*(1-var) for x in a[:3])+(1,); r.color_ramp.elements[1].color=b
        l.new(r.outputs[0],I['Base Color'])
        if bump:
            u=n.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.05; l.new(z.outputs[0],u.inputs['Height']); l.new(u.outputs[0],I['Normal'])
    else: I['Base Color'].default_value=hexa(c)
    _M[k]=m; return m
def lueur(c,f=5): 
    k=('e',c,f)
    if k in _M: return _M[k]
    m=bpy.data.materials.new('e'); m.use_nodes=True; n=m.node_tree.nodes; n.clear(); e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=hexa(c); e.inputs[1].default_value=f
    o=n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(e.outputs[0],o.inputs[0]); _M[k]=m; return m
def bois(c,c2=None,sens='x',rough=.55,coat=0): return mat(c,rough,0,.3,3,.25,c2=c2,etire={'x':(.6,9,9),'y':(9,.6,9),'z':(9,9,.6)}[sens],coat=coat)
def feuille(c,c2=None,tr=.35):
    k=('f',c,c2,tr)
    if k in _M: return _M[k]
    m=bpy.data.materials.new('f'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear()
    g=n.new('ShaderNodeNewGeometry'); r=n.new('ShaderNodeValToRGB'); l.new(g.outputs['Random Per Island'],r.inputs[0]); r.color_ramp.elements[0].color=hexa(c); r.color_ramp.elements[1].color=hexa(c2 or c)
    d=n.new('ShaderNodeBsdfDiffuse'); t=n.new('ShaderNodeBsdfTranslucent'); x=n.new('ShaderNodeMixShader'); x.inputs[0].default_value=tr
    l.new(r.outputs[0],d.inputs[0]); l.new(r.outputs[0],t.inputs[0]); l.new(d.outputs[0],x.inputs[1]); l.new(t.outputs[0],x.inputs[2])
    o=n.new('ShaderNodeOutputMaterial'); l.new(x.outputs[0],o.inputs[0]); _M[k]=m; return m
def eau(c='#0a3040',vague=.12,ech=3,rough=.04,etire=(1,3.2,1),metal=0):
    m=bpy.data.materials.new('eau'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=n['Principled BSDF']; p.inputs['Base Color'].default_value=hexa(c); p.inputs['Roughness'].default_value=rough; p.inputs['IOR'].default_value=1.33; p.inputs['Specular IOR Level'].default_value=.8; p.inputs['Metallic'].default_value=metal
    t=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=etire; z=n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=ech; z.inputs['Detail'].default_value=3; u=n.new('ShaderNodeBump'); u.inputs['Strength'].default_value=vague; u.inputs['Distance'].default_value=.1
    l.new(t.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],z.inputs['Vector']); l.new(z.outputs[0],u.inputs['Height']); l.new(u.outputs[0],p.inputs['Normal']); return m

# ——— volumes
def maille(vs,fs,m,lisse=False,nom='o',mi=None):
    me=bpy.data.meshes.new(nom); me.from_pydata([tuple(map(float,v)) for v in vs] if not isinstance(vs,np.ndarray) else vs.tolist(),[],fs if not isinstance(fs,np.ndarray) else fs.tolist()); 
    for q in (m if isinstance(m,(list,tuple)) else [m]): me.materials.append(q)
    if mi is not None: me.polygons.foreach_set('material_index',mi)
    if lisse: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    me.update(); return pose(bpy.data.objects.new(nom,me))
def biseau(o,b,seg=2):
    if b: q=o.modifiers.new('b','BEVEL'); q.width=b; q.segments=seg; q.limit_method='ANGLE'
    return o
def boite(x,y,z,l,p,h,m,b=.015,rz=0,rx=0,ry=0):
    """Posée : z est le bas."""
    v=[(a*l/2,c*p/2,d*h) for d in(0,1) for a,c in((-1,-1),(1,-1),(1,1),(-1,1))]
    o=maille(v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m); o.location=(x,y,z); o.rotation_euler=(rx,ry,rz); return biseau(o,min(b,l/3,p/3,h/3))
def tube(pts,r,m,n=12,ferme=False,lisse=True):
    """Un tuyau le long de points ; r : nombre ou liste."""
    P=[Vector(p) for p in pts]; k=len(P); rs=r if hasattr(r,'__len__') else [r]*k; V=[];F=[]
    a=None
    for i in range(k):
        t=(P[(i+1)%k]-P[i-1]) if ferme else P[min(k-1,i+1)]-P[max(0,i-1)]; t.normalize()
        if a is None:
            a=t.cross(Vector((0,0,1))); a=a if a.length>.2 else t.cross(Vector((0,1,0)))
        a=(a-t*a.dot(t)).normalized(); b=a.cross(t).normalized()
        for j in range(n): q=2*PI*j/n; V.append(P[i]+a*cos(q)*rs[i]+b*sin(q)*rs[i])
    for i in range(k if ferme else k-1):
        for j in range(n): F.append((i*n+j,i*n+(j+1)%n,((i+1)%k)*n+(j+1)%n,((i+1)%k)*n+j))
    if not ferme: F+= [tuple(range(n))[::-1],tuple((k-1)*n+j for j in range(n))]
    return maille(V,F,m,lisse)
def cyl(x,y,z,r,h,m,r2=None,n=24): return tube([(x,y,z),(x,y,z+h)],[r,r if r2 is None else r2],m,n)
def tour(prof,x,y,z,m,n=32):
    """Un objet de révolution : profil [(rayon, hauteur)]."""
    V=[];F=[];k=len(prof)
    for r,h in prof:
        for j in range(n): V.append((x+cos(2*PI*j/n)*r,y+sin(2*PI*j/n)*r,z+h))
    for i in range(k-1):
        for j in range(n): F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    F+=[tuple(range(n))[::-1],tuple((k-1)*n+j for j in range(n))]
    return maille(V,F,m,True)
def boule(x,y,z,r,m,sub=3,bosse=0,ech=2,aplat=(1,1,1)):
    import bmesh; b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=sub,radius=1); g=R.random()*99
    for v in b.verts:
        q=v.co.copy(); d=1+bosse*noise.fractal(q*ech+Vector((g,g,g)),.6,2.1,4) if bosse else 1
        v.co=Vector((q.x*aplat[0],q.y*aplat[1],q.z*aplat[2]))*d*r
    me=bpy.data.meshes.new('s'); b.to_mesh(me); b.free(); me.materials.append(m); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); o=pose(bpy.data.objects.new('s',me)); o.location=(x,y,z); return o
def rocher(x,y,z,r,m,aplat=(1.2,1,.75)): return boule(x,y,z,r,m,4,.55,1.1,aplat)
def fbm(X,Y,oct=6,g=0,crete=False):
    r=np.zeros_like(X); a=1.; f=1.; T=0
    q=np.random.default_rng(900+g)
    for o in range(oct):
        G=q.random((64,64)); x=X*f+17.3*o; y=Y*f+9.1*o; xi=np.floor(x).astype(int); yi=np.floor(y).astype(int); u=x-xi; v=y-yi; u=u*u*(3-2*u); v=v*v*(3-2*v)
        n=(G[xi%64,yi%64]*(1-u)+G[(xi+1)%64,yi%64]*u)*(1-v)+(G[xi%64,(yi+1)%64]*(1-u)+G[(xi+1)%64,(yi+1)%64]*u)*v
        if crete: n=1-abs(n*2-1)
        r+=a*n; T+=a; a*=.5; f*=2.03
    return r/T
def terrain(x0,x1,y0,y1,f,m,nx=160,ny=120,lisse=True):
    """f(X,Y) → Z, sur une grille."""
    X,Y=np.meshgrid(np.linspace(x0,x1,nx),np.linspace(y0,y1,ny)); Z=f(X,Y)*np.ones_like(X)
    V=np.stack([X,Y,Z],-1).reshape(-1,3); i=np.arange(nx*ny).reshape(ny,nx); F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    return maille(V,F,m,lisse)
def quads(C,taille,m,normales=None,allonge=1.,plie=True):
    """Des milliers de petites feuilles, en un seul maillage. C : (n,3)."""
    n=len(C); N=NR.normal(size=(n,3)) if normales is None else normales+NR.normal(size=(n,3))*.55; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    A=np.cross(N,NR.normal(size=(n,3))); A/=np.linalg.norm(A,axis=1,keepdims=True)+1e-9; B=np.cross(N,A)
    s=(taille*(.6+.8*NR.random(n)))[:,None]; a=A*s*allonge; b=B*s*.6
    V=np.stack([C-a,C-b,C+a,C+b],1).reshape(-1,3); F=np.arange(n*4).reshape(n,4)
    return maille(V,F,m)
def touffes(centres,densite,taille,m,coquille=.55,allonge=1.,sens=1):
    """Feuillage : une boule de feuilles par centre (x,y,z,rx,ry,rz)."""
    Cs=[];Ns=[]
    for x,y,z,a,b,c in centres:
        n=int(densite*(a*b*c)**(2/3)); d=NR.normal(size=(n,3)); d/=np.linalg.norm(d,axis=1,keepdims=True); q=(coquille+(1-coquille)*NR.random(n)**.5)[:,None]*(1+.16*np.sin(d[:,:1]*9+x*7)*np.cos(d[:,1:2]*8+z*5))
        Cs.append(np.array([x,y,z])+d*q*np.array([a,b,c])); Ns.append(d)
    return quads(np.concatenate(Cs),taille,m,np.concatenate(Ns),allonge)
def herbe(n,x0,x1,y0,y1,h,m,sol=lambda x,y:x*0,l=.012,garde=None,vent=.35):
    X=NR.uniform(x0,x1,n); Y=NR.uniform(y0,y1,n)
    if garde is not None: k=garde(X,Y); X,Y=X[k],Y[k]
    n=len(X); Z=sol(X,Y); a=NR.uniform(0,2*PI,n); H=h*(.5+NR.random(n)*.8); dx=NR.normal(size=n)*vent*H; dy=NR.normal(size=n)*vent*H; u=np.cos(a)*l; v=np.sin(a)*l
    P=lambda x,y,z:np.stack([x,y,z],-1)
    V=np.stack([P(X-u,Y-v,Z),P(X+u,Y+v,Z),P(X+u*.7+dx*.35,Y+v*.7+dy*.35,Z+H*.55),P(X-u*.7+dx*.35,Y-v*.7+dy*.35,Z+H*.55),P(X+dx,Y+dy,Z+H)],1).reshape(-1,3)
    i=np.arange(n)*5; F=[tuple(q) for q in np.stack([i,i+1,i+2,i+3],-1).tolist()]+[tuple(q) for q in np.stack([i+3,i+2,i+4],-1).tolist()]
    return maille(V,F,m)
def toit(x,y,z,l,p,h,m,faite=None,releve=.12,creux=1.7,tuile=26,ondes=.012,ep=.03,rz=0,bord=None):
    """Un toit japonais à quatre pans : l × p au bord, `faite` la longueur de l'arête."""
    f=(l-p)*.75 if faite is None else faite; f=max(.02,f); V=[];F=[]
    for cote in range(4):
        long_=cote%2==0; W,D=(l,p) if long_ else (p,l); rg=f if long_ else .01; sgn=-1 if cote<2 else 1
        nu=max(24,int(tuile*W*4)); nv=14; b=len(V)
        for j in range(nv+1):
            v=j/nv
            for i in range(nu+1):
                u=i/nu*2-1; a=u*(rg/2+(W/2-rg/2)*v); 
                d=(D/2*v) if long_ else (f/2+(l/2-f/2)*v)
                zz=h*(1-v)**creux+releve*abs(u)**5*v**2+ondes*cos(a*tuile*2*PI/2)*(v>0)
                V.append((a,sgn*d,zz) if long_ else (sgn*d,a,zz))
        for j in range(nv):
            for i in range(nu): q=(b+j*(nu+1)+i,b+j*(nu+1)+i+1,b+(j+1)*(nu+1)+i+1,b+(j+1)*(nu+1)+i); F.append(q)
    o=maille(V,F,m,True); o.location=(x,y,z); o.rotation_euler=(0,0,rz); q=o.modifiers.new('s','SOLIDIFY'); q.thickness=ep; q.offset=0
    c=bord or m; a=Vector((x,y,z)); 
    rot=lambda q:a+Vector((q[0]*cos(rz)-q[1]*sin(rz),q[0]*sin(rz)+q[1]*cos(rz),q[2]))
    tube([rot((-f/2-.02,0,h+.02)),rot((f/2+.02,0,h+.02))],.03+ep*.5,c,8)
    for sx in(-1,1):
        for sy in(-1,1):
            pts=[]
            for j in range(12): v=j/11; pts.append(rot((sx*(f/2+(l/2-f/2)*v),sy*p/2*v,h*(1-v)**creux+releve*v**2+.018)))
            tube(pts,.018+ep*.3,c,8)
    return o
def torii(x,y,z,s,m,noir=None,rz=0,plaque=False):
    noir=noir or mat('#1a1416',.5); c,sn=cos(rz),sin(rz); g=lambda a,b,h:(x+(a*c-b*sn)*s,y+(a*sn+b*c)*s,z+h*s)
    for q in(-1,1):
        tube([g(q*.56,0,0),g(q*.5,0,1.32)],[.062*s,.052*s],m,20); tube([g(q*.563,0,0),g(q*.555,0,.16)],[.075*s,.07*s],noir,20)
    def arc(w,h,e,p,mm,cb=.09):
        V=[];F=[];n=24
        for i in range(n+1):
            u=i/n*2-1; zz=h+cb*abs(u)**2.6; k=1+.04*(u*u)
            for a,b in((-1,0),(1,0),(1,1),(-1,1)): V.append(g(u*w*(k if b else .97),a*p*(1.15 if b else 1),zz+b*e))
        for i in range(n):
            for j in range(4): F.append((i*4+j,(i+1)*4+j,(i+1)*4+(j+1)%4,i*4+(j+1)%4))
        F+=[(0,1,2,3),(n*4+3,n*4+2,n*4+1,n*4)]
        return biseau(maille(V,F,mm),.006*s)
    arc(.86,1.32,.075,.07,m); arc(.92,1.4,.05,.1,noir)
    o=boite(0,0,0,1.36*s,.07*s,.085*s,m,.006); o.location=g(0,0,1.05); o.rotation_euler=(0,0,rz)
    for q in(-1,1):
        o=boite(0,0,0,.07*s,.1*s,.03*s,noir,.004); o.location=g(q*.56,0,1.13); o.rotation_euler=(0,0,rz)
    o=boite(0,0,0,.13*s,.05*s,.2*s,mat('#c8982e',.35,.8) if plaque else m,.005); o.location=g(0,-.01,1.13); o.rotation_euler=(0,0,rz)
# ——— lumière
def ciel(cs,force=1,horizon=.0):
    """cs : [(hauteur du regard de -1 à 1, couleur)]"""
    n=S.world.node_tree.nodes if S.world.use_nodes else (setattr(S.world,'use_nodes',True) or S.world.node_tree.nodes); l=S.world.node_tree.links; n.clear()
    t=n.new('ShaderNodeTexCoord'); s=n.new('ShaderNodeSeparateXYZ'); mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; mr.inputs[2].default_value=1; r=n.new('ShaderNodeValToRGB'); b=n.new('ShaderNodeBackground'); o=n.new('ShaderNodeOutputWorld')
    l.new(t.outputs['Generated'],s.inputs[0]); l.new(s.outputs[2],mr.inputs[0]); l.new(mr.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs[0]); b.inputs[1].default_value=force; l.new(b.outputs[0],o.inputs[0])
    cs=[(h if h<=0 or h>=1 else h*.28,c) for h,c in cs]
    e=r.color_ramp.elements; r.color_ramp.interpolation='EASE'
    while len(e)<len(cs): e.new(.5)
    for q,(h,c) in zip(e,sorted(cs)): q.position=(h+1)/2; 
    for q,(h,c) in zip(e,sorted(cs)): q.position=(h+1)/2; q.color=hexa(c)
def soleil(dirx,diry,haut,c='#fff2d8',f=4,ang=2):
    d=bpy.data.lights.new('s','SUN'); d.energy=f; d.color=hexa(c)[:3]; d.angle=math.radians(ang); o=bpy.data.objects.new('s',d); S.collection.objects.link(o); o.rotation_euler=Vector((-dirx,-diry,-haut)).to_track_quat('-Z','Y').to_euler(); return o
def lampe(x,y,z,c,w,r=.1):
    d=bpy.data.lights.new('l','POINT'); d.energy=w; d.color=hexa(c)[:3]; d.shadow_soft_size=r; o=bpy.data.objects.new('l',d); S.collection.objects.link(o); o.location=(x,y,z); return o
def panneau(x,y,z,vers,l,h,c,w):
    d=bpy.data.lights.new('a','AREA'); d.shape='RECTANGLE'; d.size=l; d.size_y=h; d.energy=w; d.color=hexa(c)[:3]; o=bpy.data.objects.new('a',d); S.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(Vector(vers)-Vector((x,y,z))).to_track_quat('-Z','Y').to_euler(); return o
def brume(c,dens,y0=8,y1=80,haut=8):
    m=bpy.data.materials.new('v'); m.use_nodes=True; n=m.node_tree.nodes; n.clear(); v=n.new('ShaderNodeVolumePrincipled'); v.inputs['Color'].default_value=hexa(c); v.inputs['Density'].default_value=dens; o=n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(v.outputs[0],o.inputs['Volume'])
    return boite(0,(y0+y1)/2,-1,200,y1-y0,haut,m,0)
def etoiles(n,dist=300,taille=(.12,.5),c=('#ffffff','#cfe0ff','#ffe8c8')):
    for k,q in enumerate(c):
        P=[];m=n//len(c)
        for _ in range(m):
            x=R.uniform(-.3,.3)*dist*1.1; z=R.uniform(-.02,.13)*dist; P.append((x,dist,z,R.uniform(*taille)*R.random()))
        V=[];F=[]
        for x,y,z,s in P:
            b=len(V); V+=[(x-s,y,z),(x,y,z-s),(x+s,y,z),(x,y,z+s)]; F.append((b,b+1,b+2,b+3))
        maille(V,F,lueur(q,3))
def lanterne(x,y,z,r,c='#ff5a2a',f=6,lum=8,h=1.25,texte=None):
    """Une lanterne de papier, côtelée, allumée."""
    n=26; prof=[(r*(.45+.55*sin(PI*(i/n)*.86+.22))*(1+.022*sin(i*2.6)),(i/n-.5)*r*2*h) for i in range(n+1)]
    m=mat(c,.7,0,.1,4,0,emit=f*.16,emitc=c); o=tour(prof,x,y,z,m,28); k=mat('#1a1214',.4)
    cyl(x,y,z+r*h*.96,r*.46,r*.14,k); cyl(x,y,z-r*h*1.08,r*.46,r*.14,k)
    if lum: lampe(x,y-r*1.7,z-r*.4,c,lum,r)
    point('lumiere',(x,y,z)); return o
def ishidoro(x,y,z,s,m,allume='#ffb84a'):
    tour([(.2*s,0),(.21*s,.06*s),(.13*s,.1*s),(.08*s,.16*s),(.075*s,.48*s),(.13*s,.54*s),(.19*s,.6*s),(.19*s,.64*s)],x,y,z,m,6)
    for a in range(4): q=a*PI/2+PI/4; boite(x+cos(q)*.13*s,y+sin(q)*.13*s,z+.64*s,.045*s,.045*s,.2*s,m,.004)
    boite(x,y,z+.67*s,.13*s,.13*s,.14*s,lueur(allume,9),.01); lampe(x,y-.25*s,z+.72*s,allume,6*s*s,.05)
    toit(x,y,z+.84*s,.56*s,.56*s,.16*s,m,.02,.05*s,1.5,1,0,.03*s); boule(x,y,z+1.03*s,.045*s,m,2); point('lumiere',(x,y,z+.74*s))
def arbre(x,y,z,h,tronc,branches=6,pench=0,ep=.09,etale=.8):
    """Un tronc qui se divise ; rend le bout des branches."""
    B=[]
    def pousse(p,d,l,e,n):
        pts=[p];rs=[e];q=Vector(p);v=Vector(d).normalized()
        for i in range(6):
            v=(v+Vector((R.uniform(-.22,.22),R.uniform(-.22,.22),R.uniform(-.06,.16)))).normalized(); q=q+v*l/6; pts.append(q.copy()); rs.append(e*(1-.09*(i+1)))
        tube(pts,rs,tronc,10)
        if n==0: B.append(q.copy()); return
        for i in range(2 if n<2 else 3):
            a=R.uniform(0,2*PI); w=(v*.75+Vector((cos(a),sin(a)*.7,R.uniform(.05,.5)))*etale).normalized(); pousse(q,w,l*R.uniform(.6,.82),rs[-1]*.72,n-1)
    pousse((x,y,z),(pench,0,1),h*.45,ep,branches); return B
def cerisier(x,y,z,h,branches=2,cs=('#ffb4cc','#ffe4ee'),pench=0,dens=2600,taille=.035,r=.5,ep=.1):
    B=arbre(x,y,z,h,mat('#3a2620',.85,0,.4,8,.6),branches,pench,ep); r*=h/2.6
    touffes([(b.x,b.y,b.z,r*R.uniform(.8,1.3),r*R.uniform(.7,1.1),r*R.uniform(.5,.8)) for b in B],dens,taille,feuille(*cs,.45),.35)
def pin(x,y,z,h,sens=1,cs=('#1c4a2c','#3f7a3c'),dens=5200,taille=.03):
    pts=[Vector((x,y,z))]; 
    for i in range(1,9): u=i/8; pts.append(Vector((x+sens*sin(u*4.2)*.16*h,y,z+u*h*.92)))
    tube(pts,[.075*h*(1-.075*i) for i in range(9)],mat('#4a2e22',.9,0,.45,9,.8),12); C=[]
    for i,(u,l) in enumerate([(.42,.55),(.55,-.5),(.68,.4),(.78,-.36),(.88,.22),(1,0)]):
        p=pts[int(u*8)]; q=p+Vector((sens*l*h*.8,R.uniform(-.1,.1)*h,.05*h)); tube([p,(p+q)/2+Vector((0,0,-.02*h)),q],[.03*h,.024*h,.012*h],mat('#4a2e22',.9,0,.45,9,.8),8)
        w=.3*h*(1.15-u*.45); C+=[(q.x,q.y,q.z+.03*h,w,w*.7,.085*h),(q.x-sens*l*.2*h,q.y-.05,q.z+.07*h,w*.7,w*.5,.075*h)]
    touffes(C,dens,taille,feuille(*cs,.15),.3,1.6)
def sapin(x,y,z,h,cs=('#16382c','#2c5a40'),neige=None,n=1500,taille=.05):
    n=int(n*1.7); taille*=.62
    cyl(x,y,z,.03*h,h*.3,mat('#3a261c',.9)); C=[];N=[]
    for i in range(n):
        u=NR.random()**.8; k=1-(u*7%1)*.55; a=NR.uniform(0,2*PI); r=.27*h*(1-u)*k+.01*h; C.append((x+cos(a)*r,y+sin(a)*r,z+h*(.14+u*.86)-r*.32)); N.append((cos(a),sin(a),.9))
    C=np.array(C);N=np.array(N); 
    if neige: k=NR.random(n)<neige; quads(C[k]+[0,0,.02*h],taille*1.15*h/2,feuille('#dfeaf6','#ffffff',.2),N[k],1.3); C,N=C[~k],N[~k]
    quads(C,taille*h/2,feuille(*cs,.12),N,1.6)
def nuages(cs,m,res=.12):
    """Des boules fondues ensemble : [(x,y,z,r)]"""
    mb=bpy.data.metaballs.new('n'); mb.resolution=res; mb.render_resolution=res; mb.threshold=.35
    for x,y,z,r in cs: e=mb.elements.new(); e.co=(x,y,z); e.radius=r*1.55
    mb.materials.append(m); o=pose(bpy.data.objects.new('n%d'%R.randrange(10**9),mb)); return o
def nuee(x,y,z,l,h,c='#ffffff',o='#b8a8c8',g=1,a=.95,f=1.,emit=.9):
    """Un nuage peint : une image de bruit, éclairée d'en haut, sur un plan face à la caméra."""
    W,H=384,192; X,Y=np.meshgrid(np.linspace(0,4*max(1,l/h/2),W),np.linspace(0,4,H)); n=fbm(X+g*3.1,Y+g*1.7,6,40+g); u=np.linspace(-1,1,W)[None]; v=np.linspace(-1,1,H)[:,None]
    e=1-np.abs(u)**2.2-np.where(v<0,np.abs(v+.25)*1.15,np.abs(v*.9))**1.7; d=np.clip((n-.5)*2.6+e*1.15-.35,0,1); 
    om=np.clip((np.roll(d,-9,0)-d)*1.6+.5+v*.32,0,1)[...,None]; A,B=[np.array(hexa(q)[:3]) for q in(c,o)]; rgb=B+(A-B)*om; al=np.clip(d*1.5,0,1)**1.3*a
    im=bpy.data.images.new('n',W,H,alpha=True,float_buffer=True); im.colorspace_settings.name='Non-Color'; im.pixels.foreach_set(np.concatenate([rgb,al[...,None]],-1).astype(np.float32).ravel()); im.pack()
    m=bpy.data.materials.new('n'); m.use_nodes=True; nn=m.node_tree.nodes; ll=m.node_tree.links; nn.clear(); t=nn.new('ShaderNodeTexImage'); t.image=im; t.extension='CLIP'; em=nn.new('ShaderNodeEmission'); em.inputs[1].default_value=emit; tr=nn.new('ShaderNodeBsdfTransparent'); mx=nn.new('ShaderNodeMixShader'); ou=nn.new('ShaderNodeOutputMaterial'); ll.new(t.outputs[0],em.inputs[0]); ll.new(t.outputs[1],mx.inputs[0]); ll.new(tr.outputs[0],mx.inputs[1]); ll.new(em.outputs[0],mx.inputs[2]); ll.new(mx.outputs[0],ou.inputs[0])
    ob=maille([(x-l/2,y,z-h/2),(x+l/2,y,z-h/2),(x+l/2,y,z+h/2),(x-l/2,y,z+h/2)],[(0,1,2,3)],m); uv=ob.data.uv_layers.new(); 
    for i,q in enumerate(((0,0),(1,0),(1,1),(0,1))): uv.data[i].uv=q
    ob.visible_shadow=False; return ob
def texte(t,x,y,z,s,m,ep=.02,rz=0,vertical=False,police='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',biseau_=.004):
    f=bpy.data.fonts.load(police,check_existing=True)
    for i,ch in enumerate(t if vertical else [t]):
        c=bpy.data.curves.new('t','FONT'); c.body=ch; c.font=f; c.size=s; c.extrude=ep; c.bevel_depth=biseau_; c.align_x='CENTER'; c.align_y='CENTER'; c.materials.append(m)
        o=pose(bpy.data.objects.new('t',c)); o.location=(x,y,z-(i*s*1.08 if vertical else 0)); o.rotation_euler=(PI/2,0,rz)
def neon(pts,c,f=14,r=.018,ferme=False): return tube(pts,r,lueur(c,f),8,ferme)
def cercle(x,y,z,r,n=40,plan='xz'): return [(x+cos(2*PI*i/n)*r,y,z+sin(2*PI*i/n)*r) if plan=='xz' else (x+cos(2*PI*i/n)*r,y+sin(2*PI*i/n)*r,z) for i in range(n)]

# ——— rendu
def rendre(nom,q=1.,spp=40,expo=0.,look=None,couches=('fond','scene','avant'),contraste=None):
    S.render.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=True; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.max_bounces=6; c.diffuse_bounces=3; c.glossy_bounces=3; c.transmission_bounces=4; c.volume_bounces=0; c.transparent_max_bounces=8; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=6
    S.render.resolution_x=int(1920*q); S.render.resolution_y=int(960*q); S.render.use_persistent_data=True
    for v in('AgX','Filmic','Standard'):
        try: S.view_settings.view_transform=v; break
        except TypeError: pass
    look=look or 'AgX - Medium High Contrast'
    if look:
        try: S.view_settings.look=look
        except TypeError: print('look?')
    S.view_settings.exposure=expo; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
    t0=time.time()
    for k in couches:
        if k!='fond' and not len(bpy.data.collections[k].objects): continue
        for q2 in('fond','scene','avant'):
            for o in bpy.data.collections[q2].objects: o.visible_camera=(q2==k)
        S.render.film_transparent=(k!='fond'); S.render.filepath=f'{OUT}/{nom}-{k}.png'; bpy.ops.render.render(write_still=True)
    json.dump(POINTS,open(f'{OUT}/{nom}.json','w')); print('RENDU',nom,round(time.time()-t0),'s',flush=True)
def etalonner(im,sat=1.22,con=1.1,halo=.5):
    """Couleurs plus franches et halo autour des lumières (l'alpha reste)."""
    from PIL import Image,ImageFilter
    a=np.asarray(im.convert('RGBA')).astype(np.float32)/255; r=a[...,:3]; g=(r@np.array([.3,.59,.11],np.float32))[...,None]; r=np.clip(g+(r-g)*sat,0,1); r=np.clip(.45+(r-.45)*con,0,1)
    b=np.clip(r-.8,0,1)*5*a[...,3:]; f=Image.fromarray((np.clip(b,0,1)*255).astype(np.uint8)); w,h=f.size; F=0
    for q in(.006,.02,.05): F=F+np.asarray(f.resize((w//4,h//4)).filter(ImageFilter.GaussianBlur(q*w/4)).resize((w,h),Image.BILINEAR)).astype(np.float32)/255
    F=F*halo/3; r=1-(1-r)*(1-F); al=np.clip(np.maximum(a[...,3],F.max(-1)*.85*(a[...,3]<1)),0,1) if halo else a[...,3]
    return Image.fromarray((np.concatenate([r,al[...,None]],-1)*255+.5).astype(np.uint8),'RGBA')
def planche(nom):
    from PIL import Image
    a=Image.open(f'{OUT}/{nom}-fond.png').convert('RGBA'); a=etalonner(a)
    for k in('scene','avant'):
        p=f'{OUT}/{nom}-{k}.png'
        if os.path.exists(p): i=Image.open(p); i=i.resize(a.size) if i.size!=a.size else i; a.alpha_composite(etalonner(i))
    a.convert('RGB').save(f'{OUT}/_{nom}.png')
