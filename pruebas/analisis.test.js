import test from 'node:test';
import assert from 'node:assert/strict';
import { analizar } from '../src/analisis/analisis.js';
import { buscarHallazgos } from '../src/analisis/hallazgos.js';
import { crearPlan } from '../src/analisis/plan.js';
import { ACTIVIDADES } from '../src/datos/actividades.js';

const act = (id) => ACTIVIDADES.find((a) => a.id === id);
const FPS = 15;

/** Persona inventada vista de frente. Su izquierda queda a la derecha de la imagen. */
function persona({ metidaIzq = 0, metidaDer = 0, baja = 0, tobIzq = [0, 0], tobDer = [0, 0], ladeo = 0, giro = 0, espejo = false } = {}) {
  const p = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.1, visibility: 0.95 }));
  const pon = (i, x, y) => { p[i] = { x, y, visibility: 0.95 }; };
  const cadY = 0.5 + baja;
  const rodY = (cadY + 0.9) / 2;
  const desvio = (g) => Math.tan((g * Math.PI) / 360) * (0.9 - cadY) / 2; // produce un doblez de g grados
  pon(11, 0.58 + ladeo, cadY - 0.25); pon(12, 0.42 + ladeo, cadY - 0.25);
  pon(23, 0.55, cadY); pon(24, 0.45, cadY);
  pon(25, 0.55 - desvio(metidaIzq) + tobIzq[0] / 2, rodY + tobIzq[1] / 2); pon(26, 0.45 + desvio(metidaDer) + tobDer[0] / 2, rodY + tobDer[1] / 2);
  pon(27, 0.55 + tobIzq[0], 0.9 + tobIzq[1]); pon(28, 0.45 + tobDer[0], 0.9 + tobDer[1]);
  const r = (giro * Math.PI) / 180;
  return p.map((q) => {
    const x = q.x - 0.5; const y = q.y - 0.5;
    const nx = x * Math.cos(r) - y * Math.sin(r);
    return { ...q, x: 0.5 + (espejo ? -nx : nx), y: 0.5 + x * Math.sin(r) + y * Math.cos(r) };
  });
}
const cuadros = (seg, f) => Array.from({ length: seg * FPS }, (_, i) => ({ t: i / FPS, puntos: persona(f(i / FPS)) }));

const sentadillas = (extra) => cuadros(10, (t) => {
  const s = t < 1 ? 0 : Math.max(0, Math.sin(((t - 1) * 2 * Math.PI) / 3));
  return { baja: 0.15 * s, ...extra(s) };
});
/** Cada medio segundo avanza un pie: se levanta y se mueve; el otro queda quieto. */
const caminar = (extra = {}) => cuadros(6, (t) => {
  const f = (t % 0.5) / 0.5;
  const izq = Math.floor(t / 0.5) % 2 === 0;
  const vuelo = [0.04 * Math.sin(Math.PI * f), -0.08 * Math.sin(Math.PI * f)];
  return { [izq ? 'tobIzq' : 'tobDer']: vuelo, ...(typeof extra === 'function' ? extra(izq ? 'der' : 'izq') : extra) };
});

test('cuenta sentadillas y mide la rodilla que se mete', () => {
  const r = analizar(sentadillas((s) => ({ metidaIzq: s > 0.1 ? 20 : 0 })), act('sentadilla_frente'));
  assert.equal(r.valido, true, r.motivo);
  assert.equal(r.repeticiones, 3);
  assert.ok(Math.abs(r.medidas.frontal_izq.valor - 20) < 2.5, `midió ${r.medidas.frontal_izq.valor}`);
  assert.ok(Math.abs(r.medidas.frontal_der.valor) < 1);
  assert.ok(Math.abs(r.medidas.frontal_izq.dePie) < 2);
  const h = buscarHallazgos({ sentadilla_frente: r }, ACTIVIDADES);
  assert.equal(h[0].id, 'adentro_izq');
});

test('el lado es correcto también en espejo o de espaldas', () => {
  const c = sentadillas((s) => ({ metidaIzq: s > 0.1 ? 20 : 0, espejo: true }));
  const r = analizar(c, act('sentadilla_frente'));
  assert.ok(r.medidas.frontal_izq.valor > 15);
  assert.ok(Math.abs(r.medidas.frontal_der.valor) < 1);
});

test('abrir las rodillas en sentadilla no se marca', () => {
  const r = analizar(sentadillas((s) => ({ metidaIzq: s > 0.1 ? -20 : 0, metidaDer: s > 0.1 ? -20 : 0 })), act('sentadilla_frente'));
  assert.deepEqual(buscarHallazgos({ sentadilla_frente: r }, ACTIVIDADES), []);
});

test('rechaza una sentadilla grabada en diagonal', () => {
  const r = analizar(sentadillas((s) => ({ metidaIzq: 60 * s, metidaDer: -60 * s })), act('sentadilla_frente'));
  assert.equal(r.valido, false);
});

test('al caminar mide cada rodilla en su apoyo', () => {
  const r = analizar(caminar((apoyo) => (apoyo === 'der' ? { metidaDer: 12 } : { metidaIzq: -12 })), act('caminar_frente'));
  assert.equal(r.valido, true, r.motivo);
  assert.ok(Math.abs(r.medidas.frontal_der.valor - 12) < 2, `der ${r.medidas.frontal_der.valor}`);
  assert.ok(Math.abs(r.medidas.frontal_izq.valor + 12) < 2, `izq ${r.medidas.frontal_izq.valor}`);
});

test('un teléfono torcido no se confunde con balanceo', () => {
  const r = analizar(caminar({ giro: 8 }), act('caminar_frente'));
  assert.ok(Math.abs(r.medidas.balanceo.valor) < 1);
  assert.ok(Math.abs(Math.abs(r.medidas.inclinacion_fija.valor) - 8) < 1);
});

test('detecta el balanceo hacia la pierna de apoyo', () => {
  const r = analizar(caminar((apoyo) => ({ ladeo: apoyo === 'izq' ? 0.04 : -0.04 })), act('caminar_frente'));
  assert.ok(r.medidas.balanceo.valor > 5, `midió ${r.medidas.balanceo.valor}`);
});

test('una persona sin desvíos no recibe hallazgos', () => {
  const r = { caminar_frente: analizar(caminar(), act('caminar_frente')), sentadilla_frente: analizar(sentadillas(() => ({})), act('sentadilla_frente')) };
  assert.deepEqual(buscarHallazgos(r, ACTIVIDADES), []);
});

test('rechaza videos que no sirven en vez de inventar un resultado', () => {
  assert.equal(analizar(cuadros(4, () => ({})), act('sentadilla_frente')).valido, false);
  assert.equal(analizar(cuadros(4, () => ({})), act('caminar_frente')).valido, false);
  assert.equal(analizar(sentadillas(() => ({})), act('sentadilla_lado')).valido, false);
  assert.equal(analizar(Array.from({ length: 60 }, (_, i) => ({ t: i / FPS, puntos: null })), act('subir')).valido, false);
});

test('el plan respeta alertas, dolor, edad y prohibiciones del médico', () => {
  const base = { edad: 40, dolor: 2 };
  assert.equal(crearPlan({ ...base, alertas: ['trabada'] }, []).ejercicios.length, 0);
  assert.equal(crearPlan({ ...base, dolor: 7 }, []).nivel, 1);
  assert.equal(crearPlan({ ...base, edad: 70 }, []).nivel, 1);
  assert.equal(crearPlan({ ...base, diagnosticos: ['menisco'] }, []).nivel, 1);
  const p = crearPlan({ ...base, evitar: ['sentadilla', 'escalon', 'pie'] }, []);
  for (const e of [...p.ejercicios, ...p.despues]) assert.ok(!e.tipos, `${e.id} estaba prohibido`);
  const normal = crearPlan(base, []);
  for (const z of ['muslo', 'cadera']) assert.ok(normal.ejercicios.some((e) => e.zonas.includes(z)));
});
