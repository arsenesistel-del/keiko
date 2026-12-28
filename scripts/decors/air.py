"""Ce qui n'a pas de forme fixe : fumée, tornade, souffle, comète, explosion ; et l'horloge gravée. Calculé (numpy), sans Blender."""
import numpy as np, math, sys, os
from PIL import Image
from scipy.ndimage import gaussian_filter
S='/home/user/keiko/public/planches'; TAU=2*math.pi
FEU=np.array([[0,0,0,0],[92,14,24,235],[158,24,26,255],[214,46,26,255],[246,96,28,255],[255,152,36,255],[255,204,72,255],[255,240,160,255],[255,255,236,255]],np.uint8)
def bruit(px,py,g):
    T=np.random.default_rng(g).random((py,px))
    def f(x,y):
        x0=np.floor(x).astype(int); y0=np.floor(y).astype(int); u=x-x0; v=y-y0; u=u*u*(3-2*u); v=v*v*(3-2*v); a=lambda i,j:T[(y0+j)%py,(x0+i)%px]; return (a(0,0)*(1-u)+a(1,0)*u)*(1-v)+(a(0,1)*(1-u)+a(1,1)*u)*v
    return f
def fbm(g,n=4,px=8,py=8):
    O=[(bruit(px*2**k,py*2**k,g+k),2**k,.5**(k+1)) for k in range(n)]
    return lambda x,y: sum(q*b(x*k,y*k) for b,k,q in O)/(1-.5**n)
def ranger(nom,L,cols):
    h,w=L[0].shape[:2]; f=Image.new('RGBA',(w*cols,h*((len(L)+cols-1)//cols)))
    for i,a in enumerate(L): f.paste(Image.fromarray(a),(i%cols*w,i//cols*h))
    f.save(f'{S}/{nom}.webp',lossless=True,method=6); f.save(f'/tmp/b/out/pl-{nom}.png'); print(nom,len(L),w,h,cols,os.path.getsize(f'{S}/{nom}.webp')//1024,'Ko',flush=True)
def cerner(a,col):
    p=a[...,3]>0; q=np.pad(p,1); b=p&~(q[:-2,1:-1]&q[2:,1:-1]&q[1:-1,:-2]&q[1:-1,2:]); a[b,:3]=col; return a
def boules(W,H,L,pal,bord,mange=None):
    """Des boules de vapeur fondues ensemble, éclairées d'en haut à gauche, tranchées en quelques tons."""
    Y,X=np.mgrid[0:H,0:W]+.5; Z=np.full((H,W),-1e9); N=np.zeros((H,W)); 
    for x,y,z,r in L:
        d=1-((X-x)**2+(Y-y)**2)/(r*r); ok=d>0; k=np.sqrt(np.maximum(d,0)); zz=z+k*r; m=ok&(zz>Z); Z[m]=zz[m]
    M=Z>-1e8; zf=np.where(M,Z,0); zf=gaussian_filter(zf,1.1)/np.maximum(gaussian_filter(M.astype(float),1.1),.2); gy,gx=np.gradient(zf); l=(-gx*.45*-1*-1-gy*.62*-1*-1+.62)/np.sqrt(gx**2+gy**2+1)
    l=(gx*.45+gy*.62+.62)/np.sqrt(gx**2+gy**2+1)
    if mange is not None: M&=mange
    i=np.clip(((l+.42)/1.42*len(pal)),0,len(pal)-1).astype(int); a=np.zeros((H,W,4),np.uint8); a[M,:3]=np.array(pal,np.uint8)[i[M]]; a[M,3]=255; return cerner(a,bord)
def fumee():
    W=130; r=np.random.RandomState(5); G=[(r.uniform(0,TAU),r.uniform(.1,1)**.6,r.uniform(.55,1),r.uniform(-1,1),r.uniform(-.5,.5)) for _ in range(34)]; b=fbm(3,4); Y,X=np.mgrid[0:W,0:W]/16; L=[]
    pal=[(92,82,134),(128,118,172),(166,158,204),(204,198,230),(234,231,247),(255,255,255)]
    for f in range(12):
        u=(f+.6)/12; e=1-(1-u)**2.4; B=[]
        for a,d,s,z,w in G: R=e*46*d; B.append((W/2+math.cos(a+w*u)*R,W*.56+math.sin(a+w*u)*R*.8-u*u*17,z*12,(5+15*s*min(1,u*3.2)*(1-u*.45))))
        L.append(boules(W,W,B,pal,(70,60,108),b(X,Y+u)>(-.2 if u<.42 else (u-.42)*1.35)))
    ranger('fumee',L,6)
def explo():
    W=130; r=np.random.RandomState(9); G=[(r.uniform(0,TAU),r.uniform(.05,1)**.6,r.uniform(.5,1),r.uniform(-1,1)) for _ in range(38)]; b=fbm(13,4); Y,X=np.mgrid[0:W,0:W]/14; L=[]
    P=[[(214,46,26),(246,96,28),(255,168,48),(255,226,120),(255,250,216),(255,255,255)],[(120,22,30),(190,40,28),(240,92,30),(255,156,44),(255,216,96),(255,246,190)],[(58,34,54),(96,44,52),(164,54,40),(224,96,40),(250,160,64),(255,210,120)],[(50,42,66),(74,62,90),(104,90,118),(140,124,148),(180,164,182),(214,200,214)]]
    for f in range(12):
        u=(f+.7)/12; e=1-(1-u)**3; B=[]
        for a,d,s,z in G: R=e*40*d; B.append((W/2+math.cos(a)*R*1.12,W*.80+min(6,math.sin(a)*R*.5)-abs(math.sin(a*1.7))*R*.9-u*u*12,z*10,(4+13*s*min(1,u*4)*(1-u*.4))))
        L.append(boules(W,W,B,P[min(3,int(u*4.4))],[(150,30,24),(96,16,26),(44,22,40),(40,32,54)][min(3,int(u*4.4))],b(X,Y+u*2)>(-.2 if u<.35 else (u-.35)*1.2)))
    ranger('explo',L,6)
def tornade():
    W,H,N=180,210,12; Y,X=np.mgrid[0:H,0:W]+.5; v=(H-6-Y)/(H-22); D=[];A=[]; b=fbm(21,4,6,10); pal=np.array([(70,84,140),(112,130,186),(158,178,220),(204,220,244),(255,255,255)],np.uint8)
    for f in range(N):
        t=f/N; cx=W/2+np.sin(v*4.2-t*TAU)*9*v; R=9+np.clip(v,0,1)**1.7*62+np.clip(v,0,1)*12+2*np.sin(v*24+t*TAU); xx=(X-cx)/R; ok=(abs(xx)<1)&(v>-.02)&(v<1.0)
        for face,Z in((1,A),(-1,D)):
            an=np.arcsin(np.clip(xx,-1,1))*face/TAU+(0 if face>0 else .5); w=v*2.2+.10*np.sqrt(np.maximum(0,1-xx**2))*face
            n=b((an*1+t+w*.35)*6,(w*5)*2); s=.5+.5*np.sin(w*32+n*7+(an+t)*TAU); I=.55*n+.45*s; bord=np.sqrt(np.maximum(0,1-xx**2)); se=.43+.12*(face<0)+.10*(1-np.clip(v*6,0,1))*-1+.26*np.clip((v-.86)/.14,0,1); m=ok&(I>se-(bord<.35)*.12)
            i=np.clip(((I-se)*7+1.7+xx*-1.1+(0 if face>0 else -1.6)),0,4).astype(int); a=np.zeros((H,W,4),np.uint8); a[...,:3]=pal[i]; a[...,3]=np.where(m,np.where(face>0,225,190),0); Z.append(a)
    ranger('tornade',D+A,8)
def jet():
    W,H,N=170,120,12; Y,X=np.mgrid[0:H,0:W]+.5; x=X/W; O=fbm(31,4,6,6); L=[]
    for f in range(N):
        t=f/N; c=H*.58-x**2*20+np.sin(x*8-t*TAU)*4*x; w=(4+x**.8*46)*(1-np.clip((x-.62)/.38,0,1)**2*.85); d=1-abs(Y-c)/w; n=O((x*2.4-t)*6/1,(Y/H*2.2+.2*np.sin(x*5))*3+0); n=O((x*1-t)*6,Y/H*7)
        I=np.where(d>0,np.clip(d*1.5,0,1)**.7*(.26+1.02*n)*(1.32-x*.75)-np.clip(.62-n,0,1)*x*1.5,0); L.append(FEU[np.clip((I*8.8).astype(int),0,8)])
    ranger('jet',L,4)
def comete():
    W,H,N=130,52,6; Y,X=np.mgrid[0:H,0:W]+.5; O=fbm(41,3,6,6); L=[]
    for f in range(N): # la tête à gauche, la traîne à droite
        t=f/N; x=(X-20)/(W-22); q=np.hypot(X-20,Y-H/2); w=16*np.clip(1-x,0,1)**.8+1; d=np.where(x<0,1-q/16,1-abs(Y-H/2-np.sin(x*9-t*TAU)*3*x)/w); n=O((X/W-t)*6,Y/H*6)
        I=np.where(d>0,np.clip(d*1.6,0,1)*(.34+.9*n)*(1.25-np.clip(x,0,1)*.85),0); a=FEU[np.clip((I*9).astype(int),0,8)].copy()
        r=q+3*(O(X/9,Y/9)-.5)*2; m=r<11; l=np.clip(((20-X)*.5+(H/2-Y)*.6)/11*.8+.75+(O(X/5,Y/5)-.5)*1.4,0,2.99).astype(int); a[m]=np.array([(74,34,40,255),(150,62,40,255),(255,196,104,255)],np.uint8)[l[m]]; L.append(a)
    ranger('comete',L,3)
def cadran():
    W=200; Y,X=np.mgrid[0:W*3,0:W*3]/3.-W/2; r=np.hypot(X,Y); a=np.arctan2(Y,X); h=np.zeros_like(r); O=fbm(51,4)
    def bosse(R,e,H): 
        d=1-((r-R)/e)**2; return np.where(d>0,np.sqrt(np.maximum(d,0))*H,0)
    h=np.maximum.reduce([bosse(92,6,7),bosse(80,1.6,2.4),bosse(50,2,3),bosse(18,3,3.4)]); k=np.maximum(0,1-(np.hypot((a*12/TAU%1-.5)*r*TAU/12,r-92)/4.4)**2); h=h+np.sqrt(k)*3
    g=np.maximum(0,1-(np.hypot((a*60/TAU%1-.5)*r*TAU/60,r-85.6)/1.3)**2); h=h+np.sqrt(g)*1.6
    ros=np.abs(np.sin(a*6))*30+20; h=h+np.where((abs(r-ros)<1.1)&(r<50),1.2,0); h=gaussian_filter(h,1.2)
    gy,gx=np.gradient(h*3); l=(gx*.5+gy*.65+.6)/np.sqrt(gx**2+gy**2+1); or_=h>.5
    PO=np.array([(74,38,24),(136,78,30),(200,132,46),(240,188,84),(255,236,170),(255,255,240)],float); PV=np.array([(20,12,52),(30,18,76),(44,28,106),(62,42,140),(88,64,176),(120,96,210)],float)
    i=np.clip((l+.1)*4.6,0,5).astype(int); ray=.5+.5*np.sin(a*48+r*.12); j=np.clip(2.6-r/46+ray*.9+(O(X/20+9,Y/20+9)-.5)*3+(l-.6)*3,0,5).astype(int); C=np.where(or_[...,None],PO[i],PV[j]); M=(r<98.5).astype(float)
    co=(C*M[...,None]).reshape(W,3,W,3,3).sum((1,3))/np.maximum(M.reshape(W,3,W,3).sum((1,3)),1)[...,None]; o=np.zeros((W,W,4),np.uint8); o[...,:3]=co; o[...,3]=(M.reshape(W,3,W,3).mean((1,3))>.5)*255; ranger('cadran',[cerner(o,(40,20,30))],1)
def rouages():
    L=[]
    for R,n,ra in((48,20,6),(30,14,5)):
        W=110; Y,X=np.mgrid[0:W*3,0:W*3]/3.-W/2; r=np.hypot(X,Y); a=np.arctan2(Y,X); de=R-5+5*np.clip(np.cos(a*n)*2.4+.5,0,1); cor=(r<de)&(r>R*.68); ray=(abs(((a*ra/TAU)%1-.5)*r*TAU/ra)<3.2)&(r<R*.72); mo=r<R*.26; M=(cor|ray|mo)&(r>R*.09); h=gaussian_filter(M*4.+(r<R*.2)*2+((abs(r-R*.78)<1)*-1.5),1.5); gy,gx=np.gradient(h*3); l=(gx*.5+gy*.65+.6)/np.sqrt(gx**2+gy**2+1); P=np.array([(66,34,26),(128,72,30),(196,126,44),(236,180,76),(255,230,150),(255,252,226)],float); C=P[np.clip((l+.1)*4.6,0,5).astype(int)]; m=M.astype(float); co=(C*m[...,None]).reshape(W,3,W,3,3).sum((1,3))/np.maximum(m.reshape(W,3,W,3).sum((1,3)),1)[...,None]; o=np.zeros((W,W,4),np.uint8); o[...,:3]=co; o[...,3]=(m.reshape(W,3,W,3).mean((1,3))>.45)*255; L.append(cerner(o,(40,20,30)))
    ranger('rouage',L,2)
for n in sys.argv[1:] or ['fumee','explo','tornade','jet','comete','cadran','rouages']: globals()[n]()
