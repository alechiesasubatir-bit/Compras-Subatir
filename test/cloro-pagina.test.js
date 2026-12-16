// cloro.html: la semana "actual" sale del día de la PC, no del día UTC.
// Hasta el 26/11/2026 el domingo después de las 21 h (ya lunes en UTC) la
// pantalla pasaba a la semana siguiente. Se toman las funciones REALES de
// la página y se corren con un reloj fijo en hora de Montevideo.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { Cloro } = require('../cloro-calc.js');

process.env.TZ = 'America/Montevideo';

function funcion(src, nombre) {
  const i = src.indexOf('function ' + nombre + '(');
  if (i < 0) return '';
  let j = src.indexOf('{', i), n = 0;
  for (; j < src.length; j++) { if (src[j] === '{') n++; else if (src[j] === '}' && --n === 0) break; }
  return src.slice(i, j + 1);
}

function contexto(ahoraISO) {
  const html = fs.readFileSync(path.join(__dirname, '..', 'cloro.html'), 'utf8');
  const Real = Date;
  class Fijo extends Real {
    constructor(...a) { if (a.length) super(...a); else super(ahoraISO); }
    static now() { return new Real(ahoraISO).getTime(); }
  }
  const ctx = { Date: Fijo, Cloro, Math, String, NSEM: 36, dIni: (t) => new Real(t.fecha_ini + 'T00:00:00Z') };
  vm.createContext(ctx);
  ['hoyISO', 'hoyUTC', 'semanaHoy'].forEach((f) => vm.runInContext(funcion(html, f), ctx));
  return ctx;
}

const T = { fecha_ini: '2026-08-01' };   // semana 1 arranca el lunes 27/07/2026

test('domingo 22:30 en Uruguay sigue siendo la semana del domingo', () => {
  // 29/11/2026 domingo 22:30 en Montevideo = 30/11 01:30 UTC (lunes)
  const c = contexto('2026-11-30T01:30:00Z');
  assert.strictEqual(c.hoyISO(), '2026-11-29');
  const domingo = c.semanaHoy(T);
  const lunes = contexto('2026-11-30T12:00:00Z').semanaHoy(T);
  assert.strictEqual(lunes - domingo, 1, 'cambia el lunes, no el domingo a la noche');
});

// 2.0 (30/11/2026): la cobertura vive en una sola función (tabla, fichas y el
// aviso de poco stock usaban cada uno su copia)
test('semanas de stock: una sola cuenta', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'cloro.html'), 'utf8');
  const ctx = { PAR: { horizonte_semanas: 10 }, num: (x) => +x || 0 };
  vm.createContext(ctx);
  vm.runInContext(funcion(html, 'coberturaSem'), ctx);
  assert.strictEqual(ctx.coberturaSem({ stockHoy: 91, demandaH: 505.6 }).toFixed(1), '1.8');
  assert.strictEqual(ctx.coberturaSem({ stockHoy: null, demandaH: 100 }), null, 'sin stock no se inventa');
  assert.strictEqual(ctx.coberturaSem({ stockHoy: 50, demandaH: 0 }), null, 'sin demanda no hay ritmo');
  assert.strictEqual((html.match(/f\.demandaH\/num\(PAR\.horizonte_semanas\)/g) || []).length, 1, 'no quedan copias');
});

// 15/12/2026: semanas sin cargar. En nov-2026 nueve productos estuvieron
// cinco semanas sin importar; el 7/12 se pidió su listado desde el 30/11 y
// el reparto de contado (1 al 15 de nov) estiró el rango hasta la semana
// 14, así que el importador pisó con cero un mes de ventas sin avisar.
function contextoVentas() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'cloro.html'), 'utf8');
  const T = { id: 1, nombre: '2026-2027', fecha_ini: '2026-08-01', fecha_fin: '2027-03-31' };
  const P = { id: 11, codigo: '219727', nombre: 'Regulador PH MAS', activo: true, orden: 1 };
  const ctx = {
    Cloro, Math, String, Object, NSEM: 36, SEM_ACTUAL: 21, TEMPS: [T], PROD: [P],
    VCARG: {}, VENTAS: {}, STOCK0F: {}, num: (x) => +x || 0,
    dIni: (t) => new Date(t.fecha_ini + 'T00:00:00Z'),
    temporadaActual: () => T, temporadaNoArranco: () => false, temporadaTerminada: () => false,
  };
  vm.createContext(ctx);
  ['semanaCargada', 'ultimaCargada', 'semanasCerradasDe', 'semanasSinCargar', 'rangosSemanas',
   'semanaDelConteo', 'lunesDeSemana', 'productosAtrasados', 'serieVentas', 'temporadaDeFecha',
   'esContadoDiferido', 'repartirContado', 'analizar']
    .forEach((f) => { const src = funcion(html, f); assert.ok(src, 'falta ' + f); vm.runInContext(src, ctx); });
  return { ctx, T, P };
}
function cargadas(ctx, desde, hasta) {
  const s = {}; for (let w = desde; w <= hasta; w++) s[w] = true;
  ctx.VCARG = { 1: { 11: s } };
}

test('rangos de semanas legibles', () => {
  const { ctx } = contextoVentas();
  assert.strictEqual(ctx.rangosSemanas([14, 15, 16, 17, 18]), '14–18');
  assert.strictEqual(ctx.rangosSemanas([8, 14, 15, 20]), '8, 14–15 y 20');
  assert.strictEqual(ctx.rangosSemanas([]), '');
});

test('semanas cerradas sin fila, desde la semana del conteo', () => {
  const { ctx, T } = contextoVentas();
  cargadas(ctx, 1, 13);
  ctx.STOCK0F = { 11: '2026-09-08' };            // conteo en la semana 7
  assert.deepStrictEqual([...ctx.semanasSinCargar(T, 11)], [14, 15, 16, 17, 18, 19, 20]);
  ctx.VCARG[1][11][17] = true;                    // una revisada sin ventas
  assert.deepStrictEqual([...ctx.semanasSinCargar(T, 11)], [14, 15, 16, 18, 19, 20]);
  cargadas(ctx, 7, 20);                           // antes del conteo no importa
  assert.deepStrictEqual([...ctx.semanasSinCargar(T, 11)], []);
  cargadas(ctx, 9, 20);
  assert.deepStrictEqual([...ctx.semanasSinCargar(T, 11)], [7, 8]);
});

test('producto atrasado: se pide desde el lunes siguiente a lo cargado', () => {
  const { ctx, T } = contextoVentas();
  cargadas(ctx, 1, 13);
  T.ventas_hasta = '2026-11-29';                  // la fecha general ya avanzó
  const a = ctx.productosAtrasados(T);
  assert.strictEqual(a.length, 1);
  assert.strictEqual(a[0].ult, 13);
  assert.strictEqual(a[0].desde, '2026-10-26');
});

test('listado que arranca tarde: el reparto de contado no tapa el hueco', () => {
  const { ctx } = contextoVentas();
  cargadas(ctx, 1, 13);
  const r = ctx.analizar([{ nombre: 'PH MAS.xls', filas: [
    { iso: '2026-11-30', doc: 'Contado *3011261', cod: '219727', desc: 'PH MAS', cant: 50 },
    { iso: '2026-12-01', doc: 'Factura A 123', cod: '219727', desc: 'PH MAS', cant: 450 },
  ] }]);
  const g = r.grupos['1|11'];
  assert.strictEqual(g.wMin, 14, 'el contado estira el rango a la semana 14');
  assert.strictEqual(g.isoReal, '2026-12-01');
  assert.deepStrictEqual([...g.hueco], [14, 15, 16, 17, 18]);
});

test('listado pedido desde la fecha correcta: sin hueco', () => {
  const { ctx } = contextoVentas();
  cargadas(ctx, 1, 13);
  const r = ctx.analizar([{ nombre: 'PH MAS.xls', filas: [
    { iso: '2026-10-27', doc: 'Factura A 100', cod: '219727', desc: 'PH MAS', cant: 30 },
    { iso: '2026-12-01', doc: 'Factura A 123', cod: '219727', desc: 'PH MAS', cant: 450 },
  ] }]);
  assert.deepStrictEqual([...r.grupos['1|11'].hueco], []);
});

test('importar: lo vendido después del día del conteo, sólo de esa semana', () => {
  const { ctx } = contextoVentas();
  cargadas(ctx, 1, 20);
  ctx.STOCK0F = { 11: '2026-09-08' };             // martes, semana 7
  const r = ctx.analizar([{ nombre: 'PH MAS.xls', filas: [
    { iso: '2026-09-07', doc: 'Factura A 1', cod: '219727', desc: 'PH', cant: 10 },   // antes
    { iso: '2026-09-08', doc: 'Factura A 2', cod: '219727', desc: 'PH', cant: 7 },    // el día: antes
    { iso: '2026-09-09', doc: 'Factura A 3', cod: '219727', desc: 'PH', cant: 20 },   // después
    { iso: '2026-09-13', doc: 'Factura A 4', cod: '219727', desc: 'PH', cant: 18 },   // después
    { iso: '2026-09-12', doc: 'NC A 5', cod: '219727', desc: 'PH', cant: -2 },        // NC después
    { iso: '2026-09-14', doc: 'Factura A 6', cod: '219727', desc: 'PH', cant: 30 },   // otra semana
  ] }]);
  const g = r.grupos['1|11'];
  assert.strictEqual(g.post, 36);
  assert.strictEqual(g.fechaConteo, '2026-09-08');
});

test('importar: un listado que no cubre la semana del conteo no toca el dato', () => {
  const { ctx } = contextoVentas();
  cargadas(ctx, 1, 20);
  ctx.STOCK0F = { 11: '2026-09-08' };
  const r = ctx.analizar([{ nombre: 'PH MAS.xls', filas: [
    { iso: '2026-12-08', doc: 'Factura A 9', cod: '219727', desc: 'PH', cant: 40 },
  ] }]);
  assert.strictEqual(r.grupos['1|11'].post, undefined);
});

test('importar: semana del conteo cubierta sin ventas después → cero, no "no se sabe"', () => {
  const { ctx } = contextoVentas();
  cargadas(ctx, 1, 20);
  ctx.STOCK0F = { 11: '2026-09-08' };
  const r = ctx.analizar([{ nombre: 'PH MAS.xls', filas: [
    { iso: '2026-09-07', doc: 'Factura A 1', cod: '219727', desc: 'PH', cant: 10 },
  ] }]);
  assert.strictEqual(r.grupos['1|11'].post, 0);
});
