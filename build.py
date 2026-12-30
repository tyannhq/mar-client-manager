import json
import re, urllib.parse
s=open('src/server.js').read(); c=open('src/client.html').read()
# botón de favoritos para Lioren: se arma desde scripts/lioren_rellenar.js
bm=open('scripts/lioren_rellenar.js').read()
bm=re.sub(r'^\s*//.*$','',bm,flags=re.M); bm=re.sub(r'\s*\n\s*',' ',bm).strip()
c=c.replace('__LIOREN_BM__', json.dumps('javascript:'+urllib.parse.quote(bm, safe="()=>,;:'/{}[]!?.+*&|-_~@$#%^")))
import base64
ic=lambda f: json.dumps(base64.b64encode(open(f,'rb').read()).decode())
out=s.replace('// CLIENT_HTML se agrega al construir (build.py)','const CLIENT_HTML = '+json.dumps(c, ensure_ascii=False)+';\nconst ICON_180 = '+ic('assets/icono_180.png')+';\nconst ICON_512 = '+ic('assets/icono_512.png')+';\n')
open('dist/worker.js','w').write(out)
open('dist/worker.mjs','w').write(out)  # la misma copia la usan las pruebas (test.mjs)
print(len(out))
