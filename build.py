import json
s=open('src/server.js').read(); c=open('src/client.html').read()
out=s.replace('// CLIENT_HTML se agrega al construir (build.py)','const CLIENT_HTML = '+json.dumps(c, ensure_ascii=False)+';\n')
open('dist/worker.js','w').write(out)
open('dist/worker.mjs','w').write(out)  # la misma copia la usan las pruebas (test.mjs)
print(len(out))
