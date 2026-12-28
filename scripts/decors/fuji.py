# 富士 Le mont Fuji au loin, arêtes et neige ; même main que la grande vague.
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_dilation
L,H,S=230,96,3; W,Q=L*S,H*S; r=np.random.RandomState(3)
X,Y=np.meshgrid(np.arange(W)/S-L/2,np.arange(Q)/S); 
prof=lambda x:86*np.maximum(0,1-(np.abs(x)/112))**1.75
top=78; n=gaussian_filter(r.randn(Q,W),(14,3)); n/=n.std(); n2=gaussian_filter(r.randn(Q,W),2.5); n2/=n2.std()
ht=np.minimum(prof(X)*1.12,top+1.6*np.sin(X*.9)); y=H-Y; M=y<ht
f=np.clip((top-y)/top,0,1); ang=X/(6+f*108)   # les arêtes descendent en éventail
A=np.linspace(-1.3,1.3,900); e=gaussian_filter(r.randn(900),9); e/=e.std(); e2=gaussian_filter(r.randn(900),3); e2/=e2.std()
ri=np.interp(ang,A,e)+.6*np.interp(ang,A,e2)*f
li=.55-.75*ang+.5*ri+.18*n2
pal=np.array([[34,44,96],[54,70,134],[84,106,172],[124,150,206]],float); nei=np.array([[122,140,196],[176,196,232],[222,234,250],[255,255,255]],float)
i=np.clip((li+.2)*2.6,0,3).astype(int); C=pal[i]*(1-.0*f[...,None])
sn=f<(.30+.13*np.interp(ang,A,e2)+.08*ri); C[sn]=nei[i[sn]]
br=np.clip((f-.72)/.28,0,1)[...,None]; C=C*(1-br*.55)+np.array([70,80,140])*br*.55
a=M.astype(float); aa=a.reshape(H,S,L,S).mean((1,3)); c=(C*a[...,None]).reshape(H,S,L,S,3).sum((1,3))/np.maximum(a.reshape(H,S,L,S).sum((1,3)),1)[...,None]
p=aa>.5; b=binary_dilation(p)&~p; o=np.zeros((H,L,4),np.uint8); o[...,:3]=c; o[...,3]=p*255; o[b]=(24,30,70,255); Image.fromarray(o).save(sys.argv[1],lossless=True); z=Image.new('RGBA',(L,H),(30,26,44,255)); z.alpha_composite(Image.fromarray(o)); z.resize((L*3,H*3),0).save('/tmp/b/fu.png')
