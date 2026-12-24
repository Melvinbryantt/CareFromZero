import test from 'node:test';
import assert from 'node:assert/strict';
import { anotar, cambios, dolorAhora, guardarProgreso, leerProgreso, borrarProgreso, medidasParaGuardar, serieDolor, hoy } from '../src/progreso.js';
import { encuadre } from '../src/analisis/encuadre.js';

const caja = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; }, removeItem: (k) => { delete m[k]; }, m }; };
const res = (v, dobla = 30) => ({ caminar_frente: { valido: true, medidas: { frontal_izq: { valor: v, t: 1, porVez: [v] } } },
  caminar_lado: { valido: true, medidas: { rodilla_dobla: { valor: dobla, lado: 'izq', t: 1 }, cadencia: { valor: 100, t: 1 } } }, subir: { valido: false, motivo: 'x' } });

test('guarda solo fecha, dolor y medidas, y se puede borrar', () => {
  const c = caja();
  assert.ok(guardarProgreso(anotar([], { fecha: '2026-01-01', dolor: 6, medidas: medidasParaGuardar(res(15)) }), c));
  assert.deepEqual(leerProgreso(c), [{ fecha: '2026-01-01', dolor: 6, medidas: { 'caminar_frente/frontal_izq': 15, 'caminar_lado/rodilla_dobla/izq': 30 } }]);
  borrarProgreso(c);
  assert.deepEqual(c.m, {});
  assert.deepEqual(leerProgreso({ getItem: () => 'roto{' }), []);
  assert.deepEqual(leerProgreso({ getItem() { throw new Error('bloqueado'); } }), []);
  assert.equal(guardarProgreso([], { setItem() { throw new Error('lleno'); } }), false);
});

test('una anotación por día, en orden, sin perder lo medido', () => {
  let l = anotar([], { fecha: '2026-01-08', dolor: 5, medidas: { a: 1 } });
  l = anotar(l, { fecha: '2026-01-01', dolor: 7 });
  l = anotar(l, { fecha: '2026-01-08', dolor: 4 });
  assert.deepEqual(l.map((e) => [e.fecha, e.dolor]), [['2026-01-01', 7], ['2026-01-08', 4]]);
  assert.deepEqual(l[1].medidas, { a: 1 });
  assert.equal(hoy(new Date(2026, 0, 5, 23, 30)), '2026-01-05');
});

test('compara el movimiento con margen: poco cambio es parecido', () => {
  const de = (...rs) => cambios(rs.map((r, i) => ({ fecha: `2026-01-0${i + 1}`, dolor: 3, medidas: medidasParaGuardar(r) }))).map((c) => c.cambio);
  assert.deepEqual(de(res(16, 30), res(5, 55)), ['mejor', 'mejor']);
  assert.deepEqual(de(res(10, 40), res(12, 36)), ['igual', 'igual']);
  assert.deepEqual(de(res(5, 60), res(-15, 40)), ['peor', 'peor']);
  assert.deepEqual(de(res(5)), []);
  assert.deepEqual(cambios([{ medidas: { 'x/rara': 1 } }, { medidas: { 'x/rara': 2 } }]), []);
});

test('dolor: dos puntos cuentan como cambio, y cuenta las semanas', () => {
  const l = (a, b) => [{ fecha: '2026-01-01', dolor: a }, { fecha: '2026-02-12', dolor: b }];
  assert.deepEqual(dolorAhora(l(6, 4)), { cambio: 'mejor', semanas: 6 });
  assert.equal(dolorAhora(l(6, 5)).cambio, 'igual');
  assert.equal(dolorAhora(l(3, 5)).cambio, 'peor');
  assert.equal(dolorAhora([l(3, 5)[0]]).cambio, null);
  assert.deepEqual(serieDolor(l(3, 5)).map((p) => p.x), [0, 1]);
});

test('encuadre: dice qué falta para verse entero', () => {
  const p = (cambio = {}) => { const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 })); l[0].y = 0.1; l[27].y = l[28].y = 0.9; for (const [k, v] of Object.entries(cambio)) Object.assign(l[k], v); return l; };
  assert.equal(encuadre(null), 'nadie');
  assert.equal(encuadre(p()), 'bien');
  assert.equal(encuadre(p({ 27: { y: 1.1 }, 28: { y: 1.1 } })), 'pies');
  assert.equal(encuadre(p({ 27: { visibility: 0.1 } })), 'bien');
  assert.equal(encuadre(p({ 0: { y: -0.1 } })), 'cabeza');
  assert.equal(encuadre(p({ 23: { x: 0.9 }, 24: { x: 0.9 } })), 'centro');
  assert.equal(encuadre(p({ 0: { y: 0.6 } })), 'cerca');
  assert.equal(encuadre(p({ 0: { y: 0.6 } }), false), 'bien');
});
