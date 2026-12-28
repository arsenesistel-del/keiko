import sys; from PIL import Image
L=[Image.open(f'/tmp/b/out/pl-{n}.png') for n in sys.argv[2:]]; W=max(i.width for i in L); H=sum(i.height for i in L); b=Image.new('RGBA',(W,H),'#2a2436'); y=0
for i in L: b.alpha_composite(i,(0,y)); y+=i.height
b.save(sys.argv[1]); print(b.size)
