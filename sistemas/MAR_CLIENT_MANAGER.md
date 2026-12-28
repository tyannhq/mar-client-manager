# MAR CLIENT MANAGER

Bandeja de mensajes y ventas de Fashion Store by Mar.

- En vivo: https://mar-client-manager.pages.dev (Cloudflare Pages + Functions como `_worker.js`, base D1)
- Código: `src/server.js` (servidor) y `src/client.html` (pantallas). Cómo construir, probar y publicar: ver `README.md`.
- Las claves (`META_APP_SECRET`) y los tokens de Instagram viven solo en Cloudflare (variables y base D1). Nunca en el repo.

## Meta
- App «MAR CLIENT MANAGER», ID 2684485408692021, tipo Business, publicada (modo Live).
- Portafolio dueño: «FashionStore USA by Mar».
- Inicio de sesión: Facebook Login for Business, configuración 1671501650490370.
- Redirección: `/oauth/callback` · Webhook: `/webhook` · Privacidad: `/privacidad`.
- La palabra de verificación del webhook se ve en Ajustes (sale de la clave secreta; no se escribe aquí).

## Cuentas
| Cuenta | Estado |
|---|---|
| @fashionistbymar | Conectada (20/12/2026), permiso sin vencimiento |
| @fashionstorevr | Pendiente: está en otro administrador comercial |

## Cambios del 21/12/2026

### 1. «Traer chats de hoy y ayer» (error «Please reduce the amount of data…»)
- Antes: la lista de chats pedía 50 por vez y cada chat traía sus mensajes anidados (`messages.limit(25){…attachments}`).
- Ahora:
  1. Lista de chats por la **fanpage** (`/{page-id}/conversations?platform=instagram`, con el permiso de la página). Si no muestra chats, por la cuenta (`/{ig-id}/conversations`). Siempre con `limit=20`, solo `id,updated_time,participants` y siguiendo `paging.next`.
  2. Por chat: `/{conversation-id}/messages?fields=id,created_time,from,to,message&limit=20`, paginando solo hasta salir de la ventana (48 h).
  3. Si Meta responde «reduce the amount of data», se reintenta con la mitad del `limit` (20 → 10 → 5 …).
  4. Tope de 40 consultas a Meta por vuelta. Si quedan chats, el aviso dice «presiona otra vez». Los chats ya al día no se vuelven a pedir, así cada vuelta avanza.
  5. La ventana también muestra, por cuenta, cuántos chats mostró Meta, el más reciente y por qué vía.
  6. El resultado se muestra en una ventana: chats y mensajes traídos, chats ya al día y la lista de errores con cuenta y paso (`@cuenta · lista de chats: …` o `@cuenta · chat usuario: …`).

### 2. Mensajes nuevos por webhook
- Al conectar una cuenta y con el botón nuevo **Ajustes → «Revisar avisos de mensajes nuevos»** se suscribe:
  - la cuenta de Instagram (`POST /{ig-id}/subscribed_apps?subscribed_fields=messages`), y
  - su página de Facebook (`POST /{page-id}/subscribed_apps?subscribed_fields=messages,messaging_postbacks`, con el token de la página).
- La ventana muestra qué respondió Meta por cuenta, la hora del último aviso recibido y si llegó alguno de una cuenta no conectada.
- Se guarda `page_id` de cada cuenta.

### 3. Varias cuentas a la vez
- El callback ya agregaba o actualizaba cada cuenta sin borrar las otras. Ahora además, si `assigned_instagram_accounts` viene vacío, toma las cuentas de Instagram de las páginas (`/me/accounts`).
- La importación de chats y el webhook recorren todas las cuentas conectadas.

### 4. Zona WhatsApp Business (solo lectura)
- Bandeja con dos pestañas: **Instagram** (se responde) y **WhatsApp** (solo lectura).
- En WhatsApp no hay cuadro para escribir ni botones de pedido: solo el botón verde **«Responder por WhatsApp»**, que abre `wa.me/<número>`.
- El servidor bloquea cualquier envío a clientas de WhatsApp (responder, ofrecer pedido, respuestas automáticas).
- Los mensajes de WhatsApp llegan por el mismo `/webhook` (objeto `whatsapp_business_account`):
  - `messages`: lo que escribe la clienta.
  - `smb_message_echoes`: lo que se responde desde la app WhatsApp Business (quita el «esperando»).
- Etiquetas automáticas (pregunta, compra) y casos de problema funcionan igual, sin respuesta automática.
- Las esperas de WhatsApp no cuentan en las alertas de demora ni en el panel del equipo (se responde fuera del sistema).

## Pendiente (lo hace Mar en Meta o en la app)
1. **Publicar** esta versión: `python3 build.py`, subir `_worker.js` en un zip (ver README).
2. Probar «Traer chats de hoy y ayer»: debe mostrar más de 0 conversaciones y verse en la Bandeja.
3. Presionar «Revisar avisos de mensajes nuevos» y mandar un mensaje directo a @fashionistbymar desde otra cuenta: debe aparecer en la Bandeja.
4. **@fashionstorevr**: compartir su página de Facebook y su Instagram con el portafolio «FashionStore USA by Mar». La otra opción es agregar como «Evaluador», con rol de Facebook y no de Instagram, al perfil de Facebook que administra la página. Luego «Conectar cuenta de Instagram» y marcar las dos. La invitación pendiente de «Evaluador de Instagram» se puede borrar.
5. **WhatsApp**: agregar el producto WhatsApp a la app, conectar el número con coexistencia (sigue funcionando la app WhatsApp Business) y suscribir el webhook a `messages` y `smb_message_echoes`.
6. Crear el usuario de Pato (Ajustes → Agregar persona, rol Equipo) e importar FICHAS CLIENTES (Clientas → Importar).

## Diagnóstico del 21/12/2026 (botón «Diagnóstico» en Ajustes)
- La versión de esta rama ya está publicada en producción (subida directa a Cloudflare Pages, rama `main` del proyecto).
- El token guardado es de **usuario del sistema** (no vence) con `instagram_basic`, `instagram_manage_messages`, `instagram_manage_comments`, `instagram_content_publish`.
- `/{ig-id}/conversations?platform=instagram` responde **200 con lista vacía** y `/me/accounts` responde **vacío**: la conexión **no incluye la fanpage**.
- Meta guarda los chats de Instagram amarrados a la fanpage, así que sin ella no se pueden traer chats y es probable que tampoco lleguen avisos nuevos.
- «Permitir el acceso a los mensajes» en Instagram ya estaba activo.
- Arreglo pendiente (en developers.facebook.com → MAR CLIENT MANAGER → Casos de uso → Instagram → configuración 1671501650490370 → «Editar permisos»):
  1. Activos comerciales: agregar **Página**.
  2. Permisos: agregar `pages_show_list`, `pages_manage_metadata`, `pages_read_engagement`.
  3. Guardar y en el sistema «Conectar cuenta de Instagram», marcando la fanpage y @fashionistbymar.
  4. Probar «Traer chats de hoy y ayer» (pide primero por la fanpage) y «Revisar avisos de mensajes nuevos».

## 27/12/2026
- @fashionstorevr quedó unida a la página «Fashion import USA» y al portafolio «FashionStore USA by Mar» (se hizo desde el navegador del computador; en la app del iPhone se quedaba pegado en la llave de acceso).
- Las dos cuentas se conectaron en Ajustes → «Conectar cuenta de Instagram».
- El nombre visible del sistema ahora es «APIMar». La dirección (mar-client-manager.pages.dev), el webhook y el nombre de la app en Meta no cambiaron.
- Falta: confirmar que entren los mensajes de las dos cuentas y definir qué debe responder el bot.
- Los mensajes directos no llegaban porque la conexión no incluía las páginas de Facebook. Se agregó a la app el caso de uso «Administra todo en tu página» y se creó la configuración «APIMar mensajes» (1690057539487225: usuario del sistema; activos Páginas e Instagram obligatorios; permisos instagram_basic, instagram_manage_messages, instagram_manage_comments, pages_show_list, pages_manage_metadata, pages_read_engagement, business_management). El sistema ahora usa esa configuración.
- La página se suscribe ahora con el campo «feed» («messages» de la página es de Messenger y pide pages_messaging). Con eso, el 27/12/2026 empezaron a llegar los mensajes directos de las dos cuentas, incluido el de una clienta real. ✅
- Pendiente: traer los chats recientes, definir qué responde el bot, crear el usuario de Pato e importar FICHAS CLIENTES. Ojo: el token de Cloudflare para publicar vence alrededor del 27-28/12/2026; para la próxima publicación hay que crear uno nuevo.
- «Traer chats» ahora deja elegir el período (hoy y ayer, última semana o último mes). Repite solo varias vueltas hasta terminar y retoma donde quedó. Además recuerda hasta qué fecha está completa la historia de cada chat, así que al pedir un período más largo también trae lo antiguo de los chats que ya existían.
- build.py ahora también escribe dist/worker.mjs, que es el archivo que usan las pruebas. Antes había que copiarlo a mano y las pruebas podían correr con una versión vieja.
- Saludo automático (Ajustes → «Saludo automático»): se manda solo por Instagram cuando la clienta escribe por primera vez o vuelve después de X horas (12 por defecto). No se manda si el mensaje es un reclamo. Viene apagado; Mar lo activa.
- Los envíos ahora salen por la página de Facebook unida a cada cuenta (lo que pide Meta con el inicio de sesión de Facebook), y si falla, directo por la cuenta de Instagram.
- Respuestas automáticas por tipo (Ajustes → «Respuestas automáticas»): clienta nueva, clienta actual, problema, ¿cuándo llega mi pedido?, talla o stock, cómo comprar o pagar. Se manda una sola respuesta al empezar la conversación; vacío = no se manda. Varias versiones separadas por «---» (se elige una al azar) y {nombre}.
- Botón «Ver cómo empiezan las conversaciones»: muestra por día el primer mensaje de cada clienta y su tipo, con un botón para copiar los mensajes sin nombres.
- Se cargaron las respuestas que eligió Mar para los 6 casos y quedaron activadas (se cargan una sola vez; después se cambian en Ajustes).
- Se separó «Cómo pagar» (transferencia o tarjeta con 5% de comisión) de «Cómo comprar».
- Detección de problemas más estricta: solo cosas de un pedido ya hecho (no llegó, talla o color equivocado, no es lo que pidió, roto o incompleto, no le gustó o quiere cambio o devolución, robo, cobro de más, nadie responde). La IA confirma con esas mismas reglas. Al traer chats antiguos solo se miran los mensajes de los últimos 5 días.
- Problemas: nueva pestaña «Por error», botón «No era problema» en cada caso y botón «Revisar otra vez con las reglas nuevas» para limpiar los casos abiertos que no eran problemas. «Marcar resuelto» pregunta cuál fue la solución.
- Ventana de 24 horas de Instagram: si la clienta escribió hace más de 24 horas, el chat muestra «Responder en Instagram» (abre la conversación en la app) en vez del cuadro para escribir. Es una regla de Meta para sistemas externos.
- Clienta en las dos cuentas (mismo usuario de Instagram): la lista muestra «Dos cuentas · reciente: …», el chat muestra cuál es la conversación más reciente con un botón para abrir el chat de la otra cuenta, y los pedidos de ambas cuentas aparecen juntos indicando por cuál se hicieron.
- Arreglado: en chats de Instagram los mensajes enviados desde la app decían «Desde WhatsApp»; y los mensajes enviados desde el sistema salían repetidos cuando llegaba la copia de Instagram (se limpian los repetidos ya guardados).
- Traer chats ahora permite 3 meses, 6 meses o 1 año, y al terminar completa el usuario de Instagram de las clientas que no lo tenían (necesario para reconocerlas en las dos cuentas). Muestra cuántas clientas tienen chat con las dos cuentas.
- Las cuentas se muestran con su nombre (Fashion Store VR = @fashionstorevr, Fashionist by Mar = @fashionistbymar) y la bandeja tiene filtro por cuenta.
- Fashionist by Mar: la app no estaba suscrita a su página (Propiedades Cordova Asociados) y Meta no deja listar todos sus chats («too many conversations with users who do not have a role on app»: pide acceso avanzado de instagram_manage_messages, que requiere revisión de la app). Arreglos: la suscripción de la página prueba varios campos y dice la verdad si no queda suscrita; cuando una clienta escribe por primera vez se trae su chat anterior (hasta 6 meses) con conversations?user_id=…, que sí funciona sin acceso avanzado; y si ya habló con la otra cuenta o tiene historia, recibe el saludo de clienta actual en vez del de nueva.
- Pendiente: pedir acceso avanzado de instagram_manage_messages (revisión de la app en Meta) para poder traer todo el historial de Fashionist by Mar de una vez.
- Botón «Mandar datos de transferencia» en cada chat de Instagram: manda el texto de Ajustes → Datos de transferencia y pide el comprobante.
- Mercado Pago: botón «Mandar link de Mercado Pago» en cada chat (monto, qué compra, opción +5% por tarjeta). Crea el link con la API de Mercado Pago y se lo manda. Cuando paga, Mercado Pago avisa a /mp-webhook; el sistema confirma el pago preguntándole directo a Mercado Pago, avisa una sola vez, marca a la clienta como «pagó» y el pedido como pagado. Necesita la variable MP_ACCESS_TOKEN en Cloudflare (Access Token de producción); sin ella el botón avisa que falta conectar.
- Pagos al lado del nombre: «💰 Pagó · Mercado Pago», «🧾 Mandó comprobante · revisar» o «💰 Pagó · transferencia». En el panel derecho, tarjeta «Pagos»: Mercado Pago con N° de operación; transferencia con la foto del comprobante y botones «Sí llegó» / «No llegó». Un comprobante se reconoce si llega una foto hasta 7 días después de mandar los datos de transferencia, o con un pedido sin pagar.
- Abonos: al confirmar una transferencia se anota cuánto llegó y el total de la compra; el link de Mercado Pago puede marcarse como abono con el total. El panel muestra «Pagado completo» o «Abonó $X de $Y · falta $Z», y la lista «🟡 Abonó».
- Tarjeta «Pagos» siempre visible en chats de Instagram, con botón «Registrar pago» (cómo pagó, cuánto, total de la compra, N° de operación) para anotar pagos o abonos a mano.
- Ficha automática: cuando la clienta manda sus datos de envío (nombre, RUT, teléfono, dirección, comuna, mail), el panel derecho muestra «📦 Mandó sus datos de envío · ¿Deseas guardar la ficha?» con los datos leídos; «Sí, guardar ficha» abre la ficha ya llenada para revisar y guardar.
- Planilla «VENTAS FUERA DE LIVE» (pestaña en la planilla CHILE de Google Sheets): APIMar entrega las ventas en /export/ventas?key=… (clave aleatoria guardada en la base, visible solo para la administradora en Ajustes). Un Apps Script dentro de la planilla (scripts/ventas_fuera_de_live.gs, se copia desde Ajustes con el link ya puesto) la pide cada 5 minutos y escribe NOMBRE (usuario en mayúscula), PRODUCTO, monto, PAGO (PAGADO verde / ABONADO $X celeste / POR REVISAR amarillo) y REVISIÓN (método, fecha, monto, N° de operación, cuenta). Las columnas INGRESO, EMBALAJE, WORD, ORDEN DE FLETE y COMPROBANTE quedan para llenarlas a mano. No se guarda ninguna clave de Google en Cloudflare.
- 27/12: se superó el límite diario de lecturas del plan gratis de Cloudflare D1 (5 millones de filas). Causas: la bandeja se actualizaba cada 8 s y la lista revisaba cada clienta contra todas (reconocer las dos cuentas) sin índice; la limpieza de mensajes repetidos corría en cada arranque. Arreglo: índices (usuario en minúscula, mensajes por persona y fecha, pedidos, casos, pagos, actividad), la limpieza corre una sola vez, la bandeja se actualiza cada 20 s y nada se actualiza con la pestaña escondida. El bloqueo se levanta a medianoche UTC (21:00 de Chile). Si vuelve a pasar: plan pagado de Workers (5 USD/mes) sube el límite a 25 mil millones de lecturas al mes.
- 27/12: mensajes entrantes duplicados. Meta a veces manda el mismo aviso dos veces seguidas y los dos se guardaban. Ahora el identificador del mensaje de Meta (mid) es único en la base (se borraron las copias existentes una sola vez) y todos los guardados usan INSERT OR IGNORE; si el aviso ya estaba, no se repite el saludo automático.
- 27/12: Fashionist by Mar. Prueba con el registro de avisos: Meta manda los avisos de @fashionstorevr y NINGUNO de @fashionistbymar, aunque la cuenta, la página y la app son del mismo portafolio (FashionStore USA by Mar), la cuenta de Instagram tiene suscrita la app con «messages» y «Permitir acceso a los mensajes» está activo. Meta pide «acceso avanzado» a instagram_manage_messages para esa cuenta (error 2534084). Pendiente: revisión de la app (App Review) para acceso avanzado.
- 27/12: revisado en Meta para Fashionist by Mar: cuenta profesional, «Permitir acceso a los mensajes» activo, sin otras apps conectadas, página/app/cuenta en el portafolio FashionStore USA by Mar, reconectada por Facebook Login: siguen sin llegar avisos. instagram_manage_messages está «Listo para prueba» (acceso estándar, 724 llamadas). Requisitos del acceso avanzado: verificación de la empresa (ENVIADA el 27/12, en revisión ~2 días hábiles), luego revisión de la app y preguntas de tratamiento de datos. La página de privacidad ya existe en /privacidad.
- 27/12: velocidad. (1) Al tocar Enviar, el mensaje aparece al instante en el chat («enviando…») y se confirma cuando Instagram responde; si falla, queda marcado en rojo con el motivo y el texto vuelve al cuadro. (2) Los chats ya abiertos se guardan en memoria y se muestran al instante al volver a abrirlos; luego se completan con lo último. (3) La bandeja pregunta cada 5 s a /api/pulse (una sola fila leída por índice) si hay mensajes nuevos, y solo entonces recarga; recarga completa cada 60 s. Nada se actualiza con la pestaña escondida.
- 27/12: planilla: los abonos muestran «ABONADO $X · FALTA $Y»; botón «Anular (repetido o error)» en los pedidos del chat (solo administradora): el pedido sale de la planilla y su fila queda en gris como ANULADO; el código de la planilla ahora se actualiza cada 1 minuto y solo escribe filas que cambiaron (hay que volver a pegarlo y ejecutar «instalar» una vez).
- 27/12: a pedido de Mar se anuló el pedido repetido de Reloj Armani de Javiera (quedó el del abono) y se borró su fila de la planilla.
- 27/12: MP_ACCESS_TOKEN guardado en Cloudflare (secreto, producción). Botón «Probar conexión con Mercado Pago» en Ajustes: muestra la cuenta y los últimos movimientos recibidos (tipo, método, operación) para ver si las transferencias aparecen en la API. Pendiente: la API de Preferences será descontinuada por Mercado Pago; migrar a la API de Orders.
- 27/12: transferencias verificadas solas con Mercado Pago (la cuenta de transferencias es de Mercado Pago). Cada transferencia recibida aparece en la API como bank_transfer/account_fund. matchTransfers (cada 5 min en el cron y apenas llega un comprobante) la cruza con los comprobantes «por revisar» (desde 1 h antes hasta 24 h después; si hay varios, por monto o por cercanía en el tiempo). Si calza: pago confirmado con el monto real y el N° de operación, abono o pago completo (pedido pagado), aviso «Transferencia verificada». Si no calza: aviso «llegó una transferencia de $X y no se sabe de qué clienta es». La primera revisión solo anota las transferencias que ya estaban (sin avisos). Tabla mp_transfers.
- 27/12: ventana de respuesta. Mar pidió responder más allá de 24 h (~72 h). Meta solo lo permite con la etiqueta HUMAN_AGENT (hasta 7 días), que requiere aprobar el permiso «Human Agent» en la revisión de la app: AGREGARLO a la solicitud de acceso avanzado. Ya preparado: pasadas 24 h, los envíos de una persona (no los automáticos) van con messaging_type MESSAGE_TAG + tag HUMAN_AGENT; si Meta los rechaza se muestra el aviso y el link a Instagram. Después de 7 días se bloquea como antes.
- 27/12: libreta de clientas. Toda clienta que compró (pedido no anulado/ofrecido, o pago) y mandó datos de envío por el chat queda SOLA en el listado (origen «Automática (datos del chat)»): al llegar el mensaje con datos, al registrar compra o pago, al pagar por Mercado Pago o verificarse la transferencia, y en el cron (la primera vez revisa 60 días). Si ya tenía ficha, no se cambia sola. En el chat: sin ficha → «¿Deseas guardar la ficha?»; con ficha y datos distintos → «Esta clienta ya tiene ficha, pero mandó datos distintos · ¿Deseas modificar los datos?» (muestra el dato nuevo y el de antes); ficha automática sin revisar → «Ficha guardada automáticamente · ¿Está bien?» (Sí / Editar).
- 27/12: pestaña Pedidos vacía con una venta abonada. Causa: el pedido quedó «ofrecido» (link enviado) y el abono no lo movía; la pestaña solo muestra no_pagado/por_revisar/pagado. Ahora linkPayment une cada pago confirmado/aprobado con el pedido de la clienta y lo pasa a «no pagado» (con abono) o «pagado» (si cubre el total). La tarjeta muestra «Abonó $X · falta $Y». Una vez (link_pay_v1) se revisan los pagos de 60 días.
- 27/12: Pedidos tiene 4 columnas: No pagados (sin abono), Abonados (pagó una parte: «Abonó $X · falta $Y», sin aviso de venta en riesgo), Pago por revisar, Pagados.
- 27/12: el abono de la clienta del reloj estaba unido al pedido repetido (anulado), por eso no salía en Abonados. linkPayment ahora pasa un pago de un pedido anulado al pedido vigente de la clienta (hasta 24 h después del pago); se re-revisan 60 días (link_pay_v2).
- 27/12: además, al abrir Pedidos se unen al momento los pagos confirmados sin pedido vigente (sin pedido, o con pedido anulado/ofrecido/por revisar), sin esperar al cron.
- 27/12: Pedidos › Abonados: «¿@x ya realizó su pago al 100%?» Sí, completó su pago (registra lo que faltaba, con cómo pagó, y pasa a Pagados) / No, aún no. Pagados: botones «Realizar boleta» (marca con boleta, copia datos para Lioren y la abre) y «Realizar preingreso» (elige Blue Express, Chilexpress, Starken o Correos de Chile; copia los datos de envío, guarda la empresa y abre su página). Ambos avisan si la ficha tiene datos faltantes. /api/contacts/:id/payment acepta order_id.
- 27/12: orden en Pagados: 1) «¿Quieres hacer boleta a @x?» Sí/No (la boleta es opcional). Si Sí: «Realizar boleta» + anotar N°. 2) «Realizar preingreso» aparece cuando se decidió No, o cuando la boleta ya tiene N°. Pendiente: conectar Lioren (API) y las 4 empresas de envío (Mar tiene cuenta empresa en Starken, Chilexpress, Blue Express y Correos de Chile); falta que entregue las claves (se guardan solo en Cloudflare).
- 27/12: Lioren sin API (la API cobra 0,0002 UF por boleta y Mar no quiere costo extra). Favorito «Rellenar con APIMar» (scripts/lioren_rellenar.js, build.py lo inserta en Ajustes): «Realizar boleta» copia una primera línea APIMAR:{json}; en Lioren › Emitir boleta, el favorito llena en EMISOR los datos de la clienta (activa «Información del Receptor») y en DETALLE producto, cantidad 1 y precio bruto, y toca Añadir. Nunca emite: Mar revisa y emite. Probado solo contra una copia del formulario; falta confirmarlo en Lioren real (nombres de campos).
- 27/12: revisión de la app de Meta (instagram_manage_messages avanzado + 6 permisos más; textos en sistemas/META_REVISION_APP.md, usuario «revisor» rol Equipo). Para las «llamadas de prueba» que exige Meta, el callback de Facebook Login ahora hace una lectura con cada permiso (me, me/accounts, me/businesses, página, subscribed_apps, cuenta IG, conversations). Meta tarda hasta 24 h en contarlas.
- 28/12: Asistente dentro de APIMar (menú «🤖 Asistente», todos los usuarios). Chat que: responde cómo usar el sistema (Workers AI, guía ASST_GUIDE en server.js + lo aprendido + mejoras hechas), anota como MEJORA lo que piden cambiar o lo que falla (tabla improvements, numeradas) y guarda lo que le enseñan con «recuerda que…» (tabla asst_notes). No cambia el sitio solo. PARA EL PROGRAMADOR (cada sesión): leer las pendientes con GET /export/mejoras?key=(la misma clave de la planilla, está en Ajustes; no va en el repo) y, al terminar una, avisar con POST al mismo URL {num, status:"hecha", note:"qué quedó"}: el asistente lo anuncia en el chat de quien la pidió. Al cambiar funciones del sitio, actualizar ASST_GUIDE.
- 28/12: solicitud de revisión de la app ENVIADA a Meta («Revisión en curso», Meta dice hasta 20 días). Permisos pedidos: pages_read_engagement, pages_manage_metadata, pages_show_list, instagram_manage_messages, public_profile, instagram_basic. business_management se sacó (Meta no contó su llamada de prueba; Mar lo usa con acceso estándar como dueña de la app). Pendiente para una segunda solicitud: «Human Agent» (responder hasta 7 días). No borrar el usuario «revisor» de APIMar mientras dure la revisión.
- 29/12: notificación «Nuevo mensaje de @x» con categoría. Cada mensaje entrante de Instagram se guarda con messages.cat (msgCategory en server.js, por reglas, sin IA): problema, recibido, foto, pago, datos, envio, compra, retiro, pregunta, archivo, mensaje. /api/heartbeat recibe {cursor} (rowid del último mensaje visto) y devuelve news; el cliente (cada 15 s; 30 s con la pestaña escondida) muestra tarjetas arriba a la derecha con color por categoría, sonido y notificación del navegador si está permitida; al tocarla abre el chat. No avisa del chat que ya está abierto ni de WhatsApp.
- 28/12: token de Cloudflare para publicar renovado (uno nuevo, «subir pagina mar 2», permiso Pages Write, vence 28/12/2027). El anterior venció el 27/12/2026 y no se pudo extender.
- 28/12: el aviso de mensaje nuevo ahora es GRANDE, rojo y al centro de la pantalla (lista de hasta 6 clientas, botón «Abrir chat» y «Cerrar»; se queda hasta que se cierra). APIMar instalable en el celular: /manifest.json, /icono-180.png y /icono-512.png (assets/, se incrustan en el worker con build.py) y etiquetas apple-mobile-web-app. En iPhone: Safari › Compartir › Agregar a inicio. Pendiente: avisos con la app cerrada (Web Push con service worker).
- 28/12: la etiqueta de la cuenta ahora muestra solo el usuario de Instagram (@fashionstorevr / @fashionistbymar), sin «escribe a …» (pedido de Mar: era muy larga).
- 28/12: «Esperando respuesta» ahora es solo para chats SIN ABRIR (pedido de Mar). contacts.opened_at se marca al abrir el chat (GET /api/contacts/:id, salvo ?visto=0 cuando la pestaña no está a la vista). Constante PEND/pendOf en server.js: se usa en la insignia de Bandeja, filtro «Sin responder», Mi día, panel y alerta de lentitud. Si la clienta escribe de nuevo, vuelve a quedar esperando. waiting_since sigue igual por dentro (mide el tiempo de respuesta real).
- 28/12: Alertas con botón «✓ Resuelto» por fila y «✓ Marcar todas como resueltas» (pedido de Mar para limpiar la lista). alerts.seen = 2 es resuelta: no se muestra ni cuenta en la insignia. Abrir una alerta (tocar el texto) también la resuelve. POST /api/alerts/:id/done (id «todas» = todas).
- 28/12: Alertas: al tocar una alerta se abre una ventana con la CONVERSACIÓN de esa clienta (últimos 40 mensajes) y la pregunta «¿Este caso ya está resuelto?» (Sí, resuelto / No, dejar pendiente / Abrir chat para responder). Ya no se resuelve sola al abrirla. GET /api/alerts agrega contact_id (por el problema enlazado o por el @usuario del texto). Ver la conversación desde ahí no la marca como abierta (?visto=0).
- 28/12: el chat muestra fotos, GIF, videos, audios y archivos (antes solo fotos llegadas por aviso; lo demás salía como «[audio]» o «[foto o archivo]»). mediaHtml/loadMedia en client.html. GET /api/messages/:id/media le pide el adjunto a Instagram por el id del mensaje (/{mid}?fields=attachments…), lo guarda en messages.attachment ({type,url,all}) y sirve para: mensajes traídos del historial (se cargan solos al quedar a la vista) y enlaces de Meta vencidos (?refresh=1 al fallar la carga). Si Instagram ya no lo entrega, lo dice. No probado aún con mensajes reales.
