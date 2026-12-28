"""Planches : des volumes rendus image par image, puis ramenés à la grille fine du renard (2 points par pixel du décor).
Une unité Blender = 10 pixels du décor, donc 20 points."""
from k import *
import sys, k as _k
from PIL import Image, ImageFilter
SORTIE='/home/user/keiko/public/planches'; os.makedirs(SORTIE,exist_ok=True)
def scene(l,h,cz=0.,cx=0.,exp=0.,ref='#8a90b8',amb=.55):
    """Une scène vide vue de face, sans perspective : l × h points, centrée en (cx, cz)."""
    global S,R
    neuf(3); S=_k.S; R=_k.R; S.camera.data.type='ORTHO'; S.camera.data.ortho_scale=max(l,h)/20; S.camera.location=(cx,-40,cz); S.camera.rotation_euler=(PI/2,0,0); S.camera.data.dof.use_dof=False; S.camera.data.clip_start=.1; S.camera.data.clip_end=200; S.camera.data.shift_x=0; S.camera.data.shift_y=0
    S.render.resolution_x=l*2; S.render.resolution_y=h*2; S.render.resolution_percentage=100; ciel([(-1,ref),(0,ref),(1,ref)],amb); S.view_settings.exposure=exp; couche('scene')
def eclairer(cle='#fff0d8',f=3.2,contre='#9ad8ff',fc=4.,x=-.6): soleil(x,-.8,.9,cle,f,4); soleil(-x*1.2,.9,.7,contre,fc,4)
def tirer(plan=None,spp=20):
    """Rend l'image ; plan='derriere' ou 'devant' : seulement ce qui est au-delà ou en deçà du renard (y=0)."""
    S.render.engine='CYCLES'; c=S.cycles; c.samples=spp; c.use_denoising=True; c.use_adaptive_sampling=True; c.adaptive_threshold=.05; c.max_bounces=4; c.diffuse_bounces=2; c.glossy_bounces=2; c.transparent_max_bounces=8; c.device='CPU'
    S.camera.data.clip_start=39.7 if plan=='derriere' else .1; S.camera.data.clip_end=40.5 if plan=='devant' else 200
    S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.render.film_transparent=True; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.render.filepath=f'/tmp/b/out/_t{os.getpid()}.png'
    sys.stdout.flush(); fd=os.dup(1); n=os.open(os.devnull,os.O_WRONLY); os.dup2(n,1); bpy.ops.render.render(write_still=True); os.dup2(fd,1); os.close(fd); os.close(n)
    return Image.open(S.render.filepath).convert('RGBA').copy()
def pixels(im,bord='#1a1020',sat=1.3,con=1.12,tons=40,contour=True,seuil=.42,avec=None):
    """À la grille fine : on réduit de moitié, on tranche le bord, on cerne d'un trait sombre."""
    a=np.asarray(im).astype(np.float32)/255; h,w=a.shape[0]//2,a.shape[1]//2; p=a.copy(); p[...,:3]*=p[...,3:]; p=p[:h*2,:w*2].reshape(h,2,w,2,4).mean((1,3)); al=p[...,3]; c=p[...,:3]/np.maximum(al,.02)[...,None]
    g=(c@np.array([.3,.59,.11]))[...,None]; c=np.clip(g+(c-g)*sat,0,1); c=np.clip(.45+(c-.45)*con,0,1); m=al>seuil
    if contour:
        
        if avec is not None: z=np.asarray(avec).astype(np.float32)[...,3]/255; M=m|(z[:h*2,:w*2].reshape(h,2,w,2).mean((1,3))>.25)
        else: M=m
        q=np.pad(M,1); dedans=m&~(q[:-2,1:-1]&q[2:,1:-1]&q[1:-1,:-2]&q[1:-1,2:]); b=np.array(hexa(bord)[:3]); lum=g[...,0]; e=dedans&(lum<.93); c[e]=c[e]*.42+b*.18
    c=np.round(c*tons)/tons
    return Image.fromarray((np.concatenate([np.clip(c,0,1),m[...,None].astype(np.float32)],-1)*255+.5).astype(np.uint8),'RGBA')
def ranger(nom,images,cols=None,q=90):
    """Les images en damier -> public/planches/<nom>.webp. Toutes de la même taille."""
    n=len(images); cols=cols or int(math.ceil(n**.5)); w,h=images[0].size; f=Image.new('RGBA',(w*cols,h*((n+cols-1)//cols)))
    for i,x in enumerate(images): f.paste(x,(i%cols*w,i//cols*h))
    f.save(f'{SORTIE}/{nom}.webp',quality=q,alpha_quality=100,method=6,exact=False); f.save(f'/tmp/b/out/pl-{nom}.png'); print('PLANCHE',nom,n,'images',w,'x',h,'cols',cols,os.path.getsize(f'{SORTIE}/{nom}.webp')//1024,'Ko',flush=True); return f

# ——— Le dragon
def repere(P,i,haut=Vector((0,0,1))):
    t=(P[min(len(P)-1,i+1)]-P[max(0,i-1)]).normalized(); d=t.cross(haut); d=d.normalized() if d.length>.05 else Vector((1,0,0)); return t,d,d.cross(t).normalized()
def ruban3(P,L,m,n): # une lame : largeur L le long de n
    V=[];F=[]
    for i,(p,l) in enumerate(zip(P,L)): V+=[p-n*l,p+n*l]; F+=[(2*i-2,2*i-1,2*i+1,2*i)] if i else []
    return maille(V,F,m,True)
def tete_dragon(o,t,d,u,s,cs,gueule=.5,vent=0.,oeil='#ffe24a'):
    """Tête en o, tournée vers t (d : sa droite, u : le haut). s : taille."""
    dos,ventre,cr,corne=cs; W=lambda a,b,c: o+(t*a+d*b+u*c)*s
    def oeuf(a,b,c,ra,rb,rc,m,sub=3):
        x=boule(0,0,0,1,m,sub); M=__import__('mathutils').Matrix((t,d,u)).transposed().to_4x4(); x.scale=(ra*s,rb*s,rc*s); x.rotation_mode='QUATERNION'; x.rotation_quaternion=M.to_quaternion(); x.location=W(a,b,c); return x
    oeuf(0,0,.05,.62,.5,.46,dos); oeuf(.55,0,.02,.62,.34,.27,dos); oeuf(1.02,0,.1,.22,.31,.21,dos); oeuf(.35,0,.3,.42,.2,.16,dos)
    j=-.24-gueule*.32; tube([W(.0,0,-.22),W(.45,0,j),W(.95,0,j-.1*gueule)],[.26*s,.22*s,.13*s],ventre,12); tube([W(.1,0,-.12),W(.5,0,j+.13),W(.9,0,j+.08)],[.17*s,.15*s,.08*s],mat('#d0203a',.5),8)
    for q in(-1,1):
        oeuf(1.1,q*.17,.2,.1,.09,.08,ventre,2); oeuf(.32,q*.3,.3,.2,.12,.1,cr,2); oeuf(.36,q*.36,.16,.13,.09,.1,lueur(oeil,3),2); oeuf(.41,q*.43,.16,.05,.03,.08,mat('#200808',.2),2)
        for i in range(5): a=.45+i*.15; tour([(.05*s,0),(.001,.17*s)],0,0,0,mat('#fffdf0',.3),6); x=bpy.data.collections['scene'].objects[-1]; x.location=W(a,q*(.27-.02*i),-.12); x.rotation_mode='QUATERNION'; x.rotation_quaternion=(-u).to_track_quat('Z','Y')
        tube([W(-.15,q*.24,.36),W(-.5,q*.42,.72),W(-.95,q*.46,.86),W(-1.35,q*.36,1.12)],[.1*s,.085*s,.06*s,.012*s],corne,10); tube([W(-.62,q*.43,.78),W(-.8,q*.62,1.12)],[.055*s,.01*s],corne,8)
        tube([W(1.1+.45*sin(v*1.4),q*(.3+v*1.15),.05+.28*sin(v*4+vent)+.1*v) for v in np.linspace(0,1,14)],[.05*s*(1-v*.8) for v in np.linspace(0,1,14)],cr,6)
        oeuf(-.2,q*.5,.1,.3,.06,.18,cr,2)
    for i in range(26): # crinière
        a=i/26*2*PI; r=.36; L=R.uniform(.9,1.7); p0=W(-.22,cos(a)*r,sin(a)*r*.95+.05); P=[p0+(t*(-L*v)+d*(cos(a)*.62*v+.12*sin(v*5+vent+i))+u*(sin(a)*.62*v+.16*sin(v*4+vent+i*.7)))*s for v in np.linspace(0,1,7)]; tube(P,[.13*s*(1-v)**.7+.004 for v in np.linspace(0,1,7)],cr,6)
def dragon(P,r,cs,s=None,gueule=.5,vent=0.,pattes=(.2,.62),oeil='#ffe24a',haut=Vector((0,0,1)),sombre=None):
    """P : l'échine, de la queue (0) à la tête. r : rayon le plus gros."""
    dos,ventre,cr,corne=cs; n=len(P); K=28; pas=max(3,n//57); V=[];F=[];mi=[]
    for i in range(n):
        v=i/(n-1); t,d,u=repere(P,i,haut); q=r*min(1,(v*1.9)**.6+.03)*(1-.28*max(0,(v-.8)/.2)**2)
        for j in range(K):
            a=2*PI*j/K; ec=1+.07*(((i/7)+(.5 if (j//2)%2 else 0))%1) if sin(a)>-.45 else 1+.06*((i%7)<2); V.append(P[i]+(d*cos(a)+u*sin(a)*1.02)*q*ec)
        if i:
            for j in range(K): F.append(((i-1)*K+j,(i-1)*K+(j+1)%K,i*K+(j+1)%K,i*K+j)); a=2*PI*(j+.5)/K; mi.append(1 if sin(a)<-.5 else 2 if ((i/7)+(.5 if (j//2)%2 else 0))%1<.3 and sin(a)<.97 else 0)
    maille(V,F,[dos,ventre,sombre or dos],True,mi=mi)
    for i in range(2*pas,n-pas,pas): # la crête
        v=i/(n-1); t,d,u=repere(P,i,haut); q=r*min(1,(v*1.9)**.6+.03); L=q*(1.1+.3*sin(i*1.3)); b=P[i]+u*q*.8; maille([b-t*q*.45,b+t*q*.45,b-t*L*.95+u*L,b+d*q*.16,b-d*q*.16],[(0,3,2),(3,1,2),(1,4,2),(4,0,2)],cr)
    t,d,u=repere(P,1,haut)
    for a in np.linspace(-1.1,1.1,7): tube([P[4],P[1]+(-t*cos(a)+u*sin(a))*r*1.3,P[0]+(-t*cos(a)+u*sin(a))*r*2.6],[r*.3,r*.24,.005],cr,6)
    for v in pattes:
        i=int(v*n); t,d,u=repere(P,i,haut); q=r
        for g in(-1,1):
            A=P[i]+d*g*q*.7-u*q*.3; B=A+d*g*q*1.3-u*q*.9-t*q*.8; C=B+d*g*q*.3-u*q*1.1+t*q*1.1; tube([A,B,C],[q*.5,q*.36,q*.24],dos,8); tube([A,B+(-t+u)*q*.5],[q*.3,.01],cr,6)
            for e in(-1,0,1): tube([C,C+(t*.8+d*e*.6-u*.1)*q*.7,C+(t*1.0+d*e*.8-u*.75)*q*.85],[q*.17,q*.13,.01],mat('#fff4d0',.3),6)
    t,d,u=repere(P,n-3,haut); tete_dragon(P[-1]+t*r*.6,t,d,u,s or r*2.1,cs,gueule,vent,oeil)
JADE=lambda:(mat('#0f9a72',.3,.25,.2,7,.25,c2='#4ae8b0',coat=.6),mat('#fff0b8',.45,0,.08,5,.1),mat('#ffb52a',.45,.1,.2,4,.1,c2='#ffe27a',emit=.12),mat('#fff4d8',.35,0,.1))
OR=lambda:(mat('#f0a020',.28,.75,.2,7,.25,c2='#ffe27a',coat=.4,emit=.1,emitc='#ff9a20'),mat('#fff6d8',.4,.1,.05),mat('#ff5a24',.5,0,.2,4,.1,c2='#ffb04a',emit=.2),mat('#fffbe8',.3))
