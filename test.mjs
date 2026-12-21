import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
const mod = await import('./dist/worker.mjs'); const W = mod.default;
const db = new DatabaseSync(':memory:');
class Stmt { constructor(sql){this.sql=sql;this.args=[]} bind(...a){this.args=a.map(v=>v===undefined?null:(typeof v==='boolean'?(v?1:0):v));return this}
  first(){return Promise.resolve(db.prepare(this.sql).get(...this.args)??null)} all(){return Promise.resolve({results:db.prepare(this.sql).all(...this.args)})}
  run(){db.prepare(this.sql).run(...this.args);return Promise.resolve({})} }
const D1 = { prepare:(s)=>new Stmt(s), batch: async (st)=>{for(const s of st) await s.run(); return []} };
const sent=[];
globalThis.fetch = async (url, opts={}) => { sent.push({url:String(url), body: opts.body}); 
  if (String(url).includes('/me/messages')) return new Response(JSON.stringify({message_id:'m'+sent.length}),{status:200});
  if (String(url).includes('fields=name,username')) return new Response(JSON.stringify({username:'verito.rose',name:'Verónica'}),{status:200});
  return new Response('{}',{status:200}); };
const env = { DB: D1, IG_APP_SECRET:'secreto', VERIFY_TOKEN:'vt' };
const ctx = { w:[], waitUntil(p){this.w.push(p)} };
let cookie='';
async function call(path, body, extra={}) { const r = await W.fetch(new Request('https://mcm.test'+path, body===undefined?{headers:{cookie}}:{method:'POST',headers:{cookie,'content-type':'application/json',...extra},body:typeof body==='string'?body:JSON.stringify(body)}), env, ctx);
  const sc=r.headers.get('set-cookie'); if(sc&&sc.startsWith('mcm=')) cookie=sc.split(';')[0]; await Promise.all(ctx.w); ctx.w=[]; const t=await r.text(); try{return {s:r.status, d:JSON.parse(t)}}catch{return {s:r.status,d:t}} }
const ok=(c,m)=>{ if(!c){console.log('FALLA:',m);process.exitCode=1} else console.log('ok -',m) };
ok((await call('/api/setup-status')).d.needsSetup,'pide crear admin');
ok((await call('/api/setup',{name:'Mar',username:'mar',password:'clave1234'})).s===200,'crea admin');
ok((await call('/api/login',{username:'mar',password:'clave1234'})).s===200,'login Mar');
db.prepare("INSERT INTO accounts (id, username, token, token_expires) VALUES ('17841','fashionstorevr','tok',?)").run(Date.now()+50*86400e3);
// webhook mensaje de problema
const ev = JSON.stringify({object:'instagram',entry:[{id:'17841',messaging:[{sender:{id:'999'},recipient:{id:'17841'},timestamp:Date.now()-600000,message:{mid:'a1',text:'Hola, el envío me salió muy caro, cobraron mucho por el envío'}}]}]});
const sig='sha256='+crypto.createHmac('sha256','secreto').update(ev).digest('hex');
ok((await call('/webhook',ev,{'x-hub-signature-256':'sha256=malo'})).s===401,'rechaza firma falsa');
ok((await call('/webhook',ev,{'x-hub-signature-256':sig})).s===200,'acepta webhook');
const cs=(await call('/api/cases')).d.cases; ok(cs.length===1 && cs[0].type==='envio_caro','caso envío caro creado');
ok(sent.some(x=>x.body&&x.body.includes('Hola cariño')),'respuesta automática enviada');
let c=(await call('/api/contacts')).d.contacts[0]; ok(c.username==='verito.rose','contacto con usuario');
// Pato
ok((await call('/api/users',{name:'Pato',username:'pato',password:'pato12345'})).s===200,'crea Pato');
// ficha + import
ok((await call('/api/clients/import',{rows:[{usuario:'Verito.Rose',red:'Instagram',nombre:'Verónica Rosas',rut:'20.656.755-4',telefono:'977659751',direccion:'Starken Viña',comuna:'Viña del Mar'},{usuario:'otra',nombre:'Otra'}]})).d.added===2,'importa fichas');
let det=(await call('/api/contacts/999')).d; ok(det.ficha && det.ficha.nombre==='Verónica Rosas','ficha enlazada al chat por usuario');
// ofrecer pedido -> quick reply yes -> comprobante -> confirmar
cookie=''; await call('/api/login',{username:'pato',password:'pato12345'});
ok((await call('/api/team')).s===403,'Pato no ve el panel');
ok((await call('/api/clients/import',{rows:[]})).s===403,'Pato no importa');
await call('/api/heartbeat',{active:true});
ok((await call('/api/contacts/999/send',{text:'Hola Verito, lo revisamos'})).s===200,'Pato responde');
ok((await call('/api/contacts/999/offer',{items:'Polerón M',total:'24.990'})).s===200,'ofrece pedido');
const oid=db.prepare("SELECT id FROM orders").get().id;
const qr=(p,mid,att)=>{const b=JSON.stringify({entry:[{id:'17841',messaging:[{sender:{id:'999'},recipient:{id:'17841'},timestamp:Date.now(),message:att?{mid,attachments:[{type:'image',payload:{url:'https://x/img.jpg'}}]}:{mid,text:'x',quick_reply:{payload:p}}}]}]});return call('/webhook',b,{'x-hub-signature-256':'sha256='+crypto.createHmac('sha256','secreto').update(b).digest('hex')})};
await qr('OFFER_YES:'+oid,'b1'); ok(db.prepare("SELECT status FROM orders").get().status==='no_pagado','sí → no pagado');
await qr('PAY_TRANSFER:'+oid,'b2'); ok(sent.at(-1).body.includes('24.990'),'manda datos de pago');
await qr(null,'b3',true); ok(db.prepare("SELECT status FROM orders").get().status==='por_revisar','comprobante → por revisar');
ok((await call('/api/orders/'+oid+'/confirm',{})).s===403,'Pato no confirma pagos');
ok((await call('/api/orders/'+oid+'/boleta',{decision:'si'})).s===403,'Pato no decide boleta');
cookie=''; await call('/api/login',{username:'mar',password:'clave1234'});
ok((await call('/api/orders/'+oid+'/confirm',{note:'Mercado Pago'})).s===200,'Mar confirma pago');
const ord=(await call('/api/orders')).d.orders[0]; ok(ord.status==='pagado' && ord.f_rut==='20.656.755-4','pagado con datos de envío');
ok((await call('/api/orders/'+oid+'/boleta',{decision:'si'})).s===200,'Mar decide boleta');
await call('/api/orders/'+oid+'/folio',{folio:'1234'}); await call('/api/orders/'+oid+'/courier',{courier:'Starken'});
{const o=(await call('/api/orders')).d.orders[0]; ok(o.boleta==='si'&&o.boleta_folio==='1234'&&o.courier==='Starken','boleta, folio y courier guardados');}
ok((await call('/api/orders/'+oid+'/shipped',{})).s===200,'marca preingresado');
const team=(await call('/api/team')).d; const pato=team.users.find(u=>u.name==='Pato'); ok(pato.activeMin===1 && pato.replies>=1 && pato.avgSecs>0,'panel mide tiempo de Pato y su demora: '+pato.avgSecs+' s');
ok((await call('/api/alerts')).d.alerts.length>=3,'alertas creadas');
// retiros + cron
await call('/api/pickups',{name:'Cami',items:'jeans',when_ts:Date.now()+20*60000});
await W.scheduled({},env,ctx); await Promise.all(ctx.w);
ok((await call('/api/alerts')).d.alerts.some(a=>a.text.includes('En 30 minutos')),'aviso 30 min antes del retiro');
ok((await call('/webhook?hub.mode=subscribe&hub.verify_token=vt&hub.challenge=123')).d===123,'verificación webhook');
{const h=(await call('/api/home')).d; ok(typeof h.pct==='number' && h.tasks.length===5 && Array.isArray(h.avisos),'inicio: avance '+h.pct+'% y '+h.avisos.length+' avisos');}
db.prepare("UPDATE contacts SET waiting_since=?").run(Date.now()-45*60000);
{const h=(await call('/api/home')).d; ok(h.avisos.some(a=>a.level==='rojo'&&a.text.includes('espera respuesta')),'aviso rojo por clienta esperando');}
await W.scheduled({},env,ctx); await Promise.all(ctx.w);
ok((await call('/api/alerts')).d.alerts.some(a=>a.kind==='lento'),'alerta a Mar por respuesta lenta');
ok((await call('/api/refunds',{amount:'24990',reason:'pagó doble',order_id:oid})).s===200,'pide devolución');
{const r=(await call('/api/refunds')).d.refunds[0]; ok(r.boleta_folio==='1234'&&r.courier==='Starken','devolución trae boleta y courier');
 await call('/api/refunds/'+r.id+'/boleta',{}); await call('/api/refunds/'+r.id+'/pagada',{}); ok((await call('/api/refunds')).d.refunds[0].status==='pagada','devolución transferida');}
ok(typeof (await call('/')).d==='string','sirve la página');
