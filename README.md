# MAR CLIENT MANAGER

Sistema propio de Fashion Store by Mar: bandeja de Instagram, clientas (libreto), pedidos, problemas, retiros, devoluciones y panel del equipo.

- En vivo: https://mar-client-manager.pages.dev (Cloudflare Pages, cuenta de Mar)
- Código: `src/server.js` (servidor) + `src/client.html` (pantallas). `python3 build.py` los junta en `dist/worker.js`.
- Pruebas: `python3 build.py && cp dist/worker.js dist/worker.mjs && node --no-warnings test.mjs` (139 pruebas, base SQLite en memoria).
- Ver en local con datos de ejemplo: `node --no-warnings serve.mjs` → http://localhost:8787

## Cómo publicar
1. `python3 build.py`
2. Copiar `dist/worker.js` como `_worker.js` y comprimirlo en un zip.
3. Cloudflare → Workers & Pages → mar-client-manager → Create deployment → subir el zip → Save and deploy.

## Configuración en Cloudflare (no está en el código)
- Base D1 `mar-client-manager` enlazada como `DB`; IA de Cloudflare como `AI`.
- Secreto `META_APP_SECRET` (clave secreta de la app de Meta). Lo pone Mar; nunca se sube al repo.

## Meta
- App "MAR CLIENT MANAGER", ID 2684485408692021, portafolio "FashionStore USA by Mar".
- Instagram API con inicio de sesión unificado; configuración 1690057539487225; redirección `/oauth/callback`.
- Webhook `/webhook` suscrito a `messages` y `messaging_postbacks`. La palabra de verificación se calcula desde el secreto (se ve en Ajustes).
- Ajustes → «Revisar avisos de mensajes nuevos» suscribe cada cuenta y su página, y muestra el último aviso recibido.
- WhatsApp (solo lectura) llega por el mismo `/webhook`: campos `messages` y `smb_message_echoes` del objeto `whatsapp_business_account`.
- Detalle de cambios y pendientes: `sistemas/MAR_CLIENT_MANAGER.md`.

## Reglas de la tienda
- A clientas de WhatsApp no se les responde desde el sistema (para que Meta no cobre). Solo Instagram.
- Mar es la administradora; Pato tiene menú limitado (no ve panel, alertas ni ajustes; no confirma pagos ni decide boletas).
- Sin precios en respuestas automáticas.

## Pendiente
- Conectar @fashionstorevr (falta agregarla al portafolio). @fashionistbymar ya está conectada.
- WhatsApp: la zona de solo lectura ya está en el código; falta conectar el número en Meta (coexistencia) y suscribir el webhook.
- Crear usuario de Pato e importar FICHAS CLIENTES.
