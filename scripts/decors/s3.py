from k import *
from s1 import fond_monts, sol_terre
from s2 import PIERRE
def objs(): return bpy.data.collections[__import__('k').COUCHE].objects
def dernier(): return objs()[-1]
def plan(x,y,z,l,h,m,rz=0): o=maille([(-l/2,0,0),(l/2,0,0),(l/2,0,h),(-l/2,0,h)],[(0,1,2,3)],m); o.location=(x,y,z); o.rotation_euler=(0,0,rz); return o
def kyoushitsu():
    neuf(12); ciel([(-1,'#ffe0b0'),(0,'#ffd8a0'),(.1,'#ffb888'),(1,'#6a9ad8')],1.1); flou(2.2)
    M=mat('#f0e4c8',.95,0,.05,3,.1); B=bois('#8a5a34','#b07a4a','x',.4,.2); Bz=bois('#8a5a34','#b07a4a','z',.4,.2); F=mat('#8a9098',.35,.9,.05); Bl=bois('#d8a868','#f0c888','x',.35,.4)
    for i in range(30): boite(-5+i*.36,2,-.06,.355,11,.06,bois('#a87040','#c89058','y',.22,.45),.003)
    y=6.6; boite(0,y+.1,0,12,.1,4,M,0); boite(0,y,0,12,.06,.5,B)
    boite(.35,y,.95,4.6,.08,1.5,mat('#1f5a44',.75,0,.2,2.2,.05,c2='#2f7058'),0); 
    for z in(.9,2.44): boite(.35,y-.03,z,4.76,.12,.07,B)
    for q in(-1,1): boite(.35+q*2.36,y-.03,.9,.07,.12,1.6,Bz)
    boite(.35,y-.12,.88,4.4,.16,.03,B); [tube([(-.6+i*.25,y-.14,.93),(-.5+i*.25,y-.14,.93)],.014,mat(c,.9,0,0,3,0),8) for i,c in enumerate(('#ffffff','#ffd84a','#ff7a8a'))]
    Cr=mat('#f4f8f0',.95,0,.1,30,0,emit=.25); texte('夢は大きく',.0,y-.06,1.95,.36,Cr,.002,biseau_=0); texte('十二月二十八日',2.2,y-.06,1.72,.13,mat('#ffe88a',.95,0,0,3,0,emit=.25),.002,vertical=True,biseau_=0); neon([(-.75,y-.06,1.52),(.8,y-.06,1.55)],'#ff9ab0',.8,.008)
    K=[(-1.2,1.35),(-1.12,1.6),(-1.02,1.42),(-.84,1.42),(-.74,1.6),(-.66,1.35),(-.72,1.2),(-.93,1.12),(-1.14,1.2)]; neon([(a-.2,y-.06,b-.02) for a,b in K],'#ffffff',.9,.007,True); [boule(q,y-.05,1.33,.016,Cr,2) for q in(-1.2,-1.05)]
    tour([(.2,0),(.2,.04)],0,0,0,mat('#ffffff',.5,0,0),32); o=dernier(); o.location=(.35,y,2.78); o.rotation_euler=(PI/2,0,0); tube(cercle(.35,y-.05,2.78,.2),.018,mat('#2a2a30',.4),8,True); tube([(.35,y-.06,2.78),(.35,y-.06,2.92)],.01,mat('#1a1a1a')); tube([(.35,y-.06,2.78),(.26,y-.06,2.72)],.012,mat('#1a1a1a'))
    # fenêtres à gauche, rideaux gonflés, lumière du soir
    X=-3.15
    for yy in np.arange(-1.5,6.6,1.6):
        boite(X,yy,0,.12,.12,4,mat('#e8e4d8',.7)); boite(X,yy+.8,.0,.1,1.6,.82,M,0); boite(X+.05,yy+.8,.82,.24,1.6,.05,Bl); boite(X,yy+.8,1.75,.06,1.6,.05,F); boite(X,yy+.8,.9,.05,.05,2.4,F)
    for yy,g in((1.5,1),(4.7,2)):
        V=lambda A,Bb:A*0; o=terrain(0,1,0,1,V,mat('#fff8ea',.9,0,.02,3,0,trans=.0,sss=.3,emit=.12),50,30); 
        for v in o.data.vertices: a,b,_=v.co; v.co=(X+.2+.06*sin(a*40)+.5*(1-b)**1.5*sin(a*PI)*.8,yy-.5+a*1.0,.95+b*1.75)
    # pupitres : deux rangées de chaque côté, sa place près de la fenêtre
    def pupitre(x,y,s=1,rz=0):
        boite(x,y,.52,.62,.42,.035,Bl,.012); boite(x,y,.4,.56,.38,.1,F,.01)
        for a in(-1,1):
            for b in(-1,1): tube([(x+a*.27,y+b*.17,.42),(x+a*.27,y+b*.17,0)],.013,F,8)
        y-=.42; boite(x,y,.32,.36,.34,.025,Bl,.01); boite(x,y-.17,.52,.36,.02,.17,Bl,.008)
        for a in(-1,1): tube([(x+a*.16,y-.16,.68),(x+a*.16,y-.15,0)],.012,F,8); tube([(x+a*.16,y+.15,.32),(x+a*.16,y+.16,0)],.012,F,8)
    for x in(-2.3,-1.35,1.35,2.3,3.2):
        for yy in(1.3,2.7,4.1): pupitre(x,yy)
    for i,c in enumerate(('#c83a3a','#2a5aa8','#e8b83a')): boite(-1.3,1.32,.555+i*.045,.3-.02*i,.22,.045,mat(c,.7),.006,.12*i)
    boite(2.35,1.3,.555,.24,.17,.012,mat('#fbfaf2',.8,0,0),.002,.2); tube([(2.45,1.25,.57),(2.56,1.36,.57)],.007,mat('#e8b020',.5),6)
    boite(0,5.6,0,1.15,.5,.88,B,.02); boite(0,5.6,.88,1.25,.58,.04,Bz,.012); tour([(.05,0),(.075,.05),(.04,.15),(.05,.18)],-.35,5.5,.92,mat('#7ab8d8',.15,0,0,3,0,coat=.8),20); touffes([(-.35,5.5,1.2,.16,.14,.12)],5200,.03,feuille('#ff9ab8','#fff0d0',.4),.3)
    soleil(-.95,-.06,.42,'#ffc070',7,1); panneau(1,-4,3.6,(0,4,1),5,3,'#fff0dc',150)
    couche('fond'); [cerisier(-9-i*2.2,4+i*4.5,-1.5,5.4,2,('#ffb0c8','#ffeaf0'),0,900,.06,1) for i in range(3)]; nuee(-20,40,6,18,4,'#fff4e0','#f0b8a0',4)
def konbini():
    neuf(14); ciel([(-1,'#0a0c1c'),(0,'#2a2650'),(.2,'#141838'),(1,'#060818')],.7); flou(1.8)
    A=mat('#23262e',.3,0,.5,3,.35,c2='#3a3e48',spec=.7); W=mat('#eef0f2',.5,0,.05); y=8.4; Vv=mat('#1a9a6a',.4,0,0,3,0,emit=1.3,emitc='#1aa870'); O=mat('#ff8a2a',.4,0,0,3,0,emit=1.5,emitc='#ff8020'); F=mat('#c8ccd4',.3,.9,.03)
    terrain(-14,14,-4,24,lambda X,Y:X*0-.005,A,2,2); 
    for i in range(5): boite(-3+i*1.5,2.4,0,.08,3.6,.006,mat('#e8e8e0',.7,0,.1),0)
    boite(0,y-.9,0,7.4,.9,.1,mat('#a8a8a8',.8,0,.2),.02)
    # l'enseigne, l'auvent, les murs
    boite(0,y+.0,2.2,7.2,.34,.6,W,.02); boite(0,y-.19,2.24,7.1,.02,.17,Vv,0); boite(0,y-.19,2.43,7.1,.02,.14,O,0); boite(0,y-.19,2.59,7.1,.02,.17,Vv,0); boite(-1.5,y-.21,2.26,2.5,.03,.48,mat('#ffffff',.4,0,0,3,0,emit=2.4),.02); texte('きつねマート',-1.5,y-.24,2.5,.34,mat('#0f8a5a',.5,0,0,3,0,emit=.4),.004); boite(2.6,y-.21,2.3,.42,.03,.4,mat('#ffffff',.4,0,0,3,0,emit=2.2),.02); texte('24',2.6,y-.24,2.5,.28,O,.004)
    boite(0,y+3.6,0,7.2,.1,2.4,W,0); boite(0,y+1.8,2.15,7.2,3.7,.08,mat('#fafafa',.9,0,0),0); boite(0,y+1.8,-.01,7.2,3.6,.03,mat('#e8e4dc',.12,0,.03),0)
    for q in(-1,1): boite(q*3.55,y+1.8,0,.12,3.6,2.3,W,0); boite(q*3.45,y-.02,0,.3,.16,2.25,W)
    for x in(-2.3,-1.1,.0,1.25,2.4): boite(x,y-.02,0,.05,.07,2.2,F)
    for z in(0,2.12): boite(0,y-.02,z,7,.07,.09,F)
    Vt=mat('#e8f8ff',.02,0,0,3,0,alpha=.07); plan(-2.1,y-.03,.09,2.5,2,Vt); plan(2.2,y-.03,.09,2.2,2,Vt)
    for i in range(5): boite(-2.8+i*1.4,y+1,2.08,1.0,.2,.03,lueur('#f8fcff',9),0)
    panneau(0,y+1.6,2.05,(0,y+1.6,0),6.6,2.6,'#f4faff',240); panneau(0,y-.4,2.0,(0,0,0),6.8,1.2,'#e8f4ff',170)
    # les rayons : boissons, onigiri, magazines
    cc=['#e8382a','#f0b020','#2a8a4a','#2a6ac8','#f0f0f0','#e86aa0','#8a4ac8','#f07a2a','#1a1a24','#9ad8e8']
    for r,(yy,x0,x1) in enumerate(((y+2.9,-3.2,3.2),(y+1.6,-3,-.7),(y+1.6,.9,3))):
        for z in(.25,.62,.99,1.36,1.7):
            boite((x0+x1)/2,yy,z,x1-x0,.4,.03,F,0); x=x0+.08
            while x<x1-.05:
                w=R.uniform(.055,.12); c=R.choice(cc); n=R.randint(1,4)
                for _ in range(n):
                    if x>x1-.05: break
                    h=R.uniform(.16,.27); (cyl(x,yy-.12,z+.03,w*.45,h,mat(c,.25,0,.05,3,0,coat=.6),w*.32,10) if R.random()<.55 else boite(x,yy-.12,z+.03,w*.92,.12,h,mat(c,.5,0,.08,9,0),.006)); x+=w*1.06
        boite((x0+x1)/2,yy+.2,0,x1-x0,.05,1.95,W,0)
    for i in range(12): boite(-3.1+i*.17,y+.25,.72+.0*(i%2),.15,.03,.24,mat(R.choice(cc),.4,0,.3,14,0),0,0,-.25)
    boite(-2.2,y+.32,.0,2.1,.3,.7,F); boite(.62,y+1.1,0,.8,.5,.85,W,.02); boite(.62,y+.95,.85,.5,.35,.42,mat('#ffcf70',.3,0,0,3,0,emit=1.4,emitc='#ffb040'),.02); [boule(.45+i*.12,y+.8,.98,.05,mat('#a85a1c',.6,0,.3,20,.5),2) for i in range(4)]
    # dehors : distributeurs, nobori, vélo, poubelles, flaques
    for i,(c,t) in enumerate((('#d8282a','あったか'),('#2a5ac8','つめた〜い'))):
        x=-3.15+i*.02 if i==0 else -2.33; yy=y-1.0; boite(x,yy,0.1,.74,.6,1.72,mat(c,.3,0,.03,3,0,coat=.5),.03); boite(x,yy-.31,.92,.62,.02,.78,mat('#f4fbff',.3,0,0,3,0,emit=2.2),0)
        for a in range(3):
            for b in range(6): cyl(x-.25+b*.1,yy-.35,.97+a*.24,.032,.14,mat(R.choice(cc),.25,0,0,3,0,coat=.6,emit=.35),n=10)
        boite(x,yy-.31,.3,.5,.02,.18,mat('#16181c',.3),.01); lampe(x,yy-.8,1.2,'#e8f6ff',22,.3)
    for i,c in enumerate(('#e8382a','#f0a020')):
        x=2.75+i*.62; tube([(x-.2,y-1.4,0),(x-.2,y-1.4,2.0),(x+.22,y-1.4,2.0)],.014,F,8); o=terrain(0,1,0,1,lambda A,B:A*0,mat(c,.8,0,.05,3,0,sss=.1),14,30)
        for v in o.data.vertices: a,b,_=v.co; v.co=(x-.19+a*.4,y-1.4+.05*sin(b*7+a*3+i),.55+b*1.43)
        texte('おでん' if i==0 else '肉まん',x+.01,y-1.47,1.72,.27,mat('#ffffff',.7,0,0,3,0,emit=.3),.002,vertical=True)
    panneau(-5,-1,3,(0,3,.6),2,2,'#5a7aff',120); panneau(4.5,-2,3,(1,3,.6),2,2,'#ff8a5a',70)
    couche('fond')
    for i in range(46):
        x=-30+i*1.35+R.uniform(-.4,.4); yy=R.uniform(26,46); h=R.uniform(3.5,9.5); boite(x,yy,0,R.uniform(1.6,3.2),2,h,mat('#181c30',.8,0,.1),0)
        for _ in range(int(h*4)): boite(x+R.uniform(-.8,.8),yy-1.02,R.uniform(.6,h-.3),.22,.02,.16,lueur(R.choice(('#ffd88a','#ffe8c0','#a8d0ff','#ff9a6a')),R.uniform(.6,2.4)),0)
    etoiles(100,300,(.04,.16)); boule(16,150,15.5,1.7,lueur('#fff4dc',2),4)
def himawari():
    neuf(16); ciel([(-1,'#c8dcf0'),(0,'#e8f4ff'),(.1,'#a8d8f8'),(.4,'#4a9ae8'),(1,'#1a5ab8')],1.0); flou(1.5); soleil(-.55,-.6,.75,'#fff0c8',7,1); panneau(3,-5,3,(0,2,.6),5,3,'#ffe8b8',90)
    terrain(-22,22,-4,40,lambda X,Y:.12*fbm(X*.5,Y*.5,5,3)-.05+np.clip(Y-14,0,30)*.05,sol_terre('#7a5a34','#b08a54'),160,160)
    Pt=feuille('#f0a010','#ffd428',.45); Ti=mat('#4a7a2a',.8,0,.2,5,.2); Fe=feuille('#3a6a24','#7aa83a',.4); Ce=mat('#4a2814',.95,0,.4,30,1,c2='#7a4a1c')
    def fleur(x,y,h,r,det=True):
        dx,dy=R.uniform(-.25,.1),-1; t=(x+dx*.12,y-.1,h); 
        if det: tube([(x,y,0),(x+R.uniform(-.03,.03),y,h*.6),(x+dx*.05,y+.02,h*.97),(x+dx*.1,y-.06,h)],.022,Ti,8)
        o=tour([(r*.52,0),(r*.5,.03),(r*.3,.055),(0.001,.06)],0,0,0,Ce,24 if det else 10); o.location=t; e=(PI/2-.25,0,dx*.8); o.rotation_euler=e; M=o.rotation_euler.to_matrix()
        V=[];F=[]
        for c in range(2 if det else 1):
            n=17 if det else 11
            for i in range(n):
                a=2*PI*(i+c*.5)/n+R.uniform(-.06,.06); l=r*(1.0+R.uniform(-.1,.12)); w=r*.17; b=len(V); u=Vector((cos(a),sin(a),0)); s=Vector((-sin(a),cos(a),0)); z=Vector((0,0,1))
                for k,(d,ww,hh) in enumerate(((.42,.5,.01),(.7,1,.05-c*.03),(1,.02,-.02-c*.02))): V+=[M@(u*l*d-s*w*ww+z*hh*r*4*.4)+Vector(t),M@(u*l*d+s*w*ww+z*hh*r*4*.4)+Vector(t)]
                F+=[(b,b+1,b+3,b+2),(b+2,b+3,b+5,b+4)]
        maille(V,F,Pt)
        return x,y,h
    L=[]
    for i in range(80):
        y=.7+i*.085+R.uniform(0,.3); q=R.choice((-1,1)); x=q*(1.05+R.random()*(1.6+y*.55)); L.append(fleur(x,y,R.uniform(1.0,1.6),R.uniform(.15,.22)))
    for i in range(500): y=8+R.random()**1.3*26; x=R.uniform(-1,1)*(3.6+y*.62); fleur(x,y,1.35+max(0,y-14)*.05+R.uniform(-.15,.2),R.uniform(.2,.28),False)
    C=[];N=[]
    for x,y,h in L:
        for k in range(7): a=R.uniform(0,6.28); C.append((x+cos(a)*.14,y+sin(a)*.1,h*R.uniform(.2,.85))); N.append((cos(a)*.5,sin(a)*.5-.4,.8))
    quads(np.array(C),.15,Fe,np.array(N),1.2); touffes([(R.uniform(-16,16),8.4+i*.5,.62+max(0,8+i*.5-14)*.05,1.5,.6,.55) for i in range(60)],420,.13,Fe,.2)
    herbe(9000,-6,6,-3.6,8,.14,feuille('#5a8a2a','#b0c050',.4),lambda x,y:x*0+.02,garde=lambda x,y:(abs(x)>.95)|(y<-.8))
    boite(3.15,11,.4,.08,.08,2.0,bois('#7a5a3a','#a07a50','z')); boite(3.15,11,1.7,1.1,.06,.06,bois('#7a5a3a','#a07a50')); tour([(.3,0),(.26,.3),(.34,.62)],3.15,11,1.1,mat('#2a5aa0',.9,0,.2,9,.3),12); boule(3.15,10.95,1.98,.18,mat('#e8d0a0',.9),3); tour([(.46,0),(.2,.08),(.16,.24),(.01,.28)],3.15,11,2.1,mat('#d8b060',.9,0,.3,24,.6),20)
    couche('fond'); fond_monts('#4a7a4a','#7aa86a',56,6,4); fond_monts('#6a9ac0','#98bcd8',80,9,7); nuee(-13,120,11,26,8,'#ffffff','#a8c4e0',5,emit=1.9); nuee(16,130,9.5,30,9,'#ffffff','#a8c4e0',6,emit=1.9); nuee(2,140,6,20,4,'#ffffff','#b8d0e8',7,emit=1.9)
def hamabe():
    neuf(18); ciel([(-1,'#a8e0f0'),(0,'#dcf6ff'),(.08,'#a0dcf8'),(.4,'#3a9ae8'),(1,'#1458b8')],1.0); flou(1.6); soleil(.5,-.6,.8,'#fff4d8',5.6,1)
    Sb=mat('#f0d8a4',.98,0,.1,3,.35,c2='#ffeec8'); terrain(-14,14,-4,9,lambda X,Y:.07*fbm(X*.7,Y*1.2,6,3)+.012*np.sin(Y*16+3*fbm(X,Y,3,1)*6)-np.clip(Y-3.6,0,9)*.09-.05,Sb,320,260)
    terrain(-60,60,4.1,120,lambda X,Y:.05*np.sin(Y*1.6+np.sin(X*.5)*1.2)*np.exp(-Y*.04)-.17,eau('#0a8aa8',.18,1.6,.05,(1,2.4,1)),240,400)
    for k,(yy,l) in enumerate(((4.55,.4),(5.9,.22),(8.2,.26),(11.5,.3))): # l'écume
        C=[]
        for _ in range(5200 if k<2 else 3400): x=R.uniform(-9,9)*(1+k*.3); C.append((x,yy+.22*sin(x*1.1+k*2)+.1*sin(x*3.1)+R.gauss(0,l*.28),-.115+R.uniform(0,.03)))
        quads(np.array(C),.045+k*.012,mat('#ffffff',.8,0,0,3,0,emit=.25),np.tile([0,0,1.],(len(C),1)))
    def palmier(x,y,h,p):
        P=[Vector((x+p*(i/10)**1.8*h*.4,y,h*i/10-.1)) for i in range(11)]; tube(P,[.12-.006*i+(.012 if i%2 else 0) for i in range(11)],mat('#8a6a48',.95,0,.35,12,.9),12); t=P[-1]
        for k in range(13):
            a=k/13*6.28+R.uniform(-.1,.1); L=h*.52; pts=[t+Vector((cos(a)*L*u,sin(a)*L*u*.8,.36*L*sin(u*2.0)-.75*L*u*u*.75)) for u in np.linspace(0,1,12)]; tube(pts,[.018*(1-i/13) for i in range(12)],mat('#5a7a2a',.7),6); C=[];V=[];F=[]
            for i in range(1,12):
                d=(pts[i]-pts[i-1]).normalized(); s=d.cross(Vector((0,0,1))).normalized()
                for f in(0,.33,.66):
                    b=pts[i-1].lerp(pts[i],f); l=.34*L*sin((i+f)/12*PI*.92+.25)
                    for q in(-1,1): n=len(V); e=b+(s*q*.8+d*.45+Vector((0,0,-.42)))*l; V+=[b-d*.03,b+d*.03,e]; F.append((n,n+1,n+2))
            maille(V,F,feuille('#2f7a2f','#8ac04a',.4))
        [boule(t.x+cos(k*2)*.1,t.y+sin(k*2)*.1,t.z-.12,.085,mat('#6a4a2a',.8,0,.2),2) for k in range(4)]
    palmier(-2.35,2.4,2.0,.5); palmier(-3.6,3.4,2.5,-.25); palmier(3.6,3.0,2.35,-.55)
    # parasol, transats, pastèque, bouée, château de sable, nageurs lointains
    X,Y=1.95,1.75; tube([(X,Y,0),(X+.18,Y+.05,1.5)],.022,mat('#f4f4f0',.4)); V=[];n=16
    for j in range(7):
        for i in range(n*3): a=i/(n*3)*2*PI; r=j/6*.95; V.append((cos(a)*r,sin(a)*r,-.34*(j/6)**1.8-.02*abs(sin(a*n/4))*(j/6)))
    F=[];I=[]
    for j in range(6):
        for i in range(n*3): F.append((j*n*3+i,j*n*3+(i+1)%(n*3),(j+1)*n*3+(i+1)%(n*3),(j+1)*n*3+i)); I.append((i//6)%2)
    o=maille(V,F,[mat('#e8382e',.8,0,.04,3,0,sss=.2),mat('#fffaf0',.8,0,.03,3,0,sss=.2)],True,mi=I); o.location=(X+.19,Y+.05,1.55); o.rotation_euler=(0,.12,0)
    boite(X,Y-.1,0.02,.62,1.2,.03,mat('#2a8ac8',.95,0,.05,40,.5),.01,.2); [boite(X+dx,Y-.1,.051,.09,1.2,.004,mat('#ffffff',.95,0,0),0,.2) for dx in(-.18,.18)]
    boule(1.2,.95,.17,.19,mat('#1c5a24',.35,0,.0,3,0,coat=.5),4); [tube([(1.2+.192*sin(b)*cos(a)*1.0,.95+.192*sin(b)*sin(a),.17+.192*cos(b)) for b in np.linspace(.12,3.0,18)],.012,mat('#0c2e12',.4),6) for a in np.linspace(0,6.28,10)[:-1]]
    tube(cercle(-1.75,1.0,.1,.26,48,'xy'),.09,mat('#ff7a3a',.25,0,0,3,0,coat=.8),16,True); tube([(-1.49,1.0,.2),(-1.49,1.0,.02)],.0,mat('#ffffff',.3)) 
    for i in range(3): tour([(.17-.03*i,0),(.15-.03*i,.17)],-1.2,2.2,.0+.17*i,Sb,18)
    for q in(-1,1): tour([(.1,0),(.085,.22),(.11,.25),(.001,.38)],-1.2+q*.27,2.2,0,Sb,16)
    tube([(-1.2,2.2,.5),(-1.2,2.2,.74)],.007,mat('#8a5a34')); plan(-1.12,2.2,.64,.15,.09,mat('#e8382e',.8,0,0,3,0))
    for x,y,c in((.72,.6,'#ffb0b8'),(-.8,.45,'#fff0d8'),(2.6,.6,'#ffc890')): tour([(.001,.0),(.05,.012),(.06,.03),(.01,.05)],x,y,.0,mat(c,.4,0,.2,20,.3),9)
    couche('fond'); 
    for x,r in((-17,5),(13,3.4),(17,2.2)): rocher(x,60,0,r,mat('#4a6a4a',.95,0,.4,1,.8,c2='#8a9a6a'),(1.5,1,.8))
    nuee(-12,130,11,30,11,'#ffffff','#9ac4e4',5,emit=1.9); nuee(20,135,8,26,8,'#ffffff','#9ac4e4',9,emit=1.9); 
    V=[(0,0,0),(1.2,0,0),(0,0,3)]; [setattr(maille([(a*s,b,c*s) for a,b,c in V]+[],[(0,1,2)],mat('#ffffff',.8,0,0)),'location',(x,50,.2)) for x,s in((4,.8),(-6,.55))]; [boite(x+.3*s,50,-.1,1.5*s,.4,.3*s,mat('#ffffff',.5)) for x,s in((4,.8),(-6,.55))]
    couche('avant'); palm=[(2.55,-4.4,1.95,.7,.3,.14)]; touffes(palm,500,.13,feuille('#2f7a2f','#8ac04a',.5),.1,3)
def onsen():
    neuf(20); ciel([(-1,'#182038'),(0,'#5a5a8a'),(.1,'#3a4078'),(1,'#0e1438')],.75); flou(1.7); soleil(-.5,-.5,.7,'#b8c8ff',1.7,4)
    N=mat('#eef4ff',.8,0,.03,9,.35,c2='#ffffff',sss=.2); K=mat('#4a4844',.75,0,.4,4,.9,c2='#7a766c'); B=bois('#5a3420','#8a5a38','z'); Bh=bois('#5a3420','#8a5a38','x')
    terrain(-14,14,-5,26,lambda X,Y:np.where((X/3.3)**2+((Y-5.2)/3.4)**2<1,-.7,np.where(Y<1.9,-.12,.1+.15*fbm(X,Y,5,2))),mat('#5a5a5a',.9,0,.3,4,.6,c2='#8a8880'),240,240)
    terrain(-4,4,1.4,9,lambda X,Y:X*0-.08,eau('#3ac8c8',.09,2.6,.08),2,2); panneau(0,4.5,2.6,(0,4.6,0),4,3,'#b8f0ff',90)
    for i in range(44):
        a=i/44*6.28; x,y=cos(a)*3.35,5.2+sin(a)*3.45; r=R.uniform(.24,.5)*(1 if y>3 else .42); rocher(x+R.uniform(-.1,.1),y+R.uniform(-.1,.1),-.02 if y>3 else -.1,r,K); 
        if y>2.6 and R.random()<.8: boule(x,y,r*.5,r*.72,N,3,.2,1,(1.2,1,.42))
    for x,y,r in((-2.75,7.4,.95),(-1.9,8.3,.7),(2.7,7.6,.85)): rocher(x,y,.1,r,K,(1.1,1,1)); boule(x,y-.05,.1+r*.68,r*.62,N,3,.15,1,(1.2,1,.4))
    for i in range(6): boite(-1.75+i*.7,.35,.02,.68,1.7,.07,bois('#7a5234','#a87a50','y'),.01) if 0 else None
    for i in range(30): boite(-4.4+i*.3,-1.35,.0,.285,6.2,.07,bois('#7a5234','#a87a50','y',.5,.1),.008)
    # le tuyau de bambou, la cascade, le toit de bois, la palissade
    y=9.6
    for i in range(70): boite(-7+i*.2,y+.6,0,.17,.05,1.7,bois('#6a4a2c','#8a6a44','z'),.008)
    for z in(.4,1.4): tube([(-7,y+.55,z),(7,y+.55,z)],.035,mat('#4a5a2a',.5))
    for x in(.9,3.0): 
        for yy in(5.6,8.4): cyl(x,yy,-.4,.075,2.4,B)
    toit(1.95,7,1.95,3.0,3.7,.75,bois('#4a2e1c','#6a4428','x'),1.2,.12,1.5,6,.01,.05); toit(1.95,7,2.06,2.95,3.6,.73,N,1.2,.12,1.5,2,.006,.1); lanterne(1.95,5.5,1.62,.17,'#ffb45a',7,45); 
    tube([(-2.4,7.5,1.25),(-1.75,6.7,1.02)],.06,mat('#7a9a3a',.4),12); W=mat('#d8f8ff',.05,0,0,3,0,alpha=.55,emit=.35); tube([(-1.75,6.7,1.02),(-1.68,6.6,.9),(-1.63,6.54,.5),(-1.62,6.53,-.08)],[.045,.05,.055,.07],W,10); point('source',(-1.62,6.5,0)); lampe(-1.6,5.2,.7,'#8af0ff',20,.3)
    ishidoro(-2.0,1.3,.1,1.05,mat('#6a6a68',.9,0,.3,8,.8)); tour([(.26,0),(.22,.05),(.1,.1),(.02,.12)],-2.0,1.3,1.09,N,20)
    # seau, serviette, saké sur un plateau qui flotte, canards
    X=1.55; tour([(.17,0),(.2,.24),(.18,.24),(.15,.03)],X,.75,.09,bois('#c89a5a','#e8c088','z'),24); [tube(cercle(X,.75,.09+z,.178+z*.12,40,'xy'),.009,mat('#c8982e',.3,1),6,True) for z in(.05,.18)]; boite(X+.02,.72,.33,.3,.16,.045,mat('#fafaf4',.95,0,.02,30,.4),.02,.3); boite(X-.55,.72,.09,.34,.24,.09,mat('#4a8ac8',.95,0,.1,30,.4),.03,-.1)
    tour([(.3,0),(.33,.05),(.3,.05),(.28,.02)],.25,3.3,-.08,mat('#8a1c1c',.25,0,0,3,0,coat=1),32); tour([(.05,0),(.07,.05),(.035,.13),(.045,.17)],.18,3.3,-.05,mat('#f0ece0',.3,coat=.6),16); [tour([(.02,0),(.045,.05)],.32,3.2+i*.14,-.05,mat('#f0ece0',.3),14) for i in(0,1)]
    for x,yy in((-.75,3.9),(-.35,4.4)): boule(x,yy,.0,.13,mat('#ffcf2a',.35,0,0,3,0,coat=.5),3,0,1,(1.2,1,.8)); boule(x+.09,yy-.03,.15,.085,mat('#ffcf2a',.35,coat=.5),3); tour([(.03,0),(.001,.06)],0,0,0,mat('#ff7a1a',.4),10); dernier().location=(x+.17,yy-.04,.14); dernier().rotation_euler=(0,PI/2,0); boule(x+.14,yy-.1,.18,.013,mat('#101010',.2),2)
    pin(-3.4,3.4,.2,2.1,1); [sapin(-11+i*1.3+R.uniform(-.4,.4),12.5+R.uniform(0,6),0,R.uniform(4,7),neige=.55,n=1700,taille=.05) for i in range(18)]
    panneau(0,-4,3,(0,3,.4),5,2,'#ffd0a0',80); panneau(-3,4,3,(-1,5,0),2,2,'#8ad8ff',60)
    couche('fond'); etoiles(420,300,(.04,.22)); fond_monts('#6a78a8','#e0e8fa',44,13,12); boule(13,150,14,2,lueur('#fff4dc',2),4)
def matsuri():
    neuf(22); ciel([(-1,'#141028'),(0,'#4a2850'),(.12,'#221c50'),(1,'#080a24')],.7); flou(1.6); panneau(0,-5,3.4,(0,4,1),6,2.4,'#ffb070',120); soleil(.3,-.5,.8,'#a8b0ff',1,4)
    terrain(-14,14,-4,34,lambda X,Y:X*0+.02*fbm(X*2,Y*2,4,3),mat('#7a6048',.95,0,.25,4,.5,c2='#a08464'),120,120); B=bois('#8a5a34','#b07a48','z')
    cc=[('#e8382e','たこやき'),('#2a6ac8','かきごおり'),('#f0a020','やきそば'),('#d84a8a','わたあめ'),('#2a9a5a','きんぎょ')]
    def stand(x,y,q,c,t,k):
        rz=-q*.9*PI/2*.62; ca,sa=cos(rz),sin(rz); g=lambda a,b:(x+a*ca-b*sa,y+a*sa+b*ca)
        def bo(a,b,z,l,p,h,m,bi=.008): X,Y=g(a,b); return boite(X,Y,z,l,p,h,m,bi,rz)
        for a in(-.95,.95):
            for b in(-.45,.55): bo(a,b,0,.05,.05,1.75 if b<0 else 1.95,B)
        bo(0,-.45,0,1.95,.5,.72,mat(c,.8,0,.06,3,0)); bo(0,-.45,.72,2.05,.6,.05,bois('#d8a868','#f0c888'))
        for i in range(10): 
            for s in range(1):
                V=[];mm=mat(c if i%2 else '#fff6e4',.85,0,.04,3,0,sss=.15); a0,a1=-1.1+i*.22,-.88+i*.22
                for a in(a0,a1):
                    for b,z in((.65,2.02),(-.1,1.98),(-.85,1.72),(-.87,1.5)): V.append((*g(a,b),z))
                maille(V,[(0,1,5,4),(1,2,6,5),(2,3,7,6)],mm,True)
        X,Y=g(0,-.89); o=texte(t,X,Y,1.62,.2,mat('#1a1010',.6),.003,rz=rz,biseau_=0)
        for i in range(3): X,Y=g(-.75+i*.75,-.98); lanterne(X,Y,1.32,.11,'#ff5a2a',6,14)
        for i in range(16):
            X,Y=g(-.85+(i%8)*.24,-.5-.14*(i//8)); 
            if k%5==0: boule(X,Y,.81,.05,mat('#b8702a',.5,0,.3,20,.4,coat=.4),2)
            elif k%5==1: boule(X,Y,.86,.07,mat(('#ff6a7a','#7ae0ff','#b0ff8a')[i%3],.4,0,.1,30,.6),2,.1); tour([(.03,0),(.07,.08)],X,Y,.76,mat('#ffffff',.5),10)
            elif k%5==3: boule(X,Y+.05,1.02,.11,mat(('#ffc0dc','#fffaf0','#c0e0ff')[i%3],1,0,0,9,.5,sss=.4),3,.2,2); tube([(X,Y,.77),(X,Y,1)],.006,B,6)
            else: boule(X,Y,.8,.05,mat(('#e8382e','#f0c030','#2a9a5a')[i%3],.5),2)
        X,Y=g(0,0); lampe(X,Y,1.6,'#ffdca0',42,.2)
    for i in range(10):
        q=-1 if i%2 else 1; c,t=cc[i%5]; stand(q*(2.05+.0*i),2.4+(i//2)*2.55,q,c,t,i)
    for k in range(5):
        y=3.1+k*2.6; f=[(x,y,2.3+k*.12-.3*(1-(x/2.7)**2)) for x in np.linspace(-2.7,2.7,20)]; tube(f,.007,mat('#1a1214'),6)
        for i,x in enumerate(np.linspace(-2.2,2.2,7)): lanterne(x,y,2.3+k*.12-.3*(1-(x/2.7)**2)-.2,.115,('#ff5a2a','#ffd08a')[i%2],6,7)
    torii(0,17,0,2.6,mat('#d8371c',.42,0,.1,5,.1,coat=.3)); 
    for i in range(22): # la foule, de dos, floue
        x=R.uniform(-1.05,1.05); y=5.4+R.random()*10; 
        c=R.choice(('#2a4a8a','#a83a5a','#3a3a4a','#d8a04a','#5a8a6a','#e8e0d0','#7a3a7a')); tour([(.15,0),(.17,.3),(.15,.55),(.17,.78),(.06,.92)],x,y,0,mat(c,.9,0,.25,9,.2),14); boite(x,y,.5,.31,.24,.11,mat('#e8c040' if R.random()<.5 else '#c8382e',.8),.03); boule(x,y,1.03,.105,mat('#241814',.7),3)
    couche('fond'); etoiles(260,300,(.04,.2)); fond_monts('#1a1838','#2a2850',50,6,3)
    for x,z,r,c in((-7,12.5,4.4,'#ff6a4a'),(6.5,14.5,5.2,'#ffd86a'),(1,9.2,2.8,'#7ac8ff'),(-13,8,2.6,'#ff8ad0'),(13.5,9,2.8,'#8aff9a')):
        V=[];F=[]
        for k in range(130):
            a,b=R.uniform(0,6.28),math.acos(R.uniform(-1,1)); d=Vector((sin(b)*cos(a),0,sin(b)*sin(a)))*r*R.uniform(.85,1.05); p0=Vector((x,120,z)); 
            for j in range(7):
                u,w=.3+j*.1,.36+j*.1; P=p0+d*u+Vector((0,0,-.9*u*u)); Q=p0+d*w+Vector((0,0,-.9*w*w)); s=(Q-P).cross(Vector((0,1,0))).normalized()*.035*(1+j*.16); n=len(V); V+=[P-s,P+s,Q+s,Q-s]; F.append((n,n+1,n+2,n+3))
        maille(V,F,lueur(c,5)); boule(x,121,z,r*.11,lueur('#fff8e8',6),3)
