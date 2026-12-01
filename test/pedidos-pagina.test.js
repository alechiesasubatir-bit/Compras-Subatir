// Integración: el script REAL de pedidos.html con un DOM de mentira y el
// Supabase falso. Cubre lo que se encontró revisando Pedidos (26/11/2026):
//  · editar el precio de una OC borraba el "NO APLICA" del COA
//  · Crear OC / Guardar / Eliminar no se bloqueaban mientras grababan
//  · COA, lote y check list contados con otra regla que Recepción
//  · el resumen por proveedor sumaba pesos como dólares
//  · el "Atraso" del detalle se medía contra el vencimiento del producto
const { test, describe } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { cargar, drenar, RAIZ } = require('./helpers/entorno.js');

function dom() {
  const els = {};
  const el = (id) => els[id] || (els[id] = {
    id, value: '', checked: false, disabled: false, style: {}, textContent: '', innerHTML: '',
    _clases: new Set(),
    get classList() { const c = this._clases; return { add: (x) => c.add(x), remove: (x) => c.delete(x), toggle() {}, contains: (x) => c.has(x) }; },
    focus() {}, addEventListener() {}, closest() { return null; }, appendChild() {}
  });
  return { els, el };
}

// Línea de la base (columnas de Postgres) y cómo la ve la página (encabezados)
const BASE = { id: 501, n_orden: '1090', fecha: '2026-11-01', proveedor: 'Quimica SA', descripcion: 'Soda caustica',
  cantidad: 100, precio_un: 2, moneda: 'U$S', s_iva: 200, c_iva: 244, coa: 'NO APLICA', conforme: 'SI',
  lote: 'L-77', f_recepcion: '2026-11-10', f_vto: 'NO APLICA', observaciones: null, demora_dias: 5 };
// Fecha de OC tal que fecha + demora caiga `delta` días desde hoy (fecha local)
const fechaOC = (demora, delta) => { const h = new Date(); const d = new Date(Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()) + (delta - demora) * 86400000);
  return d.toISOString().slice(0, 10); };
const FILA = { __row: 501, 'N° Orden': '1090', Fecha: '2026-11-01', Proveedor: 'Quimica SA', 'Código': '',
  'Descripción': 'Soda caustica', Cantidad: 100, 'Precio un': 2, '$/U$S': 'U$S', 's/iva': 200, 'c/iva': 244,
  'F.Recepción': '2026-11-10', 'F. Vto': 'NO APLICA', Lote: 'L-77', COA: 'NO APLICA', Conforme: 'SI',
  Observaciones: '', 'Demora días': 5, 'ID Inventario': null };

function abrir(opts = {}) {
  const e = cargar({ pagina: 'login.html',
    scripts: ['supabase-config.js', 'subatir-app.js', 'recepcion-calc.js'],
    tablas: { pedidos: [Object.assign({}, BASE)], entregas: opts.entregas || [], inventario: [] } });
  const w = e.win, d = dom();
  w.document.getElementById = d.el;
  w.document.querySelectorAll = () => [];
  w.confirm = () => true; w.alert = () => {};
  const html = fs.readFileSync(path.join(RAIZ, 'pedidos.html'), 'utf8');
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(m[1], w, { filename: 'pedidos.html' });
  w.load = () => {};
  w.buildDocPdf = () => {};
  const filas = opts.filas || [FILA];
  vm.runInContext('detectKeys(' + JSON.stringify(filas) + '); DATA_RAW=' + JSON.stringify(filas) +
    '; DATA_DISPLAY=DATA_RAW.slice(); ENTREGAS=' + JSON.stringify(opts.entregas || []) + '; buildEntregasMap();', w);
  if (opts.mp) vm.runInContext('esMateriaPrima = function(){ return true; };', w);
  return { e, w, d, run: (js) => vm.runInContext(js, w) };
}
const escrituras = (p, tabla, op) => p.e.log.filter(x => x.tabla === tabla && x.op === op);

describe('pedidos.html: editar una OC', () => {
  test('corregir el precio no borra el COA "NO APLICA" ni los datos de recepcion', async () => {
    const p = abrir();
    p.run("openEdit('501')");
    assert.strictEqual(p.d.el('ed-coa').checked, true, 'NO APLICA se ve como COA resuelto');
    p.d.el('ed-precio').value = '2.5';
    p.run('saveEdit()');
    await drenar();
    const fila = p.e.db.pedidos[0];
    assert.strictEqual(fila.precio_un, 2.5);
    assert.strictEqual(fila.coa, 'NO APLICA');
    assert.strictEqual(fila.f_vto, 'NO APLICA');
    assert.strictEqual(fila.lote, 'L-77');
    assert.strictEqual(fila.f_recepcion, '2026-11-10');
    const patch = escrituras(p, 'pedidos', 'update')[0].payload;
    for (const k of ['coa', 'conforme', 'lote', 'f_recepcion', 'f_vto'])
      assert.ok(!(k in patch), k + ' no se toco y no tenia que viajar');
  });

  test('destildar el COA si se guarda', async () => {
    const p = abrir();
    p.run("openEdit('501')");
    p.d.el('ed-coa').checked = false;
    p.run('saveEdit()');
    await drenar();
    assert.ok(!p.e.db.pedidos[0].coa, 'quedo sin COA');
  });

  test('dos toques en Guardar escriben una sola vez', async () => {
    const p = abrir();
    p.run("openEdit('501')");
    p.d.el('ed-precio').value = '3';
    p.run('saveEdit(); saveEdit();');
    await drenar();
    assert.strictEqual(escrituras(p, 'pedidos', 'update').length, 1);
  });

  test('si la base rechaza, el boton Guardar vuelve a habilitarse', async () => {
    const p = abrir();
    p.e.db.pedidos.length = 0;                       // la fila ya no existe
    p.run("openEdit('501')");
    p.run('saveEdit()');
    await drenar();
    assert.strictEqual(p.d.el('btn-save-edit').disabled, false);
  });
});

describe('pedidos.html: crear y eliminar', () => {
  test('dos toques en Crear Orden crean una sola orden', async () => {
    const p = abrir();
    p.d.el('nw-fecha').value = '2026-11-26';
    p.run("var L=[{desc:'Acido citrico', cant:10, prec:3, moneda:'U$S'}]; crearOC('Quimica SA', L, []); crearOC('Quimica SA', L, []);");
    await drenar(); await drenar();
    const nuevas = p.e.db.pedidos.filter(r => r.descripcion === 'Acido citrico');
    assert.strictEqual(nuevas.length, 1);
    assert.strictEqual(p.d.el('btn-save-new').disabled, false, 'queda listo para la proxima orden');
  });

  test('dos toques en Eliminar mandan un solo borrado', async () => {
    const p = abrir();
    p.run("openDetail('501'); doDelete(); doDelete();");
    await drenar();
    assert.strictEqual(escrituras(p, 'pedidos', 'delete').length, 1);
  });
});

describe('pedidos.html: mismos numeros que Recepcion', () => {
  const ent = (o) => Object.assign({ pedido_id: 501, cantidad: 50, fecha: '2026-11-20', lote: 'L-77', coa: 'SI', checklist: { ok: 1 }, created_at: '2026-11-20T12:00:00Z' }, o);

  test('una entrega sin lote cuenta aunque la linea ya tenga otro lote', () => {
    const p = abrir({ mp: true, entregas: [ent({ id: 1 }), ent({ id: 2, lote: '' })] });
    const r = p.run('DATA_DISPLAY[0]');
    assert.strictEqual(p.w.faltaLote(r), true);
    const st = p.w.RecepcionCalc.lineStats(501, 100, '2026-11-10', p.run('ENTREGAS'));
    assert.strictEqual(p.w.faltaLote(r), p.w.RecepcionCalc.faltaLote(true, st, 'L-77'), 'igual que Recepcion');
  });

  test('materia prima recibida a medias sin COA ya se reclama (como en Recepcion)', () => {
    const fila = Object.assign({}, FILA, { 'F.Recepción': '', COA: '' });
    const p = abrir({ mp: true, filas: [fila], entregas: [ent({ id: 1, coa: null })] });
    assert.strictEqual(p.w.faltaCOA(p.run('DATA_DISPLAY[0]')), true);
  });

  test('"SÍ" con tilde cuenta como COA en la tabla y en el filtro', () => {
    const fila = Object.assign({}, FILA, { COA: 'SÍ' });
    const p = abrir({ filas: [fila] });
    p.d.el('f-coa').value = 'no';
    p.run('applyFilters()');
    assert.strictEqual(p.run('FILTERED.length'), 0, 'filtrar "sin COA" no la muestra');
    p.d.el('f-coa').value = 'si';
    p.run('applyFilters()');
    assert.strictEqual(p.run('FILTERED.length'), 1);
    assert.match(p.d.el('tbody').innerHTML, /✓COA/);
  });
});

describe('pedidos.html: resumen y detalle', () => {
  test('el resumen por proveedor no suma pesos como dolares', () => {
    const usd = Object.assign({}, FILA, { __row: 1, 'F.Recepción': '', 's/iva': 100, '$/U$S': 'U$S' });
    const pso = Object.assign({}, FILA, { __row: 2, 'F.Recepción': '', 's/iva': 50000, '$/U$S': '$' });
    const p = abrir({ filas: [usd, pso] });
    p.run('renderProveedores()');
    const html = p.d.el('prov-grid').innerHTML;
    assert.match(html, /U\$S 100<\/strong>U\$S pend\./);
    assert.match(html, /\$ 50\.000<\/strong>\$ pend\./);
  });

  test('el resumen por proveedor cuenta solo lo que falta llegar', () => {
    const fila = Object.assign({}, FILA, { 'F.Recepción': '', 's/iva': 1000, '$/U$S': 'U$S' });
    const p = abrir({ filas: [fila], entregas: [{ id: 1, pedido_id: 501, cantidad: 75, fecha: '2026-11-20' }] });
    p.run('renderProveedores()');
    assert.match(p.d.el('prov-grid').innerHTML, /U\$S 250<\/strong>/);
  });

  test('el atraso se mide contra la llegada estimada, no contra el vencimiento', () => {
    // OC del 01/11 con 5 días de demora: tenía que llegar el 06/11.
    // El vencimiento (2030) no tiene nada que ver con la entrega.
    const fila = Object.assign({}, FILA, { 'F.Recepción': '', 'F. Vto': '2030-01-01' });
    const p = abrir({ filas: [fila] });
    p.run("openDetail('501')");
    assert.match(p.d.el('detail-grid').innerHTML, /Atraso<\/div><div class="detail-value">\+\d+ días de atraso/);
  });
});

// Versión 2.0 (30/11/2026): revisión de diseño de Pedidos
describe('pedidos.html: 2.0', () => {
  const pend = (o) => Object.assign({}, FILA, { 'F.Recepción': '' }, o);

  test('abre en Pendientes y "Ver todas" muestra también las recibidas', () => {
    const p = abrir({ filas: [pend({ __row: 1 }), Object.assign({}, FILA, { __row: 2 })] });
    p.d.el('f-estado').value = 'pendiente';
    p.run('applyFilters()');
    assert.strictEqual(p.run('FILTERED.length'), 1);
    assert.strictEqual(p.d.el('todas-count').textContent, '(2)');
    assert.strictEqual(p.d.el('btn-ver-todas').style.display, 'inline-flex');
    p.run('verTodas()');
    assert.strictEqual(p.run('FILTERED.length'), 2);
    assert.strictEqual(p.d.el('btn-ver-todas').style.display, 'none');
    p.run('clearFilters()');
    assert.strictEqual(p.d.el('f-estado').value, 'pendiente', 'limpiar vuelve a la vista de todos los días');
  });

  test('"Falta COA" pasa a Todas: lo que reclama son líneas ya recibidas', () => {
    const p = abrir({ filas: [pend({ __row: 1 })] });
    p.d.el('f-estado').value = 'pendiente';
    p.run('toggleFiltroCoa()');
    assert.strictEqual(p.d.el('f-estado').value, '');
  });

  test('los renglones de una misma OC van agrupados sin perder datos', () => {
    const a = pend({ __row: 1, 'Descripción': 'Soda caustica' });
    const b = pend({ __row: 2, 'Descripción': 'Hipoclorito' });
    const c = pend({ __row: 3, 'N° Orden': '1089', 'Descripción': 'Vaselina' });
    const p = abrir({ filas: [a, b, c] });
    p.run('FILTERED = DATA_DISPLAY.slice(); renderTable()');
    const html = p.d.el('tbody').innerHTML;
    const filas = html.split('<tr').slice(1);
    assert.match(filas[0], /class="[^"]*oc-sigue/);
    assert.match(filas[1], /class="[^"]*oc-cont/);
    assert.match(filas[2], /class="[^"]*oc-ini/);
    // el número y el proveedor se siguen viendo en el renglón agrupado
    assert.match(filas[1], /1090/);
    assert.match(filas[1], /Quimica SA/);
    assert.doesNotMatch(html, /text-overflow:ellipsis/);
  });

  test('los importes llevan la moneda como prefijo, sin pintar la cifra de verde', () => {
    const p = abrir({ filas: [pend({ __row: 1 }), pend({ __row: 2, 'N° Orden': '1091', '$/U$S': '$', 's/iva': 5000, 'c/iva': 6100 })] });
    p.run('FILTERED = DATA_DISPLAY.slice(); renderTable()');
    const html = p.d.el('tbody').innerHTML;
    assert.match(html, /<span class="mon mon-usd">U\$S<\/span>200/);
    assert.match(html, /<span class="mon mon-pso">\$<\/span>5\.000/);
    assert.doesNotMatch(html, /color:var\(--grn\)/);
  });

  test('sólo "Recibir" va con color; ya completa, "Entregas" queda sobrio', () => {
    const p = abrir({ filas: [pend({ __row: 1 }), Object.assign({}, FILA, { __row: 2, 'N° Orden': '1091' })] });
    p.run('FILTERED = DATA_DISPLAY.slice(); renderTable()');
    const html = p.d.el('tbody').innerHTML;
    assert.match(html, /btn-recibir[^>]*>Recibir</);
    assert.match(html, /btn-quieto[^>]*>Entregas</);
  });

  test('renglón amarillo si llega hoy, naranja si está atrasado, sin color si ya llegó', () => {
    const p = abrir({ filas: [
      pend({ __row: 1, 'N° Orden': '2001', Fecha: fechaOC(5, 0) }),
      pend({ __row: 2, 'N° Orden': '2002', Fecha: fechaOC(5, -2) }),
      pend({ __row: 3, 'N° Orden': '2003', Fecha: fechaOC(5, 4) }),
      Object.assign({}, FILA, { __row: 4, 'N° Orden': '2004', Fecha: fechaOC(5, -2) })] });
    p.run('FILTERED = DATA_DISPLAY.slice(); renderTable()');
    const filas = p.d.el('tbody').innerHTML.split('<tr').slice(1);
    const de = (oc) => filas.find((f) => f.includes('data-orden="' + oc + '"'));
    assert.match(de('2001'), /class="[^"]*fila-hoy/);
    assert.match(de('2002'), /class="[^"]*fila-atrasada/);
    assert.doesNotMatch(de('2003'), /fila-(hoy|atrasada)/);
    assert.doesNotMatch(de('2004'), /fila-(hoy|atrasada)/, 'recibida: no se pinta');
  });

  test('orden inicial: atrasadas (la más vieja primero) y las de hoy arriba, después N° OC', () => {
    const p = abrir({ filas: [
      pend({ __row: 1, 'N° Orden': '3009', Fecha: fechaOC(5, 6) }),
      pend({ __row: 2, 'N° Orden': '3001', Fecha: fechaOC(5, 0) }),
      pend({ __row: 3, 'N° Orden': '3002', Fecha: fechaOC(5, -1) }),
      pend({ __row: 4, 'N° Orden': '3003', Fecha: fechaOC(5, -4) }),
      Object.assign({}, FILA, { __row: 5, 'N° Orden': '3004', Fecha: fechaOC(5, -9) })] });
    p.run('FILTERED = DATA_DISPLAY.slice(); sortFiltered()');
    assert.deepStrictEqual(Array.from(p.run('FILTERED.map(function(r){ return r[K.orden]; })')), ['3003', '3002', '3001', '3009', '3004']);
  });

  test('los errores de la base se explican en castellano', () => {
    const p = abrir();
    assert.match(p.w.errTxt('new row violates row-level security policy for table "pedidos"'), /No tenés permiso/);
    assert.match(p.w.errTxt('TypeError: Failed to fetch'), /No hay conexión/);
    assert.match(p.w.errTxt('duplicate key value violates unique constraint'), /repetido/);
    assert.match(p.w.errTxt('algo raro'), /^La base no aceptó el cambio: algo raro$/);
  });
});
