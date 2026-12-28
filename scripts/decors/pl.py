import sys; sys.path.insert(0,'/tmp/b')
from p import *
import p as _p
V3=Vector
def dernier(): return bpy.data.collections['scene'].objects[-1]
def tr(o,loc=None,rot=None,ech=None):
    if loc is not None: o.location=loc
    if rot is not None: o.rotation_euler=rot
    if ech is not None: o.scale=ech
    return o
# ——— 龍神 l'aura, en boucle
def ryuujin():
    D=[];A=[];N=24
    import os
    if os.environ.get('ESSAI'):
        N=1
    for f in range(N):
        scene(190,180,.3); eclairer(); th=f/N*2*PI; so=mat('#c8721a',.3,.7,.1,7,.2)
        # Il garde le renard : la queue passe à ses pieds, le corps remonte dans son dos, la tête veille au-dessus de lui.
        C=[(-4.1,-1.2,-3.5),(-2.4,-2.2,-3.75),(.6,-2.4,-3.7),(3.0,-1.7,-3.2),(4.1,.4,-2.0),(3.2,2.4,-.6),(.2,2.9,.35),(-3.0,2.3,1.2),(-4.15,.6,2.5),(-3.1,-.5,3.75),(-1.1,-.8,3.55),(.6,-1.0,3.05),(1.6,-1.2,3.3)]
        def ch(v):
            q=v*(len(C)-1); i=min(int(q),len(C)-2); w=q-i; c=[Vector(C[max(0,min(len(C)-1,i+k))]) for k in(-1,0,1,2)]
            return .5*(2*c[1]+(c[2]-c[0])*w+(2*c[0]-5*c[1]+4*c[2]-c[3])*w*w+(3*c[1]-3*c[2]+c[3]-c[0])*w**3)
        P=[ch(v)*.95+V3((.10*sin(v*17-th),.12*cos(v*13-th),.24*sin(v*15-th)*(1-.5*max(0,v-.8)/.2))) for v in np.linspace(0,1,400)]
        dragon(P,.5,OR(),1.12,.5+.3*sin(th),th*2,(.36,.62),sombre=so)
        d,v=tirer('derriere'),tirer('devant'); D.append(pixels(d,'#3a1408',avec=v)); A.append(pixels(v,'#3a1408',avec=d))
    if N==1:
        z=Image.new('RGBA',D[0].size,(40,36,56,255)); z.alpha_composite(D[0]); z.alpha_composite(A[0]); z.resize((760,720),0).save('/tmp/b/ry.png'); return
    ranger('ryuujin',D+A,8)
# ——— 昇龍 : il sort du sol, s'enroule et file au ciel
def shouryuu():
    D=[];A=[];N=30
    def pos(s):
        a=s*2*PI*.62+.5; r=1.9+min(s,3)*.75-max(0,s-3)*.9; return V3((cos(a)*max(.8,r)*1.12,sin(a)*max(.8,r)*.9,-5.2+s*2.35+max(0,s-3)**2*.55))
    for f in range(N):
        scene(340,250,.55); eclairer('#f0fff4',3.2,'#5affd0',5); so=mat('#0a6a58',.3,.2,.1,7,.2); u=f/(N-1); t=u*7.6-.15
        P=[pos(t-(1-v)*3.3) for v in np.linspace(0,1,330)]; dragon(P,.66,JADE(),1.5,.45+.35*abs(sin(f*.5)),f*.8,(.32,.72),sombre=so)
        # rien sous le sol
        D.append(tirer('derriere')); A.append(tirer('devant'))
    def coupe(im):
        a=np.asarray(im).copy(); a[int(im.size[1]*(.5+(5.0+.55)*40/im.size[1])):, :,3]=0; return Image.fromarray(a)
    D=[coupe(x) for x in D]; A=[coupe(x) for x in A]; ranger('shouryuu',[pixels(x,'#04201c',avec=y) for x,y in list(zip(D,A))+list(zip(A,D))],10)
# ——— 火の鳥
def lame(base,dirv,nrm,L,l,m,courbe=.0,n=8,pointe=.5):
    """Une plume : une lame bombée, une arête au milieu."""
    dirv=dirv.normalized(); s=dirv.cross(nrm).normalized(); V=[];F=[];b=V3(base)
    for i in range(n+1):
        u=i/n; w=l*(sin(PI*min(1,u*pointe+.12)))**.7*(1-max(0,(u-.72)/.28)**2.2); p=b+dirv*L*u+nrm*courbe*L*u*u; V+=[p-s*w,p+nrm*w*.35,p+s*w]
        if i: k=3*i; F+=[(k-3,k-2,k+1,k),(k-2,k-1,k+2,k+1)]
    return maille(V,F,m,True)
def degrade(cs,z0,z1,emit=1.2,axe='x',rough=.5):
    """Une matière qui change de couleur le long d'un axe du monde (coordonnée absolue pour x)."""
    m=bpy.data.materials.new('d'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=n['Principled BSDF']; p.inputs['Roughness'].default_value=rough; g=n.new('ShaderNodeNewGeometry'); s=n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'],s.inputs[0]); r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=z0; r.inputs[2].default_value=z1
    if axe=='x': ab=n.new('ShaderNodeMath'); ab.operation='ABSOLUTE'; l.new(s.outputs[0],ab.inputs[0]); l.new(ab.outputs[0],r.inputs[0])
    else: l.new(s.outputs[2],r.inputs[0])
    c=n.new('ShaderNodeValToRGB'); e=c.color_ramp.elements
    while len(e)<len(cs): e.new(.5)
    for i,q in enumerate(cs): e[i].position=i/(len(cs)-1)
    for i,q in enumerate(cs): e[i].color=hexa(q)
    l.new(r.outputs[0],c.inputs[0]); l.new(c.outputs[0],p.inputs['Base Color']); l.new(c.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=emit; return m
def hinotori():
    im=[];N=12
    for f in range(N):
        ph=f/N*2*PI; b=sin(ph); b2=sin(ph-.9); scene(372,240,0); eclairer('#fff0c8',2.6,'#ffb040',3)
        G1=degrade(['#fff2a0','#ffc030','#ff7a18','#e02a10','#b01018'],.3,7.8,.16); G2=degrade(['#fff6c0','#ffd84a','#ff9a20','#ff5a18'],.3,5.5,.18); G3=degrade(['#ffffe0','#ffe67a','#ffb02a'],.2,3.6,.2); C=mat('#ffcf4a',.4,.2,.15,8,.2,c2='#fff2a0',emit=.12,emitc='#ffa020')
        z0=.4-.35*b
        for q in(-1,1):
            # l'os de l'aile : épaule, coude, poignet, bout
            E=V3((q*.45,0,.75+z0)); a1=.55*b+.35; Co=E+V3((q*cos(a1)*1.7,-.15,sin(a1)*1.7)); a2=.75*b2+.05; Po=Co+V3((q*cos(a2)*1.9,0,sin(a2)*1.9)); a3=.8*b2-.15; Bo=Po+V3((q*cos(a3)*1.2,.1,sin(a3)*1.2))
            tube([E,Co,Po,Bo],[.3,.25,.19,.08],C,10); os=[(E,Co),(Co,Po),(Po,Bo)]
            def sur(v): k=min(2,int(v*3)); w=v*3-k; return os[k][0].lerp(os[k][1],w)
            for rang,(n,L0,L1,l,m,y) in enumerate(((17,2.0,4.1,.33,G1,.3),(15,1.45,2.6,.3,G2,.05),(13,.9,1.4,.26,G3,-.2),(11,.5,.8,.2,C,-.38))):
                for i in range(n):
                    v=(i+.5)/n; p=sur(v); an=-PI/2+(v**1.7)*(1.62+.55*b2)+.05*sin(i*2+ph); L=L0+(L1-L0)*v**.9; d=V3((q*cos(an),.0,sin(an))); lame(p+V3((0,y+.015*i,0)),d,V3((0,-1,0)),L*(1+.03*sin(ph+i)),l*(1+.25*v),m,-.05-.06*b)
        # la queue : longues plumes à ocelles qui ondulent
        T=degrade(['#e8301a','#ff7a18','#ffc040','#fff0a0'],-6.2,.2,.2,'z')
        for i in range(9):
            w=(i-4)/4; P=[V3((w*(.25+3.0*v**1.25)+.28*sin(v*5-ph+i)*v,.35+.03*i,z0-.45-4.7*v*(1-.16*abs(w))+.9*v*v*abs(w))) for v in np.linspace(0,1,16)]; ruban3(P,[.09+.17*sin(PI*min(1,v*1.1)) for v in np.linspace(0,1,16)],T,V3((1,.0,.25)).normalized())
            for v in np.linspace(.2,.95,12): 
                k=int(v*15); d=(P[k]-P[k-1]).normalized(); [lame(P[k],d+V3((q*.8,0,0)),V3((0,-1,0)),.45,.07,T) for q in(-1,1)]
            e=P[-1]; tr(boule(0,0,0,.33,lueur('#ffb030',1.6),3),e+V3((0,-.1,0)),None,(1,.4,1.15)); tr(boule(0,0,0,.21,lueur('#20c8d8',1.6),3),e+V3((0,-.24,0)),None,(1,.4,1.15)); tr(boule(0,0,0,.1,lueur('#0a2a6a',1),2),e+V3((0,-.34,.02)),None,(1,.4,1.1))
        # le corps, le cou, la tête
        tour([(.05,0),(.6,.35),(.88,.95),(.72,1.55),(.42,2.0),(.3,2.4)],0,-.25,z0-.85,C,24); [lame(V3((R.uniform(-.6,.6),-.95,z0+R.uniform(-.2,1.1))),V3((R.uniform(-.3,.3),-.12,-1)),V3((0,-1,0)),.42,.12,G2) for _ in range(34)]
        tube([(0,-.3,z0+1.1),(0,-.42,z0+1.6),(0,-.5,z0+2.0)],[.5,.36,.38],C,14); H=V3((0,-.6,z0+2.25)); tr(boule(0,0,0,.52,C,4),H,None,(.95,1,1)); [tr(boule(0,0,0,.12,lueur('#30f0ff',3),2),H+V3((q*.26,-.43,.1))) for q in(-1,1)]; [tube([H+V3((q*.1,-.48,.22)),H+V3((q*.44,-.4,.36))],[.06,.03],mat('#a01010',.5),6) for q in(-1,1)]
        tour([(.17,0),(.12,.24),(.001,.55)],0,0,0,mat('#fff0c0',.3,.2),10); tr(dernier(),H+V3((0,-.42,-.03)),(PI*.62,0,0))
        for i in range(7): w=(i-3)/3; P=[H+V3((w*1.0*v+.08*sin(v*4-ph+i),.1,.35+(1.6-.5*abs(w))*v)) for v in np.linspace(0,1,9)]; tube(P,[.075]*8+[.03],T,6); tr(boule(0,0,0,.17,lueur('#ffe88a',2),2),P[-1])
        im.append(pixels(tirer(),'#5a0c08',1.25,1.1))
    ranger('hinotori',im,4)
# ——— 桜 l'arbre qui pousse
def mankai():
    im=[];N=12
    for f in range(N):
        g=min(1,(f+.6)/6); fl=max(0,min(1,(f-4)/6)); scene(360,280,5.6); _p.R.seed(5); r=random.Random(9); eclairer('#fff4ec',3.4,'#c8a8ff',3.2); T=mat('#6a4438',.9,0,.5,5,1,c2='#9a6a54'); C=[]
        def br(p,d,L,e,n,t0):
            v=max(0,min(1,(g*5.2-n)*1.1)); 
            if v<=.02: return
            q=p+d*L*v; m=p.lerp(q,.5)+V3((r.uniform(-.1,.1),r.uniform(-.1,.1),r.uniform(-.06,.06)))*L*.8; e*=(.35+.65*g); tube([p,m,q],[e,e*.85,max(.02,e*.7*v)],T,10)
            if n>=2: C.append((q,.55+.5*r.random(),n)); 
            if n>=2: C.append((m,.45+.35*r.random(),n))
            if n>=5: return
            k=3 if n==0 else 2+(r.random()<.35)
            for i in range(k):
                dd=(d+V3((((i-(k-1)/2)*1.15+r.uniform(-.25,.25)),r.uniform(-.6,.6),r.uniform(-.12,.34)))).normalized(); dd.z=max(dd.z,.02) if n<4 else dd.z; br(q,dd.normalized(),L*r.uniform(.66,.84),e*.66,n+1,0)
        br(V3((-.6,1.2,-1.4)),V3((-.12,0,1)),2.9,.5,0,0)
        for a in range(5): an=a*1.3; tube([(-.6,1.2,-.9),(-.6+cos(an)*.5,1.2+sin(an)*.4,-1.25),(-.6+cos(an)*1.1*g,1.2+sin(an)*.6*g,-1.42)],[.3*g+.02,.2*g+.01,.03],T,8)
        if fl>0:
            for cs,rr,dn,tt in((('#d86a94','#f08ab0'),1.0,150,.15),(('#ffa8c4','#ffd0de'),1.08,240,.13),(('#ffe4ec','#ffffff'),1.12,90,.12)):
                touffes([(p.x+r.uniform(-.1,.1),p.y,p.z+(.12 if cs[0]!='#d86a94' else -.18),s*rr*(.35+.8*fl),s*rr*(.35+.8*fl),s*rr*.72*(.35+.8*fl)) for p,s,n in C],int(dn*(.25+.75*fl)),tt*(.5+.6*fl),feuille(*cs,.35),.7)
        im.append(pixels(tirer(),'#5a1438',1.25,1.12,contour=f<5))
    ranger('mankai',im,4)
# ——— 月
def tsuki():
    scene(190,190,0,amb=.12,ref='#8a90ff'); soleil(-.35,-1.0,.35,'#fff6e0',4.6,1); m=mat('#efe8d0',.98,0,.16,1.1,.35,c2='#fffbec')
    G=[(R.uniform(-1,1),R.uniform(-1,1),R.uniform(.05,.3)) for _ in range(90)]; import bmesh; b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=7,radius=1); C=[(V3((a,-math.sqrt(max(.02,1-min(.98,a*a+c*c))),c)).normalized(),r*.75) for a,c,r in G if a*a+c*c<1]
    for v in b.verts:
        q=v.co.normalized(); d=1+.012*noise.fractal(q*5,.6,2.1,4)
        for c,r in C:
            k=(q-c).length/r
            if k<1.35: d+=r*.16*((k*k*1.3-1) if k<1 else .3*(1.35-k)/.35)
        v.co=q*d*4.35
    me=bpy.data.meshes.new('s'); b.to_mesh(me); b.free(); mr=bpy.data.materials.new('l'); me.materials.append(m); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); pose(bpy.data.objects.new('s',me)); ranger('tsuki',[pixels(tirer(spp=40),'#c8c0b0',1.1,1.05,contour=False)],1)
# ——— 雷神
def raijin():
    im=[]
    for f in range(5): # 0 bouche fermée, 1-3 un tambour sur trois sonne, 4 tout sonne, il rugit
        scene(360,280,1.2); eclairer('#dfe8ff',3.4,'#ffe27a',6); ou=[0,.45,.3,.5,1][f]; Pe=mat('#3a62d8',.45,0,.2,5,.25,c2='#7aa0ff',coat=.3); O=mat('#ffc040',.25,1,.1); Ch=mat('#e8f0ff',.5,0,.2,5,.2,c2='#a8c0ff',emit=.15); Bl=mat('#fffdf0',.3); No=mat('#140c24',.4); Ro=mat('#c01c2c',.4,emit=.1)
        # l'arceau de tambours
        rr=5.6; cz=1.9; tube([(cos(a)*rr,1.6,cz+sin(a)*rr) for a in np.linspace(-.35,PI+.35,50)],.14,O,10)
        for i in range(9):
            a=PI*(-.04+i/8*1.08); on=(f==4) or (f and i%3==f-1); c=V3((cos(a)*rr,1.0,cz+sin(a)*rr)); s=1.12 if on else 1
            for y,r,m in((0,.86*s,mat('#a02418',.45,0,.15,6,.2,coat=.4)),(-.02,.9*s,O)): 
                o=tour([(r*.86,-.42),(r,-.2),(r,.2),(r*.86,.42)] if m!=O else [(r*.9,-.5),(r*.9,-.4)],0,0,0,m,30); tr(o,c,(-PI/2,0,0)); o.rotation_euler=(PI/2,0,0)
            o=tour([(.74*s,0),(.001,.02)],0,0,0,lueur('#fff6c0',3) if on else mat('#f4e6c4',.7,0,.06),30); tr(o,c+V3((0,-.47,0)),(PI/2,0,0))
            for k in range(3): b=k*2.09+f; q=c+V3((cos(b)*.3*s,-.54,sin(b)*.3*s)); tr(boule(0,0,0,.17*s,mat('#1c2a7a',.5),2),q,None,(1,.3,1)); tube([q+V3((cos(b+1.2*v)*.0+cos(b+v*2.2)*.42*s-cos(b)*.42*s,0,sin(b+v*2.2)*.42*s-sin(b)*.42*s)) for v in np.linspace(0,1,7)],[.13*s*(1-v*.9) for v in np.linspace(0,1,7)],mat('#1c2a7a',.5),6)
            if on: lampe(c.x,-1.5,c.z,'#ffe88a',60,.3)
        # épaules, bras levés, baguettes
        boule(0,.8,-2.6,2.2,Pe,4,.04,2,(1.45,.7,.9)); boule(0,.2,-3.4,1.9,Pe,4,.04,2,(1.2,.7,.9))
        for q in(-1,1):
            lv=1 if (f==0 or (f+q)%2) else .2; E=V3((q*2.6,.5,-1.9)); Co=V3((q*4.4,-.3,-2.5+lv*.7)); M=V3((q*4.9,-1.1,-.6+lv*1.5)); tube([E,E.lerp(Co,.5)+V3((0,0,.12)),Co],[.95,.85,.62],Pe,16); tube([Co,Co.lerp(M,.45),M],[.66,.72,.42],Pe,16); boule(M.x,M.y,M.z,.5,Pe,3); tube([M+V3((q*.5,-.2,-.5)),M+V3((-q*1.3,.1,1.5))],.12,mat('#8a4a20',.6),8); tr(boule(0,0,0,.27,Bl,3),M+V3((-q*1.35,.1,1.55))); tube(cercle(0,0,0,.5,24),.12,O,8,True); tr(dernier(),M.lerp(Co,.22),(.5,q*.5,0)); [boule(M.x-q*.2+k*.0,M.y-.4,M.z-.28+k*.2,.15,Pe,2) for k in range(4)]
        # la tête
        z=.55; H=V3((0,-.6,z)); boule(0,-.6,z,2.0,Pe,5,.03,2,(1.02,.9,1.0)); boule(0,-1.35,z-.85-ou*.35,1.25,Pe,4,.02,2,(1.15,.75,.62)); boule(0,-2.55,z+.02,.42,Pe,4,0,1,(1.3,.8,.85)); [boule(q*.22,-2.8,z-.06,.13,No,2) for q in(-1,1)]
        for q in(-1,1):
            tube([(q*.18,-2.45,z+.55),(q*.75,-2.5,z+.95),(q*1.55,-1.95,z+1.35)],[.28,.34,.12],Pe,10); tube([(q*.15,-2.66,z+.66),(q*.8,-2.72,z+1.1),(q*1.7,-2.05,z+1.6)],[.12,.17,.02],Ch,8)
            tr(boule(0,0,0,.36,lueur('#ffe24a',2.6) if f else mat('#ffd23a',.2,emit=.5),3),(q*.72,-2.12,z+.52),None,(1.15,.6,.85)); boule(q*.66,-2.42,z+.5,.13,mat('#a00c10',.2),2)
            boule(q*1.2,-1.9,z-.15,.55,Pe,3,0,1,(1,.7,.8)); tube([(q*1.95,-.6,z+.1),(q*2.7,-.5,z+.8)],[.45,.03],Pe,10); tube(cercle(q*2.1,-.9,z-.55,.36,20),.09,O,6,True)
            tube([(q*.85,-1.0,z+1.6),(q*1.35,-1.1,z+2.5),(q*1.05,-1.2,z+3.3)],[.42,.3,.02],O,12)
        # la gueule, les crocs, la moustache et la barbe
        tr(boule(0,0,0,1,Ro,4),(0,-2.0,z-.85-ou*.3),None,(.98,.32,.16+.52*ou)); tr(boule(0,0,0,1,mat('#ff7a8a',.4),3),(0,-2.16,z-1.05-ou*.55),None,(.5,.25,.1+.14*ou))
        for q in(-1,1):
            for x,l in((.72,.62),(.42,.3),(.15,.26)): o=tour([(.13,0),(.001,l)],0,0,0,Bl,8); tr(o,(q*x,-2.36,z-.62),(PI,0,0)); o=tour([(.12,0),(.001,l*.8)],0,0,0,Bl,8); tr(o,(q*x*.95,-2.3,z-1.02-ou*.75))
            tube([(q*.2,-2.7,z-.3),(q*1.0,-2.6,z-.45),(q*1.9,-2.0,z-.1),(q*2.5,-1.8,z+.4)],[.13,.16,.1,.01],Ch,8)
        for i in range(17): w=(i-8)/8; tube([(w*1.3,-1.5,z-1.35-ou*.55),(w*1.6,-1.9,z-2.0-ou*.5),(w*1.5+.15*sin(i*2+f),-1.7,z-2.7-ou*.4+.5*abs(w))],[.24,.19,.01],Ch,7)
        for i in range(34): # la crinière dressée
            a=-.35+i/33*(PI+.7); L=R.uniform(1.7,2.7); d=V3((cos(a),0,sin(a))); p=V3((0,-.1+.4*(i%3),z+.2))+d*1.65; s=V3((-d.z,0,d.x)); tube([p+d*L*v+s*.28*sin(v*5+i+f*1.3)*v for v in np.linspace(0,1,8)],[.42*(1-v)**.8+.005 for v in np.linspace(0,1,8)],Ch,7)
        if f==4: lampe(0,-3.5,z-1.2,'#fff0a0',90,.2)
        im.append(pixels(tirer(),'#0c0a30',1.25,1.14))
    ranger('raijin',im,3)
# ——— les nuages d'orage : un banc, deux teintes
def kumo():
    im=[]
    for nom,(a,b,cle,ctr) in {'orage':('#2a3268','#6a78c0','#c0ccff','#ffe88a'),'jade':('#123c48','#4a8a94','#c8fff0','#8affe0')}.items():
        scene(420,120,0,amb=.6); eclairer(cle,4.5,ctr,6); M=mat(a,1,0,.25,1,.3,c2=b,sss=.1)
        for i in range(70): x=R.uniform(-10.5,10.5); boule(x,R.uniform(-2,2),R.uniform(-2.2,.6)*(1-abs(x)/16),R.uniform(.7,1.7)*(1.05-abs(x)/14),M,4,.3,1.6,(1.2,1,.85))
        im.append(pixels(tirer(),'#0a0a24',1.2,1.1,contour=False,seuil=.5))
    ranger('kumo',im,1)
# ——— 大波 : un pan de vague qui se dresse et se recourbe vers la gauche
def oonami():
    im=[];N=14
    for f in range(N):
        g=min(1,f/8); hold=f-8 if f>8 else 0; scene(250,250,4.6,5.2); eclairer('#f4fbff',3.4,'#8ae8ff',4.5); H=9.6*g**1.15+.5; ph=f*.75
        U=np.linspace(0,1,120); Wd=np.linspace(0,1,70); V=[];F=[]
        def prof(u): # le profil : le dos qui monte, la crête qui s'enroule
            a=u*PI*1.62; 
            if u<.55: v=u/.55; return (11.2*(1-v)**1.25+1.55, H*(v**1.7)*.82)
            v=(u-.55)/.45; b=v*PI*1.35; r=H*.235*(1-.45*v); return (1.55-sin(b)*r*1.0-v*H*.10, H*.82+(1-cos(b))*r*.62-max(0,v-.55)*H*.10)
        for w in Wd:
            y=-3.4+7*w
            for u in U: x,z=prof(u); k=.22*g*noise.fractal(V3((x*.35,y*.5,z*.35+ph*.18)),.7,2,4); V.append((x+k+.3*sin(y*1.1+ph)*g,y,z-1.4+k*.6+.25*sin(y*1.7+ph*.8)*u*g))
        for i in range(69):
            for j in range(119): n=i*120+j; F.append((n,n+1,n+121,n+120))
        m=bpy.data.materials.new('v'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=n['Principled BSDF']; p.inputs['Roughness'].default_value=.18; p.inputs['Coat Weight'].default_value=.6; g_=n.new('ShaderNodeNewGeometry'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.55,.8,.22); nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=1.5; nz.inputs['Detail'].default_value=6; nz.inputs['Distortion'].default_value=1.8; r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e.new(.5); e.new(.6)
        for q,(po,c) in zip(e,((.3,'#0a2c6a'),(.47,'#1a62b0'),(.56,'#3aa0d8'),(.63,'#e8fbff'))): q.position=po; q.color=hexa(c)
        l.new(g_.outputs['Position'],mp.inputs[0]); l.new(mp.outputs[0],nz.inputs['Vector']); l.new(nz.outputs[0],r.inputs[0]); l.new(r.outputs[0],p.inputs['Base Color']); p.inputs['Subsurface Weight'].default_value=.15
        o=maille(V,F,m,True); E=mat('#ffffff',.7,0,.04,6,.4,sss=.3,emit=.12); Eb=mat('#bfe8ff',.6,0,.1,6,.3,sss=.2)
        # l'écume : une crête bouillonnante et ses griffes
        for i in range(int(150*g)+6):
            y=R.uniform(-3.3,3.4); u=R.triangular(.78,1,.98); x,z=prof(u); boule(x+.3*sin(y*1.1+ph)*g+R.uniform(-.3,.2),y,z-1.4+R.uniform(-.1,.35),R.uniform(.16,.5)*(.4+.6*g),E if i%4 else Eb,2,.3,2)
        for i in range(int(26*g)):
            y=R.uniform(-3.4,2); x,z=prof(1); L=R.uniform(.7,1.9)*g; x0=x+.3*sin(y*1.1+ph)*g; P=[(x0-L*.9*sin(v*2.2),y-.2*v,z-1.45-L*v*v*1.1+.25*sin(v*4)) for v in np.linspace(0,1,7)]; tube(P,[.27*(1-v)**.6+.02 for v in np.linspace(0,1,7)],E,7); boule(*P[-1],.14,E,2)
        for i in range(int(40*g)+20): x=R.uniform(-.5,11); boule(x,R.uniform(-3.6,-2.6),-1.3+R.uniform(-.15,.3),R.uniform(.2,.5),E if i%3 else Eb,2,.35,2)
        for i in range(int(40*g)): x,z=prof(R.uniform(.7,1)); boule(x+R.gauss(-.4,1),R.uniform(-3.4,0),z-1.2+abs(R.gauss(0,1.1)),R.uniform(.05,.14),E,1)
        im.append(pixels(tirer(),'#0a1c4a',1.25,1.12))
    ranger('oonami',im,5)
if __name__=='__main__':
    for n in sys.argv[1:]:
        t=time.time()
        try: globals()[n](); print(n,round(time.time()-t),'s',flush=True)
        except Exception: import traceback; traceback.print_exc()
