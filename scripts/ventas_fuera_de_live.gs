// APIMar → pestaña «VENTAS FUERA DE LIVE»
// Trae las ventas registradas en APIMar cada 1 minuto.
// Solo escribe NOMBRE, PRODUCTO, monto, PAGO y REVISIÓN (y el ID escondido en la columna K).
// INGRESO, EMBALAJE, WORD, ORDEN DE FLETE y COMPROBANTE quedan libres para llenarlas a mano.
const APIMAR_URL = 'PEGAR_AQUI_EL_LINK_DE_AJUSTES';
const HOJA = 'VENTAS FUERA DE LIVE';
const COLORES = { verde: '#d8ead3', celeste: '#cfe2f3', amarillo: '#fff2cc', blanco: '#ffffff', gris: '#d9d9d9' };

function instalar() {
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sincronizar').timeBased().everyMinutes(1).create();
  sincronizar();
}

function pintar(sh, fila, color) {
  sh.getRange(fila, 3).setNumberFormat('"$"#,##0');
  sh.getRange(fila, 1, 1, 10).setBackground(COLORES[color] || '#ffffff')
    .setBorder(true, true, true, true, true, true).setFontFamily('Arial').setFontSize(10)
    .setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true);
  sh.getRange(fila, 10).setHorizontalAlignment('left');
}

function sincronizar() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA);
  if (!sh) throw new Error('No existe la pestaña ' + HOJA);
  const res = UrlFetchApp.fetch(APIMAR_URL, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('APIMar respondió ' + res.getResponseCode());
  const data = JSON.parse(res.getContentText());
  const rows = data.rows || [];
  const anulados = data.anulados || [];
  const last = sh.getLastRow();
  const actual = last > 1 ? sh.getRange(2, 1, last - 1, 11).getValues() : [];
  const ids = actual.map((r) => String(r[10]));
  let next = Math.max(last, 1) + 1;
  rows.forEach((r) => {
    const i = ids.indexOf(r.id);
    const nuevo = [r.nombre, r.producto, r.monto, r.pago, r.detalle];
    if (i >= 0) {
      const a = actual[i];
      // Solo se escribe si algo cambió (así es rápido)
      if (String(a[0]) === nuevo[0] && String(a[1]) === nuevo[1] && Number(a[2]) === Number(nuevo[2]) && String(a[3]) === nuevo[3] && String(a[9]) === nuevo[4]) return;
    }
    let fila;
    if (i < 0) { fila = next++; ids.push(r.id); sh.getRange(fila, 11).setValue(r.id); }
    else fila = i + 2;
    sh.getRange(fila, 1, 1, 4).setValues([[r.nombre, r.producto, r.monto, r.pago]]);
    sh.getRange(fila, 10).setValue(r.detalle);
    pintar(sh, fila, r.color);
  });
  // Pedidos anulados en APIMar (repetidos o por error): quedan en gris
  anulados.forEach((id) => {
    const i = ids.indexOf(id);
    if (i < 0 || i >= actual.length || String(actual[i][3]) === 'ANULADO') return;
    sh.getRange(i + 2, 4).setValue('ANULADO');
    pintar(sh, i + 2, 'gris');
  });
}
