from k import *
from s1 import fond_monts, sol_terre
from s2 import PIERRE
from s3 import objs, dernier, plan
def ruban(P,L,m,haut=(0,0,1)):
    V=[];F=[]
    for i,(p,l) in enumerate(zip(P,L)):
        p=Vector(p); V+=[p-Vector(haut)*l,p+Vector(haut)*l]
        if i: b=2*i; F.append((b-2,b,b+1,b-1))
    return maille(V,F,m,True)
def eki():
    neuf(24); ciel([(-1,'#e8b898'),(0,'#ffd8a8'),(.08,'#ffb48a'),(.3,'#8a8ad0'),(1,'#2a4a98')],.9); flou(1.8); soleil(-.7,-.55,.4,'#ffd0a0',4.6,1.5); panneau(3,-4,3.2,(0,3,1),5,3,'#ffe4cc',90)
    C=mat('#b4aca4',.85,0,.14,5,.3,c2='#ccc4ba'); W=mat('#f6f6f4',.16,0,.02,3,0,coat=1); Bl=mat('#1a4ab0',.2,0,0,3,0,coat=1); V=mat('#0c1018',.05,0,0,3,0,coat=1); F=mat('#a8b0b8',.35,.85,.05); Vf=mat('#2a6a5a',.45,.3,.1)
    for i in range(16):
        for j in range(7): boite(-6+i*.8,-3.6+j*.8,-.1,.79,.79,.1,C,.006)
    J=mat('#ffc81a',.8,0,.08,20,.2)
    for i in range(42): boite(-6.3+i*.3,1.55,0,.29,.3,.012,J,.004); [boule(-6.3+i*.3+a*.08,1.55+b*.08,.012,.022,J,2,0,1,(1,1,.5)) for a in(-1,0,1) for b in(-1,0,1)] if abs(i-21)<13 else None
    boite(0,2.05,-.1,13,.16,.12,mat('#e8e4dc',.8),.01); boite(0,2.1,-1.2,13,.1,1.1,mat('#6a6460',.9,0,.3),0)
    terrain(-14,14,2.1,12,lambda X,Y:X*0-1.1,mat('#6a6058',.95,0,.4,14,.9),4,4); [boite(0,y,-1.02,28,.07,.12,F,.01) for y in(2.75,4.1)]
    # le train : extrudé, le nez à droite
    y0=3.4; N=60; M=28; Vx=[];Fx=[];mi=[]
    for i in range(N+1):
        x=-9+i/N*11.3; u=max(0,(x+1.6)/3.9); s=(1-u**2.4)**.62 if u<1 else 0.02
        for j in range(M):
            a=j/M*2*PI; r=.36; cx=abs(cos(a))**.5*math.copysign(1,cos(a)); sz=abs(sin(a))**.5*math.copysign(1,sin(a)); h=1.18*s**1.15; w=.98*(.25+.75*s); Vx.append((x,y0+cx*w,-.72+(sz*.5+.5)*(h*1.62+.12)))
    for i in range(N):
        for j in range(M): Fx.append((i*M+j,i*M+(j+1)%M,(i+1)*M+(j+1)%M,(i+1)*M+j)); z=sum(Vx[k][2] for k in Fx[-1])/4; x=Vx[i*M][0]; mi.append(0)
    maille(Vx,Fx,[W,Bl],True,mi=mi)
    for z0,l in((-.02,.075),(.17,.02)): X=[-9+i*.1 for i in range(104)]; wx=lambda x:(lambda u:.98*(.25+.75*((1-u**2.4)**.62 if u<1 else 0)))(max(0,(x+1.6)/3.9)); ruban([(x,y0-wx(x)-.012,z0-.33*max(0,(x-.3)/1.4)**2) for x in X],[l*(1-max(0,(x-.4)/1.1)*.6) for x in X],Bl)
    for i in range(15): boite(-8.6+i*.52,y0-.985,.42,.34,.03,.34,mat('#ffe9b8',.1,0,0,3,0,emit=.9,coat=1),.03)
    boite(-1.0,y0-.985,.3,.26,.03,.5,V,.03)
    for q in(-1,1): 
        o=boule(1.72,y0-.42*q if q>0 else y0+.42,.12,.07,lueur('#fff6dc',12),3,0,1,(1.6,.6,.5)); 
    ob=boule(.95,y0-.12,.72,.42,V,4,0,1,(1.5,1.35,.42)); ob.rotation_euler=(0,.36,0); lampe(2.6,y0-.8,.1,'#fff0cc',26,.2)
    # l'abri, l'horloge, le panneau, le banc, le distributeur
    for x in(-3.2,3.2): boite(x,1.0,0,.14,.14,2.55,Vf,.02); tube([(x,1.0,2.0),(x-.5 if x>0 else x+.5,1.0,2.45)],.03,Vf)
    boite(0,.7,2.52,13,3.2,.09,mat('#4a5a58',.6,.3,.2),.01); [boite(-6+i*1.5,.7,2.44,.07,3.2,.09,Vf,.01) for i in range(9)]
    boite(-1.5,1.0,1.36,1.7,.05,.52,mat('#fdfdfb',.4,0,0,3,0,emit=.5),.01); boite(-1.5,.97,1.44,1.7,.01,.09,mat('#0a8a4a',.4,0,0,3,0,emit=.4),0); texte('狐ヶ丘',-1.5,.965,1.70,.24,mat('#16181c',.6),.002,biseau_=0); texte('きつねがおか',-1.5,.965,1.56,.085,mat('#16181c',.6),.002,biseau_=0); [tube([(-1.5+q*.7,1,1.88),(-1.5+q*.7,1,2.5)],.012,Vf) for q in(-1,1)]
    tube([(1.5,1,1.86),(1.5,1,2.5)],.02,Vf); o=tour([(.24,-.05),(.26,0),(.24,.05)],0,0,0,Vf,40); o.location=(1.5,1.0,1.62); o.rotation_euler=(PI/2,0,0); o=tour([(.225,0),(.001,.004)],0,0,0,lueur('#fffaf0',1.3),40); o.location=(1.5,.945,1.62); o.rotation_euler=(PI/2,0,0); K=mat('#101014',.5); tube([(1.5,.93,1.62),(1.5,.93,1.77)],.009,K,6); tube([(1.5,.93,1.62),(1.6,.93,1.57)],.012,K,6); [boule(1.5+.19*sin(k*PI/6),.935,1.62+.19*cos(k*PI/6),.01,K,1) for k in range(12)]
    B=bois('#a86a3a','#d09a60'); [boite(2.35,.95+q*.13,.34,1.3,.11,.035,B,.01) for q in(-1,0,1)]; [boite(2.35,1.17,.5+q*.13,1.3,.03,.1,B,.01) for q in(0,1)]; [boite(2.35+q*.5,1.02,0,.05,.4,.34,F,.01) for q in(-1,1)]; boite(2.65,.95,.375,.26,.16,.2,mat('#c83a3a',.6),.03); tube([(2.58,.95,.57),(2.6,.95,.65),(2.7,.95,.65),(2.72,.95,.57)],.01,K,6)
    couche('fond'); terrain(-90,90,9,300,lambda X,Y:X*0-1.1,mat('#7a8a5a',.95,0,.2,.4,.2),4,4); fond_monts('#8a7aa0','#d8a8a8',70,7,5); nuee(-14,120,13,30,6,'#fff0dc','#d890a0',3,emit=1.4); nuee(18,120,10,26,5,'#fff0dc','#d890a0',8,emit=1.4)
    for i in range(34): x=-28+i*1.7; boite(x,R.uniform(26,34),-1,R.uniform(1.2,2.2),1.4,R.uniform(.9,2.4),mat(R.choice(('#d8c8b8','#c0a898','#a89a98','#e0d4c4')),.9),.02)
    for i in range(9): tube([(-16+i*4,13,-1),(-16+i*4,13,3.6)],.06,mat('#5a5a5e',.7)); tube([(-16.6+i*4,13,3.3),(-15.4+i*4,13,3.3)],.04,mat('#5a5a5e',.7))
    for h in(3.35,3.05): tube([(-18+i*.5,13,h-.18*sin((i%8)/8*PI)) for i in range(80)],.012,mat('#2a2a30'),5)
def rayons():
    for i in range(11): x=-11+i*2.1+R.uniform(-.5,.5); w=R.uniform(.15,.7); ruban([(x+1.8,40,9),(x-1.4,40,.2)],[w*.5,w],mat('#c8fbff',1,0,0,3,0,emit=.6,alpha=R.uniform(.025,.07)),(1,0,0))
    for i in range(7): nuee(-15+i*5,21,.75,11,1.9,'#3aa8c0','#1a6a90',i+50,.95,emit=.7)
    terrain(-60,60,20,90,lambda X,Y:X*0+.12+.4*fbm(X*.3,Y*.3,4,3),mat('#2a7a90',.95,0,.2),80,40)
def marin(prof='#052a4a',haut='#2ab0d0',f=.8):
    ciel([(-1,'#04182e'),(0,prof),(.18,'#0c5a8a'),(.5,haut),(1,'#a8f0ff')],f); soleil(.15,-.35,1,'#b8f4ff',3.2,2); panneau(0,-4,3,(0,3,.4),5,3,'#8ae0ff',120); panneau(-4,1,3,(0,3,0),2,3,'#ff9ac8',60)
SABLE=lambda: mat('#d8c090',.98,0,.12,3,.4,c2='#f0dcb0')
def corail(x,y,z,h,c,c2,g=0):
    m=mat(c,.6,0,.25,8,.4,c2=c2,sss=.15)
    if g%4==0: # branches
        def br(p,d,l,r,n):
            q=p+d*l; tube([p,p.lerp(q,.5)+Vector((R.gauss(0,.02),R.gauss(0,.02),0)),q],[r,r*.85,r*.7],m,8)
            if n==0: boule(q.x,q.y,q.z,r*.95,mat(c2,.5,0,0,3,0,emit=.15),2); return
            for _ in range(3): br(q,(d+Vector((R.gauss(0,.55),R.gauss(0,.35),R.uniform(0,.35)))).normalized(),l*.74,r*.72,n-1)
        br(Vector((x,y,z-.03)),Vector((0,0,1)),h*.36,h*.07,3)
    elif g%4==1: # éventail
        for k in range(26): a=(k/25-.5)*2.3; L=h*(1-.25*abs(a)); tube([(x+sin(a*u)*L*u*.9,y+.03*sin(k*2),z+cos(a*u)*L*u) for u in np.linspace(0,1,8)],[.022*(1-u*.6)*h*1.4 for u in np.linspace(0,1,8)],m,6)
        for j in range(3,9): tube([(x+sin((k/20-.5)*2.3*j/9)*h*(1-.25*abs((k/20-.5)*2.3))*j/9*.9,y,z+cos((k/20-.5)*2.3*j/9)*h*(1-.25*abs((k/20-.5)*2.3))*j/9) for k in range(21)],.007*h*1.4,m,5)
    elif g%4==2: # tubes
        for k in range(9): a,b=R.gauss(0,.13)*h*1.6,R.gauss(0,.1)*h*1.6; l=h*R.uniform(.35,.95); r=h*.075; tour([(r*.7,0),(r,l*.8),(r*1.25,l),(r*.85,l*.99),(r*.7,l*.7)],x+a,y+b,z,m,16)
    else: boule(x,y,z+h*.22,h*.42,m,4,.16,9,(1.15,1,.75))
def algue(x,y,z,h,c='#2a8a5a',c2='#8ad87a'):
    p=R.uniform(0,6); ruban([(x+.07*sin(u*7+p)*(.3+u),y+.05*cos(u*6+p),z+h*u) for u in np.linspace(0,1,18)],[.035*sin(PI*min(1,u*.9+.1))+.004 for u in np.linspace(0,1,18)],feuille(c,c2,.45),(1,.25,0))
def poisson(x,y,z,s,c,c2,q=1):
    m=mat(c,.35,.2,.15,6,.1,coat=.6); boule(x,y,z,s,m,3,0,1,(1.5,.45,.8)); f=feuille(c2,c2,.4); maille([(x-q*s*1.3,y,z),(x-q*s*2.2,y,z+s*.8),(x-q*s*1.9,y,z),(x-q*s*2.2,y,z-s*.8)],[(0,1,2),(0,2,3)],f); maille([(x+q*s*.5,y,z+s*.7),(x-q*s*.7,y,z+s*1.3),(x-q*s*.9,y,z+s*.45)],[(0,1,2)],f); boule(x+q*s*.95,y-s*.32,z+s*.18,s*.16,mat('#ffffff',.2),2); boule(x+q*s*1.02,y-s*.43,z+s*.18,s*.09,mat('#0a0a10',.1),2)
CC=[('#ff5a7a','#ffc0c8'),('#ff8a2a','#ffd890'),('#b05ae8','#f0b8ff'),('#ffcf3a','#fff4b0'),('#2ac8b0','#b8fff0'),('#ff6ab8','#ffd8f0')]
def palais(x,y,z,s,riche=False):
    R1=mat('#d8321c',.4,0,.1,5,.1,coat=.3); T=mat('#1a9a8a',.35,.3,.15,6,.2,c2='#2ac8b0',coat=.6); O=mat('#ffc040',.25,1,.1,5,.1); W=mat('#fff0e0',.7,0,.05); L=lueur('#ffd88a',2.4)
    def corps(cx,cy,cz,l,p,h,n):
        boite(cx,cy,cz-.12*s,l+.5*s,p+.5*s,.14*s,mat('#d8d0c8',.8,0,.15),.02*s); boite(cx,cy,cz,l,p,h,W,.01)
        for i in range(n+1): boite(cx-l/2+i*l/n,cy-p/2,cz,.09*s,.09*s,h,R1,.01)
        for i in range(n): boite(cx-l/2+(i+.5)*l/n,cy-p/2-.01,cz+.12*h,l/n*.6,.03,h*.62,L,.01)
        boite(cx,cy,cz+h-.1*s,l+.12*s,p+.12*s,.1*s,R1,.01); boite(cx,cy-p/2-.07*s,cz+h-.1*s,l+.12*s,.02,.03*s,O,0)
    k=0
    for l,h in((4.2,1.05),(3.0,.85),(1.9,.75)): corps(x,y,z+k,l*s,l*.62*s,h*s,5 if l>2 else 3); k+=h*s; toit(x,y,z+k-.02,(l+1.3)*s,(l*.62+1.3)*s,.62*s,T,l*.55*s if l<2 else l*.8*s,.26*s,1.7,18,.014*s,.04*s,bord=O); k+=.36*s
    for q in(-1,1): boule(x+q*.55*s,y,z+k+.12*s,.12*s,O,3,.4,3,(.8,1,1.7))
    for q in(-1,1): 
        corps(x+q*3.7*s,y+.3*s,z,1.5*s,1.3*s,.95*s,3); toit(x+q*3.7*s,y+.3*s,z+.93*s,2.5*s,2.3*s,.8*s,T,.7*s,.26*s,1.7,14,.014*s,.04*s,bord=O); boite(x+q*2.5*s,y+.2*s,z+.35*s,1.2*s,.35*s,.1*s,R1,.01); [boite(x+q*(2.1+i*.2)*s,y,z+.45*s,.04*s,.04*s,.22*s,R1) for i in range(5)]
    [boite(x,y-(1.55+i*.16)*s,z-.12*s-i*.07*s,1.3*s,.18*s,.08*s,mat('#e8e0d8',.8),.01) for i in range(4)]
def kaitei():
    neuf(26); marin(); flou(1.7); terrain(-16,16,-5,19,lambda X,Y:.16*fbm(X*.6,Y*.6,5,3)+.018*np.sin(Y*9+2*np.sin(X*1.3))-.08+np.clip(Y-9,0,40)*.02,SABLE(),260,260); Rk=mat('#2a4a5a',.95,0,.4,3,.9,c2='#5a7a7a')
    for x,y,r in((-2.7,3.1,.95),(-3.7,4.3,1.5),(2.9,3.4,.9),(3.9,4.8,1.6),(-1.9,2.1,.35),(2.1,2.2,.32),(-5.5,8,2.4),(5.8,9,2.6)): rocher(x,y,0,r,Rk,(1.1,1,1.1))
    P=[(-2.0,1.6,.62,0),(-2.75,2.3,1.0,1),(-1.35,2.5,.5,3),(-3.3,2.9,1.2,0),(-1.7,3.6,.7,2),(1.75,1.75,.62,2),(2.55,2.3,.95,0),(1.35,2.9,.5,3),(3.2,2.7,1.15,1),(2.0,3.7,.8,0),(-2.3,.7,.3,3),(2.35,.8,.32,0),(-4.4,4,1.4,1),(4.3,4,1.4,2),(-1.2,5.5,.7,0),(1.3,6,.8,1)]
    for i,(x,y,h,g) in enumerate(P): corail(x,y,.02,h,*CC[i%6],g)
    for i in range(46): q=R.choice((-1,1)); algue(q*R.uniform(1.6,4.8),R.uniform(1.8,7.5),0,R.uniform(.7,2.0))
    for i in range(13): poisson(-1.9+i%5*.34+R.uniform(-.1,.1),4.4+R.uniform(-.4,.4),1.55+i//5*.22+R.uniform(-.06,.06),.075,'#ffb02a','#ff6a1a')
    poisson(1.75,2.2,1.4,.14,'#2a6af0','#ffd83a',-1); poisson(2.3,3,1.75,.12,'#ff5aa0','#ffd0e8',-1)
    X,Y=-.92,.95; [tube([(X,Y,.05),(X+cos(a)*.09,Y+sin(a)*.07,.06),(X+cos(a)*.18,Y+sin(a)*.14,.03)],[.05,.04,.008],mat('#ff7a3a',.7,0,.2,20,.5),10) for a in np.arange(5)*2*PI/5+.3]
    V=[];n=13; Sh=mat('#ffd8e0',.35,0,.2,10,.3,coat=.6)
    couche('fond'); palais(0,27,1.4,1.05); [rocher(x,28,.2,r,mat('#1a4a6a',.95),(1.6,1,.6)) for x,r in((-7,4),(7,4.4),(0,3.4),(-12,5),(13,5))]
    rayons()
def ryuuguu():
    neuf(28); marin('#0a2a5a','#3a8ad8',.7); flou(1.8); W=mat('#e8e4e8',.5,0,.12,5,.15,coat=.3)
    terrain(-16,16,-5,40,lambda X,Y:.14*fbm(X*.6,Y*.6,5,3)-.16+np.clip(np.abs(X)-1.2,0,3)*.05,SABLE(),240,240)
    for j in range(24):
        for i in range(3): boite(-.72+i*.72+R.uniform(-.01,.01),-3.4+j*.62,-.05,.7,.6,.07,W,.02)
    palais(0,12.5,.35,.86,True)
    torii(0,7.4,-.02,1.55,mat('#d8321c',.4,0,.1,5,.1,coat=.4),None,0,True)
    O=mat('#ffc040',.25,1,.1,5,.1); Pe=mat('#fff4fa',.12,.1,.05,2,0,coat=1,emit=.06,emitc='#ffd8f0')
    for q in(-1,1):
        for yy in(1.9,4.2,6.4): tour([(.24,0),(.24,.1),(.12,.16),(.1,.75),(.2,.85),(.23,.92),(.1,.93)],q*1.75,yy,0,O if yy>9 else mat('#d8321c',.4,0,.1,coat=.4),24); boule(q*1.75,yy,1.1,.19,Pe,4); lampe(q*1.75,yy-.4,1.15,'#ffd0f0',8,.2); point('perle',(q*1.75,yy,1.1))
    for i,(x,y,h,g) in enumerate([(-2.5,1.3,.7,0),(-3.0,2.8,1.15,1),(-2.4,3.4,.8,2),(-3.9,3.9,1.6,0),(2.5,1.4,.65,1),(3.1,2.6,1.2,0),(2.4,3.5,.75,3),(4.0,4,1.6,2),(-2.7,5.6,1.1,1),(2.7,5.8,1.1,0),(-4.6,6.5,1.7,2),(4.8,7,1.8,1)]): corail(x,y,.0,h,*CC[(i+2)%6],g)
    for i in range(34): q=R.choice((-1,1)); algue(q*R.uniform(2.3,5.2),R.uniform(3,9),0,R.uniform(.9,2.2),'#2a6a9a','#8ae0e8')
    # la boîte de laque, la tortue
    L=mat('#101014',.15,0,0,3,0,coat=1); boite(1.12,.95,.02,.4,.28,.17,L,.02); boite(1.12,.95,.195,.43,.31,.06,L,.02); [boite(1.12+a,.95,.02,.03,.32,.24,O,.005) for a in(-.12,.12)]; tube(cercle(1.12,.785,.16,.045),.012,mat('#e8283a',.6),6,True); [tube([(1.12,.785,.13),(1.12+q*.05,.77,.05),(1.12+q*.08,.77,.03)],.012,mat('#e8283a',.6),6) for q in(-1,1)]
    X,Y,Z=-1.75,3.0,1.6; T=mat('#3a7a5a',.6,0,.3,6,.4,c2='#7ac08a'); boule(X,Y,Z,.36,mat('#6a4a24',.4,0,.5,5,.7,c2='#c8963a',coat=.4),4,.05,4,(1.25,1,.55)); boule(X,Y,Z-.07,.33,mat('#e8dca0',.7),3,0,1,(1.2,1,.4)); boule(X+.52,Y-.06,Z+.06,.13,T,3,0,1,(1.2,.9,.9)); boule(X+.6,Y-.17,Z+.1,.025,mat('#0a0a10',.1),2)
    for a,b,l in((.28,-.3,.5),(-.3,-.26,.3)): ruban([(X+a+.1*u-.3*u*u,Y+b-.3*u,Z-.05+.3*u*l) for u in np.linspace(0,1,8)],[.1*sin(PI*(u*.8+.2)) +.01 for u in np.linspace(0,1,8)],T,(1,0,-.2))
    for i in range(12): poisson(1.2+i%4*.4+R.uniform(-.1,.1),6+R.uniform(-.4,.4),2.15+i//4*.25,.085,'#ff7ab0','#ffe0f0',-1)
    couche('fond'); [rocher(x,32,.0,r,mat('#16406a',.95,0,.3),(1.2,1,1.2)) for x,r in((-13,7),(13,8),(-6,4),(7,4))]
    rayons()
def dotto():
    neuf(30); ciel([(-1,'#5ab0ff'),(0,'#a8e0ff'),(.3,'#5aa8ff'),(1,'#2a6af0')],1.05); flou(2.4); soleil(-.5,-.65,.8,'#fff6e0',4.8,1); panneau(3,-4,3,(0,2,.5),4,3,'#ffffff',80)
    s=.42; H=mat('#5ac83a',.55,0,.06,9,.1,coat=.3); T=mat('#c87a3a',.7,0,.12,9,.2,coat=.15); Br=mat('#d8582a',.55,0,.08,9,.1,coat=.3); O=mat('#ffc41a',.3,.3,.05,3,0,coat=.8); G=mat('#7a5ae0',.22,0,.03,3,0,coat=1); P=mat('#9aa0b0',.6,0,.08,9,.15)
    c=lambda i,j,k,m,b=.03: boite(i*s,j*s,k*s,s*.985,s*.985,s*.985,m,b)
    def haut(i,j):
        if abs(i)<4+max(0,j-6)*.45: return 0
        return int(max(0,min(5,(abs(i)-3)*.5+max(0,j-6)*.25+1.6*(fbm(np.array([[i*.3]]),np.array([[j*.3]]),3,2)[0,0]-.5))))
    for j in range(-9,18):
        for i in range(-14-j//2,15+j//2):
            if abs(i*s)>2.6*(9+j*s)/9+.4: continue
            h=haut(i,j); boite(i*s,j*s,(h-1)*s,s*.985,s*.985,s*.985,H,.03); 
            if h: boite(i*s,j*s,(h-2)*s,s*.985,s*.985,s*.985,T,.03)
    def brique(i,j,k): c(i,j,k,Br); [boite(i*s+dx*s,j*s-s*.495,k*s+dz*s,l*s,.012,.05*s,mat('#5a1a0a',.8),0) for dx,dz,l in((0,.3,1),(0,.63,1))]; [boite(i*s+dx*s,j*s-s*.495,k*s+dz*s,.05*s,.012,.3*s,mat('#5a1a0a',.8),0) for dx,dz in((.0,.02),(-.25,.34),(.25,.34),(0,.67))]
    def quest(i,j,k): c(i,j,k,O,.04); texte('狐',i*s,j*s-s*.53,k*s+s*.5,.34,mat('#fffbe8',.4,0,0,3,0,emit=.6),.01); [boite(i*s+a*s*.36,j*s-s*.5,k*s+s*.5+b*s*.36-.02,.04,.02,.04,mat('#a86a00',.4,.5),.005) for a in(-1,1) for b in(-1,1)]
    for i in(-6,-5): brique(i,5,4)
    quest(-4,5,4); quest(4,5,4); [brique(i,5,4) for i in(5,)]; quest(6,5,4)
    def tuyau(x,y,h): cyl(x,y,0,.34,h,G,n=40); tour([(.34,h-.02),(.43,h),(.43,h+.24),(.33,h+.25),(.3,h-.1)],x,y,0,G,40); 
    tuyau(-1.95,1.7,.62); tuyau(2.05,2.2,1.0)
    X,Y,Z=2.05,2.2,1.2; tube([(X,Y,Z-.3),(X,Y,Z+.1)],.05,H,10); boule(X,Y-.06,Z+.24,.15,O,3); [boule(X+.24*sin(a*PI/3),Y,Z+.24+.24*cos(a*PI/3),.14,mat('#ff9ac8',.45,coat=.5),3) for a in range(6)]
    for i in range(5): o=tour([(.001,-.035),(.13,-.035),(.15,-.02),(.15,.02),(.13,.035),(.001,.035)],0,0,0,O,28); o.location=(-.84+i*.42,4.2,1.9+.12*sin(i/4*PI)); o.rotation_euler=(PI/2,0,.5+.2*i)
    # champignon étoilé, drapeau
    X,Y=-1.22,.9; tour([(.09,0),(.11,.12),(.1,.18)],X,Y,.0,mat('#fff4dc',.6),20); tour([(.2,.14),(.23,.2),(.19,.32),(.09,.39),(.001,.4)],X,Y,0,mat('#2a9ae0',.35,coat=.8),28); [boule(X+.17*sin(a),Y-.17*cos(a),.28,.05,mat('#ffffff',.4),2) for a in(-.9,.1,1.1)]
    tube([(3.3,3.8,0),(3.3,3.8,2.35)],.025,mat('#e8e8f0',.3,.6)); boule(3.3,3.8,2.4,.06,O,3); maille([(3.28,3.8,2.28),(3.28,3.8,1.85),(2.75,3.8,2.06)],[(0,1,2)],mat('#2ac04a',.7))
    # le château
    couche('fond'); cx,cy=0,18; k=.3; b=lambda x,z,l,h,m=P,y=0: [boite(cx+(x-l/2+.5+i)*k,cy+y,z*k,k*.97,k*.97,k*.97,m,.03) if 0 else boite(cx+(x-l/2+.5+i)*k,cy+y,(z+j)*k,k*.97,k*.97,k*.97,m,.03) for i in range(l) for j in range(h)]
    b(0,0,13,5); [b(x,5,1,1) for x in range(-6,7,2)]; b(0,5,5,4,P,1); [b(x,9,1,1,P,1) for x in(-2,0,2)]
    for x in(-6.5,6.5): b(x,0,3,8,P,-.3); [b(x+d,8,1,1,P,-.3) for d in(-1,1)]; tube([(cx+x*k,cy,8*k),(cx+x*k,cy,11*k)],.05,mat('#e8e8f0')); maille([(cx+x*k,cy,11*k),(cx+x*k,cy,9.6*k),(cx+x*k+.45,cy,10.3*k)],[(0,1,2)],mat('#e83a3a',.7))
    boite(cx,cy-.2,0,3*k,.2,3*k,mat('#1a1420',.9),.02); [boite(cx+x*k,cy-.17,2.6*k,.6*k,.1,1.1*k,mat('#ffd84a',.5,0,0,3,0,emit=1),0) for x in(-4,4)]; [boite(cx+x*k,cy+.83,6.4*k,.7*k,.1,1.2*k,mat('#ffd84a',.5,0,0,3,0,emit=1),0) for x in(-1,1)]
    terrain(-60,60,8,60,lambda X,Y:X*0-.02,H,2,2)
    Nb=mat('#ffffff',.9,0,0,3,0,emit=.35)
    for x,z in((-11,5),(6.5,4.6),(-5,3.6),(16,4.5),(1.5,5.4)):
        for a,h in((-2,1),(-1,2),(0,3),(1,2),(2,1),(3,1)): boite(x+a*.75,34,z,.74,.74,.75*h,Nb,.05)
    for x,h in((-10,5),(-7,3),(9,6),(12,4)): 
        for j in range(h): boite(x,26,j*1.0,(h-j)*1.5,1.4,.98,mat('#3aa84a',.7,0,.05),.06)
def neon_():
    neuf(32); ciel([(-1,'#0a0818'),(0,'#3a1a4a'),(.2,'#1a1238'),(1,'#060410')],.6); flou(1.5); A=mat('#14141c',.1,0,.5,2.2,.35,c2='#2a2a34',spec=.9)
    terrain(-9,9,-5,40,lambda X,Y:.012*fbm(X*2,Y*2,4,3)-.01,A,60,60)
    for i in range(7): boite(0 if 0 else -2.0+i*.66,.9,.0,.34,1.3,.008,mat('#d8d8d0',.6,0,.25,8,.1,emit=.12),0)
    cs=['#ff2a7a','#2ae0ff','#ffd02a','#8a4aff','#2aff9a','#ff6a2a']; K=['居酒屋','カラオケ','ラーメン','喫茶店','焼き鳥','ゲーム','寿司','本屋','薬局','酒場','銭湯','写真館']; n=0
    for q in(-1,1):
        y=1.9
        while y<30:
            l=R.uniform(1.5,2.4); h=R.uniform(3.6,8); X=q*(3.0+R.uniform(0,.25)); boite(X+q*1.2,y+l/2,0,2.4,l-.04,h,mat(R.choice(('#2a2434','#1e2430','#34283a','#262a38')),.8,0,.3,4,.3),.02); c=cs[n%6]
            boite(X-q*.02,y+l/2,.08,.06,l*.78,1.15,lueur(R.choice(('#ffc070','#ff9a50','#ffd8a0','#7ac8ff','#ff7ab0')),R.uniform(.25,.9)),.01); [boite(X-q*.06,y+l/2+(d-.5)*l*.78,.05,.05,.04,1.2,mat('#1a1a20',.5)) for d in(0,.33,.66,1)]
            boite(X-q*.3,y+l/2,1.32,.7,l*.86,.06,mat(c,.6,0,.05),.01); boite(X-q*.06,y+l/2,1.42,.05,l*.84,.3,lueur(c,1.7),.01)
            for f in range(int((h-1.9)/.55)):
                for w in range(3):
                    if R.random()<.7: boite(X-q*.01,y+l*(.2+w*.3),1.95+f*.55,.03,l*.2,.3,lueur(R.choice(('#ffd890','#ffe8c0','#9ad0ff','#ff9ac0')),R.uniform(.3,1.3)),0)
            # enseigne verticale en drapeau
            t=K[n%12]; hh=.34*len(t)+.12; zz=.98+.045*y+R.uniform(0,.15); xs=X-q*(.36+.0*n); boite(xs,y+.18,zz,.42,.12,hh,mat('#101018',.4),.02); ob=boite(xs,y+.115,zz+.03,.36,.01,hh-.06,lueur(c,.35),0); texte(t,xs,y+.1,zz+hh/2,.29,lueur('#ffffff' if n%2 else c,4),.006,vertical=True,biseau_=0); neon([(xs-.2,y+.1,zz+.02),(xs+.2,y+.1,zz+.02),(xs+.2,y+.1,zz+hh-.02),(xs-.2,y+.1,zz+hh-.02)],c,6,.011,True); lampe(xs-q*.3,y-.3,zz+.4,c,26,.2)
            if n in(0,1): point('neon',(xs,y+.1,zz+hh/2))
            y+=l; n+=1
    for k in range(3): 
        y=3.5+k*4; tube([(x,y,3.0+k*.5-.3*(1-(x/3)**2)) for x in np.linspace(-3,3,16)],.012,mat('#08080c'),6)
        for x in np.linspace(-2.1,2.1,5): lanterne(x,y,3.0+k*.5-.3*(1-(x/3)**2)-.2,.12,'#ff4a2a',5,6)
    for i in range(9): # passants sous parapluie
        x=R.uniform(-1.5,1.5); y=4.6+i*1.7; tour([(.15,0),(.17,.35),(.15,.7),(.16,.85),(.06,.95)],x,y,0,mat(R.choice(('#c8a87a','#5a6a9a','#a83a4a','#d8d0c8','#3a5a4a')),.7,0,.1,3,0,emit=.05),14); boule(x,y,1.05,.1,mat('#100c10',.7),3); c=cs[(i*2+1)%6]; tour([(.44,1.18),(.36,1.31),(.2,1.4),(.01,1.44)],x,y,0,mat(c,.3,0,0,3,0,trans=.0,coat=.6,emit=.18),10)
    X,Y=-2.1,1.3; boite(X,Y,.06,.55,.45,1.25,mat('#e8e8f0',.3,coat=.6),.03); boite(X,Y-.235,.5,.46,.02,.68,mat('#e8fbff',.3,0,0,3,0,emit=2),0); [cyl(X-.17+(i%4)*.115,Y-.26,.55+i//4*.2,.03,.13,mat(cs[i%6],.3,0,0,3,0,emit=.4,coat=.5),n=10) for i in range(12)]
    couche('fond'); 
    for i in range(16): x=-8+i*1.1; h=R.uniform(6,13); boite(x,48+i%3*3,0,1.5,1.5,h,mat('#1a1630',.8),0); [boite(x+R.uniform(-.6,.6),47.1+i%3*3,R.uniform(1,h-.4),.2,.05,.2,lueur(R.choice(cs+['#ffe8c0']*4),1.6),0) for _ in range(14)]
    boite(0,46,8.4,2.4,.2,1.3,lueur('#ff2a7a',1.2),.05); texte('東京',0,45.8,9.05,1.0,lueur('#ffffff',4),.01,biseau_=0)
def oshiro():
    neuf(34); ciel([(-1,'#c8dcec'),(0,'#eaf4fc'),(.1,'#b0daf4'),(.4,'#4a9ae0'),(1,'#1a58b0')],1.0); flou(1.8); soleil(-.6,-.65,.62,'#fff0d0',5.2,1)
    terrain(-22,22,-5,16,lambda X,Y:.12*fbm(X*.7,Y*.7,5,3)-.05-np.clip(Y-4.5,0,9)*.09,sol_terre('#5a6a30','#9aa85a'),180,120); herbe(8000,-6,6,-3.6,4.6,.1,feuille('#4a8a2a','#a8cc5a',.4),lambda x,y:x*0+.01,garde=lambda x,y:abs(x)>.55)
    for i in range(16): boule(R.uniform(-.35,.35),-3+i*.5,-.03,R.uniform(.16,.25),PIERRE(),3,.2,2,(1.3,1,.25))
    y=52; W=mat('#fbfaf4',.7,0,.03,5,.05); T=mat('#4a5866',.6,.1,.2,6,.3); B=bois('#2a2420','#4a3c34'); O=mat('#ffc83a',.25,1); P=mat('#a89a88',.9,0,.45,2.2,.9,c2='#6a6258')
    # douves, base de pierre incurvée
    terrain(-60,60,9.5,47,lambda X,Y:X*0-.75,eau('#2a6a7a',.12,1.4,.05),2,2)
    def base(x,yy,l,p,h,z0,ev=.35):
        V=[];F=[];n=14
        for j in range(n+1): u=j/n; e=ev*(1-u)**2*h; V+=[(x-l/2-e,yy-p/2-e,z0+h*u),(x+l/2+e,yy-p/2-e,z0+h*u),(x+l/2+e,yy+p/2+e,z0+h*u),(x-l/2-e,yy+p/2+e,z0+h*u)]
        for j in range(n): F+=[(j*4+i,j*4+(i+1)%4,j*4+4+(i+1)%4,j*4+4+i) for i in range(4)]
        F.append((n*4,n*4+1,n*4+2,n*4+3)); maille(V,F,P)
        for j in range(int(h/.3)):
            u=(j+.5)/int(h/.3); e=ev*(1-u)**2*h; X=x-l/2-e
            while X<x+l/2+e: w=R.uniform(.28,.6); boite(X+w/2,yy-p/2-e+.02,z0+h*u-.15,w*.96,.22,.29,mat(R.choice(('#a89a88','#8a8074','#bcae9a','#96897a')),.9,0,.3,5,.6),.05); X+=w
    base(0,y+3,60,8,1.4,-.8,.2); base(0,y,5.6,4.4,1.5,.6)
    def tenshu(x,yy,z,ls,s=1):
        k=z
        for i,(l,h) in enumerate(ls):
            p=l*.78; boite(x,yy,k,l,p,h,W,.02); nb=max(2,int(l/.75))
            for a in range(nb): boite(x-l/2+(a+.5)*l/nb,yy-p/2-.01,k+h*.3,.26,.05,h*.42,B,.01); [boite(x-l/2+(a+.5)*l/nb-.08+b*.08,yy-p/2-.04,k+h*.3,.03,.03,h*.42,W,0) for b in range(3)]
            k+=h; der=i==len(ls)-1; toit(x,yy,k-.04,l+1.0*s,p+1.0*s,(.95 if der else .5)*s,T,(l*.7 if der else l*.95),.2*s,1.6,22,.014,.045,bord=W)
            if not der:
                gx=0; g=.62*s; V=[(x-g*1.3,yy-p/2-.46*s,k+.06),(x+g*1.3,yy-p/2-.46*s,k+.06),(x,yy-p/2-.46*s,k+.72*s),(x,yy-p/2+.4,k+.72*s),(x-g*1.3,yy-p/2+.4,k+.06),(x+g*1.3,yy-p/2+.4,k+.06)]; maille(V,[(0,1,2)],W); 
                for q,(a,b) in((-1,(0,4)),(1,(1,5))): ob=maille([V[a],V[b],V[3],V[2]],[(0,1,2,3)],T); so=ob.modifiers.new('s','SOLIDIFY'); so.thickness=.07; so.offset=1
            k+=(.34 if not der else .5)*s
        for q in(-1,1): tube([(x+q*ls[-1][0]*.36,yy,k+.3*s),(x+q*ls[-1][0]*.42,yy,k+.55*s),(x+q*ls[-1][0]*.3,yy,k+.8*s)],[.1*s,.09*s,.02*s],O,10)
    tenshu(0,y,2.1,[(4.9,1.0),(4.0,.95),(3.1,.85),(2.2,.8)]); tenshu(-7.2,y+.5,.6,[(2.6,.8),(1.8,.75)],.8); tenshu(7.4,y+.5,.6,[(2.8,.8),(1.9,.75)],.8)
    for q in(-1,1): boite(q*13,y-1.6,.6,14,.3,.8,W,.01); toit(q*13,y-1.6,1.38,14.4,.9,.3,T,14.2,.02,1.3,40,.012,.04)
    pin(-2.6,2.3,0,2.2,1); pin(2.95,3.0,0,1.9,-1)
    for i in range(26): x=-24+i*1.9; (pin(x,45.6+R.uniform(0,1),.3,R.uniform(1.8,3),R.choice((-1,1)),dens=420,taille=.12) if abs(x)>5 else None)
    cs=('#ffb0c8','#fff0f4'); [touffes([(q*x,45,1.2+R.uniform(-.2,.4),1.5,1,.95) for x in(5.5,9,13,17) for q in(-1,1)],360,.13,feuille(*cs,.4),.3)]
    couche('fond'); fond_monts('#5a8a6a','#8ab89a',85,8,3); fond_monts('#7aa4c4','#b0cce0',125,14,8); terrain(-90,90,54,110,lambda X,Y:X*0,mat('#5a8a5a',.95),2,2); nuee(-19,150,11,34,10,'#ffffff','#a8c8e4',5,emit=1.8); nuee(22,155,13,38,12,'#ffffff','#a8c8e4',6,emit=1.8); nuee(-2,160,16,26,4,'#ffffff','#b8d4ec',9,emit=1.6)
    couche('avant'); touffes([(-2.75,-4.3,1.85,.8,.3,.16),(2.7,-4.4,1.95,.5,.3,.1)],1500,.03,feuille('#ffb0c8','#fff0f4',.5),.2)
def umidensha():
    neuf(36); ciel([(-1,'#5a78b8'),(-.01,'#c0a8c8'),(0,'#ffe0c8'),(.06,'#ffc0b8'),(.2,'#b0a0e0'),(.45,'#5a7ad8'),(1,'#1a3a98')],1.0); flou(1.8); soleil(.6,-.5,.45,'#ffd8b8',4.0,2); panneau(-3,-4,3,(0,3,.4),4,3,'#d8d0ff',90)
    E=eau('#4a78a8',.035,2.2,.03,(1,3,1)); terrain(-70,70,-6,400,lambda X,Y:X*0-.06,E,2,2)
    Q=bois('#8a7060','#c0a890','y',.7)
    for i in range(16): boite(-1.42+i*.19,-1.2,-.02,.182,5.4,.05,Q,.008)
    for x in(-1.5,1.5):
        for y in(-1.4,.2,1.5): cyl(x,y,-.3,.06,.62,bois('#6a5444','#8a7060','z'))
    # rails juste sous l'eau, train de deux voitures
    F=mat('#8a5a4a',.5,.7,.3); [boite(0,y,-.05,60,.06,.04,F,0) for y in(6.6,7.7)]; [boite(-16+i*.5,7.15,-.075,.22,1.7,.04,bois('#5a4438','#7a6454','y'),0) for i in range(65)]
    Cr=mat('#fff0d4',.3,0,.04,4,.05,coat=.6); Rg=mat('#d8402e',.3,0,.04,4,.05,coat=.6); K=mat('#3a3a44',.5,.5); L=mat('#fff0c0',.1,0,0,3,0,emit=1.25,emitc='#ffd890',coat=1)
    for k,x in enumerate((-3.6,1.15)):
        y=7.15; boite(x,y,.28,4.5,1.6,.62,Rg,.08); boite(x,y,.86,4.5,1.6,.66,Cr,.08); boite(x,y,.87,4.52,1.62,.05,Cr,.02); toit_=boite(x,y,1.5,4.4,1.45,.13,mat('#8a92a4',.5,.4,.1),.06); 
        for i in range(8): (boite(x-1.75+i*.5,y-.81,.95,.38,.03,.38,L,.02) if i not in(1,6) else boite(x-1.75+i*.5,y-.815,.36,.4,.03,1.02,mat('#e8d0a8',.4,coat=.5),.02)); 
        for i in(1,6): boite(x-1.75+i*.5,y-.83,.95,.24,.02,.36,L,.02)
        for q in(-1.4,1.4): boite(x+q,y,.08,.95,1.2,.22,K,.04); [cyl(x+q+d,y-.62,.0,.0,0.01,K) if 0 else boule(x+q+d,y-.62,.12,.17,K,3,0,1,(1,.3,1)) for d in(-.28,.28)]
        for q in(-1,1): boite(x+q*2.26,y,.95,.03,1.1,.4,L,.03)
    boule(3.44,6.85,.55,.09,lueur('#fff4d0',10),3); boule(3.44,7.5,.55,.09,lueur('#fff4d0',10),3); lampe(4.0,6.4,.6,'#ffe0a0',30,.2); tube([(1.15,7.15,1.62),(.8,7.15,1.95),(1.4,7.15,2.02)],.02,K); point('phare',(3.44,6.85,.55))
    for x in(-9,-4.6,0,4.6,9): tube([(x,8.6,-.1),(x,8.6,2.6)],.045,bois('#5a4a44','#7a6a60','z')); tube([(x-.05,8.6,2.45),(x-.05,7.1,2.45)],.022,K)
    for h in(2.4,2.1): tube([(-13+i*.4,7.15,h) for i in range(66)],.008,K,5)
    # panneau d'arrêt, lanterne, sandales
    X,Y=1.12,1.05; tube([(X,Y,0),(X,Y,1.35)],.025,bois('#5a4438','#7a6454','z')); boite(X,Y,.95,.62,.05,.36,mat('#fdfaf0',.6,0,.05),.015); texte('終点',X,Y-.03,1.15,.19,mat('#2a2a34',.7),.002,biseau_=0); boite(X,Y-.027,1.0,.6,.003,.05,mat('#2a6ac8',.6),0); lanterne(-1.18,1.1,.95,.12,'#ffb45a',5,10); tube([(-1.35,1.1,0),(-1.35,1.1,1.25),(-1.18,1.1,1.25),(-1.18,1.1,1.12)],.018,bois('#5a4438','#7a6454','z'))
    couche('fond'); 
    for x,y,r in((-12,90,3),(15,110,4.5)): rocher(x,y,-.6,r,mat('#5a6a7a',.95,0,.3,1,.7,c2='#7a9a7a'),(1.9,1,.8))
    nuee(-20,160,8,40,16,'#fff4ec','#a878b8',5,emit=1.25); nuee(20,165,10,46,19,'#fff4ec','#a878b8',6,emit=1.25); nuee(-2,170,4,44,7,'#fff0e4','#b888b8',9,emit=1.15); nuee(38,170,6,36,9,'#fff4ec','#a878b8',2,emit=1.15)
def oorora():
    neuf(38); ciel([(-1,'#081428'),(0,'#1a4a5a'),(.12,'#0e2a48'),(1,'#040818')],.75); flou(1.6); soleil(-.4,-.4,.8,'#c0ffe8',.9,8); soleil(.6,-.3,.6,'#c8c0ff',1.0,8)
    N=mat('#eaf4ff',.75,0,.03,7,.4,c2='#ffffff',sss=.25); B=bois('#4a2e1e','#7a5034'); 
    terrain(-16,16,-5,30,lambda X,Y:.22*fbm(X*.5,Y*.5,5,3)-.1+np.clip(np.abs(X)-1.3,0,4)*.07-.02,N,260,260)
    # chalet
    X,Y=2.9,8.2
    for k in range(9): tube([(X-1.25,Y-.9,.1+k*.17),(X+1.25,Y-.9,.1+k*.17)],.092,B,12); [tube([(X+q*1.12,Y-1.05,.17+k*.17),(X+q*1.12,Y+1.1,.17+k*.17)],.092,B,10) for q in(-1,1)]
    toit(X,Y,1.55,3.3,2.8,1.05,mat('#3a2a20',.9),2.9,.0,1.05,4,.0,.08); toit(X,Y,1.64,3.25,2.75,1.06,N,2.8,.0,1.1,2,.0,.16)
    boite(X-.45,Y-1.0,.0,.52,.1,1.15,bois('#6a3a20','#9a5c34','z'),.02); boite(X+.5,Y-1.0,.62,.66,.06,.56,lueur('#ffc060',4),.01); [boite(X+.5+a,Y-1.04,.62,.04,.05,.56,B) for a in(-.33,0,.33)]; [boite(X+.5,Y-1.04,.62+a,.7,.05,.04,B) for a in(0,.27,.54)]; lampe(X+.5,Y-1.7,.8,'#ffb050',60,.3); boite(X+.8,Y+.4,2.0,.34,.34,.75,mat('#6a6460',.9,0,.3,6,.6),.02); boite(X+.8,Y+.4,2.75,.42,.42,.1,N,.04); point('cheminee',(X+.8,Y+.4,2.9)); lanterne(X-.05,Y-1.25,1.05,.09,'#ffb45a',5,8)
    # traîneau, piquets, lac gelé
    X,Y=-1.75,1.9; [tube([(X-.6,Y+q*.2,.05),(X+.45,Y+q*.2,.05),(X+.68,Y+q*.2,.16),(X+.66,Y+q*.2,.34)],.02,mat('#c83a2a',.4,coat=.5),8) for q in(-1,1)]; [boite(X-.1,Y+q*.13,.22,1.1,.1,.03,bois('#a8683a','#d09a60'),.01) for q in(-1,0,1)]; [tube([(X+a,Y+q*.2,.05),(X+a,Y+q*.2,.24)],.016,mat('#c83a2a',.4)) for a in(-.4,.25) for q in(-1,1)]; boite(X-.25,Y,.25,.36,.3,.26,mat('#2a7a5a',.7,0,.1),.03); boite(X-.25,Y,.25,.06,.31,.265,mat('#ffd04a',.5),.02); boite(X-.25,Y,.25,.37,.06,.265,mat('#ffd04a',.5),.02)
    for x,y,h in((-3.3,3.4,2.6),(-2.4,5.2,2.9),(-4.4,4.8,3.4),(4.6,4.2,3.0),(3.9,8.3,3.8),(-3.4,9.5,2.8),(5.6,12,3.4)): sapin(x,y,0,h,neige=.6,n=2400,taille=.05)
    for i in range(40): q=R.choice((-1,1)); sapin(q*R.uniform(3.4,17),R.uniform(13,24),.1,R.uniform(1.8,3.2),neige=.5,n=700,taille=.085)
    couche('fond'); etoiles(900,300,(.04,.26)); fond_monts('#2a4a6a','#a8d0e0',60,4.6,12)
    im=None
    for k,(yy,z0,c0,c1,amp,ph,H) in enumerate(((150,8.5,'#3affa0','#8a4aff',9,0,13),(170,11,'#2affd0','#ff4ac0',12,2.2,15),(190,7,'#6affa0','#2a8aff',10,4.1,10))):
        n=420; hh=24; V=[];F=[];col=[]
        for i in range(n):
            u=i/(n-1); x=-62+u*124; yb=yy+amp*sin(u*9+ph)+4*sin(u*23+ph*2); z=z0+2.6*sin(u*5.5+ph)+.9*sin(u*13+ph); I=(.45+.55*sin(u*11+ph)**2)*(.55+.45*fbm(np.array([[u*60]]),np.array([[k*3.]]),4,3)[0,0]*1.6)
            for j in range(hh): v=j/(hh-1); V.append((x+v*2,yb,z+v*H*(.7+.5*sin(u*7+ph)**2))); a=I*min(1,v*9)*(1-v)**1.7; A,Bb=hexa(c0),hexa(c1); w=min(1,v*1.7); col.append([A[t]*(1-w)+Bb[t]*w for t in range(3)]+[a])
        for i in range(n-1):
            for j in range(hh-1): b=i*hh+j; F.append((b,b+hh,b+hh+1,b+1))
        m=bpy.data.materials.new('au'); m.use_nodes=True; nn=m.node_tree.nodes; ll=m.node_tree.links; nn.clear(); at=nn.new('ShaderNodeVertexColor'); at.layer_name='c'; em=nn.new('ShaderNodeEmission'); mu=nn.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=2.2; tr=nn.new('ShaderNodeBsdfTransparent'); ad=nn.new('ShaderNodeAddShader'); ou=nn.new('ShaderNodeOutputMaterial'); ll.new(at.outputs[0],em.inputs[0]); ll.new(at.outputs[1],mu.inputs[0]); ll.new(mu.outputs[0],em.inputs[1]); ll.new(em.outputs[0],ad.inputs[0]); ll.new(tr.outputs[0],ad.inputs[1]); ll.new(ad.outputs[0],ou.inputs[0])
        o=maille(V,F,m,True); a=o.data.color_attributes.new('c','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.array(col,np.float32).ravel()); o.visible_shadow=False
def ile(x,y,z,r,m,herb=True,h=1.5):
    G=np.linspace(0,2*PI,64,endpoint=False); V=[];F=[]; J=[(1,0),(1.03,-.08),(.93,-.25),(.7,-.55),(.42,-.95),(.16,-1.35),(.01,-1.5)]
    for q,b in J:
        for a in G: k=1+.16*sin(a*3+x)+.1*sin(a*7+y)+(.14*sin(a*13+b*9) if b<-.1 else 0); V.append((x+cos(a)*r*q*k,y+sin(a)*r*q*k*.8,z+b*r*h/1.5*(1+.25*sin(a*5+x) if b<-.2 else 1)))
    for j in range(len(J)-1): F+=[(j*64+i,j*64+(i+1)%64,(j+1)*64+(i+1)%64,(j+1)*64+i) for i in range(64)]
    maille(V,F,m,True); V=[(x,y,z+.12*r)]+[(x+cos(a)*r*1.02*(1+.16*sin(a*3+x)+.1*sin(a*7+y))*t,y+sin(a)*r*1.02*(1+.16*sin(a*3+x)+.1*sin(a*7+y))*.8*t,z+.12*r*(1-t*t)) for t in(.5,.85,1) for a in G]
    F=[(0,1+i,1+(i+1)%64) for i in range(64)]+[(1+j*64+i,65+j*64+i,65+j*64+(i+1)%64,1+j*64+(i+1)%64) for j in(0,1) for i in range(64)]; maille(V,F,mat('#5a9a3a',.95,0,.3,4,.5,c2='#a8d05a'),True)
    C=[]
    for _ in range(int(900*r)): a=R.uniform(0,6.28); t=R.random()**.5; C.append((x+cos(a)*r*t,y+sin(a)*r*.8*t,z+.12*r*(1-t*t)+.02))
    quads(np.array(C),.05*max(.6,min(1.6,y/12)),feuille('#4a9a2a','#c0e070',.4),np.array([(R.gauss(0,1),-1,.3) for _ in C]),1.8)
def tenkuu():
    neuf(40); ciel([(-1,'#f8d0c0'),(0,'#ffe8d0'),(.12,'#ffd0c8'),(.35,'#8ac0f0'),(1,'#2a6ad0')],1.05); flou(1.8); soleil(.6,-.6,.65,'#fff0d0',4.2,1.5); panneau(-3,-4,3,(0,3,.4),4,3,'#ffd8e8',90)
    Rk=mat('#8a7a78',.95,0,.45,2.2,.9,c2='#c0aca0'); W=mat('#ece6e0',.75,0,.15,5,.3); V=mat('#d8371c',.4,0,.1,5,.1,coat=.4)
    ile(0,1.0,-.56,4.7,Rk,h=1.2)
    for j in range(15): boite(0,-3.2+j*.52,-.06,1.5-.03*j,.49,.09,W,.03)
    torii(0,3.0,0.02,1.75,V,None,0,True); 
    for q in(-1,1): ishidoro(q*1.45,1.5,-.02,1.0,mat('#d8d0cc',.85,0,.2,8,.6)); 
    cerisier(-2.35,1.5,-.1,2.3,2,('#ffa8c4','#fff0f4'),.25,3200,.032,.55,.1); cerisier(2.5,1.9,-.1,2.0,2,('#ffa8c4','#fff0f4'),-.25,3000,.032,.5,.09)
    # marches flottantes, torii dans les nuages, le sanctuaire
    for i in range(14): boite(.9*sin(i*.62),4.7+i*.95,.05+i*.11,1.05,.5,.1,W,.03); rocher(.9*sin(i*.62),4.7+i*.95,-.03+i*.11,.4,Rk,(1.1,.6,.7))
    for i,k in((8,.8),(12,.9)): torii(.9*sin(i*.62),4.7+i*.95,.15+i*.11,k,V)
    ile(0,34,1.6,3.8,Rk,h=1.0); T=mat('#2a8a9a',.4,.2,.15,6,.2,coat=.5); O=mat('#ffc040',.25,1)
    X,Y,Z=0,34,2.0; boite(X,Y,Z,3.4,2.4,.25,W,.04); boite(X,Y,Z+.25,2.6,1.7,.95,mat('#fff4e6',.7),.01); [boite(X-1.3+i*.52,Y-.86,Z+.25,.1,.1,.95,V,.01) for i in range(6)]; [boite(X-1.04+i*.52,Y-.87,Z+.36,.34,.03,.66,lueur('#ffd88a',2),.01) for i in range(5)]; toit(X,Y,Z+1.18,4.3,3.3,.8,T,2.8,.28,1.7,18,.014,.045,bord=O); boite(X,Y,Z+1.75,1.4,1,.6,mat('#fff4e6',.7),.01); [boite(X+q*.65,Y-.5,Z+1.75,.08,.08,.6,V) for q in(-1,1)]; toit(X,Y,Z+2.32,2.6,2.2,.75,T,1.2,.26,1.7,16,.014,.045,bord=O); [cerisier(q*2.8,34.4,1.9,1.9,1,('#ffa8c4','#fff0f4'),0,900,.06,.6,.09) for q in(-1,1)]
    for x,y,z,r in((-5.2,18,1.9,1.4),(5.6,20,1.6,1.6),(-6.2,38,4.4,1.5),(7,42,4.6,1.7)): ile(x,y,z,r,Rk); (pin(x,y,z+.1,r*1.0,1,dens=1500,taille=.06) if x<0 else torii(x,y,z+.2,r*.75,V))
    for x,y,z in((-5.2,18,1.9),(5.6,20,1.6)): ruban([(x+.45,y-1.0,z+.02),(x+.6,y-1.35,z-.4),(x+.62,y-1.4,z-3.2)],[.13,.15,.32],mat('#e8fbff',.3,0,0,3,0,emit=.7,alpha=.55),(1,0,0))
    for i in range(9): nuee(-9+i*2.3+R.uniform(-.4,.4),6.2+(i%3)*2.6,-1.1+R.uniform(-.2,.2)+(i%3)*.12,6,2.2,'#ffffff','#d890b8',i+2,emit=1.12)
    couche('fond')
    for i in range(9): nuee(-34+i*8.5,70+(i%3)*9,-5+R.uniform(-1,3),24,9,'#fffaf4','#d088b0',i+11,emit=1.12)
    for i in range(8): nuee(-46+i*13,130,1+R.uniform(-2,4),34,9,'#fffaf4','#a898d8',i+21,emit=1.05,a=.8)
    nuee(-22,160,30,40,7,'#ffffff','#c0c8f0',31,emit=1.6,a=.7); nuee(26,160,34,40,6,'#ffffff','#c0c8f0',32,emit=1.6,a=.7)
    couche('avant'); touffes([(-2.75,-4.3,1.9,.7,.3,.14)],1400,.028,feuille('#ffa8c4','#fff0f4',.5),.2); nuee(-2.6,-3.6,-.62,3.2,.7,'#ffffff','#f0c0d8',4,emit=1.12,a=.8); nuee(2.7,-3.6,-.66,3.2,.7,'#ffffff','#f0c0d8',5,emit=1.12,a=.8)
neon_.__name__='neon'
globals()['neon_scene']=neon_
