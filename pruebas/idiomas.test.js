import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import en from '../src/idiomas/en.js';
import { ACTIVIDADES } from '../src/datos/actividades.js';
import { ALERTAS } from '../src/datos/seguridad.js';
import { DIAGNOSTICOS, EVITAR } from '../src/datos/diagnosticos.js';
import { EJERCICIOS } from '../src/datos/ejercicios.js';
import { GUION_TODO, VOZ_TODO, VOZ_ESCALERA } from '../src/datos/guion.js';
import { MEDIDAS } from '../src/datos/medidas.js';
import * as consulta from '../src/datos/consulta.js';
import { REGLAS_IA } from '../src/ia/caso.js';
import { dibujoEjercicio, dibujoGrabacion } from '../src/dibujos.js';
import { numero, aKilos, deKilos, metrosACm, piesACm, verAltura } from '../src/datos/unidades.js';

const codigo = readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.js') && !f.includes('idiomas'))
  .map((f) => readFileSync(`src/${f}`, 'utf8')).join('\n');
const claves = new Set([
  ...[...codigo.matchAll(/\b(?:t|invalido)\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]),
  ...ACTIVIDADES.flatMap((a) => [a.nombre, ...a.pasos]), ...[...ALERTAS, ...EVITAR, ...DIAGNOSTICOS].map((x) => x.texto),
  ...DIAGNOSTICOS.map((x) => x.aviso), ...EJERCICIOS.flatMap((e) => [e.nombre, e.dosis, e.como]),
  ...Object.values(consulta).filter(Array.isArray).flat().map((x) => x.texto),
  ...GUION_TODO, ...VOZ_TODO.map((x) => x.texto), VOZ_ESCALERA.texto,
  ...Object.values(MEDIDAS).flat().filter((x) => /[a-z]{3}/i.test(x)), REGLAS_IA,
]);
const huecos = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();

test('todo texto tiene traducción al inglés, sin sobrantes', () => {
  assert.deepEqual([...claves].filter((k) => !en[k]), []);
  assert.deepEqual(Object.keys(en).filter((k) => !claves.has(k)), []);
  for (const [k, v] of Object.entries(en)) assert.equal(huecos(v), huecos(k), k);
});

test('cada prueba y ejercicio tiene su dibujo', () => {
  for (const e of EJERCICIOS) assert.ok(!/undefined|NaN/.test(dibujoEjercicio(e.id, '')), e.id);
  for (const a of ACTIVIDADES) assert.ok(!/undefined|NaN/.test(dibujoGrabacion(a.id, '')), a.id);
});

test('unidades', () => {
  assert.equal(numero('72,5'), 72.5);
  assert.equal(numero('abc'), null);
  assert.equal(numero(''), null);
  assert.ok(Math.abs(aKilos(150, 'lb') - 68.04) < 0.01);
  assert.equal(deKilos(aKilos(150, 'lb'), 'lb'), 150);
  assert.equal(metrosACm(1.7), 170);
  assert.equal(metrosACm(170), 170);
  assert.equal(verAltura(piesACm(5, 7), 'ft'), '5 ft 7 in');
  assert.equal(verAltura(182.8, 'ft'), '6 ft 0 in');
});
