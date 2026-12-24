import test from 'node:test';
import assert from 'node:assert/strict';
import { resumirInforme, pistasDelInforme } from '../src/informe/texto.js';

// Informe inventado.
const informe = `RESONANCIA MAGNÉTICA DE RODILLA
Paciente: Persona Inventada
Hallazgos: Menisco medial y lateral sin roturas. Ligamento cruzado anterior íntegro.
Rótula alta con
condromalacia grado II.
CONCLUSIÓN:
1. Condromalacia rotuliana grado II.
2. Rótula alta.
Dra. Nombre Inventado`;

test('del informe sale la conclusión, sin nombres ni firma', () => {
  const r = resumirInforme(informe);
  assert.match(r, /^1\. Condromalacia/);
  assert.ok(!r.includes('Inventad'));
});

test('las pistas se saltan lo que el informe niega', () => {
  assert.deepEqual(Object.keys(pistasDelInforme(informe)).sort(), ['femoropatelar', 'rotula_alta']);
  assert.deepEqual(Object.keys(pistasDelInforme('Impression: Medial meniscus tear. ACL is intact.')), ['menisco']);
  assert.deepEqual(pistasDelInforme('Texto sin relación.'), {});
});

test('si no hay conclusión, usa las frases de la rodilla', () => {
  assert.equal(resumirInforme('Hola a todos.\nLesión del menisco interno.\nAdiós.'), 'Lesión del menisco interno.');
  assert.equal(resumirInforme('Nada útil aquí.'), '');
});
