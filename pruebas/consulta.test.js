import test from 'node:test';
import assert from 'node:assert/strict';
import { leerConsulta, resumenConsulta, sillaBaja } from '../src/datos/consulta.js';
import { crearPlan } from '../src/analisis/plan.js';
import { anotar, cambiosPruebas } from '../src/progreso.js';
import { textoDelCaso } from '../src/ia/caso.js';

const de = (consulta, edad = 40) => leerConsulta({ edad, consulta });
const plan = (consulta, mas = {}) => crearPlan({ edad: 40, dolor: 2, consulta, ...mas }, []);

test('sin contestar nada, no cambia el plan', () => {
  assert.deepEqual(de({}), { urgente: null, suave: false, avisos: [] });
  assert.deepEqual(plan(undefined), plan({ puede: 5, donde: [], cuando: [], pasa: [] }));
  assert.equal(plan({}).nivel, 2);
});

test('bajar la cantidad solo se aconseja si es reciente', () => {
  assert.equal(de({ inicio: 'exceso', tiempo: 'poco' }).avisos.length, 1);
  assert.equal(de({ inicio: 'exceso', tiempo: 'mucho' }).avisos.length, 0);
});

test('un menor con dolor de cadera no recibe ejercicios', () => {
  assert.ok(de({ donde: ['cadera'] }, 13).urgente);
  assert.equal(de({ donde: ['cadera'] }, 30).urgente, null);
  const p = plan({ donde: ['cadera'] }, { edad: 13 });
  assert.equal(p.bloqueado, true);
  assert.deepEqual(p.ejercicios, []);
});

test('lo que preocupa empieza suave y avisa', () => {
  for (const c of [{ pasa: ['falla'] }, { pasa: ['traba'] }, { pasa: ['hincha'] }, { cuando: ['noche'] }, { inicio: 'golpe', tiempo: 'poco' }]) {
    const p = plan(c);
    assert.equal(p.nivel, 1, JSON.stringify(c));
    assert.ok(p.avisos.length, JSON.stringify(c));
  }
  assert.equal(plan({ inicio: 'golpe', tiempo: 'mucho' }).nivel, 2);
  assert.match(de({ inicio: 'golpe', tiempo: 'poco' }, 60).avisos[0], /radiografía/);
  assert.doesNotMatch(de({ inicio: 'golpe', tiempo: 'poco' }, 40).avisos[0], /radiografía/);
  assert.equal(plan({}, { dolioAl: { sentadilla_frente: 'mucho' } }).nivel, 1);
  assert.equal(plan({}, { dolioAl: { sentadilla_frente: 'poco' } }).nivel, 2);
});

test('prueba de la silla: solo avisa cuando es bajo para cualquiera', () => {
  assert.equal(sillaBaja(45, 3), false);
  assert.equal(sillaBaja(62, 11), true);
  assert.equal(sillaBaja(62, 12), false);
  assert.equal(sillaBaja(79, 9), true);
  assert.equal(sillaBaja(93, 4), false);
});

test('progreso de las pruebas: compara la misma tarea', () => {
  let l = anotar([], { fecha: '2026-01-01', dolor: 6, silla: 8, tarea: 'escaleras', puede: 3 });
  l = anotar(l, { fecha: '2026-02-01', dolor: 4, silla: 12, tarea: 'escaleras', puede: 5 });
  l = anotar(l, { fecha: '2026-02-01', dolor: 3 }); // anotar solo el dolor no borra las pruebas
  assert.deepEqual(cambiosPruebas(l), [{ id: 'silla', antes: 8, ahora: 12, cambio: 'mejor' }, { id: 'puede', antes: 3, ahora: 5, cambio: 'igual', tarea: 'escaleras' }]);
  l = anotar(l, { fecha: '2026-03-01', dolor: 3, tarea: 'pie', puede: 9 });
  assert.deepEqual(cambiosPruebas(l).map((c) => c.id), ['silla']);
});

test('lo contestado llega a la IA solo con permiso', () => {
  const datos = { edad: 40, dolor: 2, diagnosticos: [], evitar: [], silla: 9, dolioAl: { sentadilla_lado: 'poco' }, consulta: { lado: 'izq', donde: ['frente'], tarea: 'pie', puede: 4 } };
  assert.equal(resumenConsulta(datos).length, 3);
  const caso = { datos, resultados: {}, hallazgos: [], plan: { ejercicios: [] } };
  const con = textoDelCaso(caso, { salud: true });
  assert.match(con, /La izquierda/); assert.match(con, /30 segundos: 9/); assert.match(con, /Un poco/);
  assert.doesNotMatch(textoDelCaso(caso, { salud: false }), /La izquierda|30 segundos|Un poco/);
});
