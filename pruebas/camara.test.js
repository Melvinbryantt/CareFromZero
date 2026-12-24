import test from 'node:test';
import assert from 'node:assert/strict';
import { analizar } from '../src/analisis/analisis.js';
import { buscarHallazgos } from '../src/analisis/hallazgos.js';
import { crearPlan } from '../src/analisis/plan.js';
import { leerHuesos, caminaDespacio } from '../src/datos/consulta.js';
import { verMedida, enPalabras } from '../src/datos/medidas.js';
import { ACTIVIDADES } from '../src/datos/actividades.js';

const act = (id) => ACTIVIDADES.find((a) => a.id === id);
const FPS = 15;
const vacio = () => Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.1, visibility: 0.95 }));

/** De frente. tramos: [[segundos, pie levantado: 'izq' | 'der' | null, salto]] */
function parado(tramos, { torcido = 0, ruido = 0 } = {}) {
  const c = [];
  for (const [seg, alza, salto = 0] of tramos) for (let i = 0; i < seg * FPS; i++) {
    const p = vacio(); const pon = (k, x, y) => { p[k] = { x: x + (Math.random() - 0.5) * ruido, y: y + (x - 0.5) * torcido + (Math.random() - 0.5) * ruido, visibility: 0.95 }; };
    pon(11, 0.58, 0.25); pon(12, 0.42, 0.25); pon(23, 0.55, 0.5); pon(24, 0.45, 0.5); pon(25, 0.55, 0.7); pon(26, 0.45, 0.7);
    pon(27, 0.55 + salto, alza === 'izq' ? 0.8 : 0.9); pon(28, 0.45 + salto, alza === 'der' ? 0.8 : 0.9);
    c.push({ t: c.length / FPS, puntos: p });
  }
  return c;
}
const aguanta = (tramos, o) => analizar(parado(tramos, o), act('equilibrio'));

test('equilibrio: cuenta los segundos de la pierna que apoya, con temblor y teléfono torcido', () => {
  const r = aguanta([[2, null], [12, 'der'], [3, null], [20, 'izq'], [2, null]], { torcido: 0.15, ruido: 0.01 });
  assert.equal(r.valido, true, r.motivo);
  assert.ok(Math.abs(r.medidas.aguanta_izq.valor - 12) < 0.7, `${r.medidas.aguanta_izq.valor}`);
  assert.ok(Math.abs(r.medidas.aguanta_der.valor - 20) < 0.7, `${r.medidas.aguanta_der.valor}`);
  assert.equal(r.falta, null);
});

test('equilibrio: tope de 30, un salto corta la cuenta y sin levantar el pie no hay resultado', () => {
  assert.equal(aguanta([[2, null], [36, 'der']]).medidas.aguanta_izq.valor, 30);
  assert.equal(aguanta([[2, null], [36, 'der']]).falta, 'der');
  const s = aguanta([[2, null], [5, 'der'], [4, 'der', 0.12]]).medidas.aguanta_izq.valor;
  assert.ok(s > 4.4 && s < 5.6, `${s}`);
  assert.equal(aguanta([[8, null]], { ruido: 0.01 }).valido, false);
});

test('equilibrio: hallazgos y ejercicio solo si hace falta', () => {
  const h = (izq, der) => buscarHallazgos({ equilibrio: aguanta([[2, null], [izq, 'der'], [2, null], [der, 'izq'], [1, null]]) }, ACTIVIDADES);
  assert.deepEqual(h(3, 20).map((x) => x.id), ['aguanta_izq']);
  assert.deepEqual(h(12, 28).map((x) => x.id), ['menos_aguanta']);
  assert.deepEqual(h(20, 25), []);
  const plan = (hs, evitar = []) => crearPlan({ edad: 40, dolor: 2, evitar }, hs).ejercicios.map((e) => e.id);
  assert.equal(plan(h(3, 20))[0], 'una_pierna');
  assert.ok(!plan([]).includes('una_pierna'));
  assert.ok(!plan(h(3, 20), ['pie']).includes('una_pierna'));
});

/** Cruza de lado a v m/s. En la imagen, un metro mide `metro`; mide 1,70 m. vuelta: regresa a mitad. crece: se acerca. */
function cruza(v, { vuelta = false, crece = 0, metro = 0.3 } = {}) {
  const seg = 6; const aspecto = 16 / 9;
  return Array.from({ length: seg * FPS }, (_, i) => {
    const t = i / FPS; const e = metro * (1 + (crece * t) / seg);
    const s = vuelta && t > seg / 2 ? seg - t : t;
    const x = 0.1 + v * s * e; const paso = 0.3 * Math.sin(Math.PI * 1.8 * t);
    const p = vacio(); const pon = (k, dx, alto) => { p[k] = { x: (x + dx * e) / aspecto, y: 0.9 - alto * e, visibility: 0.95 }; };
    for (const k of [11, 12]) pon(k, k === 11 ? 0.03 : -0.03, 0.78 * 1.7);
    for (const k of [23, 24]) pon(k, 0, 0.85);
    pon(25, paso / 2, 0.42); pon(26, -paso / 2, 0.42); pon(27, paso, 0); pon(28, -paso, 0);
    return { t, puntos: p };
  });
}
const vel = (v, o, altura = 170) => analizar(cruza(v, o), act('caminar_lado'), 16 / 9, altura).medidas.velocidad?.valor;

test('velocidad: usa la altura como regla, también con ida y vuelta', () => {
  for (const v of [0.6, 1.2]) for (const vuelta of [false, true]) assert.ok(Math.abs(vel(v, { vuelta }) - v) < 0.12, `${v} ${vuelta}: ${vel(v, { vuelta })}`);
});
test('velocidad: calla sin altura, en una cinta o si se acerca al teléfono', () => {
  assert.equal(vel(1, {}, null), undefined);
  assert.equal(vel(0), undefined);
  assert.equal(vel(1, { crece: 0.8 }), undefined);
  assert.equal(caminaDespacio(70, 0.6), true); assert.equal(caminaDespacio(40, 0.6), false); assert.equal(caminaDespacio(70, undefined), false);
  assert.equal(verMedida('velocidad', { valor: 1.17 }), 'Velocidad al caminar: 1.2 metros por segundo');
  assert.match(enPalabras('aguanta_izq', { valor: 30 }), /los 30/);
});

test('huesos: avisa de preguntar por la densitometría, nunca da un número', () => {
  const de = (edad, huesos = [], mas = {}) => leerHuesos({ edad, consulta: { huesos }, ...mas });
  assert.deepEqual(de(30), { suave: false, aviso: null });
  assert.equal(leerHuesos({ edad: 30 }).aviso, null);
  assert.equal(de(30, ['tabaco']).aviso, null);
  assert.equal(de(52, ['menopausia']).aviso, null);
  for (const x of [de(52, ['menopausia', 'tabaco']), de(40, ['cortisona']), de(44, ['pronto']), de(55, [], { peso: 45, estatura: 165 }), de(70)]) assert.match(x.aviso, /densitometría/);
  assert.equal(de(50, ['fractura']).suave, true);
  assert.equal(crearPlan({ edad: 50, dolor: 2, consulta: { huesos: ['altura'] } }, []).nivel, 1);
});
