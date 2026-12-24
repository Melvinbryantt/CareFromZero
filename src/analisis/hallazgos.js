// Traduce medidas a observaciones en palabras sencillas.
// UMBRALES: puntos de partida elegidos para este proyecto, no límites médicos.
// Necesitan revisión de fisioterapeutas (ver docs/evidencia.md).
import { t } from '../idiomas/index.js';

export const UMBRALES = {
  frontalSentadilla: { observar: 8, marcado: 15 }, // cambio entre estar de pie y bajar
  frontalPasos: { observar: 10, marcado: 18 }, // sin punto de comparación: más prudente
  diferencia: 8,
  balanceo: { observar: 5, marcado: 10 },
  inclinacionFija: 6,
  desvioCadera: { observar: 6, marcado: 12 },
  troncoRecto: 15,
};
const nivel = (v, u) => (v >= u.marcado ? 'marcado' : v >= u.observar ? 'observar' : null);
const g = (v) => Math.round(Math.abs(v));

/** resultados: { idActividad: resultado de analizar() }. Los textos salen en el idioma elegido. */
export function buscarHallazgos(resultados, actividades) {
  const grupos = new Map();
  const agregar = (id, base, detalle) => {
    if (!grupos.has(id)) grupos.set(id, { id, ...base, detalles: [] });
    const h = grupos.get(id);
    h.detalles.push(detalle);
    if (detalle.nivel === 'marcado') h.nivel = 'marcado';
  };

  for (const act of actividades) {
    const r = resultados[act.id];
    if (!r?.valido) continue;
    const m = r.medidas;
    const d = (n, texto, momento) => ({ actividad: act.id, nombre: t(act.nombre), nivel: n, texto, t: momento });

    for (const l of ['izq', 'der']) {
      const f = m[`frontal_${l}`];
      if (!f) continue;
      // Los valores absolutos de la cámara fallan más que los cambios (docs/evidencia.md).
      const angulo = f.valor - (f.dePie ?? 0);
      const dentro = nivel(angulo, act.tipo === 'sentadilla' ? UMBRALES.frontalSentadilla : UMBRALES.frontalPasos);
      if (dentro) agregar(`adentro_${l}`, {
        nivel: dentro, zonas: ['cadera', 'control'], lado: l,
        titulo: l === 'izq' ? t('Tu rodilla izquierda se va hacia adentro') : t('Tu rodilla derecha se va hacia adentro'),
        significa: t('Cuando apoyas el peso, esa rodilla se acerca a la otra. Eso puede cargar más un lado de la rodilla. Mucha gente se mueve así y no le duele.'),
        hacer: t('Fortalecer los lados de la cadera y practicar delante de un espejo, con la rodilla apuntando al pie.'),
      }, d(dentro, f.dePie != null ? t('unos {n}° más al bajar que de pie', { n: g(angulo) }) : t('unos {n}°', { n: g(angulo) }), f.t));
      // En sentadilla, abrir las rodillas hacia los pies es normal: no se marca.
      const fuera = act.tipo === 'pasos' && nivel(-angulo, UMBRALES.frontalPasos);
      if (fuera) agregar(`afuera_${l}`, {
        nivel: fuera, zonas: ['control', 'cadera'], lado: l,
        titulo: l === 'izq' ? t('Tu rodilla izquierda se va hacia afuera') : t('Tu rodilla derecha se va hacia afuera'),
        significa: t('Cuando apoyas el peso, esa rodilla se separa de la otra. Puede ser la forma de tus huesos, y eso no cambia con ejercicio.'),
        hacer: t('Fortalecer las piernas para que aguanten mejor el peso. Un profesional puede decirte si es la forma del hueso.'),
      }, d(fuera, t('unos {n}°', { n: g(angulo) }), f.t));
    }

    if (m.frontal_izq && m.frontal_der) {
      const dif = m.frontal_izq.valor - m.frontal_der.valor;
      if (Math.abs(dif) >= UMBRALES.diferencia) agregar('diferencia', {
        nivel: 'observar', zonas: ['control'], titulo: t('Tus dos piernas no se mueven igual'),
        significa: t('Puede ser por dolor, por tener una pierna más débil o por costumbre. También pasa si el teléfono no estaba justo de frente.'),
        hacer: t('Repetir el video con el teléfono bien de frente. Si vuelve a salir, haz los ejercicios con las dos piernas por separado.'),
      }, d('observar', t('{n}° de diferencia', { n: g(dif) }), m.frontal_izq.t));
    }
    const bal = m.balanceo && nivel(m.balanceo.valor, UMBRALES.balanceo);
    if (bal) agregar('balanceo', {
      nivel: bal, zonas: ['cadera'], titulo: t('Tu cuerpo se balancea de lado a lado'),
      significa: t('En cada paso te inclinas hacia la pierna que apoyas. A veces el cuerpo lo hace para que duela menos, o porque faltan fuerzas en la cadera.'),
      hacer: t('Fortalecer los lados de la cadera.'),
    }, d(bal, t('unos {n}° en cada paso', { n: g(m.balanceo.valor) }), m.balanceo.t));

    if (m.inclinacion_fija && Math.abs(m.inclinacion_fija.valor) >= UMBRALES.inclinacionFija) agregar('inclinacion', {
      nivel: 'observar', zonas: ['cadera'],
      titulo: m.inclinacion_fija.valor > 0 ? t('Tu cuerpo se inclina hacia la izquierda') : t('Tu cuerpo se inclina hacia la derecha'),
      significa: t('Puede que no sea nada: si el teléfono estaba torcido, sale lo mismo.'),
      hacer: t('Repetir el video con el teléfono bien derecho antes de darle importancia.'),
    }, d('observar', t('unos {n}°', { n: g(m.inclinacion_fija.valor) }), m.inclinacion_fija.t));

    const des = m.desvio_cadera && nivel(Math.abs(m.desvio_cadera.valor), UMBRALES.desvioCadera);
    if (des) agregar('desvio', {
      nivel: des, zonas: ['control', 'muslo'],
      titulo: m.desvio_cadera.valor > 0 ? t('Al bajar, cargas más la pierna izquierda') : t('Al bajar, cargas más la pierna derecha'),
      significa: t('Es común apoyarse más en la pierna que duele menos.'),
      hacer: t('Practicar repartiendo el peso en los dos pies, sin forzar.'),
    }, d(des, t('la cadera se mueve hacia ese lado'), m.desvio_cadera.t));

    if (act.tipo === 'sentadilla' && m.tronco_adelante && m.flexion_rodilla?.valor > 60 && m.tronco_adelante.valor < UMBRALES.troncoRecto) agregar('tronco_recto', {
      nivel: 'observar', zonas: ['tronco'], titulo: t('Bajas con la espalda muy recta'),
      significa: t('Así la rodilla trabaja más y la cadera menos.'),
      hacer: t('Llevar la cadera un poco hacia atrás al bajar, como si fueras a sentarte en una silla.'),
    }, d('observar', t('espalda inclinada {a}°, rodilla doblada {b}°', { a: g(m.tronco_adelante.valor), b: g(m.flexion_rodilla.valor) }), m.tronco_adelante.t));
  }

  // Primero lo que se repite en más videos; después lo más marcado.
  return [...grupos.values()].sort((a, b) =>
    b.detalles.length - a.detalles.length || (b.nivel === 'marcado') - (a.nivel === 'marcado'));
}
