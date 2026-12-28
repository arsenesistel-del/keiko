from k import *
from s1 import fond_monts, sol_terre
PIERRE=lambda:mat('#7a7874',.9,0,.35,5,.8,c2='#a8a59c')
def dojo():
    neuf(2); ciel([(-1,'#e8d8b8'),(0,'#ffe8c0'),(1,'#a8c8e8')],.9); flou(2.2)
    boite(0,1,-.3,12,14,.2,mat('#7a4a28',.8),0)
    B=bois('#5a3420','#7a4a2c','z',.45,.2); Bh=bois('#5a3420','#7a4a2c','x',.45,.2); PQ=bois('#b0703a','#d89a58','y',.16,.6); M=mat('#eadfc4',.95,0,.07,3,.15); Pa=mat('#fff4dc',.8,0,.03,3,0,emit=.75,emitc='#ffe4b4')
    for i in range(26): boite(-5+i*.4,1,-.06,.392,9,.06,PQ,.006)
    y=5.4; boite(0,y+.1,0,12,.1,4,M,0)
    for x in(-3.6,-1.9,1.9,3.6): boite(x,y,0,.18,.18,4,B)
    for z in(2.2,3.05): boite(0,y-.02,z,12,.14,.14,Bh)
    for q in(-1,1): # shōji
        for k in(0,1):
            X=q*(2.33+k*.84); boite(X,y-.03,.12,.8,.03,2.02,Pa,0)
            for i in range(5): boite(X-.4+i*.2,y-.07,.1,.022 if 0<i<4 else .05,.04,2.06,B,.003)
            for i in range(8): boite(X,y-.07,.1+i*.29,.8,.035,.022 if 0<i<7 else .05,Bh,.003)
        boite(q*4.1,2,0,.2,.2,4,B); boite(q*4.6,2.6,0,.1,7,4,M,0)
    # le tokonoma, le rouleau 稽古, l'armure, les sabres, l'ikebana
    boite(0,y-.35,0,3.5,.9,.2,bois('#2e1a12','#4a2c1c','x',.2,.5)); boite(0,y+.03,.2,3.4,.04,2,mat('#b8a878',.95,0,.12,9,.3),0)
    boite(0,y-.03,.72,.78,.02,1.42,mat('#7a2a22',.8,0,.15,20,.1)); boite(0,y-.05,.86,.58,.02,1.1,mat('#fbf4e0',.9,0,.04)); texte('稽古',0,y-.07,1.68,.46,mat('#141010',.6,0,0,3,0),.004,vertical=True)
    for z in(.7,2.12): tube([(-.45,y-.04,z),(.45,y-.04,z)],.025,B)
    X=-1.15; N=mat('#1c1c26',.3,.3,.1,8,.1,coat=.6); Ro=mat('#b8241c',.6,0,.15,30,.3); O=mat('#e0a838',.25,1,.05)
    boite(X,y-.4,.2,.5,.4,.26,N,.03); tour([(.2,0),(.26,.12),(.24,.3),(.17,.36)],X,y-.4,.62,N,20)
    for i in range(4): boite(X,y-.66,.46+i*.055,.42-.02*i,.05,.05,Ro if i%2 else N,.01)
    for q in(-1,1):
        for i in range(4): boite(X+q*.31,y-.42,.68+i*.07,.17,.2,.06,Ro if i%2 else N,.01)
    tour([(.17,0),(.18,.08),(.13,.18),(.03,.23)],X,y-.4,1.08,N,24); tour([(.25,0),(.18,.07)],X,y-.4,1.02,Ro,24); boule(X,y-.47,1.04,.1,mat('#241a1a',.5),3)
    for q in(-1,1): tube([(X+q*.03,y-.6,1.22),(X+q*.13,y-.6,1.32),(X+q*.17,y-.6,1.5)],[.03,.026,.008],O,8)
    X=1.1; boite(X,y-.4,.2,.8,.24,.05,N); 
    for q in(-1,1): boite(X+q*.24,y-.4,.2,.05,.16,.5,N)
    for i,c in enumerate(('#1a1c3a','#6a1418')): z=.42+i*.2; tube([(X-.52+.05*t*10/3,y-.5,z+.05*sin(t/10*PI)) for t in range(0,19,2)],.026,mat(c,.2,0,0,3,0,coat=1),10); tube([(X+.28,y-.5,z+.04),(X+.52,y-.5,z+.02)],.028,mat('#e8e0cc',.8,0,.3,40,.5),10); cyl(X+.26,y-.5,z,.05,.05,O)
    for q in(-1,1): 
        for i in range(3): boite(q*2.9,3.2-i*1.9,0,1.75,1.8,.05,mat('#a8b070',.95,0,.12,30,.4,etire=(1,14,1)),.01); boite(q*2.9-q*.86,3.2-i*1.9,.002,.06,1.8,.055,mat('#1c3a2a',.8),.004)
    # tambour taiko et râtelier de bokken
    X=-2.55; tour([(.36,0),(.44,.16),(.47,.35),(.44,.54),(.36,.7)],0,0,-.35,bois('#7a2a18','#a03a20','z',.25,.6),32); o=bpy.data.collections['scene'].objects[-1]; o.location=(X,3.4,.95); o.rotation_euler=(PI/2,0,.35)
    c=tour([(.35,0),(.37,.03),(.0,.035)],0,0,.33,mat('#f4e8cc',.7),32); c.location=(X,3.4,.95); c.rotation_euler=(PI/2,0,.35)
    for q in(-1,1): boite(X+q*.28,3.4,0,.09,.5,.7,B,.01,.35)
    X=2.65
    for q in(-1,1): boite(X+q*.55,3.5,0,.07,.4,1.5,B)
    for i in range(4): tube([(X-.68,3.32,.5+i*.27),(X,3.32,.53+i*.27),(X+.68,3.32,.5+i*.27)],.026,bois('#c08a4a','#e0b070','x'),10)
    for q in(-1,1): lanterne(q*1.75,4.4,2.42,.17,'#ffdca0',5,16,1.4)
    soleil(-.9,-.55,.5,'#ffd9a0',3.6,1); panneau(0,-3,4,(0,4,1),6,3,'#fff0d8',150); panneau(-4,2,3,(0,1,0),2,3,'#ffd8a0',90)
def chikurin():
    neuf(4); ciel([(-1,'#2a4a2a'),(0,'#d8f0a8'),(.2,'#eaffc8'),(1,'#a8d880')],1.1); flou(1.5); soleil(-.45,.75,.75,'#fff4c0',6.5,1.5); panneau(0,-6,4,(0,3,1),7,4,'#d8f0c0',170)
    V=[mat(c,.35,0,.2,3,.06,c2=d,etire=(1,1,.4),coat=.3) for c,d in(('#4a8a34','#7ab04a'),('#6a9a3a','#a0c25a'),('#2f6a34','#5a9a48'))]
    terrain(-12,12,-4,34,lambda X,Y:np.where(abs(X-.5*np.sin(Y*.18))>1.15,.05+.12*fbm(X,Y,5,2),-.02),sol_terre('#5a4a2c','#8a7a48'),200,200)
    P=PIERRE()
    for j in range(40):
        y=-3.3+j*.62; c=.5*sin(y*.18)
        for i in range(3): rocher(c-.68+i*.68+R.uniform(-.1,.1),y+R.uniform(-.1,.1),-.06,.37,P,(1,.8,.26))
    def bambou(x,y,r,h,m,pen):
        n=int(h/(r*7))+1
        for i in range(n): 
            u=i/n; X=x+pen*u*u*h*.16; z=u*h; H=h/n; tour([(r*1.0,0),(r*1.12,.012),(r*.98,.04),(r*.96,H*.5),(r*1.0,H-.015)],X,y,z,m,14)
        return x+pen*h*.16,h
    C=[]
    for i in range(210):
        y=R.uniform(.9,30)**1; q=R.choice((-1,1)); x=.5*sin(y*.18)+q*(1.55+R.random()**1.4*(5+y*.25)); r=R.uniform(.05,.085); h=R.uniform(5,8); X,Z=bambou(x,y,r,h,R.choice(V),R.uniform(-1,1)-q*.7)
        for _ in range(3): C.append((X+R.uniform(-.8,.8),y+R.uniform(-.5,.5),h*R.uniform(.5,1),.8,.6,.35))
    for q in(-1,1):
        for i in range(5): bambou(q*(1.55+i*.42+R.uniform(-.1,.1)),R.uniform(.2,1.6)+(.9 if i==0 else 0),.085,7,R.choice(V),0)
    touffes(C,420,.075,feuille('#3a7a24','#b8d858',.6),.1,2.4)
    touffes([(q*(1.5+R.random()*3),R.uniform(0,9),2.6+R.uniform(0,2.2),.7,.5,.3) for q in(-1,1) for _ in range(12)],700,.06,feuille('#4a8a2a','#c8e468',.6),.1,2.4)
    herbe(9000,-7,7,-3.5,14,.2,feuille('#3f7a2a','#9ac04a',.4),lambda x,y:x*0+.08,garde=lambda x,y:abs(x-.5*np.sin(y*.18))>1.2)
    for q in(-1,1): # la palissade de branches
        for i in range(46): y=-2.4+i*.26; boite(q*1.28+.5*sin(y*.18),y,0,.03,.26,R.uniform(.42,.54),bois('#8a6a3a','#b89458','z'),.004)
        for z in(.16,.4): tube([(q*1.24+.5*sin(y*.18),y,z) for y in np.linspace(-2.5,9.5,14)],.024,V[1],8)
    ishidoro(.98,2.6,.02,.95,mat('#7a8270',.95,0,.35,6,.9,c2='#8a9a62'))
    couche('fond'); [cyl(R.uniform(-22,22),R.uniform(36,50),0,.14,16,V[i%3],n=8) for i in range(120)]
    couche('avant'); touffes([(-2.2,-4.2,1.95,.7,.3,.24),(2.4,-4.4,1.7,.45,.3,.4)],900,.05,feuille('#3a7a24','#a8d050',.6),.1,2.6)
def yozakura():
    neuf(6); ciel([(-1,'#141028'),(0,'#4a2a5a'),(.12,'#2a2058'),(1,'#0a0a24')],.75); flou(1.5); soleil(.5,-.6,.8,'#c0c8ff',1.7,3); panneau(0,-5,3.6,(0,3,1.4),6,2,'#ffb0c8',110)
    terrain(-14,14,-4,30,lambda X,Y:.05*fbm(X,Y,5,2)+np.where((Y>6.4)&(Y<13),-.55,0)-.03,mat('#4a4a3a',.95,0,.3,5,.6,c2='#7a6a5a'),180,180)
    for j in range(12):
        for i in range(-7,8): boite(i*.52+(j%2)*.26,-3.4+j*.5,-.03,.5,.48,.05,PIERRE(),.02)
    terrain(-20,20,6,13.4,lambda X,Y:X*0-.2,eau('#0a1030',.05,2),2,2)
    for x in np.arange(-5,5.1,.5): boite(x,5.9,0,.07,.07,.62,mat('#c8321c',.4,0,.1,4,.1,coat=.3))
    for z in(.3,.6): boite(0,5.9,z,10.4,.06,.06,mat('#c8321c',.4,0,.1,4,.1,coat=.3))
    cs=('#ff9cc0','#ffe0ec')
    cerisier(-2.5,1.7,0,2.75,2,cs,.35,3600,.03,.62,.13); cerisier(2.7,2.9,0,3.1,2,cs,-.4,3200,.032,.66,.14); cerisier(-4.4,5,0,3.7,2,cs,.3,1900,.045,.85,.15); cerisier(4.9,5.4,0,3.8,2,cs,-.35,1900,.045,.85,.15)
    for i in range(9): cerisier(-12+i*3+R.uniform(-.4,.4),14+R.uniform(0,4),0,4.4,2,cs,0,620,.085,1.2,.16)
    fil=[(x,2.6,2.12-.38*(1-(x/2.6)**2)) for x in np.linspace(-2.6,2.6,24)]; tube(fil,.008,mat('#1a1214',.6),6)
    for i,x in enumerate(np.linspace(-2.15,2.15,7)): lanterne(x,2.6,2.12-.38*(1-(x/2.6)**2)-.24,.135,'#ff6a4a' if i%2 else '#ffc27a',6,14)
    for q in(-1,1):
        for i in range(3): lanterne(q*(3+i*1.6),7+i*3.4,1.6,.2,'#ff8a5a',6,30)
    C=np.stack([NR.uniform(-5,5,2600),NR.uniform(-3.4,5.6,2600),np.full(2600,.045)],-1); quads(C,.024,feuille('#ffa8c8','#ffe8f0',.3),np.tile([0,0,1.],(2600,1)))
    boite(1.95,.9,0,.95,.34,.05,bois('#6a3a22','#8a5232'),.01).location.z=.34; [boite(1.95+q*.38,.9,0,.07,.3,.35,bois('#4a2818','#6a3a22','z')) for q in(-1,1)]
    tour([(.05,0),(.06,.05),(.035,.12),(.03,.16)],1.75,.88,.39,mat('#e8e0d0',.3,0,0,3,0,coat=.8),16); [tour([(.02,0),(.045,.04)],2.05+i*.13,.86,.39,mat('#c83a2a',.3,coat=.8),16) for i in(0,1)]
    couche('fond'); etoiles(420,300,(.04,.26)); boule(-20,150,29,4,lueur('#fff0d0',2),5); fond_monts('#2a2048','#4a3868',46,11,3)
    couche('avant'); touffes([(-2.3,-4.3,1.98,.8,.3,.2),(-1.6,-4.4,2.14,.5,.3,.12),(2.5,-4.4,1.9,.55,.3,.24)],2200,.026,feuille('#ff8ab4','#ffd8e6',.6),.3); tube([(-3,-4.3,2.05),(-2.2,-4.3,2.0),(-1.3,-4.35,2.12)],.018,mat('#2a1a18',.9))
def fuji():
    neuf(9); ciel([(-1,'#4a4a6a'),(-.01,'#8a7088'),(0,'#ffd8a0'),(.05,'#ffb890'),(.16,'#e88aa0'),(.35,'#7a7ac8'),(1,'#2a3a8a')],.85); flou(1.8); soleil(.75,.3,.32,'#ffc890',4.4,2); panneau(-4,-5,3,(0,2,0),5,3,'#ffc8b0',130)
    terrain(-16,16,-4,7,lambda X,Y:.1*fbm(X*.7,Y*.7,5,3)-np.clip(Y-3,0,9)**2*.09-.04,mat('#4a5a2a',.95,0,.3,5,.6,c2='#8a8a44'),160,90)
    herbe(12000,-6,6,-3.4,4.4,.1,feuille('#5a7a2a','#d8b860',.4),lambda x,y:-np.clip(y-3,0,9)**2*.09)
    C=[(R.uniform(-5,5),R.uniform(-1.5,3.6)) for _ in range(300)]
    for c,k in(('#ff7ab0',0),('#ffffff',1),('#c86ad8',2)): 
        L=[(x,y) for i,(x,y) in enumerate(C) if i%3==k and abs(x)>.75]; Q=[];N=[]
        for x,y in L:
            for a in range(8): Q.append((x+cos(a*PI/4)*.022,y+sin(a*PI/4)*.022,.17-max(0,y-3)**2*.09)); N.append((cos(a*PI/4)*.5,sin(a*PI/4)*.5-.4,1))
        quads(np.array(Q),.02,feuille(c,c,.4),np.array(N,float),1.5)
    terrain(-60,60,8,56,lambda X,Y:X*0-1.2,eau('#4a5a8a',.05,.8,.06),2,2)
    pin(-2.45,2.2,0,2.35,1); pin(2.9,3.3,-.05,1.7,-1)
    torii(1.55,11.5,-1.35,1.9,mat('#d8371c',.4,0,.1,5,.1,coat=.3))
    for q,x,y in((1,-2.4,14),(-1,5.6,20)): # barques
        V=[];F=[]
        for i in range(13):
            u=i/12*2-1; w=.32*(1-abs(u)**2.6)+.02; z=.22+.3*abs(u)**3; V+=[(x+u*1.2,y-w,-1.2+z),(x+u*1.1,y,-1.28),(x+u*1.2,y+w,-1.2+z)]
        for i in range(12): F+=[(i*3,i*3+3,i*3+4,i*3+1),(i*3+1,i*3+4,i*3+5,i*3+2)]
        o=maille(V,F,bois('#5a3a24','#8a5c38')); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.05; tube([(x,y,-1),(x,y,.25)],.02,bois('#5a3a24','#8a5c38','z')); o=terrain(0,1,0,1,lambda A,B:A*0,mat('#fff0d8',.9,0,.05,3,0,sss=.2),16,16)
        for v in o.data.vertices: a,b,_=v.co; v.co=(x-.3+a*.62*(1-.25*b),y-.03-.16*sin(a*PI)*(1-b*.4),-.72+b*.92)
    couche('fond')
    def cone(X,Y):
        r=np.hypot(X-1,(Y-120)*1.0); a=np.arctan2(Y-120,X-1); z=17.5*np.exp(-r/20)-1.2; z=np.minimum(z,13.4+.3*np.sin(a*7)); return z+ (fbm(a*5,r*.12,5,4)-.5)*np.clip(r/12,0,1.4)*1.2
    m=bpy.data.materials.new('fuji'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=n['Principled BSDF']; p.inputs['Roughness'].default_value=.95; g=n.new('ShaderNodeNewGeometry'); s=n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'],s.inputs[0]); z=n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=.35; z.inputs['Detail'].default_value=7; l.new(g.outputs['Position'],z.inputs['Vector']); a=n.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=7; l.new(z.outputs[0],a.inputs[0]); l.new(s.outputs[2],a.inputs[2]); mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=2; mr.inputs[2].default_value=18; l.new(a.outputs[0],mr.inputs[0]); r=n.new('ShaderNodeValToRGB'); l.new(mr.outputs[0],r.inputs[0]); e=r.color_ramp.elements; e[0].color=hexa('#3a4a68'); e[1].color=hexa('#ffffff'); e[1].position=.68; q=e.new(.56); q.color=hexa('#5a5a88'); l.new(r.outputs[0],p.inputs['Base Color'])
    terrain(-80,82,60,180,cone,m,420,300)
    terrain(-90,90,56,75,lambda X,Y:X*0-1.0,mat('#a88aa8',.9,0,.05,3,0,emit=.25),2,2)
    fond_monts('#6a6488','#a88898',54,3.0,11); boule(-16,170,8.2,2.6,lueur('#fff0c8',5),5)
    for i in range(7): nuee(-21+i*7,57,.1,13,2.4,'#ffd8d0','#c888b0',i+30,.9)
    for i in range(7): nuee(-24+i*8+R.uniform(-1,1),86,4.4+R.uniform(-.6,.6),15,2.6,'#fff0e4','#e098a8',i+3,.85)
    nuee(17,150,17,22,3,'#ffe0c8','#d888a0',12,.8); nuee(-20,150,14.5,26,2.4,'#ffe0c8','#d888a0',13,.7)
    couche('avant'); touffes([(2.4,-4.5,1.96,.7,.3,.2)],2200,.026,feuille('#ff8ab4','#ffd8e6',.6),.3)
def yukimi():
    neuf(7); ciel([(-1,'#5a6a98'),(0,'#8a94c8'),(.1,'#5a68a8'),(1,'#1a2050')],.8); flou(1.6); soleil(.6,-.4,.6,'#c8d4ff',1.7,4); panneau(0,-5,3,(0,3,1),6,3,'#ffd8b0',70)
    N=mat('#eef4ff',.75,0,.03,9,.35,c2='#ffffff',sss=.25); K=mat('#c8321c',.45,0,.15,5,.1); B=bois('#5a3420','#7a4a2c','z')
    terrain(-14,14,-4,30,lambda X,Y:.22*fbm(X*.6,Y*.6,5,2)+.3*np.clip(abs(X)-1.5,0,4)**.8*.35-.12*np.exp(-(X/.8)**2),N,220,200)
    y=9.6; boite(0,y,0,4.6,3.4,.5,PIERRE(),.03)
    for i in range(5): boite(0,y-1.75-i*.26,0,1.9,.3,.5-i*.1,PIERRE(),.02); boite(0,y-1.77-i*.26,.5-i*.1,1.9,.24,.035,N,.015)
    boite(0,y,.5,3.6,2.4,1.45,mat('#f0e6d0',.9,0,.06),.01)
    for x in(-1.8,-.7,.7,1.8): cyl(x,y-1.3,.5,.09,1.55,K); boite(x,y-1.3,1.86,.3,.3,.12,mat('#e0a838',.4,.7))
    for z in(.72,1.86): boite(0,y-1.26,z,3.9,.1,.12,K)
    for x in(-1.25,1.25): boite(x,y-1.23,.86,.86,.03,.92,mat('#ffe2a0',.8,0,0,3,0,emit=1.7,emitc='#ffc870'),0); [boite(x-.43+i*.143,y-1.26,.84,.024,.03,.96,B,.003) for i in range(7)]; [boite(x,y-1.26,.84+i*.19,.86,.03,.024,B,.003) for i in range(6)]
    boite(0,y-1.24,.84,1.2,.03,1.0,mat('#3a1c14',.6),0); lampe(0,y-2,1.4,'#ffb860',60,.2)
    toit(0,y-.1,1.98,5.4,4.4,1.35,mat('#3a4a50',.7),2.2,.3,1.8,12,.02,.06); t=toit(0,y-.1,2.07,5.25,4.2,1.35,N,2.2,.3,1.8,3,.01,.13)
    tube([(-1.1,y-1.6,1.84),(0,y-1.62,1.68),(1.1,y-1.6,1.84)],[.05,.09,.05],mat('#d8c898',.95,0,.3,30,.8,etire=(4,1,1)),12); [tour([(.005,0),(.06,.08),(.07,.2)],q,y-1.62,1.44,mat('#ffffff',.8,0,.03),4) for q in(-.55,0,.55)]
    torii(0,3.9,0,1.75,K); 
    for q in(-1,1): 
        ishidoro(q*1.55,1.35,.05,1.2,mat('#7a7c84',.9,0,.3,8,.8),'#ffb050'); tour([(.34,0),(.3,.06),(.14,.13),(.02,.15)],q*1.55,1.35,1.18,N,20)
        for i in range(8): sapin(q*(2.7+R.random()*4.5+i*.25),2.2+i*2.6,.15,R.uniform(3.6,6.4),neige=.6,n=4200,taille=.03)
        lanterne(q*.72,3.75,1.4,.13,'#ff7a3a',6,12)
    o=boite(0,3.9,2.58,3.1,.3,.09,N,.04)
    for i in range(16): z=-2.6+i*.52; [boule(q*.1+R.uniform(-.02,.02)+.35*sin(z*.7),z+q*.13,.0,.05,mat('#b8c4e4',.9,0,0),2,0,1,(1,1.4,.5)) for q in(-1,1)] if z>1 else None
    couche('fond'); etoiles(260,300,(.04,.2)); fond_monts('#8a98c0','#dfe8fa',40,12,6); [sapin(-18+i*1.5,32+R.uniform(0,5),.5,R.uniform(5,8),neige=.55,n=900,taille=.06) for i in range(25)]
    couche('avant'); boule(-2.5,-4.4,-.3,.62,N,4,.2); boule(2.6,-4.6,-.35,.6,N,4,.2)
