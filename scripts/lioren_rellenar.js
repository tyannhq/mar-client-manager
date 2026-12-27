// Botón de favoritos «Rellenar con APIMar» para el formulario «Emitir boleta» de Lioren.
// Lee lo que copió APIMar (primera línea «APIMAR:{...}») y llena los campos visibles.
// Nunca emite la boleta: Mar revisa y toca Continuar / Emitir.
(async () => {
  let t = '';
  try { t = await navigator.clipboard.readText(); } catch (e) { t = prompt('Pega aquí lo que copió APIMar (Ctrl+V / Cmd+V):') || ''; }
  const m = t.match(/APIMAR:(\{.*\})/);
  if (!m) { alert('Primero toca «Realizar boleta» en APIMar (copia los datos) y después este botón.'); return; }
  const d = JSON.parse(m[1]);
  const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  const lab = (el) => {
    let s = '';
    if (el.id) { const l = document.querySelector('label[for="' + el.id + '"]'); if (l) s = l.textContent; }
    if (!s) { const c = el.closest('md-input-container, mat-form-field, .md-input-container, .form-group'); const l = c && c.querySelector('label'); if (l) s = l.textContent; }
    return (s || el.getAttribute('placeholder') || el.getAttribute('aria-label') || el.name || '').replace(/[*\s]+/g, ' ').trim().toLowerCase();
  };
  const inputs = () => [...document.querySelectorAll('input, textarea')].filter((el) => vis(el) && !['hidden', 'radio', 'checkbox', 'button', 'submit'].includes(el.type));
  const find = (re, from) => inputs().filter((el) => re.test(lab(el)) && (!from || (from.compareDocumentPosition(el) & 4)))[0];
  const set = (el, v) => {
    if (!el || v === undefined || v === null || v === '') return false;
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, String(v));
    ['input', 'change', 'blur'].forEach((ev) => el.dispatchEvent(new Event(ev, { bubbles: true })));
    el.style.background = '#e6f4ea'; return true;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clickText = (re, sel) => { const b = [...document.querySelectorAll(sel)].find((x) => vis(x) && re.test(x.textContent.trim())); if (b) b.click(); return !!b; };
  const hechos = [];
  // Pestaña DETALLE: producto, cantidad y precio
  const precio = find(/precio/);
  if (precio) {
    set(find(/^nombre/), (d.producto || 'Venta').slice(0, 80)) && hechos.push('producto');
    set(find(/^cantidad/), 1);
    set(precio, d.total) && hechos.push('precio $' + d.total);
    await sleep(300);
    clickText(/a[ñn]adir/i, 'button');
    alert('APIMar llenó: ' + hechos.join(', ') + '.\nRevisa el detalle y toca CONTINUAR.');
    return;
  }
  // Pestaña EMISOR: datos de la clienta (receptor)
  if (d.rut) {
    if (!find(/rut/)) {
      const sw = [...document.querySelectorAll('md-switch, mat-slide-toggle, label, .md-container')].find((x) => vis(x) && /informaci[oó]n del receptor/i.test(x.textContent));
      if (sw) { sw.click(); await sleep(700); }
    }
    const rut = find(/rut/);
    if (set(rut, d.rut)) hechos.push('RUT');
    if (set(find(/raz[oó]n|nombre/, rut), d.nombre)) hechos.push('nombre');
    if (set(find(/direcci/, rut), (d.direccion || '').slice(0, 50))) hechos.push('dirección');
    if (set(find(/mail|correo/, rut), d.mail)) hechos.push('mail');
  }
  alert((hechos.length ? 'APIMar llenó: ' + hechos.join(', ') + '.' : 'No encontré los campos de la clienta.') + (d.comuna ? '\nElige la comuna: ' + d.comuna + '.' : '') + '\nRevisa y toca CONTINUAR. En la pestaña DETALLE vuelve a tocar este botón para el producto y el precio.');
})();
