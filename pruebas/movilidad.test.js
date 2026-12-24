import test from 'node:test';
import assert from 'node:assert/strict';
import { analizar } from '../src/analisis/analisis.js';
import { sinSaltos, suavizar } from '../src/analisis/filtro.js';
import { curva } from '../src/analisis/curva.js';
import { buscarHallazgos } from '../src/analisis/hallazgos.js';
import { crearPlan } from '../src/analisis/plan.js';
import { separar } from '../src/analisis/partes.js';
import { anotar, cambios, medidasParaGuardar } from '../src/progreso.js';
import { ACTIVIDADES } from '../src/datos/actividades.js';

const act = (id) => ACTIVIDADES.find((a) => a.id === id);
const g = (x) => (x * Math.PI) / 180;
const FPS = 15;

/**
 * Persona de lado. Primero mira a la derecha (cerca: pierna derecha) y luego a la izquierda.
 * der, izq: grados que alcanza cada pierna; null = esa vuelta no se graba. torcido: grados que gira el teléfono.
 */
function prueba(que, { der, izq, torcido = 0, talon = 0, ruido = 0, otraPierna = false }) {
  const c = [];
  for (const [mira, cerca, tope] of [[1, 'der', der], [-1, 'izq', izq]]) {
    if (tope == null) continue;
    for (let i = 0; i < 14 * FPS; i++) {
      const s = i < 2 * FPS ? 0 : Math.max(0, Math.sin(((i / FPS - 2) * 2 * Math.PI) / 4));
      const p = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0.95 }));
      const pon = (k, x, y) => { p[k] = { x, y, visibility: 0.95 }; };
      pon(0, 0.05, 0.12); pon(7, 0, 0.12); pon(8, 0, 0.12); pon(11, 0, 0.25); pon(12, 0, 0.25);
      const quien = otraPierna ? { der: 'izq', izq: 'der' }[cerca] : cerca;
      for (const [l, k] of [['izq', 0], ['der', 1]]) {
        const a = l === quien ? tope * s : 0;
        let [cad, rod, tob] = [[0, 0.5], [0, 0.7], [0, 0.9]];
        if (que === 'rodilla') tob = [-0.2 * Math.sin(g(a)), 0.7 + 0.2 * Math.cos(g(a))];
        if (que === 'cadera') { rod = [0.2 * Math.sin(g(a)), 0.5 + 0.2 * Math.cos(g(a))]; tob = [rod[0], rod[1] + 0.2]; }
        const alza = que === 'tobillo' && l === quien ? talon * s : 0;
        if (que === 'tobillo') { rod = [0.2 * Math.sin(g(a)), 0.9 - 0.2 * Math.cos(g(a))]; cad = [rod[0] - 0.1 * s, rod[1] - 0.19]; }
        pon(23 + k, ...cad); pon(25 + k, ...rod); pon(27 + k, ...tob); pon(29 + k, tob[0] - 0.02, tob[1] + 0.02 - alza); pon(31 + k, tob[0] + 0.07, tob[1] + 0.02);
      }
      const r = g(torcido); const n = () => (Math.random() + Math.random() - 1) * ruido;
      c.push({ t: c.length / FPS, puntos: p.map((q) => {
        const [x, y] = [q.x * mira, q.y - 0.5];
        return { ...q, x: 0.5 + x * Math.cos(r) - y * Math.sin(r) + n(), y: 0.5 + x * Math.sin(r) + y * Math.cos(r) + n() };
      }) });
    }
  }
  return c;
}
const medir = (id, o) => analizar(prueba(act(id).mide, o), act(id));
const cerca = (m, v, margen = 4) => assert.ok(Math.abs(m.valor - v) < margen, `midió ${m.valor}, era ${v}`);

test('mide cada pierna por separado, también con temblor', () => {
  for (const ruido of [0, 0.01]) {
    let r = medir('mov_rodilla', { der: 120, izq: 80, ruido });
    assert.equal(r.valido, true, r.motivo);
    cerca(r.medidas.dobla_der, 120, 6); cerca(r.medidas.dobla_izq, 80, 6); assert.ok(r.medidas.recta_der.valor < 8);
    r = medir('mov_tobillo', { der: 38, izq: 22, ruido }); cerca(r.medidas.tobillo_der, 38); cerca(r.medidas.tobillo_izq, 22);
    r = medir('mov_cadera', { der: 110, izq: 100, ruido }); cerca(r.medidas.sube_der, 110, 6); cerca(r.medidas.sube_izq, 100, 6);
    assert.equal(r.falta, null);
  }
});

test('un teléfono torcido no inventa una diferencia entre tobillos', () => {
  const { medidas } = medir('mov_tobillo', { der: 38, izq: 38, torcido: 6 });
  cerca(medidas.tobillo_der, 38); cerca(medidas.tobillo_izq, 38);
  assert.deepEqual(buscarHallazgos({ mov_tobillo: medir('mov_tobillo', { der: 38, izq: 38, torcido: 6 }) }, ACTIVIDADES), []);
});

test('el tobillo no cuenta con el talón levantado', () => {
  const r = medir('mov_tobillo', { der: 45, izq: 45, talon: 0.06 });
  assert.equal(r.valido, false);
  assert.match(r.motivo, /talón/);
});

test('avisa si falta una pierna, y no inventa si no hay movimiento', () => {
  assert.equal(medir('mov_rodilla', { der: 120, izq: null }).falta, 'izq');
  assert.equal(medir('mov_rodilla', { der: 0, izq: 0 }).valido, false);
  assert.equal(medir('mov_cadera', { der: 5, izq: 5, ruido: 0.01 }).valido, false);
});

test('una sentadilla no pasa por prueba de cadera ni de rodilla', () => {
  const c = prueba('cadera', { der: 0, izq: 0 }).map((q, i) => {
    const s = i % 210 < 30 ? 0 : Math.max(0, Math.sin(((i % 210) / FPS - 2) * Math.PI / 2));
    const puntos = q.puntos.map((p) => ({ ...p })); const lado = i < 210 ? 1 : -1;
    for (const k of [0, 7, 8, 11, 12, 23, 24]) puntos[k].y += 0.2 * s;
    for (const k of [25, 26]) { puntos[k].x += 0.17 * s * lado; puntos[k].y += 0.1 * s; }
    return { ...q, puntos };
  });
  assert.equal(analizar(c, act('mov_cadera')).valido, false);
  assert.equal(analizar(c, act('mov_rodilla')).valido, false);
});

test('hallazgos: poca movilidad, diferencia entre piernas, y nada si está bien', () => {
  const ids = (id, o) => buscarHallazgos({ [id]: medir(id, o) }, ACTIVIDADES).map((h) => h.id);
  assert.deepEqual(ids('mov_rodilla', { der: 125, izq: 125 }), []);
  assert.deepEqual(ids('mov_rodilla', { der: 125, izq: 75 }), ['dobla_izq']);
  assert.deepEqual(ids('mov_tobillo', { der: 45, izq: 33 }), ['menos_tobillo']);
  assert.deepEqual(ids('mov_cadera', { der: 60, izq: 110 }), ['sube_der']);
});

test('el ejercicio de movilidad sale solo si hace falta, y respeta lo prohibido', () => {
  const h = buscarHallazgos({ mov_tobillo: medir('mov_tobillo', { der: 38, izq: 18 }) }, ACTIVIDADES);
  const base = { edad: 40, dolor: 2 };
  const de = (d, hs) => crearPlan(d, hs).ejercicios.map((e) => e.id);
  assert.equal(de(base, h)[0], 'rodilla_pared');
  assert.ok(!de(base, []).includes('rodilla_pared'));
  assert.ok(!de({ ...base, evitar: ['pie'] }, h).includes('rodilla_pared'));
});

test('el progreso compara la movilidad de cada pierna', () => {
  const m = (izq) => medidasParaGuardar({ mov_rodilla: medir('mov_rodilla', { der: 120, izq }) });
  const l = anotar(anotar([], { fecha: '2026-01-01', dolor: 3, medidas: m(70) }), { fecha: '2026-02-01', dolor: 3, medidas: m(100) });
  assert.equal(cambios(l).find((c) => c.id === 'dobla_izq').cambio, 'mejor');
  assert.equal(cambios(l).find((c) => c.id === 'dobla_der').cambio, 'igual');
});

test('la curva da el ángulo de la pierna cercana y calla donde no hay cuerpo', () => {
  const c = prueba('rodilla', { der: 90, izq: 90 });
  c[5].puntos = null;
  const r = curva(c, 'lado');
  assert.deepEqual(r[5].angulos, []);
  assert.equal(r[20].angulos.find((a) => a.clave === 'rodilla').lado, 'der');
  assert.equal(r.at(-20).angulos.find((a) => a.clave === 'rodilla').lado, 'izq');
  const alto = Math.max(...r.flatMap((x) => x.angulos.filter((a) => a.clave === 'rodilla').map((a) => a.v)));
  assert.ok(Math.abs(alto - 90) < 5, `${alto}`);
});

test('el filtro quita un salto y conserva el pico del movimiento', () => {
  const x = Array.from({ length: 60 }, (_, i) => Math.sin((2 * Math.PI * i) / 15));
  const limpio = suavizar(x, 15, 4);
  assert.ok(Math.max(...limpio.slice(10, 50)) > 0.97);
  const quieto = Array(30).fill(0.5); quieto[12] = 0.9;
  assert.equal(sinSaltos(quieto, 0.015)[12], 0.5);
});

test('un solo video con todo no confunde la movilidad con sentadillas', () => {
  for (const que of ['rodilla', 'cadera']) assert.ok(!separar(prueba(que, { der: 100, izq: 100 })).partes.some((p) => p.id.startsWith('sentadilla')), que);
});
