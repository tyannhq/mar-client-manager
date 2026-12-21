import { DatabaseSync } from 'node:sqlite'; import http from 'node:http';
const W = (await import('./dist/worker.mjs')).default; const db = new DatabaseSync(':memory:');
class Stmt { constructor(s){this.sql=s;this.args=[]} bind(...a){this.args=a.map(v=>v===undefined?null:(typeof v==='boolean'?(v?1:0):v));return this}
 first(){return Promise.resolve(db.prepare(this.sql).get(...this.args)??null)} all(){return Promise.resolve({results:db.prepare(this.sql).all(...this.args)})} run(){db.prepare(this.sql).run(...this.args);return Promise.resolve({})} }
const env={DB:{prepare:s=>new Stmt(s),batch:async st=>{for(const s of st)await s.run();return[]}},META_APP_SECRET:'x'}; const ctx={waitUntil(){}};
const post=(p,b,c='')=>W.fetch(new Request('http://localhost:8787'+p,{method:'POST',headers:{'content-type':'application/json',cookie:c},body:JSON.stringify(b)}),env,ctx);
await post('/api/setup',{name:'Mar',username:'mar',password:'clave1234'}); const r=await post('/api/login',{username:'mar',password:'clave1234'}); const ck=r.headers.get('set-cookie').split(';')[0];
await post('/api/users',{name:'Pato',username:'pato',password:'pato12345'},ck);
const n=Date.now(); const ins=(id,u,w,txt)=>db.prepare("INSERT INTO contacts (id,account_id,username,last_msg_at,last_in_at,waiting_since,last_text) VALUES (?,?,?,?,?,?,?)").run(id,'1',u,n,n,w,txt);
db.prepare("INSERT INTO accounts (id,username,token) VALUES ('1','fashionstorevr','t')").run();
ins('a','camila.rojas',n-42*60000,'Hola, ¿tienen el polerón en M?'); ins('b','vale_mun',n-14*60000,'¿Cuánto sale el envío?'); ins('c','sofi.pz',null,'Gracias!'); ins('d','anto.li',null,'ok'); ins('e','mari_23',null,'listo');
db.prepare("INSERT INTO orders (id,contact_id,account_id,items,total,status,created_at,updated_at) VALUES ('o1','c','1','Jeans',19990,'no_pagado',?,?)").run(n-30*3600e3,n-30*3600e3);
db.prepare("INSERT INTO orders (id,contact_id,account_id,items,total,status,created_at,updated_at) VALUES ('o2','d','1','Polera',9990,'pagado',?,?)").run(n,n);
db.prepare("INSERT INTO cases (id,contact_id,account_id,type,summary,status,created_at) VALUES ('k1','e','1','retrasado','No le llega','abierto',?)").run(n-30*3600e3);
db.prepare("INSERT INTO pickups (id,name,items,when_ts,paid,status,created_at) VALUES ('p1','Cami','jeans',?,1,'agendado',?)").run(n+40*60000,n);
globalThis.CK=ck;
http.createServer(async (q,s)=>{const chunks=[];for await(const c of q)chunks.push(c);const res=await W.fetch(new Request('http://localhost:8787'+q.url,{method:q.method,headers:{...q.headers,cookie:q.headers.cookie||ck},body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(chunks)}),env,ctx);s.writeHead(res.status,Object.fromEntries(res.headers));s.end(Buffer.from(await res.arrayBuffer()))}).listen(8787,()=>console.log('up'));
