from k import *
def sol_terre(c,c2,h=.05): return mat(c,.95,0,.3,5,.7,c2=c2)
def fond_monts(c,c2,y,h,g,neige=None,x=70):
    f=lambda X,Y: h*np.clip(fbm(X/(h*1.6)+g,Y/(h*1.6),7,g,True)**1.8*1.5-.25,0,9)*np.sin(np.clip((Y-y)/(h*2.6),0,1)*PI)-.2
    m=mat(c,.95,0,.35,.25,.8,c2=c2); return terrain(-x,x,y,y+h*2.6,f,m,260,70)
def torii_():
    neuf(3); ciel([(-1,'#0a0c18'),(-.02,'#2a1c30'),(.06,'#7a3a4a'),(.25,'#1c2348'),(1,'#080a1c')],.6); flou(1.6)
    soleil(-.5,-.6,.8,'#b8c4ff',2.4,3); panneau(0,-5,3.4,(0,3,.6),4,2,'#ffb890',190); panneau(-4,-2,4,(-3,4,1),3,3,'#8aa0ff',160); panneau(4,-2,4,(3,4,1),3,3,'#8aa0ff',160); v=mat('#d8371c',.42,0,.14,5,.12,c2='#f0562a',coat=.3)
    P=mat('#8a807a',.9,0,.35,7,.7); 
    couche('scene')
    terrain(-9,9,-4,24,lambda X,Y:np.where(abs(X)>1.25,.07+(abs(X)-1.25)*.22+.25*fbm(X*.8,Y*.8,5,2),0)-.01,sol_terre('#1e2a18','#3a4a24'),220,220)
    for j in range(34):
        for i in range(4): boite(-1.05+i*.7+R.uniform(-.02,.02)+(j%2)*.12-.06,-3.4+j*.72,-.05,.66,.68,.08+R.uniform(0,.012),P,.03,R.uniform(-.02,.02))
    for i in range(17): y=1.3+i*1.05; torii(sin(max(0,y-6)*.16)*.9,y,-.02,1.62+R.uniform(-.03,.03),v,rz=-max(0,y-6)*.02,plaque=i==0)
    for q in(-1,1):
        ishidoro(q*1.75,.75,.05,1.15,mat('#8a8680',.9,0,.3,9,.8)); 
        for i in range(4): lanterne(q*1.02+sin(max(0,3+i*3.1-6)*.16)*.9,2.4+i*3.1,1.35,.13,'#ff7a2a',7,10)
        for i in range(9): sapin(q*R.uniform(2.6,6.5),2+i*2.3,.3,R.uniform(4.5,7.5),('#0e2a22','#24523a'),None,2600,.03)
    herbe(9000,-6,6,-3,9,.16,feuille('#2c4a1e','#6a8a34'),lambda x,y:.07+(abs(x)-1.25)*.2,garde=lambda x,y:abs(x)>1.32)
    touffes([(q*R.uniform(1.6,3.4),R.uniform(-.5,7),.25,.3,.3,.22) for q in(-1,1) for _ in range(9)],3000,.03,feuille('#8a1c1c','#e0502a'),.5)
    couche('fond'); etoiles(420,300,(.03,.13)); boule(1.2,120,9.2,2.5,lueur('#ffeccc',2.2),5); fond_monts('#141a30','#28305a',60,16,4)
    couche('avant'); 
    for q in(-1,1): touffes([(q*2.3,-4.6,.05+.2*i,.35,.2,.22) for i in range(3)],2500,.035,feuille('#6a1418','#d8442a'),.4)
def kinkaku():
    neuf(5); ciel([(-1,'#3a4a34'),(-.02,'#6a7048'),(0,'#ffe2b8'),(.08,'#ffd0a0'),(.3,'#8ab8d8'),(1,'#3a7ab8')],.75); flou(1.6)
    soleil(-.8,-.75,.55,'#ffd9a0',4.2,1.5); O=mat('#f0b030',.24,1,.12,3,.12,c2='#ffd86a'); Of=mat('#b8781c',.35,1,.2,5,.2); T=mat('#5a4638',.8,0,.3,6,.5); B=bois('#4a2c1c','#6a4028','z'); W=mat('#f4ecd8',.8,0,.06)
    y=24; z=.12
    couche('scene')
    terrain(-26,26,21.2,46,lambda X,Y:np.clip(.25*fbm(X*.5,Y*.5,5,3)+.02*(Y-22),0,3)-.12*(Y<21.6),mat('#4a6a2c',.95,0,.35,4,.6,c2='#86a045'),160,90)
    boite(0,y,-.1,4.4,3.4,.34,mat('#8a8478',.9,0,.3,5,.6),.04)
    def etage(zz,l,p,h,m,mi,n):
        boite(0,y,zz,l,p,h,mi,.01)
        for i in range(n+1):
            for q in(-1,1): boite(-l/2+i*l/n,y+q*p/2,zz,.075,.075,h,m,.008)
        for i in range(4):
            for q in(-1,1): boite(q*l/2,y-p/2+i*p/3,zz,.075,.075,h,m,.008)
        for zq in(0,h-.08): boite(0,y,zz+zq,l+.08,p+.08,.07,m,.008)
    def balcon(zz,l,p,m):
        boite(0,y,zz-.06,l,p,.07,m,.01)
        for h in(.17,.28): 
            for q in(-1,1): boite(0,y+q*p/2,zz+h,l,.03,.03,m,.005); boite(q*l/2,y,zz+h,.03,p,.03,m,.005)
        for i in range(int(l/.24)+1): boite(-l/2+i*l/int(l/.24),y-p/2,zz,.026,.026,.3,m,.004)
    etage(.26,3.3,2.5,.95,B,W,5); balcon(.28,3.9,3.1,B); toit(0,y,1.2,4.7,3.9,.42,T,2.,.14,1.6,14,.012,.05,bord=T)
    etage(1.42,3.1,2.3,.8,O,Of,5); balcon(1.44,3.7,2.9,O); toit(0,y,2.2,4.5,3.7,.55,T,1.6,.18,1.6,14,.012,.05,bord=T)
    etage(2.62,1.9,1.6,.66,O,Of,3); balcon(2.64,2.4,2.1,O); toit(0,y,3.26,3.1,2.8,.8,T,.05,.2,1.7,14,.012,.05,bord=T)
    for i in range(5): boite(-.7+i*.35,y-.82,2.75,.2,.03,.38,lueur('#ffd27a',1.6),.01)
    cyl(0,y,4.05,.05,.12,O); boule(0,y,4.26,.1,O,3); 
    for q in(-1,1): tube([(q*.02,y,4.3),(q*.18,y,4.42),(q*.34,y,4.62)],[.05,.04,.01],O,8)
    # l'étang, ses îlots, les pins
    terrain(-40,40,1.05,22,lambda X,Y:X*0-.06,eau('#16343a',.07,2.2),2,2)
    terrain(-9,9,-4,1.7,lambda X,Y:np.where(Y>1.1,-.35*(Y-1.1)/.6,0)+.05*fbm(X,Y,4,8)-.02,mat('#6a7a3a',.95,0,.3,5,.7,c2='#a0a85a'),160,60)
    herbe(9000,-6,6,-3.6,1.15,.05,feuille('#4a6a28','#a8b85a'))
    r=mat('#5a5a58',.9,0,.4,4,.8,c2='#8a8880')
    for i in range(26): rocher(-6+i*.48+R.uniform(-.1,.1),1.3+R.uniform(-.12,.16),-.02,R.uniform(.1,.26),r)
    for x,yy,s in[(-3.2,7.2,.7),(4.2,9.2,.9),(1.9,5.4,.3),(-6,14,1.1)]: rocher(x,yy,-.05,s,r); 
    pin(-3.3,7.2,.35,2.1,1); pin(4.3,9.2,.45,2.6,-1); pin(-6,14,.6,3,1); pin(-2.35,.9,0,1.75,1); 
    for i in range(22): (pin if i%3 else sapin)(*( (-17+i*1.6+R.uniform(-.3,.3),29+R.uniform(0,8),.4,R.uniform(3.4,5.4)) ))
    touffes([(-18+i*1.05,28+R.uniform(0,6),1+R.uniform(0,1.6),1.5,1,1.1) for i in range(34)],1100,.11,feuille('#a8341c','#f0a030'),.5)
    couche('fond'); fond_monts('#3a5a4a','#6a8a62',52,9,5); fond_monts('#6a8a9a','#9ab4bc',80,15,9)
    nuee(-15,76,8.5,16,4,'#fff4e4','#d8a8a0',1); nuee(13,78,10,20,4.4,'#fff4e4','#d8a8a0',2)
    couche('avant'); touffes([(2.35,-4.4,1.9,.7,.3,.22),(1.75,-4.3,2.08,.5,.3,.16),(-2.4,-4.4,1.95,.6,.3,.2)],2200,.03,feuille('#c03018','#ff8a34',.5),.4)
def uchuu():
    neuf(8); ciel([(-1,'#020208'),(1,'#04040e')],1); flou(2.2); soleil(-.75,-.25,.42,'#fff6e8',5.5,.6); panneau(4,-3,4,(0,2,0),4,4,'#5a7aff',60)
    couche('scene')
    P=mat('#8a8790',.98,0,.25,1.6,.9,c2='#b8b4b8')
    cr=[(R.uniform(-8,8),R.uniform(-3,16),R.uniform(.25,1.3)) for _ in range(70)]+[(-1.75,1.6,.7),(2.1,2.6,.9)]
    def f(X,Y):
        Z=.22*fbm(X*.7,Y*.7,6,2)+.05*fbm(X*5,Y*5,4,3)-.13
        for a,b,r in cr:
            if a*a+b*b<(r+.8)**2: continue
            d=np.hypot(X-a,Y-b)/r; Z=Z+np.where(d<1.6,r*.2*(np.where(d<1,d**2*1.4-1.0,0)+np.where(d>=1,.4*(1.6-d)/.6,0)),0)
        return Z*np.clip(np.hypot(X,Y)-.5,.12,1)-np.clip(Y-10,0,99)**2*.012
    terrain(-14,14,-4,24,f,P,620,560)
    for i in range(60): 
        x,y=R.uniform(-6,6),R.uniform(-3,10)
        if abs(x)>1: rocher(x,y,.02,R.uniform(.02,.16),P)
    # le module, le drapeau, les traces
    g=mat('#f0b84a',.3,.9,.2,8,.7); a=mat('#d8dce4',.35,.6,.08,6,.1); X,Y=2.55,4.6
    boite(X,Y,.62,1.25,1.25,.5,g,.06); tour([(.6,0),(.72,.12),(.72,.5),(.5,.78),(.2,.86)],X,Y,1.12,a,8); boite(X-.28,Y-.68,1.35,.26,.05,.26,mat('#101828',.1),.02); boite(X+.28,Y-.68,1.35,.26,.05,.26,mat('#101828',.1),.02); boite(X,Y-.7,1.18,.34,.05,.1,a,.02)
    for q in(-1,1):
        for w in(-1,1): tube([(X+q*.6,Y+w*.6,.95),(X+q*1.05,Y+w*1.05,.12)],.035,a,8); tour([(.2,0),(.22,.03),(.05,.08)],X+q*1.07,Y+w*1.07,.03,g,16)
    tour([(.05,0),(.28,.18),(.3,.2)][::-1],X,Y,.42,mat('#3a3a40',.4,.8),20); tube([(X+.3,Y,1.9),(X+.36,Y,2.5)],.015,a); tour([(.03,0),(.2,.06),(.26,.13)],X+.36,Y,2.45,a,20); lampe(X-.2,Y-1,1.45,'#ffd28a',14)
    tube([(-1.7,1.9,0),(-1.7,1.9,1.35)],.016,a); terrain(-1.7,-.98,0,1,lambda A,B:0*A,mat('#f4f2ee',.7,0,.03),40,24).location=(0,0,0)
    o=bpy.data.collections['scene'].objects[-1]; n=len(o.data.vertices)
    for v in o.data.vertices: x,b,_=v.co; v.co=(x,1.9+.05*sin((x+1.7)*13),.86+b*.46)
    c=boule(-1.34,1.88,1.09,.13,mat('#d8281c',.7,0,.05),4,0,1,(1,.35,1))
    couche('fond'); etoiles(1500,300,(.03,.2)); 
    # la Voie lactée et la Terre
    V=NR.normal(size=(5200,2)); q=(V[:,0]*42,V[:,1]*5.5); an=.42; C=np.stack([q[0]*cos(an)-q[1]*sin(an)-10,np.full(5200,320.),q[0]*sin(an)+q[1]*cos(an)+26],-1)
    quads(C[:3000],.09,lueur('#c8d0ff',.7),np.tile([0,-1,0],(3000,1))); quads(C[3000:],.12,lueur('#ffd0e8',.5),np.tile([0,-1,0],(2200,1)))
    m=bpy.data.materials.new('terre'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=n['Principled BSDF']; t=n.new('ShaderNodeTexCoord'); a1=n.new('ShaderNodeTexNoise'); a1.inputs['Scale'].default_value=1.7; a1.inputs['Detail'].default_value=9; r=n.new('ShaderNodeValToRGB'); l.new(t.outputs['Generated'],a1.inputs['Vector']); l.new(a1.outputs[0],r.inputs[0]); e=r.color_ramp.elements; e[0].position=.0; e[0].color=hexa('#0a3a9a'); e[1].position=.5; e[1].color=hexa('#1c78d0'); 
    for q,c in((.52,'#c8b878'),(.56,'#3a8a3c'),(.68,'#7a6a3a')): z=e.new(q); z.color=hexa(c)
    b=n.new('ShaderNodeTexNoise'); b.inputs['Scale'].default_value=2.6; b.inputs['Detail'].default_value=10; b.inputs['Distortion'].default_value=1.2; r2=n.new('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position=.5; r2.color_ramp.elements[1].position=.66; l.new(t.outputs['Generated'],b.inputs['Vector']); l.new(b.outputs[0],r2.inputs[0]); x=n.new('ShaderNodeMixRGB'); x.inputs[2].default_value=(1,1,1,1); l.new(r2.outputs[0],x.inputs[0]); l.new(r.outputs[0],x.inputs[1]); l.new(x.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=.6
    boule(-17,120,15.2,8.2,m,6); 
    at=bpy.data.materials.new('atm'); at.use_nodes=True; n=at.node_tree.nodes; l=at.node_tree.links; n.clear(); w=n.new('ShaderNodeLayerWeight'); w.inputs[0].default_value=.35; e1=n.new('ShaderNodeEmission'); e1.inputs[0].default_value=hexa('#5ab0ff'); e1.inputs[1].default_value=1.4; tr=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader'); mu=n.new('ShaderNodeMath'); mu.operation='POWER'; mu.inputs[1].default_value=2.2; l.new(w.outputs[1],mu.inputs[0]); l.new(mu.outputs[0],mx.inputs[0]); l.new(tr.outputs[0],mx.inputs[1]); l.new(e1.outputs[0],mx.inputs[2]); o=n.new('ShaderNodeOutputMaterial'); l.new(mx.outputs[0],o.inputs[0]); boule(-17,120,15.2,8.35,at,6)
    boule(27,150,29,1.5,mat('#e8b878',.8,0,.3,2,0,c2='#c88a5a',etire=(1,1,6)),5); an=tube(cercle(27,150,29,2.7,60,'xy'),.3,mat('#f0d8a8',.7),6,True); an.rotation_euler=(.35,.3,0); an.location=(0,0,0); 
    bpy.data.objects.remove(an); 
    V=[];F=[]
    for i in range(80):
        for r in(2,3.1): a=2*PI*i/80; p=Vector((cos(a)*r,sin(a)*r,0)); p.rotate(__import__('mathutils').Euler((.42,.35,0))); V.append(p+Vector((27,150,29)))
    for i in range(80): F.append((i*2,i*2+1,((i+1)%80)*2+1,((i+1)%80)*2))
    maille(V,F,mat('#e8d0a0',.8,0,.1,1,0))
