cd /tmp/b; for n in "$@"; do v/bin/python go.py 1 24 $n 2>&1 | grep RENDU >> final.log; done; echo FIN >> final.log
