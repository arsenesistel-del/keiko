# 大波 La grande vague, à la manière des estampes : un pan massif, strié, qui s'enroule et finit en griffes d'écume.
# Calculée directement (numpy) : la distance à son dos et à sa face donne les stries et le relief.
import numpy as np, sys
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, binary_dilation, map_coordinates
from PIL import ImageDraw
L,H,OX,OY,S,N=260,240,78,222,3,14
rs=np.random.RandomState(4)
BR=gaussian_filter(rs.randn(256,256),3,mode='wrap'); BR/=BR.std()
def bruit(a,b): return map_coordinates(BR,[np.mod(a*16,256),np.mod(b*16,256)],order=1,mode='wrap')
def courbe(P,n=90):
    P=np.array(P,float); P=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); o=[]
    for i in range(1,len(P)-2):
        t=np.linspace(0,1,n//(len(P)-3)+1)[:-1,None]; a,b,c,d=P[i-1:i+3]
        o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-3*c+d-a)*t**3))
    return np.vstack(o+[P[-2:-1]])
def image(f):
    r=np.random.RandomState(7)
    g=min(1,(f+1)/9)**1.1; ph=max(0,f-8)/5*2*np.pi if f>8 else 0; w=lambda k,a:a*np.sin(ph+k)
    h=196*g; c=.25+.75*g
    dos=courbe([(178+w(0,2),-6),(120,h*.2+w(1,2)),(74,h*.52+w(2,3)),(44*c,h*.84+w(3,3)),(8*c,h*1.0+w(1,2)),(-32*c,h*.97+w(2,2)),(-60*c+w(4,2),h*.76+w(3,3))])
    face=courbe([(-60*c+w(4,2),h*.76+w(3,3)),(-40*c,h*.82),(-14*c,h*.78),(4*c,h*.6),(8*c+w(2,2),h*.38),(-2,h*.17),(-30,-6)])
    W,Q=L*S,H*S; X,Y=np.meshgrid(np.arange(W),np.arange(Q)); x=X/S-OX; y=OY-Y/S
    im=Image.new('L',(W,Q)); ImageDraw.Draw(im).polygon([((a+OX)*S,(OY-b)*S) for a,b in np.vstack([dos,face])],fill=255); M=np.array(im)>0
    p=np.stack([x[M],y[M]],1); dd,di=cKDTree(dos).query(p); fd,fi=cKDTree(face).query(p)
    t=fd/(fd+dd+1e-6); u=di/len(dos)
    # Le relief : bombé, plus creux du côté de la face.
    z=np.zeros((Q,W)); z[M]=np.sqrt(np.minimum(dd,34)*2.4)*2.2+np.sqrt(np.minimum(fd,16))*2.6; st=np.zeros((Q,W))
    n1=bruit(u*1.8+.3*np.sin(ph)/6.28,t*1.4)
    strie=np.sin(t*30+n1*1.5+u*5-ph); st[M]=strie; z=gaussian_filter(z+st*1.3*M,1.6)
    gy,gx=np.gradient(z*S*.62); nz=1/np.sqrt(gx**2+gy**2+1); li=(-gx*-.42-gy*-.62*1+.66)*nz
    li=(gx*.42+gy*.62+.66)*nz
    C=np.zeros((Q,W,3)); A=M.astype(float)
    pal=np.array([[9,26,74],[16,56,130],[28,96,184],[64,156,220],[150,214,244],[238,250,255]],float)
    v=.8+strie*1.05+(t-.5)*-1.1+li[M]*2.1+.35*n1
    fil=(np.sin(t*62+n1*3.2+u*9-ph*2)>.955-.25*(u>.55))&(t>.1)
    v=np.where(fil,4.6,v); v=np.clip(v,0,5); i=np.floor(v).astype(int); k=np.clip((v-i-.35)/.3,0,1)[:,None]; C[M]=pal[i]*(1-k)+pal[np.minimum(i+1,5)]*k
    Z=np.where(M,z,-1e9)
    def boule(cx,cy,cz,R,ton=0):
        a0,a1=int((cx-R+OX)*S),int((cx+R+OX)*S)+2; b0,b1=int((OY-cy-R)*S),int((OY-cy+R)*S)+2
        a0,b0=max(a0,0),max(b0,0); s=np.s_[b0:b1,a0:a1]
        if a0>=W or b0>=Q or a1<=0 or b1<=0: return
        dx,dy=(x[s]-cx)/R,(y[s]-cy)/R; q=1-dx*dx-dy*dy; ok=(q>0); nz=np.sqrt(np.maximum(q,0)); zz=cz+nz*R; ok&=zz>Z[s]
        l=-.42*dx+.62*dy+.62*nz-ton; PB=np.array([[120,160,206],[170,206,236],[214,236,250],[250,254,255]],float); i=np.clip(((l+.25)*3.6),0,3).astype(int)
        C[s][ok]=PB[i][ok]; A[s][ok]=1; Z[s][ok]=zz[ok]
    # L'écume : un bourrelet le long de la crête, des griffes qui retombent, des gouttes.
    n0=int(len(dos)*.52)
    for q in range(int(110*g)+14):
        i=r.randint(n0,len(dos)); a,b=dos[i]; e=(i-n0)/(len(dos)-n0); boule(a+r.uniform(-3,3)+w(q,.8),b+r.uniform(-7,3),r.uniform(16,24),(r.uniform(2,4.5)+4.5*e)*(.35+.65*g))
    for q in range(int(17*g)+2):
        e=r.uniform(0,1); i=int(len(face)*(.02+.33*e)); a,b=face[i] if q%4 else dos[-1-r.randint(0,14)]; lo=r.uniform(16,34)*g; an=-2.3+.9*e+r.uniform(-.3,.3)+w(q,.07); cz=r.uniform(20,30); tor=r.uniform(.5,1.4)
        X0,Y0=a,b
        for v in np.linspace(0,1,22):
            an2=an-tor*v; X0+=np.cos(an2)*lo/22; Y0+=np.sin(an2)*lo/22; boule(X0,Y0,cz,(4.6*(1-v)**.7+.9)*(.4+.6*g))
        for j in (-1,0,1): an3=an2+j*.75; boule(X0+np.cos(an3)*3.4,Y0+np.sin(an3)*3.4,cz,1.5*(.4+.6*g))
    for q in range(int(60*g)): boule(-46*c+r.normal(0,26)*c,h*.86+r.normal(0,24)*g+w(q,3),50,r.uniform(.6,1.8))
    for q in range(46): boule(r.uniform(-60,176),r.uniform(-8,1)+w(q,1.4),r.uniform(30,40),r.uniform(3,8.5)*(.6+.4*g))
    A[y<-9]=0
    a=A.reshape(H,S,L,S).mean((1,3)); co=(C*A[...,None]).reshape(H,S,L,S,3).sum((1,3))/np.maximum(A.reshape(H,S,L,S).sum((1,3)),1)[...,None]
    pl=a>.5; bord=binary_dilation(pl,np.array([[0,1,0],[1,1,1],[0,1,0]],bool))&~pl; bord[OY+7:]=0
    out=np.zeros((H,L,4),np.uint8); out[...,:3]=co; out[...,3]=pl*255; out[bord]=(8,20,58,255); return Image.fromarray(out)
im=[image(f) for f in range(N)]; I=Image.new('RGBA',(5*L,3*H))
for f,i in enumerate(im): I.paste(i,(f%5*L,f//5*H))
I.save('/tmp/b/oonami.png'); I.quantize(96,method=Image.Quantize.FASTOCTREE,dither=0).convert('RGBA').save(sys.argv[1],lossless=True,method=6)
