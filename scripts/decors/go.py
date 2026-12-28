import sys; sys.path.insert(0,'/tmp/b')
import k, importlib
q=float(sys.argv[1]); spp=int(sys.argv[2]); L=sys.argv[3:]
M={}
for f in('s1','s2','s3','s4'):
    try: m=importlib.import_module(f)
    except ModuleNotFoundError: continue
    M.update({n.rstrip('_'):v for n,v in vars(m).items() if callable(v) and v.__module__==f})
for n in L:
    try: M[n](); k.rendre(n,q,spp,expo=getattr(k,'EXPO',{}).get(n,0)); k.planche(n)
    except Exception as e: import traceback; traceback.print_exc()
