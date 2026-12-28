for x in "$@"; do echo $x; done | xargs -P2 -n4 bash -c 'cd /tmp/b; v/bin/python go.py ${Q:-.4} ${N:-12} "$@" 2>&1 | grep -v "Saved\|^$"' _
cd /tmp/b; python3 - "$@" <<'P'
import sys
from PIL import Image
a=[Image.open(f'/tmp/b/out/_{n}.png').resize((768,384)) for n in sys.argv[1:]]
i=Image.new('RGB',(768*2,384*((len(a)+1)//2)))
for k,x in enumerate(a): i.paste(x,(768*(k%2),384*(k//2)))
i.save('/tmp/b/p.png')
P
