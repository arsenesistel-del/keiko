"""Des flammes en boucle : un bruit qui défile, tranché en quelques tons. Ni Blender ni lumière : le feu est la lumière."""
import numpy as np, math, os
from PIL import Image
S='/home/user/keiko/public/planches'
PAL=np.array([[0,0,0,0],[92,14,24,235],[158,24,26,255],[214,46,26,255],[246,96,28,255],[255,152,36,255],[255,204,72,255],[255,240,160,255],[255,255,236,255]],np.uint8)
rng=np.random.default_rng(4)
def bruit(px,py,g):
    T=np.random.default_rng(g).random((py,px))
    def f(x,y):
        x0=np.floor(x).astype(int); y0=np.floor(y).astype(int); u=x-x0; v=y-y0; u=u*u*(3-2*u); v=v*v*(3-2*v); a=lambda i,j:T[(y0+j)%py,(x0+i)%px]; return (a(0,0)*(1-u)+a(1,0)*u)*(1-v)+(a(0,1)*(1-u)+a(1,1)*u)*v
    return f
def tons(I): return PAL[np.clip((I*8.6).astype(int),0,8)]
def ranger(nom,L,cols):
    h,w=L[0].shape[:2]; f=Image.new('RGBA',(w*cols,h*((len(L)+cols-1)//cols)))
    for i,a in enumerate(L): f.paste(Image.fromarray(a,'RGBA'),(i%cols*w,i//cols*h))
    f.save(f'{S}/{nom}.webp',lossless=True,method=6,quality=90); f.save(f'/tmp/b/out/pl-{nom}.png'); print(nom,len(L),w,h,cols,os.path.getsize(f'{S}/{nom}.webp')//1024,'Ko')
N=16
def karin():
    W=200; Y,X=np.mgrid[0:W,0:W]+.5; x,y=X-W/2,Y-W/2; r=np.hypot(x,y); a=np.arctan2(y,x)/(2*math.pi)%1; R0=58; L=[]; O=[(bruit(14*k,6*k,k+g),k,q) for g,k,q in((1,1,.5),(5,2,.3),(9,4,.2))]
    for f in range(N):
        t=f/N; H=40; v=(r-R0)/H; I=0
        for n,k,q in O: I=I+q*n((a+v*.045+t/14*0)*14*k-t*0+ (t*14*k if False else 0), v*1.6*k-t*6*k/ (1 if k<4 else 1)*(1 if k>1 else 1))
        # langues : l'amplitude varie avec l'angle ; dedans, un cœur blanc et mince
        aa=a+np.maximum(v,0)*.05; lg=.26+(.55+.25*np.clip(-y/60,-.4,1))*bruit(16,4,33)(aa*16,np.full_like(a,t*4))**1.5*1.5+.5*bruit(34,8,34)(aa*34,np.full_like(a,t*8))**2*1.1; d=np.where(v>=0,1-v/lg,1+v*5.2); I=np.where(d>0,np.clip(d,0,1)**.75*(.30+1.0*I),0)
        # quelques flammèches vers l'intérieur
        L.append(tons(np.clip(I*1.12,0,1)))
    if os.path.exists('/tmp/b/out/pl-karinwa.png'):
        A=Image.open('/tmp/b/out/pl-karinwa.png')
        for i,a_ in enumerate(L): im=Image.fromarray(a_,'RGBA'); im.alpha_composite(A); L[i]=np.asarray(im)
    ranger('karin',L,4)
def colonne():
    W,H=150,250; Y,X=np.mgrid[0:H,0:W]+.5; y=(H-Y)/H; x=(X-W/2)/(W/2); L=[]; O=[(bruit(8*k,12*k,20+k),k,q) for k,q in((1,.5),(2,.3),(4,.2))]
    for f in range(N):
        t=f/N; I=0; w=.8*(1-y)**.6*np.clip(.55+y*6,0,1)+.03; xx=x+.16*np.sin(y*9-t*2*math.pi)*y
        for n,k,q in O: I=I+q*n(xx*3.2*k+7*k,y*6*k*-1+t*12*k*-1*-1)
        d=1-np.abs(xx)/w; I=np.where(d>0,np.clip(d*1.35,0,1)**.8*(.27+1.0*I)*(1.12-y*.7),0); L.append(tons(np.clip(I*1.15,0,1)))
    ranger('colonne',L,8)
karin(); colonne()
