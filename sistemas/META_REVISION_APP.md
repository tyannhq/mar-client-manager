# Revisión de la app de Meta (MAR CLIENT MANAGER)

Textos para copiar y pegar en «Uso permitido». Van en inglés porque los revisores de Meta los leen en inglés.

---

## pages_show_list

APIMar (MAR CLIENT MANAGER) is the private customer-service inbox of our clothing store, Fashion Store by Mar. Only our staff use it. When the store owner connects the store's accounts with Facebook Login, we use pages_show_list to list the Facebook Pages she manages and find the Instagram professional account linked to each Page. She then chooses which store accounts to connect. We only read the Page ID, name and linked Instagram account ID.

## pages_read_engagement

We use pages_read_engagement to read basic information about the store's Facebook Page and its linked Instagram professional account, such as the Page name and the Page access token. The app needs this to receive and send Instagram Direct messages for that account. We do not read or store any other Page content, posts or followers.

## pages_manage_metadata

We use pages_manage_metadata to subscribe our app to webhooks for the store's Page and linked Instagram account (subscribed_apps, field "messages"). This lets our inbox receive new Instagram Direct messages from customers in real time, so our staff can answer them quickly. We do not change any other Page settings.

## business_management

The store's Facebook Pages and Instagram accounts belong to our Meta business portfolio, and one of them is managed through a different portfolio. We use business_management only to read which Pages and Instagram accounts the store owner can access through Business Manager, so she can connect them to the inbox. We do not create, edit or delete any business assets.

## instagram_basic

We use instagram_basic to read the username and profile name of the store's Instagram professional account and of the customers who write to it. This shows the store account name and the customer's @username in our inbox, so staff know who they are talking to.

## instagram_manage_messages

This is the main feature of our app. Customers write to our store's Instagram accounts (@fashionstorevr and @fashionistbymar) to ask about clothes, sizes, prices, payments and shipping. instagram_manage_messages lets our staff read these Instagram Direct messages and reply to them from one shared inbox (APIMar), instead of several phones. Staff see each conversation, write a reply and send it. The app can also send a short automatic welcome message when a customer writes for the first time. We only reply to customers who wrote to us first. We never send unsolicited or promotional messages. Messages are stored only to show the conversation history to our staff, and we never sell or share them.

## public_profile

We use public_profile only to identify the store staff member who logs in with Facebook to connect the store's accounts (name and Facebook user ID).

## Human Agent (si aparece en la lista)

Our staff sometimes need more than 24 hours to answer a customer: for example, to confirm stock with the supplier, check a bank transfer or give a shipping update. With the Human Agent tag, a person on our team (never an automated system) can reply within 7 days after the customer's last message. Automatic messages are never sent with this tag.

---

## Instrucciones para el revisor (texto)

APIMar is a private inbox for the staff of Fashion Store by Mar. To test it:

1. Open https://mar-client-manager.pages.dev and log in with the test user below.
2. Go to "Ajustes" (Settings) and press "Conectar cuentas de Instagram" (Connect Instagram accounts). Facebook Login opens: choose the Page and the Instagram account and accept the permissions.
3. From any Instagram account, send a Direct message to @fashionstorevr.
4. In APIMar open "Bandeja" (Inbox): the message appears in a few seconds. Open the conversation, write a reply and press "Enviar" (Send). The reply arrives in the customer's Instagram Direct.

Test user: (usuario y contraseña de prueba: se escriben solo en el formulario de Meta, nunca aquí)

## Video (uno solo, sirve para todos los permisos)

Grabar la pantalla del computador (Mac: Cmd+Shift+5, «Grabar pantalla completa») mostrando, sin cortes:

1. Entrar a APIMar con usuario y contraseña.
2. Ajustes › «Conectar cuentas de Instagram»: se abre la ventana de Facebook, se elige la página y la cuenta de Instagram, se aceptan los permisos y vuelve a APIMar con «Cuenta conectada».
3. Desde otro teléfono o cuenta personal, mandar un mensaje a @fashionstorevr.
4. En APIMar › Bandeja aparece el mensaje. Abrirlo, escribir una respuesta y enviarla.
5. Mostrar en el Instagram de la cuenta personal que llegó la respuesta.

Duración: 1 a 3 minutos. En el video no deben verse contraseñas ni datos de clientas reales (usar la cuenta personal como clienta).
