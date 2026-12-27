// APIMar → pestaña «VENTAS FUERA DE LIVE»
// Trae las ventas registradas en APIMar cada 5 minutos.
// Solo escribe NOMBRE, PRODUCTO, monto, PAGO y REVISIÓN (y el ID escondido en la columna K).
// INGRESO, EMBALAJE, WORD, ORDEN DE FLETE y COMPROBANTE quedan libres para llenarlas a mano.
const APIMAR_URL = 'PEGAR_AQUI_EL_LINK_DE_AJUSTES';
const HOJA = 'VENTAS FUERA DE LIVE';
const COLORES = { verde: '#d8ead3', celeste: '#cfe2f3', amarillo: '#fff2cc', blanco: '#ffffff' };

function instalar() {
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sincronizar').timeBased().everyMinutes(5).create();
  sincronizar();
}

function sincronizar() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA);
  if (!sh) throw new Error('No existe la pestaña ' + HOJA);
  const res = UrlFetchApp.fetch(APIMAR_URL, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('APIMar respondió ' + res.getResponseCode());
  const rows = JSON.parse(res.getContentText()).rows || [];
  const last = sh.getLastRow();
  const ids = last > 1 ? sh.getRange(2, 11, last - 1, 1).getValues().map((r) => String(r[0])) : [];
  let next = Math.max(last, 1) + 1;
  rows.forEach((r) => {
    let i = ids.indexOf(r.id);
    let fila;
    if (i < 0) { fila = next++; ids.push(r.id); sh.getRange(fila, 11).setValue(r.id); }
    else fila = i + 2;
    sh.getRange(fila, 1, 1, 4).setValues([[r.nombre, r.producto, r.monto, r.pago]]);
    sh.getRange(fila, 10).setValue(r.detalle);
    sh.getRange(fila, 3).setNumberFormat('"$"#,##0');
    sh.getRange(fila, 1, 1, 10).setBackground(COLORES[r.color] || '#ffffff')
      .setBorder(true, true, true, true, true, true).setFontFamily('Arial').setFontSize(10)
      .setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true);
    sh.getRange(fila, 10).setHorizontalAlignment('left');
  });
}
