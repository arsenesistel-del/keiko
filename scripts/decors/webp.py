"""Les rendus -> public/decors/*.webp (fond, scene, avant, mini) et src/familier/decors.json. webp.py [ids]"""
import sys,os,json; sys.path.insert(0,'/tmp/b')
import numpy as np
from PIL import Image
from k import etalonner
OUT='/tmp/b/out'; R='/home/user/keiko'; D=f'{R}/public/decors'; os.makedirs(D,exist_ok=True)
J=f'{R}/src/familier/decors.json'; js=json.load(open(J)) if os.path.exists(J) else {}
tot=0
for n in sys.argv[1:]:
    p=lambda c:f'{OUT}/{n}-{c}.png'
    f=etalonner(Image.open(p('fond')).convert('RGBA')).convert('RGB').resize((1200,600),Image.LANCZOS); s=etalonner(Image.open(p('scene')))
    f.save(f'{D}/{n}-fond.webp',quality=80,method=6); s.save(f'{D}/{n}-scene.webp',quality=82,alpha_quality=88,method=6)
    a=None
    if os.path.exists(p('avant')) and np.asarray(Image.open(p('avant')).convert('RGBA'))[...,3].mean()>.5 and Image.open(p('avant')).size==s.size:
        a=etalonner(Image.open(p('avant'))).resize((960,480),Image.LANCZOS); a.save(f'{D}/{n}-avant.webp',quality=78,alpha_quality=80,method=6)
    m=f.convert('RGBA').resize(s.size); m.alpha_composite(s); m.convert('RGB').resize((480,240),Image.LANCZOS).save(f'{D}/{n}-mini.webp',quality=74,method=6)
    pts=json.load(open(f'{OUT}/{n}.json')); js[n]={**({'avant':True} if a else {}),'points':{k:[[round(v[0]),round(v[1]),round(v[2],2)] for v in L if -60<v[0]<1020] for k,L in pts.items()}}
    t=sum(os.path.getsize(f'{D}/{x}') for x in os.listdir(D) if x.startswith(n+'-')); tot+=t; print(n,t//1024,'Ko','avant' if a else '')
json.dump(dict(sorted(js.items())),open(J,'w'),ensure_ascii=False,separators=(',',':')); print('total',tot//1024)
