"""火輪 L'aura de feu, à la main du renard : un anneau d'or éclairé, quatorze flammes recourbées en aplats, cernées. karin.py"""
import math,numpy as np
from PIL import Image
S='/home/user/keiko/public/planches'; N,W,C=16,152,4; TAU=2*math.pi; R=45.; F=14
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)]+[255],np.uint8)
FEU=[hx(c) for c in('#d22a1c','#f2581c','#ff9226','#ffc93e','#fff3b4')]; OR=[hx(c) for c in('#7a3a10','#b8661a','#e8a02a','#ffd45a','#fff4c0')]; CERNE=hx('#5a1220')
y,x=np.mgrid[0:W,0:W]-(W-1)/2.; r=np.hypot(x,y); a=np.arctan2(y,x)
P=[]
for n in range(N):
    t=n/N; o=np.zeros((W,W,4),np.uint8)
    f=np.zeros((W,W)); lum=np.zeros((W,W))
    for i in range(F):
        # un tour de boucle avance de deux flammes : la grande revient sur la grande
        c=(i+2*t)*TAU/F; grand=i%2==0; ph=TAU*(t*2+(i//2)*.37+(0 if grand else .5))
        haut=-math.sin(c); L=((25 if grand else 15)+2.6*math.sin(ph))*(.86+.24*haut); u=(r-R-1)/L
        courbe=-.34*math.cos(c)*np.clip(u,0,1.2)**1.5+.07*np.sin(u*5-ph)*np.clip(u,0,1)
        q=((a-c-courbe+math.pi)%TAU-math.pi)*r
        l=(10.5 if grand else 7.6)*np.clip(1-np.clip(u,0,1),0,1)**.85*(1+.35*np.sin(np.clip(u,0,1)*3.1))
        e=np.where((u>-.12)&(u<1),1-np.abs(q)/np.maximum(l,.01),0); m=e>f; f=np.where(m,e,f)
        v=e*.95+(1-np.clip(u,0,1))*.42-.34; lum=np.where(m,v,lum)
    # de petites langues vers l'intérieur
    for i in range(F):
        c=(i+.5+2*t)*TAU/F; L=5+1.5*math.sin(TAU*(t*3+i*.29*7)); u=(R-r-1)/L; q=((a-c+.12*np.clip(u,0,1)+math.pi)%TAU-math.pi)*r
        e=np.where((u>-.2)&(u<1),1-np.abs(q)/np.maximum(4.2*(1-np.clip(u,0,1)),.01),0); m=e>f; f=np.where(m,e,f); lum=np.where(m,.12+.4*e,lum)
    feu=f>0; k=np.clip((lum*5).astype(int),0,4)
    for j in range(5): o[feu&(k==j)]=FEU[j]
    # l'anneau : un tore éclairé d'en haut à gauche
    d=(r-R)/3.3; an=np.abs(d)<1; nz=np.sqrt(np.clip(1-d*d,0,1)); li=.5*nz+.62*(d*(-.45*np.cos(a)-.75*np.sin(a)))+.17
    g=((a/TAU*F-2*t)%1); li=li-.28*(np.abs(g-.5)<.05)
    k=np.clip((li*5).astype(int),0,4)
    for j in range(5): o[an&(k==j)]=OR[j]
    p=o[...,3]>0; b=np.zeros_like(p)
    for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): b|=np.roll(p,(dy,dx),(0,1))
    o[b&~p]=CERNE
    P.append(Image.fromarray(o))
I=Image.new('RGBA',(W*C,W*(N//C)))
for i,p in enumerate(P): I.paste(p,(i%C*W,i//C*W))
I.save(f'{S}/karin.webp',lossless=True,method=6)
z=Image.new('RGBA',(W*4,W),(40,36,56,255))
for i in range(4): z.alpha_composite(P[i*2],(i*W,0))
z.resize((W*12,W*3),0).save('/tmp/b/p.png')
