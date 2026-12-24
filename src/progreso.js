// El progreso es lo único que se guarda, y solo si la persona pulsa el botón. Se queda en este navegador:
// fecha, dolor, medidas y las pruebas (silla, y cuánto puede con lo que más le cuesta). Nunca videos, fotos, edad, peso ni diagnósticos.
const CLAVE = 'carefromzero-progreso';
const dia = (f) => Date.parse(`${f}T12:00:00Z`) / 864e5;

export const hoy = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function leerProgreso(caja = globalThis.localStorage) {
  try {
    const l = JSON.parse(caja.getItem(CLAVE));
    return Array.isArray(l) ? l.filter((e) => Number.isFinite(dia(e?.fecha)) && Number.isFinite(e.dolor)) : [];
  } catch { return []; }
}

/** Una anotación por día: la nueva cambia el dolor y añade o actualiza lo medido. */
export function anotar(lista, { fecha, dolor, medidas = {}, ...pruebas }) {
  const antes = lista.find((e) => e.fecha === fecha);
  return [...lista.filter((e) => e !== antes), { ...antes, ...Object.fromEntries(Object.entries(pruebas).filter(([, v]) => v != null)), fecha, dolor, medidas: { ...antes?.medidas, ...medidas } }]
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}
/** → false si el navegador no deja guardar */
export function guardarProgreso(lista, caja = globalThis.localStorage) {
  try { caja.setItem(CLAVE, JSON.stringify(lista)); return true; } catch { return false; }
}
export function borrarProgreso(caja = globalThis.localStorage) {
  try { caja.removeItem(CLAVE); return true; } catch { return false; }
}

const abre = (v) => Math.max(0, v);
/**
 * Cuánto le falta a cada medida para no llamar la atención (0 = nada), y cuánto tiene que cambiar
 * para creérselo. Los márgenes son nuestros y prudentes: entre dos días también cambia dónde está el teléfono.
 */
const METAS = {
  frontal: [Math.abs, 6], balanceo: [abre, 4], caida_cadera: [abre, 5], desvio_cadera: [Math.abs, 5], tronco_lado: [Math.abs, 5],
  talon: [abre, 4], rodilla_dobla: [(v) => abre(60 - v), 10], rodilla_estira: [abre, 8], ritmo_desigual: [abre, 12],
  tobillo: [(v) => abre(45 - v), 6], dobla: [(v) => abre(130 - v), 10], recta: [abre, 8], sube: [(v) => abre(120 - v), 10],
  aguanta: [(v) => abre(30 - v), 8], velocidad: [(v) => abre(1.2 - v), 0.15],
};
/** Las medidas de cada pierna (frontal_izq, tobillo_der...) comparten meta. */
const metaDe = (id) => METAS[id] ?? METAS[id?.replace(/_(izq|der)$/, '')];

/** De los resultados a números sueltos: { 'caminar_lado/rodilla_dobla/izq': 52 } */
export function medidasParaGuardar(resultados) {
  const r = {};
  for (const [act, x] of Object.entries(resultados)) {
    if (!x?.valido) continue;
    for (const [id, m] of Object.entries(x.medidas)) {
      if (!metaDe(id)) continue;
      // En sentadilla, abrir las rodillas es normal.
      const v = m.valor - (m.dePie ?? 0);
      r[[act, id, m.lado].filter(Boolean).join('/')] = Math.round((act.startsWith('sentadilla') && id.startsWith('frontal') ? abre(v) : v) * 10) / 10;
    }
  }
  return r;
}

/** La primera vez de cada medida contra la última. → [{ act, id, lado, cambio: 'mejor' | 'igual' | 'peor' }] */
export function cambios(lista) {
  const claves = [...new Set(lista.flatMap((e) => Object.keys(e.medidas ?? {})))];
  return claves.flatMap((k) => {
    const [act, id, lado] = k.split('/');
    const meta = metaDe(id);
    const con = lista.map((e) => e.medidas?.[k]).filter(Number.isFinite);
    if (!meta || con.length < 2) return [];
    const [falta, margen] = meta;
    const d = falta(con.at(-1)) - falta(con[0]);
    return [{ act, id, lado, cambio: d <= -margen ? 'mejor' : d >= margen ? 'peor' : 'igual' }];
  });
}

/** Pruebas que hace la persona. Tres veces más en la silla, o 3 puntos más, cuentan como cambio. */
export function cambiosPruebas(lista) {
  const mirar = (id, valores) => {
    if (valores.length < 2) return [];
    const [antes, ahora] = [valores[0], valores.at(-1)];
    return [{ id, antes, ahora, cambio: ahora - antes >= 3 ? 'mejor' : ahora - antes <= -3 ? 'peor' : 'igual' }];
  };
  const tarea = lista.findLast((e) => e.tarea)?.tarea; // solo se compara la misma tarea
  return [...mirar('silla', lista.map((e) => e.silla).filter(Number.isFinite)),
    ...mirar('puede', lista.filter((e) => e.tarea === tarea).map((e) => e.puede).filter(Number.isFinite)).map((c) => ({ ...c, tarea }))];
}

/** Cómo va el dolor. Menos de 2 puntos no se cuenta como cambio. */
export function dolorAhora(lista) {
  if (lista.length < 2) return { cambio: null, semanas: 0 };
  const [a, b] = [lista[0], lista.at(-1)];
  const d = b.dolor - a.dolor;
  return { cambio: d <= -2 ? 'mejor' : d >= 2 ? 'peor' : 'igual', semanas: Math.floor((dia(b.fecha) - dia(a.fecha)) / 7) };
}

/** Puntos de la gráfica del dolor, de 0 a 1 en horizontal según la fecha. */
export function serieDolor(lista) {
  const [a, b] = [dia(lista[0].fecha), dia(lista.at(-1).fecha)];
  return lista.map((e) => ({ x: b === a ? 0.5 : (dia(e.fecha) - a) / (b - a), dolor: Math.min(10, Math.max(0, e.dolor)), fecha: e.fecha }));
}
