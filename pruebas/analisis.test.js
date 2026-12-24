import test from 'node:test';
import assert from 'node:assert/strict';
import { analizar } from '../src/analisis/analisis.js';
import { buscarHallazgos } from '../src/analisis/hallazgos.js';
import { separar } from '../src/analisis/partes.js';
import { mapaDelCuerpo } from '../src/analisis/mapa.js';
import { crearPlan } from '../src/analisis/plan.js';
import { ACTIVIDADES } from '../src/datos/actividades.js';

const act = (id) => ACTIVIDADES.find((a) => a.id === id);
const FPS = 15;

/** Persona inventada vista de frente. Su izquierda queda a la derecha de la imagen. */
function persona({ metidaIzq = 0, metidaDer = 0, baja = 0, tobIzq = [0, 0], tobDer = [0, 0], ladeo = 0, caida = 0, giro = 0, espejo = false } = {}) {
  const p = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.1, visibility: 0.95 }));
  const pon = (i, x, y) => { p[i] = { x, y, visibility: 0.95 }; };
  const cadY = 0.5 + baja;
  const rodY = (cadY + 0.9) / 2;
  const desvio = (g) => Math.tan((g * Math.PI) / 360) * (0.9 - cadY) / 2; // produce un doblez de g grados
  pon(11, 0.58 + ladeo, cadY - 0.25); pon(12, 0.42 + ladeo, cadY - 0.25);
  pon(23, 0.55, cadY + Math.max(0, caida)); pon(24, 0.45, cadY + Math.max(0, -caida));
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

/** Persona de lado caminando. dobla: máximo en el aire; estira: mínimo apoyada; cojea: segundos extra de un paso. */
function deLado({ dobla = 60, estira = 5, cojea = 0, seg = 6 } = {}) {
  const ciclo = 1 + cojea; const g = (x) => (x * Math.PI) / 180;
  return Array.from({ length: seg * FPS }, (_, i) => {
    const t = i / FPS; const u = t % ciclo;
    const medio = 0.5 + cojea;
    const fase = u < medio ? (u / medio) * 0.5 : 0.5 + ((u - medio) / 0.5) * 0.5;
    const p = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.1, visibility: 0.95 }));
    p[11] = p[12] = { x: 0.5, y: 0.25, visibility: 0.95 }; p[23] = p[24] = { x: 0.5, y: 0.5, visibility: 0.95 };
    for (const [r, tb, f] of [[25, 27, fase], [26, 28, (fase + 0.5) % 1]]) {
      const muslo = 25 * Math.cos(2 * Math.PI * f); // fase 0: pierna adelante; 0,5: atrás
      const flex = f > 0.5 ? estira + (dobla - estira) * Math.sin((f - 0.5) * 2 * Math.PI) : estira;
      p[r] = { x: 0.5 + 0.2 * Math.sin(g(muslo)), y: 0.5 + 0.2 * Math.cos(g(muslo)), visibility: r === 25 ? 0.99 : 0.9 };
      p[tb] = { x: p[r].x + 0.2 * Math.sin(g(muslo - flex)), y: p[r].y + 0.2 * Math.cos(g(muslo - flex)), visibility: 0.95 };
    }
    return { t, puntos: p };
  });
}
const ids = (id, r) => buscarHallazgos({ [id]: r }, ACTIVIDADES).map((h) => h.id);

test('caída de cadera: la detecta y no la confunde con un teléfono torcido', () => {
  const r = analizar(caminar((apoyo) => ({ caida: apoyo === 'izq' ? -0.018 : 0.018 })), act('caminar_frente'));
  assert.ok(Math.abs(r.medidas.caida_cadera.valor - 10) < 2, `midió ${r.medidas.caida_cadera.valor}`);
  assert.ok(ids('caminar_frente', r).includes('caida'));
  assert.ok(Math.abs(analizar(caminar({ giro: 8 }), act('caminar_frente')).medidas.caida_cadera.valor) < 1);
});

test('un solo paso raro no se señala, y uno que se repite sí', () => {
  const pasos = (malos) => { let n = -1; let antes; return caminar((apoyo) => { if (apoyo !== antes) { n++; antes = apoyo; } return apoyo === 'izq' && malos(n) ? { metidaIzq: 30 } : {}; }); };
  assert.deepEqual(ids('caminar_frente', analizar(pasos((n) => n === 3), act('caminar_frente'))), []);
  const r = analizar(pasos(() => true), act('caminar_frente'));
  assert.match(buscarHallazgos({ caminar_frente: r }, ACTIVIDADES)[0].detalles[0].nombre, /\d de \d veces/);
});

test('tronco que se va a un lado en la sentadilla', () => {
  const r = analizar(sentadillas((s) => ({ ladeo: 0.05 * s })), act('sentadilla_frente'));
  assert.equal(r.valido, true, r.motivo);
  assert.ok(r.medidas.tronco_lado.valor > 7, `midió ${r.medidas.tronco_lado.valor}`);
  assert.ok(ids('sentadilla_frente', r).includes('tronco_lado'));
});

test('caminar de lado: normal, rodilla rígida, rodilla doblada y cojera', () => {
  const ver = (o) => analizar(deLado(o), act('caminar_lado'));
  const sano = ver();
  assert.equal(sano.valido, true, sano.motivo);
  assert.ok(Math.abs(sano.medidas.rodilla_dobla.valor - 60) < 6, `dobla ${sano.medidas.rodilla_dobla.valor}`);
  assert.ok(Math.abs(sano.medidas.rodilla_estira.valor - 5) < 3, `estira ${sano.medidas.rodilla_estira.valor}`);
  assert.deepEqual(ids('caminar_lado', sano), []);
  assert.deepEqual(ids('caminar_lado', ver({ dobla: 30 })), ['dobla_izq']);
  assert.deepEqual(ids('caminar_lado', ver({ estira: 28 })), ['estira_izq']);
  assert.ok(ids('caminar_lado', ver({ cojea: 0.3, seg: 8 })).includes('ritmo'));
});

test('talón que se levanta en la sentadilla de lado', () => {
  const c = (sube) => sentadillas(() => ({})).map((q, i) => {
    const p = q.puntos.map((x) => ({ ...x }));
    for (const k of [11, 12, 23, 24, 25, 26, 27, 28]) p[k].x = 0.5 + (k === 25 || k === 26 ? (p[k].y - 0.7) * 2 : 0);
    const baja = (p[23].y - 0.5) / 0.15;
    for (const [k, x, y] of [[29, 0.47, 0.92 - sube * baja], [30, 0.47, 0.92], [31, 0.56, 0.92], [32, 0.56, 0.92]]) p[k] = { x, y, visibility: 0.95 };
    return { t: i / FPS, puntos: p };
  });
  assert.ok(ids('sentadilla_lado', analizar(c(0.05), act('sentadilla_lado'))).includes('talon'));
  assert.ok(!ids('sentadilla_lado', analizar(c(0), act('sentadilla_lado'))).includes('talon'));
});

test('el mapa distingue señal, sin señal y sin mirar', () => {
  const r = { sentadilla_frente: analizar(sentadillas((s) => ({ metidaIzq: s > 0.1 ? 20 : 0 })), act('sentadilla_frente')) };
  const m = Object.fromEntries(mapaDelCuerpo(r, buscarHallazgos(r, ACTIVIDADES)).map((z) => [z.zona, z.estado]));
  assert.equal(m.rodilla_izq, 'senal'); assert.equal(m.cadera, 'bien'); assert.equal(m.pies, 'sinver');
});

test('un video de lado no da la rodilla por mirada', () => {
  const m = mapaDelCuerpo({ caminar_lado: analizar(deLado(), act('caminar_lado')) }, []);
  assert.deepEqual(m.filter((z) => z.zona.startsWith('rodilla')).map((z) => z.estado), ['sinver', 'sinver']);
});

/** Pega trozos uno detrás de otro, con un segundo girándose entre medias. */
function seguidos(...trozos) {
  const r = []; let t = 0;
  for (const z of trozos) {
    for (const q of z) { r.push({ t, puntos: q.puntos }); t += 1 / FPS; }
    for (let i = 0; i < FPS; i++) { // medio de lado: ni de frente ni de lado
      const p = persona(); for (const [a, b] of [[11, 12], [23, 24]]) { p[a].x = 0.56; p[b].x = 0.44; }
      r.push({ t, puntos: p }); t += 1 / FPS;
    }
  }
  return r;
}
const mover = (c, f) => c.map((q, i) => ({ t: q.t, puntos: q.puntos.map((p) => ({ ...p, ...f(p, i / c.length) })) }));
const deEspaldas = (c) => mover(c, (p) => ({ x: 1 - p.x }));

test('un solo video: separa sentadillas, caminar de frente y cruzar en los dos sentidos', () => {
  const cruza = (s) => mover(deLado(), (p, a) => ({ x: p.x + s * (a - 0.5) * 2 }));
  const v = seguidos(caminar({ metidaDer: 14 }), sentadillas(() => ({})), cruza(1), cruza(-1));
  const { partes } = separar(v);
  assert.deepEqual(partes.map((p) => p.id), ['caminar_frente', 'sentadilla_frente', 'caminar_lado', 'caminar_lado']);
  assert.equal(partes[1].resultado.repeticiones, 3);
  assert.ok(Math.abs(partes[0].resultado.medidas.frontal_der.valor - 14) < 2);
  for (const p of partes) for (const m of Object.values(p.resultado.medidas)) assert.ok(m.t >= p.desde && m.t <= p.hasta);
});

test('un solo video: caminar y ponerse en cuclillas sin pausa de giro', () => {
  const v = [...caminar(), ...sentadillas(() => ({}))].map((q, i) => ({ ...q, t: i / FPS }));
  assert.deepEqual(separar(v).partes.map((p) => p.id), ['caminar_frente', 'sentadilla_frente']);
});

test('un solo video: distingue subir, bajar y acercarse', () => {
  const sube = deEspaldas(mover(caminar(), (p, a) => ({ y: p.y - 0.4 * a })));
  const baja = mover(caminar(), (p, a) => ({ y: p.y + 0.4 * a }));
  const acerca = mover(caminar(), (p, a) => ({ x: 0.5 + (p.x - 0.5) * (1 + a), y: 0.5 + (p.y - 0.5) * (1 + a) }));
  assert.deepEqual(separar(seguidos(sube, baja, acerca)).partes.map((p) => p.id), ['subir', 'bajar', 'caminar_frente']);
});

test('un solo video sin movimiento no inventa partes', () => {
  assert.deepEqual(separar(cuadros(6, () => ({}))).partes, []);
  assert.deepEqual(separar([]).partes, []);
});
