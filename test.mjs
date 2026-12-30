import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
const mod = await import('./dist/worker.mjs'); const W = mod.default;
const db = new DatabaseSync(':memory:');
class Stmt { constructor(sql){this.sql=sql;this.args=[]} bind(...a){this.args=a.map(v=>v===undefined?null:(typeof v==='boolean'?(v?1:0):v));return this}
  first(){return Promise.resolve(db.prepare(this.sql).get(...this.args)??null)} all(){return Promise.resolve({results:db.prepare(this.sql).all(...this.args)})}
  run(){const r=db.prepare(this.sql).run(...this.args);return Promise.resolve({meta:{changes:Number(r.changes)}})} }
const D1 = { prepare:(s)=>new Stmt(s), batch: async (st)=>{for(const s of st) await s.run(); return []} };
const sent=[];
globalThis.fetch = async (url, opts={}) => { sent.push({url:String(url), body: opts.body}); 
  if (String(url).includes('/me/messages')) return new Response(JSON.stringify({message_id:'m'+sent.length+'-'+Math.random().toString(36).slice(2)}),{status:200});
  if (String(url).includes('fields=name,username')) return new Response(JSON.stringify({username:'verito.rose',name:'Verónica'}),{status:200});
  return new Response('{}',{status:200}); };
const env = { DB: D1, IG_APP_SECRET:'secreto', VERIFY_TOKEN:'vt', NO_SEED:true };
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
{ const o=db.prepare("SELECT id FROM orders LIMIT 1").get().id; db.prepare('UPDATE orders SET shipped_at=NULL WHERE id=?').run(o);
  ok((await call('/api/orders/'+o+'/claude-queue',{courier:'Blue Express'})).s===400,'cola: rechaza Blue Express');
  ok((await call('/api/orders/'+o+'/claude-queue',{courier:'Starken'})).s===200,'cola: agrega Starken');
  ok((await call('/api/claude-queue')).d.queue.some(q=>q.id===o&&q.courier==='Starken'),'cola: Claude la ve');
  await call('/api/orders/'+o+'/shipped',{tracking:'987654'});
  ok(!(await call('/api/claude-queue')).d.queue.some(q=>q.id===o) && db.prepare('SELECT tracking FROM orders WHERE id=?').get(o).tracking==='987654','cola: preingresado sale de la cola con N°'); }
{ const o=db.prepare("SELECT o.id FROM orders o JOIN contacts c ON c.id=o.contact_id WHERE c.id NOT LIKE 'wa:%' LIMIT 1").get().id;
  ok((await call('/api/orders/'+o+'/send-receipt',{})).s===400,'comprobante: pide foto primero');
  const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const up=(await call('/api/orders/'+o+'/receipt',{image:png})).d; ok(up.ok && /\/media\/.+\.jpg$/.test(up.url),'comprobante: foto guardada');
  const r=await W.fetch(new Request(up.url.replace(/^https?:\/\/[^/]+/,'https://mcm.test')),env,ctx); ok(r.status===200,'comprobante: foto pública');
  const before=sent.length; const sr=await call('/api/orders/'+o+'/send-receipt',{}); ok(sr.s===200 && sent.slice(before).some(x=>x.body&&x.body.includes('"image"')),'comprobante: enviado por Instagram'); }
ok(typeof (await call('/')).d==='string','sirve la página');
// ---- traer chats: páginas chicas, reintento a la mitad y errores detallados ----
{
  const T = Date.now(); const seen = [];
  globalThis.fetch = async (url, opts = {}) => { const u = String(url); seen.push(u);
    const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s });
    const lim = Number(new URL(u).searchParams.get('limit') || 0);
    if (u.includes('/17841/conversations')) {
      if (lim > 10) return J({ error: { message: "Please reduce the amount of data you're asking for, then retry your request" } }, 400);
      return J({ data: [{ id: 'cv1', updated_time: new Date(T - 5 * 60000).toISOString(), participants: { data: [{ id: '17841', username: 'fashionstorevr' }, { id: '555', username: 'nueva.clienta' }] } },
        { id: 'cv0', updated_time: new Date(T - 80 * 3600e3).toISOString(), participants: { data: [{ id: '17841' }, { id: '556' }] } }] });
    }
    if (u.includes('/cv1/messages')) return J({ data: [
      { id: 'mA', created_time: new Date(T - 5 * 60000).toISOString(), from: { id: '555' }, message: '¿Tienen talla M?' },
      { id: 'mB', created_time: new Date(T - 10 * 60000).toISOString(), from: { id: '17841' }, message: 'Hola! 💕' },
      { id: 'mC', created_time: new Date(T - 60 * 3600e3).toISOString(), from: { id: '555' }, message: 'viejo' }] });
    if (u.includes('/messages') && opts.method === 'POST') return J({ message_id: 'x' });
    if (u.includes('subscribed_apps') && opts.method === 'POST') return J({ success: true });
    if (u.includes('/me/accounts')) return J({ data: [{ id: 'PG1', name: 'Fashion Store', access_token: 'ptok', instagram_business_account: { id: '17841' } }] });
    if (u.includes('/PG1/subscribed_apps')) return J({ data: [{ id: '2684485408692021', subscribed_fields: ['messages', 'messaging_postbacks'] }] });
    if (u.includes('/oauth/access_token')) return J({ access_token: 'nuevo' });
    if (u.includes('assigned_instagram_accounts')) return J({ data: [{ id: '17842', username: 'fashionistbymar' }] });
    return J({}); };
  const r = (await call('/api/import-history', { hours: 48 })).d;
  ok(r.convs === 1 && r.msgs === 2 && r.errors.length === 0, 'trae chats aunque Meta pida menos datos: ' + JSON.stringify(r));
  ok(r.halved >= 1 && seen.some((u) => u.includes('/17841/conversations') && /limit=10\b/.test(u)), 'reintenta con la mitad del límite');
  ok(!seen.some((u) => u.includes('messages.limit')), 'no anida los mensajes dentro de la lista de chats');
  const c5 = (await call('/api/contacts/555?visto=0')).d; ok(c5.messages.length === 2 && c5.contact.waiting_since && c5.contact.tag === 'pregunta', 'chat importado: 2 mensajes de hoy, esperando y con etiqueta');
  const r2 = (await call('/api/import-history', { hours: 48 })).d; ok(r2.convs === 0 && r2.upToDate === 1, 'segunda vuelta: el chat ya está al día');
  const rm = (await call('/api/import-history', { hours: 720 })).d; ok(rm.msgs === 1 && (await call('/api/contacts/555')).d.messages.length === 3, 'al pedir el último mes trae lo más antiguo de un chat que ya estaba: ' + JSON.stringify(rm));
  const rm2 = (await call('/api/import-history', { hours: 720 })).d; ok(rm2.msgs === 0 && rm2.upToDate === 1, 'el mes ya quedó completo y no se vuelve a pedir');
  // error detallado
  const old = globalThis.fetch; globalThis.fetch = async (u, o) => String(u).includes('/conversations') ? new Response(JSON.stringify({ error: { message: 'Permiso faltante' } }), { status: 403 }) : old(u, o);
  const r3 = (await call('/api/import-history', { hours: 48 })).d; ok(r3.errors[0] === '@fashionstorevr · lista de chats: Permiso faltante', 'devuelve el error con la cuenta y el paso');
  globalThis.fetch = old;
  // revisión del webhook
  const w = (await call('/api/webhook-check', {})).d;
  ok(w.results.length === 1 && w.results[0].ok && /página Fashion Store suscrita/.test(w.results[0].detail) && w.lastWebhook && w.lastWebhook.t, 'revisa la suscripción y muestra el último aviso: ' + w.results[0].detail);
  ok(db.prepare("SELECT page_id FROM accounts WHERE id='17841'").get().page_id === 'PG1', 'guarda la página enlazada');
  // segunda cuenta por OAuth: se agrega sin borrar la primera
  db.prepare("INSERT INTO settings (key, value) VALUES ('oauth_state', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run('st1|' + (Date.now() + 60000));
  const oc = await W.fetch(new Request('https://mcm.test/oauth/callback?state=st1&code=abc', { headers: { cookie } }), env, ctx); await Promise.all(ctx.w); ctx.w = [];
  const accs = (await call('/api/accounts')).d.accounts.map((a) => a.username).sort().join(',');
  ok(oc.status === 302 && /ok=/.test(oc.headers.get('location')) && accs === 'fashionistbymar,fashionstorevr', 'conectar otra cuenta suma, no reemplaza: ' + accs);
}
// ---- WhatsApp: solo lectura ----
{
  const posts = [];
  const prevFetch = globalThis.fetch; globalThis.fetch = async (u, o = {}) => { if (o.method === 'POST') posts.push(String(u)); return prevFetch(u, o); };
  const sign = (b) => 'sha256=' + crypto.createHmac('sha256', 'secreto').update(b).digest('hex');
  const ts = Math.floor(Date.now() / 1000);
  const wa = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: 'WABA1', changes: [{ field: 'messages', value: { messaging_product: 'whatsapp', metadata: { display_phone_number: '56900000000', phone_number_id: 'PN1' },
    contacts: [{ wa_id: '56912345678', profile: { name: 'Carla' } }], messages: [{ from: '56912345678', id: 'wamid.1', timestamp: String(ts - 60), type: 'text', text: { body: 'Hola, ¿cuánto cuesta el vestido?' } }] } }] }] });
  ok((await call('/webhook', wa, { 'x-hub-signature-256': sign(wa) })).s === 200, 'acepta aviso de WhatsApp');
  const lw = (await call('/api/contacts?canal=whatsapp')).d.contacts; ok(lw.length === 1 && lw[0].id === 'wa:56912345678' && lw[0].name === 'Carla' && lw[0].platform === 'whatsapp' && lw[0].tag === 'pregunta', 'clienta de WhatsApp en su pestaña');
  ok(!(await call('/api/contacts')).d.contacts.some((c) => c.id.startsWith('wa:')), 'la pestaña Instagram no muestra WhatsApp');
  ok((await call('/api/contacts/wa%3A56912345678/send', { text: 'hola' })).s === 403, 'no se puede responder WhatsApp desde el sistema');
  ok((await call('/api/contacts/wa:56912345678/offer', { items: 'Vestido', total: '19990' })).s === 403, 'no se ofrecen pedidos por WhatsApp');
  const wp = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: 'WABA1', changes: [{ field: 'messages', value: { metadata: { display_phone_number: '56900000000' }, contacts: [{ wa_id: '56912345678', profile: { name: 'Carla' } }],
    messages: [{ from: '56912345678', id: 'wamid.2', timestamp: String(ts - 30), type: 'text', text: { body: 'Me llegó el vestido roto, necesito devolución' } }] } }] }] });
  await call('/webhook', wp, { 'x-hub-signature-256': sign(wp) });
  ok((await call('/api/cases')).d.cases.some((k) => k.contact_id === 'wa:56912345678'), 'problema por WhatsApp crea caso para Mar');
  ok(!posts.some((u) => u.includes('/messages')), 'no se envió ningún mensaje automático a WhatsApp');
  const echo = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: 'WABA1', changes: [{ field: 'smb_message_echoes', value: { metadata: { display_phone_number: '56900000000' }, message_echoes: [{ from: '56900000000', to: '56912345678', id: 'wamid.3', timestamp: String(ts), type: 'text', text: { body: 'Hola Carla, te ayudo' } }] } }] }] });
  await call('/webhook', echo, { 'x-hub-signature-256': sign(echo) });
  const dw = (await call('/api/contacts/wa%3A56912345678')).d; ok(dw.messages.length === 3 && dw.messages.at(-1).direction === 'out' && !dw.contact.waiting_since, 'respuesta hecha en la app de WhatsApp se ve y quita la espera');
  globalThis.fetch = prevFetch;
}
// ---- si la cuenta no muestra chats, se piden por la página de Facebook ----
{
  const T = Date.now(); const prev = globalThis.fetch; const urls = [];
  db.prepare("DELETE FROM accounts WHERE id = '17842'").run();
  globalThis.fetch = async (url, o = {}) => { const u = String(url); urls.push(u); const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s });
    if (u.includes('/17841/conversations')) return J({ data: [] });
    if (u.includes('/me/accounts')) return J({ data: [{ id: 'PG1', name: 'Fashion Store', access_token: 'ptok', instagram_business_account: { id: '17841' } }] });
    if (u.includes('/PG1/conversations')) return J({ data: [{ id: 'cv9', updated_time: new Date(T - 60000).toISOString(), participants: { data: [{ id: '17841', username: 'fashionstorevr' }, { id: '777', username: 'por.pagina' }] } }] });
    if (u.includes('/cv9/messages')) return J({ data: [{ id: 'mZ', created_time: new Date(T - 60000).toISOString(), from: { id: '777' }, message: 'hola' }] });
    return prev(url, o); };
  const r = (await call('/api/import-history', { hours: 48 })).d;
  ok(r.convs === 1 && r.seen[0].listed === 1 && /fanpage Fashion Store: 1 chats/.test(r.seen[0].via.join(' ')), 'trae los chats por la fanpage: ' + JSON.stringify(r.seen));
  globalThis.fetch = prev;
}
// ---- registro de avisos: se guardan también los rechazados ----
{
  const b = JSON.stringify({ object: 'instagram', entry: [{ id: '99999', messaging: [{ sender: { id: '1' }, recipient: { id: '99999' }, message: { mid: 'zz', text: 'x' } }] }] });
  await call('/webhook', b, { 'x-hub-signature-256': 'sha256=otra' });
  const prev = globalThis.fetch; globalThis.fetch = async () => new Response('{}', { status: 200 });
  const w = (await call('/api/webhook-check', {})).d; globalThis.fetch = prev;
  ok(w.log[0] && w.log[0].sigOk === false && w.log[0].hasSig && w.log[0].entries[0].id === '99999', 'registra avisos rechazados para diagnosticar');
}
// ---- saludo automático ----
{
  const prev = globalThis.fetch; const out = [];
  globalThis.fetch = async (url, o = {}) => { const u = String(url);
    if (o.method === 'POST' && u.includes('/messages')) { out.push({ u, body: o.body }); return new Response(JSON.stringify({ message_id: 'w' + out.length }), { status: 200 }); }
    if (u.includes('fields=access_token')) return new Response(JSON.stringify({ access_token: 'ptok' }), { status: 200 });
    return new Response(JSON.stringify({ username: 'saludo.test' }), { status: 200 }); };
  const sign = (b) => 'sha256=' + crypto.createHmac('sha256', 'secreto').update(b).digest('hex');
  const dm = (from, mid, text, ts = Date.now()) => { const b = JSON.stringify({ object: 'instagram', entry: [{ id: '17841', messaging: [{ sender: { id: from }, recipient: { id: '17841' }, timestamp: ts, message: { mid, text } }] }] }); return call('/webhook', b, { 'x-hub-signature-256': sign(b) }); };
  await dm('8001', 'w-a', 'hola, consulta');
  ok(out.length === 0, 'saludo apagado: no manda nada');
  await call('/api/settings', { welcome_on: true, welcome_gap_h: 12, replies: { nueva: '¡Hola! Ya te respondemos 💕', actual: '¡Hola de nuevo{nombre}! 💕', talla: 'Te reviso la talla al tiro 💕\n---\nDéjame ver si queda tu talla 💕', pedido: '' } });
  const st = (await call('/api/settings')).d; ok(st.welcome_on === true && st.replies.find((r) => r.key === 'nueva').text.startsWith('¡Hola!') && st.replies.length === 13, 'guarda las respuestas en Ajustes');
  await dm('8002', 'w-b', 'hola, buenas tardes');
  ok(out.length === 1 && out[0].body.includes('Ya te respondemos'), 'clienta nueva: recibe el saludo');
  await dm('8002', 'w-c', 'y en color negro?');
  ok(out.length === 1, 'conversación en curso: no repite el saludo');
  db.prepare('UPDATE contacts SET last_msg_at = ? WHERE id = ?').run(Date.now() - 13 * 3600e3, '8002');
  await dm('8002', 'w-d', 'hola de nuevo');
  ok(out.length === 2 && out[1].body.includes('Hola de nuevo!'), 'vuelve después de 12 horas: usa el saludo de clienta actual (sin nombre, sin espacio suelto): ' + out[1].body);
  db.prepare("UPDATE accounts SET page_id = 'PG7' WHERE id = '17841'").run();
  await dm('8003', 'w-e', 'hola');
  ok(out.length === 3 && out[2].u.includes('/PG7/messages'), 'manda por la página de Facebook cuando la cuenta tiene página');
  await dm('8004', 'w-f', '¿tienen talla M en negro?');
  ok(out.length === 4 && /talla|tu talla/.test(out[3].body), 'parte preguntando talla: usa una de las versiones de talla');
  await dm('8005', 'w-g', '¿cuándo llega mi pedido?');
  ok(out.length === 4, 'recuadro vacío (pedido): no manda la bienvenida sin contexto');
  await call('/api/settings', { replies: { pagar: 'Transferencia o tarjeta (+5%)' } });
  await dm('8006', 'w-h', 'hola, ¿aceptan tarjeta?');
  ok(out.length === 5 && out[4].body.includes('+5%'), 'pregunta cómo pagar: usa la respuesta de pagar');
  const op = (await call('/api/openers?days=30')).d;
  ok(op.total >= 5 && op.counts.talla >= 1 && op.counts.pedido >= 1 && op.list.some((x) => x.text.includes('talla M')), 'muestra cómo empiezan las conversaciones: ' + JSON.stringify(op.counts));
  await call('/api/settings', { welcome_on: false });
  globalThis.fetch = prev;
}
// ---- carga inicial de las respuestas elegidas por Mar ----
{
  db.prepare("DELETE FROM settings WHERE key IN ('replies_seed','reply_nueva','reply_problema','welcome_on')").run();
  env.NO_SEED = false; globalThis.__schemaOk = false;
  const st = (await call('/api/settings')).d;
  ok(st.replies.find((r) => r.key === 'pagar').text.includes('5%'), 'trae la respuesta de cómo pagar');
  ok(st.welcome_on === true && st.replies.find((r) => r.key === 'nueva').text.includes('Bienvenida a nuestra comunidad') && st.replies.find((r) => r.key === 'pedido').text.includes('seguimiento'), 'carga las respuestas de Mar y las deja activadas');
  await call('/api/settings', { replies: { nueva: 'cambiado' } }); globalThis.__schemaOk = false;
  ok((await call('/api/settings')).d.replies.find((r) => r.key === 'nueva').text === 'cambiado', 'no pisa los cambios hechos después en Ajustes');
  db.prepare("UPDATE settings SET value = 'v1' WHERE key = 'replies_seed'").run(); db.prepare("DELETE FROM settings WHERE key = 'reply_pagar'").run(); globalThis.__schemaOk = false;
  const s2 = (await call('/api/settings')).d;
  ok(s2.replies.find((r) => r.key === 'pagar').text.includes('5%') && s2.replies.find((r) => r.key === 'nueva').text === 'cambiado', 'la versión 2 agrega «cómo pagar» sin tocar lo demás');
}
// ---- detección de problemas más estricta + «no era problema» ----
{
  const prev = globalThis.fetch; globalThis.fetch = async () => new Response(JSON.stringify({ message_id: 'p' }), { status: 200 });
  const sign = (b) => 'sha256=' + crypto.createHmac('sha256', 'secreto').update(b).digest('hex');
  const dm = (from, mid, text) => { const b = JSON.stringify({ object: 'instagram', entry: [{ id: '17841', messaging: [{ sender: { id: from }, recipient: { id: '17841' }, timestamp: Date.now(), message: { mid, text } }] }] }); return call('/webhook', b, { 'x-hub-signature-256': sign(b) }); };
  const n0 = (await call('/api/cases')).d.cases.length;
  const normales = ['¿Tienen otro color?', 'Hola, tanto tiempo 💕', '¿Cuánto se demora el envío a Viña?', '¿Hacen envíos por Starken?', 'Me falta elegir la talla', 'Hola, necesito ayuda para elegir un vestido', '¿Cómo veo el seguimiento cuando lo manden?'];
  let i = 0; for (const t of normales) await dm('91' + (i++), 'np' + i, t);
  ok((await call('/api/cases')).d.cases.length === n0, 'preguntas normales ya no se marcan como problema');
  const reales = ['Hola, mi pedido no me ha llegado', 'Me llegó una talla equivocada', 'Me llegó otro color', 'Esto no es lo que pedí', 'No me gustó, quiero cambiarlo', 'Me llegó el chaleco roto'];
  for (const t of reales) await dm('92' + (i++), 'rp' + i, t);
  ok((await call('/api/cases')).d.cases.length === n0 + reales.length, 'los problemas reales sí abren caso');
  const k = (await call('/api/cases')).d.cases[0];
  await call('/api/cases/' + k.id + '/error', {});
  const e = (await call('/api/cases?status=error')).d.cases;
  ok(e.some((x) => x.id === k.id) && !(await call('/api/cases')).d.cases.some((x) => x.id === k.id), '«No era problema» lo saca de abiertos y lo deja en «Por error»');
  // un caso viejo que ya no calza con las reglas nuevas
  db.prepare("INSERT INTO cases (id, contact_id, account_id, type, summary, status, created_at) VALUES ('viejo1', '910', '17841', 'otro', '¿tienen otro color?', 'abierto', ?)").run(Date.now());
  db.prepare("INSERT INTO case_events (id, case_id, ts, title, detail) VALUES ('ev-v1', 'viejo1', ?, 'Problema detectado', '\"¿tienen otro color?\"')").run(Date.now());
  const rc = (await call('/api/cases/recheck', {})).d;
  ok(rc.moved === 1 && (await call('/api/cases?status=error')).d.cases.some((x) => x.id === 'viejo1'), 'revisar otra vez mueve los casos viejos que no eran problema: ' + JSON.stringify(rc));
  globalThis.fetch = prev;
}
// ---- ventana de 24 horas de Instagram ----
{
  db.prepare("INSERT INTO contacts (id, account_id, username, last_in_at, last_msg_at) VALUES ('vieja1', '17841', 'may.prueba', ?, ?)").run(Date.now() - 14 * 86400e3, Date.now() - 14 * 86400e3);
  const r = await call('/api/contacts/vieja1/send', { text: 'hola' });
  ok(r.s === 409 && /24 horas/.test(r.d.error || JSON.stringify(r.d)), 'más de 24 horas: explica que hay que responder desde la app de Instagram');
}
// ---- misma clienta en las dos cuentas ----
{
  db.prepare("INSERT OR IGNORE INTO accounts (id, username, token, token_expires) VALUES ('17842','fashionistbymar','tok2',?)").run(Date.now()+50*86400e3);
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at, last_text, platform) VALUES ('jp-a', '17841', 'juanita.perez', ?, 'hola', 'instagram')").run(Date.now() - 5 * 86400e3);
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at, last_text, platform) VALUES ('jp-b', '17842', 'Juanita.Perez', ?, 'te mando el comprobante', 'instagram')").run(Date.now() - 3600e3);
  db.prepare("INSERT INTO orders (id, contact_id, account_id, items, total, status, created_at) VALUES ('o-jp', 'jp-b', '17842', 'Vestido', 1, 'pagado', ?)").run(Date.now());
  const l = (await call('/api/contacts?q=juanita')).d.contacts;
  const a = l.find((c) => c.id === 'jp-a');
  ok(a && a.other_account === 'fashionistbymar' && a.other_last_msg_at > a.last_msg_at, 'la lista marca la clienta con chat en las dos cuentas');
  const d = (await call('/api/contacts/jp-a')).d;
  ok(d.twins.length === 1 && d.twins[0].id === 'jp-b' && d.orders.some((o) => o.id === 'o-jp' && o.account_username === 'fashionistbymar'), 'el chat muestra la otra cuenta y sus pedidos');
}
// ---- la copia (echo) de un mensaje enviado desde el sistema no se duplica ----
{
  const prev = globalThis.fetch; globalThis.fetch = async () => new Response(JSON.stringify({ message_id: 'otro-id' }), { status: 200 });
  db.prepare("INSERT INTO contacts (id, account_id, username, last_in_at, last_msg_at, platform) VALUES ('echo1', '17841', 'eco', ?, ?, 'instagram')").run(Date.now(), Date.now());
  await call('/api/contacts/echo1/send', { text: 'lo siento corazón' });
  const sign = (b) => 'sha256=' + crypto.createHmac('sha256', 'secreto').update(b).digest('hex');
  const b = JSON.stringify({ object: 'instagram', entry: [{ id: '17841', messaging: [{ sender: { id: '17841' }, recipient: { id: 'echo1' }, timestamp: Date.now(), message: { mid: 'mid-eco', text: 'lo siento corazón', is_echo: true } }] }] });
  await call('/webhook', b, { 'x-hub-signature-256': sign(b) });
  const n = db.prepare("SELECT COUNT(*) AS n FROM messages WHERE contact_id = 'echo1'").get().n;
  ok(n === 1, 'mensaje enviado desde el sistema no queda repetido cuando llega su copia: ' + n);
  globalThis.fetch = prev;
}
// ---- completar usuarios que faltan para reconocer las dos cuentas ----
{
  const prev = globalThis.fetch;
  globalThis.fetch = async (u) => { u = String(u); if (u.includes('/sinu1?')) return new Response(JSON.stringify({ username: 'aide.prueba', name: 'Aide' }), { status: 200 }); return new Response(JSON.stringify({ error: { message: 'no' } }), { status: 400 }); };
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at, platform) VALUES ('sinu1', '17842', NULL, ?, 'instagram')").run(Date.now() - 86400e3);
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at, platform) VALUES ('conu1', '17841', 'aide.prueba', ?, 'instagram')").run(Date.now());
  const r = (await call('/api/fill-usernames', {})).d;
  ok(r.filled >= 1 && (await call('/api/contacts/conu1')).d.twins.some((t) => t.id === 'sinu1'), 'completa el usuario que faltaba y reconoce a la clienta en las dos cuentas: ' + JSON.stringify(r));
  const r2 = (await call('/api/fill-usernames', {})).d;
  ok(r2.left === 0, 'no vuelve a preguntar por los que Meta no entrega');
  globalThis.fetch = prev;
}
// ---- filtro por cuenta ----
{
  const a = (await call('/api/contacts?acc=fashionistbymar')).d.contacts;
  ok(a.length > 0 && a.every((c) => c.account_username === 'fashionistbymar'), 'filtro: solo chats de Fashionist by Mar');
  const b = (await call('/api/contacts?acc=fashionstorevr')).d.contacts;
  ok(b.length > 0 && b.every((c) => c.account_username === 'fashionstorevr'), 'filtro: solo chats de Fashion Store VR');
}
// ---- historial de una clienta al escribir por primera vez + ya conocida en la otra cuenta ----
{
  const prev = globalThis.fetch; const out = []; let asked = '';
  globalThis.fetch = async (url, o = {}) => { const u = String(url);
    if (o.method === 'POST' && u.includes('/messages')) { out.push(o.body); return new Response(JSON.stringify({ message_id: 'h' + out.length }), { status: 200 }); }
    if (u.includes('fields=access_token')) return new Response(JSON.stringify({ access_token: 'ptok' }), { status: 200 });
    if (u.includes('user_id=hist1')) { asked = u; return new Response(JSON.stringify({ data: [{ id: 'cvh1', updated_time: new Date().toISOString(), participants: { data: [{ id: '17842', username: 'fashionistbymar' }, { id: 'hist1', username: 'clienta.antigua' }] } }] }), { status: 200 }); }
    if (u.includes('/cvh1/messages')) return new Response(JSON.stringify({ data: [{ id: 'old-m1', created_time: new Date(Date.now() - 40 * 86400e3).toISOString(), from: { id: 'hist1' }, message: 'quiero el vestido' }] }), { status: 200 });
    if (u.includes('/hist1?')) return new Response(JSON.stringify({ username: 'clienta.antigua' }), { status: 200 });
    if (u.includes('/hist2?')) return new Response(JSON.stringify({ username: 'juanita.perez' }), { status: 200 });
    return new Response(JSON.stringify({ data: [] }), { status: 200 }); };
  db.prepare("UPDATE accounts SET page_id = 'PGF' WHERE id = '17842'").run();
  const sign = (b) => 'sha256=' + crypto.createHmac('sha256', 'secreto').update(b).digest('hex');
  const dm = (from, mid, text) => { const b = JSON.stringify({ object: 'instagram', entry: [{ id: '17842', messaging: [{ sender: { id: from }, recipient: { id: '17842' }, timestamp: Date.now(), message: { mid, text } }] }] }); return call('/webhook', b, { 'x-hub-signature-256': sign(b) }); };
  await dm('hist1', 'new-m1', 'hola!');
  const d = (await call('/api/contacts/hist1')).d;
  ok(asked.includes('/PGF/conversations') && d.messages.some((m) => m.text === 'quiero el vestido'), 'al escribir por primera vez trae su chat anterior por la página');
  ok(out.length === 1 && out[0].includes('de nuevo'), 'con historia anterior recibe el saludo de clienta actual, no el de nueva');
  await dm('hist2', 'new-m2', 'hola');
  ok(out.length === 2 && out[1].includes('de nuevo'), 'si ya habló con la otra cuenta, no la trata como clienta nueva');
  globalThis.fetch = prev;
}
// ---- botón: mandar datos de transferencia ----
{
  const prev = globalThis.fetch; const out = [];
  globalThis.fetch = async (url, o = {}) => { if (o.method === 'POST' && String(url).includes('/messages')) { out.push(o.body); return new Response(JSON.stringify({ message_id: 'tr' + out.length }), { status: 200 }); } return new Response(JSON.stringify({ access_token: 'p' }), { status: 200 }); };
  db.prepare("INSERT INTO contacts (id, account_id, username, last_in_at, last_msg_at, platform) VALUES ('trf1', '17841', 'paga', ?, ?, 'instagram')").run(Date.now(), Date.now());
  const r = await call('/api/contacts/trf1/transfer', {});
  ok(r.s === 200 && out.length === 1 && out[0].includes('comprobante'), 'botón manda los datos de transferencia');
  globalThis.fetch = prev;
}
// ---- Mercado Pago ----
{
  const prev = globalThis.fetch; const out = []; let prefBody = null;
  ok((await call('/api/contacts/trf1/mp-link', { amount: '10000' })).s === 409, 'sin clave de Mercado Pago avisa que falta conectarlo');
  env.MP_ACCESS_TOKEN = 'mp-prueba';
  globalThis.fetch = async (url, o = {}) => { const u = String(url);
    if (u.includes('/checkout/preferences')) { prefBody = JSON.parse(o.body); return new Response(JSON.stringify({ id: 'pref1', init_point: 'https://mpago.la/abc' }), { status: 201 }); }
    if (u.includes('/v1/payments/555')) return new Response(JSON.stringify({ id: 555, status: 'approved', transaction_amount: 10500, external_reference: 'c:trf1' }), { status: 200 });
    if (o.method === 'POST' && u.includes('/messages')) { out.push(o.body); return new Response(JSON.stringify({ message_id: 'mp' + out.length }), { status: 200 }); }
    return new Response(JSON.stringify({ access_token: 'p' }), { status: 200 }); };
  const r = (await call('/api/contacts/trf1/mp-link', { amount: '10.000', title: 'Vestido', card_fee: true })).d;
  ok(r.total === 10500 && prefBody.items[0].unit_price === 10500 && prefBody.external_reference === 'c:trf1' && out[0].includes('https://mpago.la/abc') && out[0].includes('5%'), 'crea el link de Mercado Pago con 5% y se lo manda');
  const hook = JSON.stringify({ type: 'payment', data: { id: '555' } });
  await call('/mp-webhook', hook);
  await call('/mp-webhook', hook);
  const al = db.prepare("SELECT COUNT(*) AS n FROM alerts WHERE text LIKE 'Pago aprobado por Mercado Pago%'").get().n;
  ok(al === 1 && (await call('/api/contacts/trf1')).d.contact.tag === 'pago', 'pago aprobado: avisa una sola vez y marca a la clienta como pagó');
  delete env.MP_ACCESS_TOKEN; globalThis.fetch = prev;
}
// ---- comprobante de transferencia después de mandar los datos ----
{
  const prev = globalThis.fetch;
  globalThis.fetch = async (url, o = {}) => { if (o.method === 'POST' && String(url).includes('/messages')) return new Response(JSON.stringify({ message_id: 'x' + Math.random() }), { status: 200 }); return new Response(JSON.stringify({ access_token: 'p' }), { status: 200 }); };
  db.prepare("INSERT INTO contacts (id, account_id, username, last_in_at, last_msg_at, platform, hist_tried) VALUES ('trf2', '17841', 'juanita.transf', ?, ?, 'instagram', 1)").run(Date.now(), Date.now());
  await call('/api/contacts/trf2/transfer', {});
  const sign = (b) => 'sha256=' + crypto.createHmac('sha256', 'secreto').update(b).digest('hex');
  const b = JSON.stringify({ object: 'instagram', entry: [{ id: '17841', messaging: [{ sender: { id: 'trf2' }, recipient: { id: '17841' }, timestamp: Date.now(), message: { mid: 'comp1', attachments: [{ type: 'image', payload: { url: 'https://img/comp.jpg' } }] } }] }] });
  await call('/webhook', b, { 'x-hub-signature-256': sign(b) });
  const d = (await call('/api/contacts/trf2')).d;
  ok(d.payments.length === 1 && d.payments[0].kind === 'transferencia' && d.payments[0].proof === 'https://img/comp.jpg', 'comprobante queda en Pagos con la foto');
  const l = (await call('/api/contacts?q=juanita.transf')).d.contacts[0];
  ok(l.last_pay.startsWith('transferencia|por_revisar'), 'la lista muestra «Mandó comprobante» al lado del nombre');
  await call('/api/payments/' + encodeURIComponent(d.payments[0].id) + '/confirm', { amount: '20.000', total: '39.990' });
  const p0 = (await call('/api/contacts/trf2')).d.payments[0];
  ok(p0.status === 'confirmado' && p0.amount === 20000 && p0.total_due === 39990, 'Sí llegó: queda confirmado con abono de 20.000 de 39.990');
  ok((await call('/api/contacts?q=juanita.transf')).d.contacts[0].last_pay === 'transferencia|confirmado|20000|39990', 'la lista sabe que es un abono');
  globalThis.fetch = prev;
}
// ---- registrar pago a mano ----
{
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at, platform, hist_tried) VALUES ('man1', '17841', 'abona', ?, 'instagram', 1)").run(Date.now());
  ok((await call('/api/contacts/man1/payment', { kind: 'transferencia', amount: '20000', total: '39990', ref: '987' })).s === 200, 'registra un abono a mano');
  await call('/api/contacts/man1/payment', { kind: 'transferencia', amount: '19990', total: '39990' });
  const ps = (await call('/api/contacts/man1')).d.payments;
  ok(ps.length === 2 && ps.reduce((a, p) => a + p.amount, 0) === 39990, 'dos abonos suman el total');
}
// ---- planilla ventas fuera de live ----
{
  const st = (await call('/api/settings')).d;
  ok(st.export_url && st.export_url.includes('/export/ventas?key='), 'Ajustes entrega el link de la planilla');
  ok((await call('/export/ventas?key=mala')).s === 403, 'sin la clave no entrega nada');
  const key = st.export_url.split('key=')[1];
  db.prepare("INSERT INTO orders (id, contact_id, account_id, items, total, status, created_at) VALUES ('o-man1', 'man1', '17841', 'Reloj armani', 39990, 'no_pagado', ?)").run(Date.now() - 3600e3);
  const r = (await call('/export/ventas?key=' + key)).d.rows;
  const row = r.find((x) => x.id === 'o:o-man1');
  ok(row && row.nombre === 'ABONA' && row.producto === 'RELOJ ARMANI' && row.pago === 'PAGADO' && row.color === 'verde', 'fila de la planilla: usuario en mayúscula, producto y pagado (dos abonos completan): ' + JSON.stringify(row));
  const r2 = r.find((x) => x.id.startsWith('c:trf2'));
  ok(r2 && r2.pago.startsWith('ABONADO') && r2.color === 'celeste', 'abono sin pedido: ABONADO en celeste: ' + JSON.stringify(r2));
}
// ---- Meta manda el mismo aviso dos veces: se guarda una sola vez ----
{
  const ev = { object: 'instagram', entry: [{ id: '17841', messaging: [{ sender: { id: 'dup1' }, recipient: { id: '17841' }, timestamp: Date.now(), message: { mid: 'mid-dup-1', text: 'hola, ¿tienen talla M?' } }] }] };
  const body = JSON.stringify(ev);
  const sig = 'sha256=' + crypto.createHmac('sha256', 'secreto').update(body).digest('hex');
  for (let i = 0; i < 2; i++) { await W.fetch(new Request('https://x/webhook', { method: 'POST', body, headers: { 'x-hub-signature-256': sig } }), env, ctx); await Promise.all(ctx.w); }
  const n = db.prepare("SELECT COUNT(*) AS n FROM messages WHERE mid = 'mid-dup-1'").get().n;
  ok(n === 1, 'mensaje que Meta manda dos veces queda una sola vez: ' + n);
}
// ---- consulta mínima de cambios ----
{
  const p = (await call('/api/pulse')).d;
  const max = db.prepare('SELECT MAX(last_msg_at) AS t FROM contacts').get().t;
  ok(p && p.t === max, 'pulse entrega la hora del último mensaje');
}
// ---- planilla: falta en abonos y pedidos anulados ----
{
  const key = (await call('/api/settings')).d.export_url.split('key=')[1];
  db.prepare("INSERT INTO orders (id, contact_id, account_id, items, total, status, created_at) VALUES ('o-ab9', 'man1', '17841', 'Cartera', 100000, 'no_pagado', ?)").run(Date.now());
  db.prepare("INSERT INTO mp_payments (id, contact_id, order_id, amount, status, ts, kind) VALUES ('man:ab9', 'man1', 'o-ab9', 30000, 'confirmado', ?, 'transferencia')").run(Date.now());
  let d = (await call('/export/ventas?key=' + key)).d;
  const r = d.rows.find((x) => x.id === 'o:o-ab9');
  ok(r && r.pago === 'ABONADO $30.000 · FALTA $70.000', 'abono muestra cuánto falta: ' + (r && r.pago));
  ok((await call('/api/orders/o-ab9/anular', {})).s === 200, 'anula pedido');
  d = (await call('/export/ventas?key=' + key)).d;
  ok(!d.rows.find((x) => x.id === 'o:o-ab9') && d.anulados.includes('o:o-ab9'), 'pedido anulado sale de la planilla y queda en la lista de anulados');
}
// ---- transferencias verificadas en Mercado Pago ----
{
  env.MP_ACCESS_TOKEN = 'mp-prueba'; const prev = globalThis.fetch;
  let mpList = [{ id: 111, payment_type_id: 'bank_transfer', status: 'approved', transaction_amount: 5000, date_created: new Date(Date.now() - 86400e3).toISOString() }];
  globalThis.fetch = async (u, o) => String(u).includes('/v1/payments/search') ? new Response(JSON.stringify({ results: mpList }), { status: 200 }) : prev(u, o);
  const cron = async () => { await W.fetch(new Request('https://mcm.test/cron?key=vt'), env, ctx); await Promise.all(ctx.w); ctx.w = []; };
  const alertsBefore = db.prepare('SELECT COUNT(*) AS n FROM alerts').get().n;
  await cron(); // primera vez: solo anota las que ya estaban
  ok(db.prepare("SELECT status FROM mp_transfers WHERE id = 'mpt:111'").get().status === 'previa' && db.prepare('SELECT COUNT(*) AS n FROM alerts').get().n === alertsBefore, 'primera revisión anota transferencias antiguas sin avisos');
  // clienta con pedido y comprobante por revisar
  db.prepare("UPDATE mp_payments SET ts = ts - 5 * 86400000 WHERE status = 'por_revisar'").run(); // los de pruebas anteriores quedan antiguos
  const T = Date.now();
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at, last_in_at) VALUES ('tf1', '17841', 'clara.tf', ?, ?)").run(T, T);
  db.prepare("INSERT INTO orders (id, contact_id, account_id, items, total, status, created_at) VALUES ('o-tf1', 'tf1', '17841', 'Chaleco', 80000, 'no_pagado', ?)").run(T - 3600e3);
  const ev = { object: 'instagram', entry: [{ id: '17841', messaging: [{ sender: { id: 'tf1' }, recipient: { id: '17841' }, timestamp: T, message: { mid: 'mid-tf1', attachments: [{ type: 'image', payload: { url: 'https://x/comp.jpg' } }] } }] }] };
  mpList = [{ id: 222, payment_type_id: 'bank_transfer', status: 'approved', transaction_amount: 30000, date_created: new Date(T - 120e3).toISOString() }, ...mpList];
  const body = JSON.stringify(ev); const sig = 'sha256=' + crypto.createHmac('sha256', 'secreto').update(body).digest('hex');
  await W.fetch(new Request('https://x/webhook', { method: 'POST', body, headers: { 'x-hub-signature-256': sig } }), env, ctx); await Promise.all(ctx.w); ctx.w = [];
  const pay = db.prepare("SELECT * FROM mp_payments WHERE id = 'tr:mid-tf1'").get();
  ok(pay && pay.status === 'confirmado' && pay.amount === 30000 && pay.total_due === 80000 && pay.ref === '222', 'comprobante + transferencia en Mercado Pago = pago confirmado solo: ' + JSON.stringify(pay && { st: pay.status, a: pay.amount, d: pay.total_due }));
  ok(db.prepare("SELECT status FROM orders WHERE id = 'o-tf1'").get().status === 'no_pagado', 'abono: el pedido sigue con saldo pendiente');
  ok(db.prepare("SELECT COUNT(*) AS n FROM alerts WHERE text LIKE '%verificada en Mercado Pago%clara.tf%falta $50.000%'").get().n === 1, 'aviso: transferencia verificada con lo que falta');
  const key = (await call('/api/settings')).d.export_url.split('key=')[1];
  const row = (await call('/export/ventas?key=' + key)).d.rows.find((x) => x.id === 'o:o-tf1');
  ok(row && row.pago === 'ABONADO $30.000 · FALTA $50.000', 'planilla: abono verificado: ' + (row && row.pago));
  // transferencia sin comprobante: aviso
  mpList = [{ id: 333, payment_type_id: 'bank_transfer', status: 'approved', transaction_amount: 12345, date_created: new Date().toISOString() }, ...mpList];
  await cron();
  ok(db.prepare("SELECT status FROM mp_transfers WHERE id = 'mpt:333'").get().status === 'sin_asignar' && db.prepare("SELECT COUNT(*) AS n FROM alerts WHERE text LIKE '%12.345%no se sabe%'").get().n === 1, 'transferencia sin comprobante: aviso para revisar');
  await cron();
  ok(db.prepare("SELECT COUNT(*) AS n FROM alerts WHERE text LIKE '%12.345%'").get().n === 1, 'no repite el aviso');
  delete env.MP_ACCESS_TOKEN; globalThis.fetch = prev;
}
// ---- agente humano: después de 24 h y hasta 7 días ----
{
  const prev = globalThis.fetch; const bodies = [];
  globalThis.fetch = async (u, o = {}) => { if (String(u).includes('/messages') && o.method === 'POST') bodies.push(String(o.body)); return prev(u, o); };
  db.prepare("INSERT INTO contacts (id, account_id, username, last_in_at, last_msg_at) VALUES ('ha1', '17841', 'tres.dias', ?, ?)").run(Date.now() - 3 * 86400e3, Date.now() - 3 * 86400e3);
  const r = await call('/api/contacts/ha1/send', { text: 'Hola, ¿pudiste transferir?' });
  ok(r.s === 200 && bodies.some((b) => b.includes('HUMAN_AGENT')), '3 días: se envía como agente humano');
  bodies.length = 0;
  db.prepare("INSERT INTO contacts (id, account_id, username, last_in_at, last_msg_at) VALUES ('ha2', '17841', 'hoy.si', ?, ?)").run(Date.now() - 3600e3, Date.now() - 3600e3);
  await call('/api/contacts/ha2/send', { text: 'hola' });
  ok(bodies.length && !bodies.some((b) => b.includes('HUMAN_AGENT')), 'dentro de 24 h: envío normal sin etiqueta');
  globalThis.fetch = prev;
}
// ---- libreta: ficha automática de clientas que compraron ----
{
  const T = Date.now();
  db.prepare("INSERT INTO contacts (id, account_id, username, name, last_msg_at, last_in_at, hist_tried) VALUES ('fa1', '17841', 'Rocio.Fa', 'Rocío', ?, ?, 1)").run(T, T);
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at, last_in_at, hist_tried) VALUES ('fa2', '17841', 'solo.mira', ?, ?, 1)").run(T, T);
  db.prepare("INSERT INTO orders (id, contact_id, account_id, items, total, status, created_at, updated_at) VALUES ('o-fa1', 'fa1', '17841', 'Polerón', 25990, 'no_pagado', ?, ?)").run(T, T);
  const send = async (from, mid, text) => { const body = JSON.stringify({ object: 'instagram', entry: [{ id: '17841', messaging: [{ sender: { id: from }, recipient: { id: '17841' }, timestamp: Date.now(), message: { mid, text } }] }] });
    await W.fetch(new Request('https://x/webhook', { method: 'POST', body, headers: { 'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', 'secreto').update(body).digest('hex') } }), env, ctx); await Promise.all(ctx.w); ctx.w = []; };
  const datos = 'Rocío Fuentes Soto\n17.654.321-5\n+56 9 8765 4321\nLos Aromos 1234 depto 52\nMaipú\nrocio@mail.com';
  await send('fa1', 'mid-fa1', datos);
  await send('fa2', 'mid-fa2', datos);
  const f = db.prepare("SELECT * FROM clients WHERE ukey = 'rocio.fa'").get();
  ok(f && f.rut === '17.654.321-5' && /Aromos 1234/.test(f.direccion) && f.mail === 'rocio@mail.com' && f.origen.startsWith('Automática'), 'clienta que compró y mandó sus datos queda en la libreta: ' + JSON.stringify(f && { rut: f.rut, dir: f.direccion, com: f.comuna }));
  ok(!db.prepare("SELECT id FROM clients WHERE ukey = 'solo.mira'").get(), 'quien no ha comprado no se agrega sola');
  db.prepare("UPDATE clients SET direccion = 'Escrita a mano 1', comuna = '' WHERE ukey = 'rocio.fa'").run();
  await send('fa1', 'mid-fa1b', 'Hola\nmi comuna es\nMaipú y el rut 17.654.321-5');
  const f2 = db.prepare("SELECT * FROM clients WHERE ukey = 'rocio.fa'").get();
  ok(f2.direccion === 'Escrita a mano 1', 'no reemplaza lo escrito a mano');
}
// ---- abono sobre pedido ofrecido: pasa a Pedidos ----
{
  const T = Date.now();
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at, last_in_at, hist_tried) VALUES ('ofr1', '17841', 'javi.ofr', ?, ?, 1)").run(T, T);
  db.prepare("INSERT INTO orders (id, contact_id, account_id, items, total, status, created_at, updated_at) VALUES ('o-ofr1', 'ofr1', '17841', 'Reloj', 135000, 'ofrecido', ?, ?)").run(T - 60e3, T - 60e3);
  await call('/api/contacts/ofr1/payment', { kind: 'transferencia', amount: '30000', total: '135000' });
  const o = (await call('/api/orders')).d.orders.find((x) => x.id === 'o-ofr1');
  ok(o && o.status === 'no_pagado' && o.paid_amt === 30000, 'abono sobre pedido ofrecido: aparece en Pedidos con lo abonado: ' + JSON.stringify(o && { st: o.status, p: o.paid_amt }));
  await call('/api/contacts/ofr1/payment', { kind: 'transferencia', amount: '105000', total: '135000' });
  ok(db.prepare("SELECT status FROM orders WHERE id = 'o-ofr1'").get().status === 'pagado', 'con el resto pagado queda como pagado');
}
// ---- pago unido a un pedido anulado pasa al pedido vigente ----
{
  const T = Date.now();
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at, last_in_at, hist_tried) VALUES ('an1', '17841', 'dup.an', ?, ?, 1)").run(T, T);
  db.prepare("INSERT INTO orders (id, contact_id, account_id, items, total, status, created_at, updated_at) VALUES ('o-an-a', 'an1', '17841', 'Reloj', 135000, 'anulado', ?, ?), ('o-an-b', 'an1', '17841', 'Reloj', 135000, 'ofrecido', ?, ?)").run(T - 9e5, T - 9e5, T - 8e5, T - 8e5);
  db.prepare("INSERT INTO mp_payments (id, contact_id, order_id, amount, status, ts, kind) VALUES ('p-an', 'an1', 'o-an-a', 30000, 'confirmado', ?, 'transferencia')").run(T - 6e5);
  db.prepare("DELETE FROM settings WHERE key = 'link_pay_v2'").run(); db.prepare("DELETE FROM settings WHERE key = 'last_cron'").run();
  await W.fetch(new Request('https://mcm.test/cron?key=vt'), env, ctx); await Promise.all(ctx.w); ctx.w = [];
  const o = (await call('/api/orders')).d.orders.find((x) => x.id === 'o-an-b');
  ok(o && o.status === 'no_pagado' && o.paid_amt === 30000, 'abono que estaba en el pedido repetido pasa al pedido vigente: ' + JSON.stringify(o && { st: o.status, p: o.paid_amt }));
}
// ---- abonada completa su pago desde Pedidos ----
{
  const o0 = (await call('/api/orders')).d.orders.find((x) => x.id === 'o-an-b');
  await call('/api/contacts/an1/payment', { kind: 'transferencia', amount: String(o0.total - o0.paid_amt), total: String(o0.total), order_id: 'o-an-b' });
  ok(db.prepare("SELECT status FROM orders WHERE id = 'o-an-b'").get().status === 'pagado', '«Sí, completó su pago»: pasa a Pagados');
}
// ---- asistente dentro de APIMar ----
{
  let r = await call('/api/assistant', { text: 'Quiero que en Pedidos se vea el teléfono de la clienta' });
  ok(r.s === 200 && r.d.kind === 'mejora' && r.d.state.improvements.length === 1 && r.d.state.improvements[0].status === 'pendiente' && /mejora #1/.test(r.d.reply), 'asistente: un pedido de cambio queda anotado como mejora #1');
  r = await call('/api/assistant', { text: 'Recuerda que los lunes no hay despacho' });
  ok(r.d.kind === 'nota' && r.d.state.notes[0].text === 'los lunes no hay despacho', 'asistente: «recuerda que…» lo guarda en lo aprendido: ' + (r.d.state.notes[0] || {}).text);
  r = await call('/api/assistant', { text: '¿Cómo anulo un pedido repetido?' });
  ok(r.d.kind === 'pregunta' && r.d.state.improvements.length === 1 && r.d.reply.length > 10, 'asistente: una pregunta no crea mejoras');
  const um = r.d.state.messages.filter((m) => m.role === 'user').pop();
  r = await call('/api/assistant/mark/' + um.id, {});
  ok(r.d.state.improvements.length === 2, '«Guardar como mejora» sobre un mensaje');
  const key = (await call('/api/settings')).d.export_url.split('key=')[1];
  const ex = (await call('/export/mejoras?key=' + key)).d;
  ok(ex.pendientes.length === 2 && ex.pendientes[0].num === 1 && ex.notas.length === 1, 'el programador lee las mejoras pendientes');
  ok((await call('/export/mejoras?key=mala')).s === 403, 'sin clave no se leen las mejoras');
  const pr = await W.fetch(new Request('https://mcm.test/export/mejoras?key=' + key, { method: 'POST', body: JSON.stringify({ num: 1, status: 'hecha', note: 'El teléfono ya se ve en cada pedido' }) }), env, ctx);
  const st = (await call('/api/assistant')).d;
  ok(pr.status === 200 && st.improvements.find((i) => i.num === 1).status === 'hecha' && /Mejora #1 lista/.test(st.messages[st.messages.length - 1].text), 'al marcarla hecha, el asistente avisa en el chat');
}
// ---- notificación «Nuevo mensaje de…» con categoría ----
{
  const send = async (id, text, att) => { const body = JSON.stringify({ object: 'instagram', entry: [{ id: '17841', messaging: [{ sender: { id }, recipient: { id: '17841' }, timestamp: Date.now(), message: Object.assign({ mid: 'mid-nt-' + id + Math.random() }, text ? { text } : {}, att ? { attachments: [{ type: 'image', payload: { url: 'https://x/y.jpg' } }] } : {}) }] }] });
    const sig = 'sha256=' + crypto.createHmac('sha256', 'secreto').update(body).digest('hex');
    await W.fetch(new Request('https://x/webhook', { method: 'POST', body, headers: { 'x-hub-signature-256': sig } }), env, ctx); await Promise.all(ctx.w); };
  let h = (await call('/api/heartbeat', { active: true })).d;
  ok(h.cursor > 0 && h.news.length === 0, 'primera consulta: no avisa mensajes viejos');
  await send('nt1', 'Hola! ya me llegó el pedido, todo perfecto gracias');
  await send('nt2', 'aún no me llega mi pedido y ya pasaron 2 semanas');
  await send('nt3', '', true);
  await send('nt4', 'hola, ¿tienen talla M?');
  await send('nt5', 'cuando me llega? tienen número de seguimiento?');
  const h2 = (await call('/api/heartbeat', { active: true, cursor: h.cursor })).d;
  const cat = (id) => (h2.news.find((n) => n.id === id) || {}).cat;
  ok(cat('nt1') === 'recibido' && cat('nt2') === 'problema' && cat('nt3') === 'foto' && cat('nt4') === 'pregunta' && cat('nt5') === 'envio', 'cada mensaje nuevo llega con su categoría: ' + h2.news.map((n) => n.cat).join(','));
  const h3 = (await call('/api/heartbeat', { active: true, cursor: h2.cursor })).d;
  ok(h3.news.length === 0, 'no se avisa dos veces el mismo mensaje');
}
// ---- abrir el chat lo saca de «esperando respuesta» ----
{
  const send = async (id, text) => { const body = JSON.stringify({ object: 'instagram', entry: [{ id: '17841', messaging: [{ sender: { id }, recipient: { id: '17841' }, timestamp: Date.now(), message: { mid: 'mid-op-' + Math.random(), text } }] }] });
    const sig = 'sha256=' + crypto.createHmac('sha256', 'secreto').update(body).digest('hex');
    await W.fetch(new Request('https://x/webhook', { method: 'POST', body, headers: { 'x-hub-signature-256': sig } }), env, ctx); await Promise.all(ctx.w); };
  const inList = async () => !!((await call('/api/contacts?filter=sin_responder&canal=instagram&acc=&q=')).d.contacts.find((c) => c.id === 'op1'));
  await send('op1', 'hola, quiero saber de un vestido');
  const w0 = (await call('/api/heartbeat', { active: true })).d.waiting;
  ok(await inList(), 'mensaje sin abrir: aparece en «Sin responder»');
  await call('/api/contacts/op1');
  const w1 = (await call('/api/heartbeat', { active: true })).d.waiting;
  ok(!(await inList()) && w1 === w0 - 1, 'al abrir el chat deja de estar «esperando respuesta» aunque no se haya respondido');
  await new Promise((r) => setTimeout(r, 5)); await send('op1', '¿siguen ahí?');
  ok(await inList(), 'si la clienta escribe de nuevo, vuelve a aparecer como esperando');
}
// ---- alertas: «✓ Resuelto» las saca de la lista ----
{
  db.prepare("INSERT INTO alerts (id, ts, kind, text, link) VALUES ('al-t1', ?, 'lento', 'alerta de prueba 1', 'bandeja'), ('al-t2', ?, 'pago', 'alerta de prueba 2', 'pedidos')").run(Date.now(), Date.now());
  const a0 = (await call('/api/alerts')).d;
  const r = (await call('/api/alerts/al-t1/done', {})).d;
  const a1 = (await call('/api/alerts')).d;
  ok(r.total === a0.total - 1 && !a1.alerts.find((x) => x.id === 'al-t1') && a1.alerts.find((x) => x.id === 'al-t2'), 'alerta resuelta sale de la lista y baja el contador');
  const r2 = (await call('/api/alerts/todas/done', {})).d;
  ok(r2.total === 0 && (await call('/api/alerts')).d.alerts.length === 0 && (await call('/api/heartbeat', { active: true })).d.alerts === 0, '«marcar todas como resueltas» deja la lista vacía');
}
// ---- alertas: cada una trae su conversación para revisarla antes de resolver ----
{
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at) VALUES ('alc1', '17841', 'Cami.Alerta', ?)").run(Date.now());
  db.prepare("INSERT INTO alerts (id, ts, kind, text, link) VALUES ('al-c1', ?, 'lento', '@cami.alerta lleva 2 h esperando respuesta', 'bandeja'), ('al-c2', ?, 'retiro', 'Retiro de hoy sin entregar', 'retiros')").run(Date.now(), Date.now());
  const al = (await call('/api/alerts')).d.alerts;
  ok(al.find((x) => x.id === 'al-c1').contact_id === 'alc1' && !al.find((x) => x.id === 'al-c2').contact_id, 'la alerta encuentra el chat de la clienta por su @usuario');
}
// ---- fotos, audios y videos de los mensajes ----
{
  db.prepare("INSERT INTO messages (id, contact_id, account_id, direction, text, ts, mid) VALUES ('md1', 'alc1', '17841', 'in', '[foto o archivo]', ?, 'MID-FOTO'), ('md2', 'alc1', '17841', 'in', '[audio]', ?, 'MID-AUDIO'), ('md3', 'alc1', '17841', 'in', '[foto o archivo]', ?, 'MID-NADA')").run(Date.now(), Date.now(), Date.now());
  const old = globalThis.fetch;
  globalThis.fetch = async (u, o) => { const s = String(u);
    if (s.includes('/MID-FOTO')) return new Response(JSON.stringify({ id: 'MID-FOTO', attachments: { data: [{ id: '1', image_data: { url: 'https://cdn.x/foto.jpg' } }] } }));
    if (s.includes('/MID-AUDIO')) return new Response(JSON.stringify({ id: 'MID-AUDIO', attachments: { data: [{ id: '2', file_url: 'https://cdn.x/voz.mp4', mime_type: 'audio/mp4' }] } }));
    if (s.includes('/MID-NADA')) return new Response(JSON.stringify({ id: 'MID-NADA' }));
    return old(u, o); };
  const a = (await call('/api/messages/md1/media')).d, b = (await call('/api/messages/md2/media')).d, c = (await call('/api/messages/md3/media')).d;
  globalThis.fetch = old;
  ok(a.ok && a.att.type === 'image' && a.att.url === 'https://cdn.x/foto.jpg' && b.ok && b.att.type === 'audio' && !c.ok, 'se trae la foto y el audio de un mensaje desde Instagram');
  ok(JSON.parse(db.prepare("SELECT attachment FROM messages WHERE id = 'md1'").get().attachment).url === 'https://cdn.x/foto.jpg', 'y queda guardado para la próxima vez');
}
// ---- mensaje enviado no se ve duplicado aunque Instagram devuelva la copia con otro texto o identificador ----
{
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at, last_in_at) VALUES ('dp1', '17841', 'dup.envio', ?, ?)").run(Date.now(), Date.now());
  const t = Date.now();
  db.prepare("INSERT INTO messages (id, contact_id, account_id, direction, text, ts, sent_by, mid) VALUES ('dpa', 'dp1', '17841', 'out', 'Hola linda,  te lo guardo 💕\n', ?, 'u-mar', 'MID-A')").run(t);
  const body = JSON.stringify({ object: 'instagram', entry: [{ id: '17841', messaging: [{ sender: { id: '17841' }, recipient: { id: 'dp1' }, timestamp: t + 2000, message: { mid: 'MID-B-distinto', is_echo: true, text: 'Hola linda, te lo guardo 💕' } }] }] });
  const sig = 'sha256=' + crypto.createHmac('sha256', 'secreto').update(body).digest('hex');
  await W.fetch(new Request('https://x/webhook', { method: 'POST', body, headers: { 'x-hub-signature-256': sig } }), env, ctx); await Promise.all(ctx.w);
  ok(db.prepare("SELECT COUNT(*) AS n FROM messages WHERE contact_id = 'dp1'").get().n === 1, 'la copia de Instagram con otros espacios e identificador no se guarda de nuevo');
  db.prepare("INSERT INTO messages (id, contact_id, account_id, direction, text, ts, sent_by, mid) VALUES ('dpc', 'dp1', '17841', 'out', 'Hola linda, te lo guardo 💕', ?, 'app', 'MID-C')").run(t + 3000);
  ok((await call('/api/contacts/dp1?visto=0')).d.messages.length === 1, 'si ya había una copia guardada, el chat la muestra una sola vez');
}
// ---- pago doble: Mercado Pago lo confirma y además se anota a mano ----
{
  const T = Date.now(), n = (q) => db.prepare(q).get();
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at) VALUES ('pd1', '17841', 'pago.doble', ?)").run(T);
  db.prepare("INSERT INTO orders (id, contact_id, account_id, items, total, status, created_at, updated_at) VALUES ('pdo', 'pd1', '17841', 'RELOJ', 135000, 'pagado', ?, ?)").run(T - 9e7, T);
  db.prepare("INSERT INTO mp_payments (id, contact_id, order_id, amount, status, ts, kind, ref) VALUES ('man:pd-a', 'pd1', 'pdo', 30000, 'confirmado', ?, 'transferencia', NULL), ('tr:pd-b', 'pd1', 'pdo', 105000, 'confirmado', ?, 'transferencia', '197897710550'), ('man:pd-c', 'pd1', NULL, 105000, 'confirmado', ?, 'transferencia', NULL)").run(T - 8e7, T - 2e5, T - 1e5);
  const o = (await call('/api/orders')).d.orders.find((x) => x.id === 'pdo');
  ok(o.paid_amt === 135000 && n("SELECT status AS s FROM mp_payments WHERE id = 'man:pd-c'").s === 'duplicado' && n("SELECT status AS s FROM mp_payments WHERE id = 'man:pd-a'").s === 'confirmado', 'el pago repetido no se suma y el abono se mantiene: ' + o.paid_amt);
  ok((await call('/api/contacts/pd1?visto=0')).d.payments.length === 2, 'el chat muestra solo los dos pagos reales');
  const r = await call('/api/contacts/pd1/payment', { kind: 'transferencia', amount: '105000', total: '135000' });
  ok(r.s === 409 && n("SELECT COUNT(*) AS c FROM mp_payments WHERE contact_id = 'pd1' AND status = 'confirmado'").c === 2, 'el mismo pago no se puede anotar dos veces: ' + r.d.error);
  // Dos mitades iguales sí se aceptan
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at) VALUES ('pd2', '17841', 'dos.mitades', ?)").run(T);
  db.prepare("INSERT INTO orders (id, contact_id, account_id, items, total, status, created_at, updated_at) VALUES ('pdm', 'pd2', '17841', 'BOLSO', 100000, 'no_pagado', ?, ?)").run(T - 9e6, T);
  db.prepare("INSERT INTO mp_payments (id, contact_id, order_id, amount, status, ts, kind) VALUES ('man:pm-a', 'pd2', 'pdm', 50000, 'confirmado', ?, 'transferencia')").run(T - 7e6);
  const m1 = await call('/api/contacts/pd2/payment', { kind: 'transferencia', amount: '50000', total: '100000', order_id: 'pdm' });
  const m2 = await call('/api/contacts/pd2/payment', { kind: 'transferencia', amount: '50000', total: '100000', order_id: 'pdm' });
  ok(m1.s === 200 && n("SELECT status AS s FROM orders WHERE id = 'pdm'").s === 'pagado' && m2.s === 409, 'la segunda mitad completa el pedido; una tercera vez se rechaza');
}
// ---- etiqueta de la bandeja: compra completa vs abono ----
{
  const ls = (await call('/api/contacts?filter=todos&canal=instagram&acc=&q=')).d.contacts;
  const de = (id) => (ls.find((c) => c.id === id) || {}).buy;
  ok(de('pd1') === 'pagado|135000|135000' && de('pd2') === 'pagado|100000|100000', 'la bandeja recibe el total pagado de la compra, no solo el último pago: ' + de('pd1'));
}
// ---- avisos en el celular con la app cerrada ----
{
  const prev = globalThis.fetch, out = []; let estado = 201;
  globalThis.fetch = async (u, o = {}) => { if (String(u).startsWith('https://web.push.apple.com/')) { out.push({ u: String(u), o }); return new Response('', { status: estado }); } return prev(u, o); };
  const g = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }); env.VAPID_JWK = JSON.stringify(g.privateKey.export({ format: 'jwk' }));
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys(); const auth = crypto.randomBytes(16);
  const keys = { p256dh: ua.getPublicKey('base64url'), auth: auth.toString('base64url') }, endpoint = 'https://web.push.apple.com/abc';
  ok((await call('/api/push/subscribe', { endpoint: 'https://malo.cl/x', keys })).s === 400 && (await call('/api/push/subscribe', { endpoint, keys, device: 'iPhone' })).s === 200, 'guarda el teléfono y rechaza direcciones desconocidas');
  const abrir = (b) => { b = Buffer.from(b); const salt = b.subarray(0, 16), as = b.subarray(21, 86), h = (s, i, inf, n) => Buffer.from(crypto.hkdfSync('sha256', i, s, inf, n));
    const ikm = h(auth, ua.computeSecret(as), Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), as]), 32); const c = b.subarray(86);
    const d = crypto.createDecipheriv('aes-128-gcm', h(salt, ikm, 'Content-Encoding: aes128gcm\0', 16), h(salt, ikm, 'Content-Encoding: nonce\0', 12)); d.setAuthTag(c.subarray(-16));
    return JSON.parse(Buffer.concat([d.update(c.subarray(0, -16)), d.final()]).subarray(0, -1).toString()); };
  const manda = async (mid, text) => { const e = JSON.stringify({ object: 'instagram', entry: [{ id: '17841', messaging: [{ sender: { id: '99901' }, recipient: { id: '17841' }, timestamp: Date.now(), message: { mid, text } }] }] });
    await call('/webhook', e, { 'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', 'secreto').update(e).digest('hex') }); };
  await manda('psh1', 'hola, tienen el bolso negro?');
  const m = out[0] && abrir(out[0].o.body);
  ok(out.length === 1 && m.title === 'Nueva clienta' && m.body.includes('bolso negro') && m.id === '99901', 'el mensaje llega cifrado al teléfono: ' + JSON.stringify(m));
  const [, jwt, k] = out[0].o.headers.authorization.match(/^vapid t=(.+), k=(.+)$/); const [a, b, f] = jwt.split('.');
  ok(crypto.verify('sha256', Buffer.from(a + '.' + b), { key: g.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(f, 'base64url')) && JSON.parse(Buffer.from(b, 'base64url')).aud === 'https://web.push.apple.com' && k === (await call('/api/push/key')).d.key, 'la firma del aviso es válida');
  await manda('psh2', 'en talla M'); ok(out.length === 1, 'varios mensajes seguidos no suenan a cada rato');
  await manda('psh3', 'Soy Vero Rose\n12.345.678-5\n+56 9 8765 4321\nLos Leones 100\nProvidencia transferencia');
  ok(!out.slice(1).some((x) => /12\.345|Leones/.test(abrir(x.o.body).body)), 'los datos personales no salen en la pantalla bloqueada');
  ok((await call('/api/push/test', { endpoint })).s === 200, 'botón de probar'); estado = 410; await call('/api/push/test', { endpoint });
  ok(db.prepare('SELECT COUNT(*) AS c FROM push_subs').get().c === 0, 'si el teléfono ya no recibe avisos, se quita solo');
  // El programa que muestra el aviso en el teléfono (sw.js)
  const r = await W.fetch(new Request('https://mcm.test/sw.js'), env, ctx); const code = await r.text(); const h = {}, L = []; let abiertas = [];
  const self = { addEventListener: (n, f) => { h[n] = f; }, registration: { showNotification: async (t, x) => L.push([t, x]) }, clients: { matchAll: async () => abiertas, openWindow: async (u) => L.push(u) } };
  new Function('self', code)(self); let w; const e = (x) => ({ waitUntil: (p) => { w = p; }, ...x });
  h.push(e({ data: { json: () => m } })); await w; h.notificationclick(e({ notification: { close() {}, data: { id: '99901' } } })); await w;
  abiertas = [{ postMessage: (d) => L.push(d), focus: async () => L.push('foco') }]; h.notificationclick(e({ notification: { close() {}, data: { id: '99901' } } })); await w;
  ok(r.headers.get('content-type').includes('javascript') && L[0][0] === 'Nueva clienta' && L[1] === '/?chat=99901' && L[2].abrir === '99901' && L[3] === 'foco', 'el teléfono muestra el aviso y al tocarlo abre ese chat');
  delete env.VAPID_JWK; globalThis.fetch = prev;
}
// ---- leer un audio en vez de escucharlo ----
{
  const old = globalThis.fetch, oldAI = env.AI, ia = []; let turbo = true, dice = 'Hola, ¿tienen el bolso negro?';
  env.AI = { run: async (m, o) => { ia.push([m, o]); if (m.includes('turbo') && !turbo) throw new Error('caído'); return { text: ' ' + dice + ' ' }; } };
  db.prepare("INSERT INTO messages (id, contact_id, account_id, direction, text, ts, mid, attachment) VALUES ('vz1', 'alc1', '17841', 'in', '[audio]', ?, 'MID-VOZ', ?), ('vz2', 'alc1', '17841', 'in', '[audio]', ?, 'MID-VOZ2', ?)").run(Date.now(), JSON.stringify({ type: 'audio', url: 'https://cdn.x/vencido.mp4' }), Date.now(), JSON.stringify({ type: 'audio', url: 'https://cdn.x/voz.mp4' }));
  globalThis.fetch = async (u, o) => { const s = String(u);
    if (s.includes('vencido')) return new Response('', { status: 403 });
    if (s.includes('voz.mp4')) return new Response(new Uint8Array(20000).fill(65));
    if (s.includes('/MID-VOZ')) return new Response(JSON.stringify({ attachments: { data: [{ file_url: 'https://cdn.x/voz.mp4', mime_type: 'audio/mp4' }] } }));
    return old(u, o); };
  const r = await call('/api/messages/vz1/texto', {}), r2 = await call('/api/messages/vz1/texto', {});
  ok(r.d.text === dice && r2.d.text === dice && ia.length === 1 && ia[0][1].language === 'es' && Buffer.from(ia[0][1].audio, 'base64').length === 20000, 'el audio pasa a texto (aunque el enlace haya vencido) y se guarda: ' + r.d.text);
  ok((await call('/api/contacts/alc1?visto=0')).d.messages.find((x) => x.id === 'vz1').transcript === dice, 'el texto queda en el chat');
  dice = ''; ok((await call('/api/messages/vz2/texto', {})).d.error.includes('No se entiende'), 'si no se entiende, lo dice en vez de inventar');
  dice = 'ya transferí'; turbo = false; ok((await call('/api/messages/vz2/texto', {})).d.text === dice, 'si el primer servicio falla, usa el segundo');
  db.prepare("INSERT INTO messages (id, contact_id, account_id, direction, text, ts, mid, attachment) VALUES ('vz3', 'alc1', '17841', 'in', '[audio]', ?, 'MID-VOZ3', ?)").run(Date.now() + 5, JSON.stringify({ type: 'audio', url: 'https://cdn.x/pagina.mp4' }));
  const f2 = globalThis.fetch; globalThis.fetch = async (u, o) => String(u).includes('pagina') ? new Response('<html>', { headers: { 'content-type': 'text/html' } }) : f2(u, o);
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('export_key', 'kk')").run();
  const x = await call('/export/audios?key=kk', {});
  ok((await call('/export/audios?key=no', {})).s === 403 && x.d.pruebas[0].letras === dice.length && !JSON.stringify(x.d).includes(dice), 'si Meta entrega una página en vez del audio pide otro enlace; el diagnóstico no muestra lo que dice');
  env.AI = oldAI; globalThis.fetch = old;
}
// ---- línea de tiempo del envío: «Enviado» ----
{
  const T = Date.now(), est = () => db.prepare("SELECT shipped_at, sent_at FROM orders WHERE id = 'env1'").get();
  db.prepare("INSERT INTO orders (id, contact_id, account_id, items, total, status, created_at, updated_at) VALUES ('env1', 'pd1', '17841', 'CARTERA', 30000, 'pagado', ?, ?)").run(T, T);
  ok((await call('/api/orders/env1/sent', {})).s === 400, 'no se marca enviado sin preingreso');
  await call('/api/orders/env1/shipped', {}); await call('/api/orders/env1/sent', {});
  const o = (await call('/api/contacts/pd1?visto=0')).d.orders.find((x) => x.id === 'env1');
  await call('/api/orders/env1/sent', { undo: true }); const sin = est(); await call('/api/orders/env1/sent', {}); await call('/api/orders/env1/shipped', { undo: true });
  ok(o.shipped_at && o.sent_at && sin.shipped_at && !sin.sent_at && !est().sent_at, 'marca y deshace enviado; al deshacer el preingreso también se quita');
}
// ---- ánimo de la clienta ----
{
  const old = globalThis.fetch, oldAI = env.AI; let ultimo = '';
  env.AI = { run: async (m, o) => m.includes('whisper') ? { text: 'Estoy muy enojada, llevo dos semanas esperando y nadie me responde' } : (ultimo = o.messages ? o.messages.at(-1).content : '', { response: /enojada/.test(ultimo) ? 'MOLESTA' : /encantó/.test(ultimo) ? 'Contenta.' : 'NEUTRA' }) };
  globalThis.fetch = async (u, o) => String(u).includes('voz2.mp4') ? new Response(new Uint8Array(9000).fill(7), { headers: { 'content-type': 'video/mp4' } }) : old(u, o);
  const manda = async (id, mid, message) => { const e = JSON.stringify({ object: 'instagram', entry: [{ id: '17841', messaging: [{ sender: { id }, recipient: { id: '17841' }, timestamp: Date.now(), message: { mid, ...message } }] }] });
    await call('/webhook', e, { 'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', 'secreto').update(e).digest('hex') }); };
  const cur = (await call('/api/heartbeat', { active: true })).d.cursor;
  await manda('an1', 'ANI-1', { attachments: [{ type: 'audio', payload: { url: 'https://cdn.x/voz2.mp4' } }] });
  await manda('an2', 'ANI-2', { text: 'Me llegó y me encantó, quedó precioso' });
  await manda('an3', 'ANI-3', { text: 'gracias' });
  const c = (id) => db.prepare('SELECT mood, last_text FROM contacts WHERE id = ?').get(id), n = (await call('/api/heartbeat', { active: true, cursor: cur })).d.news;
  ok(c('an1').mood === 'molesta' && db.prepare("SELECT transcript FROM messages WHERE mid = 'ANI-1'").get().transcript.startsWith('Estoy muy enojada') && c('an2').mood === 'contenta' && !c('an3').mood, 'audio enojado: molesta; le encantó: contenta; un gracias: sin marca');
  ok(n.find((x) => x.id === 'an1').mood === 'molesta' && n.find((x) => x.id === 'an1').transcript && n.find((x) => x.id === 'an2').mood === 'contenta', 'la notificación trae el ánimo y lo que dice el audio');
  db.prepare("INSERT INTO messages (id, contact_id, account_id, direction, text, ts, mid, cat) VALUES ('an-p', 'an2', '17841', 'in', 'oye', ?, 'ANI-P', 'mensaje')").run(Date.now());
  const h = (await call('/api/heartbeat', { active: true, cursor: cur })).d, h2 = (db.prepare("UPDATE messages SET mood = 'neutra' WHERE id = 'an-p'").run(), (await call('/api/heartbeat', { active: true, cursor: h.cursor })).d);
  ok(!h.news.some((x) => x.text === 'oye') && h2.news.some((x) => x.text === 'oye'), 'un mensaje que todavía se está leyendo se avisa en la vuelta siguiente, sin perderse');
  env.AI = { run: async () => { throw new Error('caído'); } }; await manda('an4', 'ANI-4', { text: 'quiero saber el precio del bolso' });
  ok(db.prepare("SELECT mood FROM messages WHERE mid = 'ANI-4'").get().mood === 'neutra', 'si la IA falla, el mensaje entra igual y sin marca');
  env.AI = oldAI; globalThis.fetch = old;
}
// ---- clienta molesta: respuesta que resuelve, nunca el saludo alegre ----
{
  const old = globalThis.fetch, oldAI = env.AI, out = []; let visto = '';
  env.AI = { run: async (m, o) => { if (m.includes('whisper')) return { text: 'Estoy furiosa, me llegó otra cosa' }; const c = o.messages.at(-1).content;
    if (o.max_tokens === 9) return { response: /dónde viene/.test(c) ? 'SEGUIMIENTO' : /cambiar/.test(c) ? 'PROBLEMA' : 'OTRA' };
    if (o.max_tokens === 8) { visto = c; return { response: /furiosa|indignada|pésimo/.test(c.split('Último mensaje')[1]) ? 'MOLESTA' : 'NEUTRA' }; }
    return { response: /semanas/.test(c) ? '{"tipo":"retrasado","resumen":"espera"}' : /otra cosa/.test(c) ? '{"tipo":"equivocado","resumen":"otra cosa"}' : '{"tipo":"ninguno"}' }; } };
  globalThis.fetch = async (u, o = {}) => { u = String(u); if (o.method === 'POST' && u.includes('/messages')) { out.push(JSON.parse(o.body)); return new Response(JSON.stringify({ message_id: 'mo' + out.length })); } if (u.includes('voz3.mp4')) return new Response(new Uint8Array(900).fill(7), { headers: { 'content-type': 'video/mp4' } }); return old(u, o); };
  await call('/api/settings', { welcome_on: true, welcome_gap_h: 12, replies: { nueva: 'BIENVENIDA', actual: 'QUE RICO', pedido: 'SEGUIMIENTO' } });
  const manda = async (id, mid, m) => { const n = out.length; const e = JSON.stringify({ object: 'instagram', entry: [{ id: '17841', messaging: [{ sender: { id }, recipient: { id: '17841' }, timestamp: Date.now(), message: { mid, ...(typeof m === 'string' ? { text: m } : m) } }] }] });
    await call('/webhook', e, { 'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', 'secreto').update(e).digest('hex') }); return out.slice(n).map((x) => x.message.text); };
  let r = await manda('mo1', 'MO-1', 'Estoy indignada, llevo tres semanas esperando mi pedido');
  ok(r.length === 1 && r[0].includes('Lamento mucho la demora') && !/BIENVENIDA|QUE RICO|💕/.test(r[0]) && db.prepare("SELECT type FROM cases WHERE contact_id = 'mo1'").get().type === 'retrasado', 'molesta por demora: respuesta que resuelve y abre caso: ' + r[0]);
  r = await manda('mo1', 'MO-2', 'pésimo todo'); ok(r.length === 0 && visto.includes('tres semanas'), 'no le repite la respuesta, y el ánimo mira la conversación anterior');
  db.prepare("UPDATE contacts SET last_msg_at = ? WHERE id = 'mo1'").run(Date.now() - 20 * 3600e3);
  r = await manda('mo1', 'MO-3', 'hola'); ok(r.length === 0, 'si estaba molesta y vuelve con un hola, no recibe el saludo alegre');
  r = await manda('mo2', 'MO-4', { attachments: [{ type: 'audio', payload: { url: 'https://cdn.x/voz3.mp4' } }] }); ok(r.length === 1 && r[0].includes('foto de lo que recibiste'), 'audio molesto por el producto: pide la foto');
  r = await manda('mo3', 'MO-5', 'pésimo, estoy indignada'); ok(r.length === 1 && r[0].includes('¿qué fue lo que te pasó?'), 'molesta sin explicar: pregunta qué pasó');
  db.prepare("INSERT INTO contacts (id, account_id, username, last_msg_at, hist_tried) VALUES ('mo4', '17841', 'mo4', ?, 1)").run(Date.now()); db.prepare("INSERT INTO messages (id, contact_id, account_id, direction, text, ts, sent_by) VALUES ('mo4h', 'mo4', '17841', 'out', 'ya te ayudo', ?, 'u-mar')").run(Date.now() - 6e5);
  r = await manda('mo4', 'MO-6', 'estoy furiosa, me llegó otra cosa'); ok(r.length === 0 && db.prepare("SELECT COUNT(*) AS n FROM cases WHERE contact_id = 'mo4'").get().n === 1, 'si una persona ya le está respondiendo, no se mete, pero abre el caso');
  r = await manda('mo5', 'MO-7', 'hola buenas'); ok(r[0] === 'BIENVENIDA', 'una clienta normal sigue recibiendo su bienvenida');
  r = await manda('mo10', 'MO-12', 'pésimo, me cobraron dos veces'); ok(r.length === 1 && r[0].includes('problema con el cobro'), 'molesta por un cobro: habla del cobro, no pregunta qué pasó');
  r = await manda('mo6', 'MO-8', 'hola, ¿cómo estás? quiero saber dónde viene mi paquetito'); ok(r.length === 1 && r[0] === 'SEGUIMIENTO', 'pregunta por su pedido: recibe la ayuda con el seguimiento, no la bienvenida');
  r = await manda('mo7', 'MO-9', 'hacen envíos a Temuco'); ok(r.length === 1 && r[0].includes('Ya vimos tu mensaje'), 'otra pregunta: respuesta neutra, no la bienvenida');
  r = await manda('mo8', 'MO-10', 'Hola!! ¿cómo estás? 😊'); ok(r[0] === 'BIENVENIDA', 'solo saluda con «cómo estás»: bienvenida');
  r = await manda('mo9', 'MO-11', 'hola linda, necesito cambiar el pantalón que compré'); ok(r.length === 1 && !/BIENVENIDA/.test(r[0]) && db.prepare("SELECT COUNT(*) AS n FROM cases WHERE contact_id = 'mo9'").get().n === 1, 'problema sin enojo: una sola respuesta y abre caso: ' + r[0]);
  await call('/api/settings', { welcome_on: false }); env.AI = oldAI; globalThis.fetch = old;
}
