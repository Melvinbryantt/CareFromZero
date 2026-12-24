// Traduce medidas a observaciones en palabras sencillas.
// UMBRALES: puntos de partida elegidos para este proyecto, no límites médicos.
// Necesitan revisión de fisioterapeutas (ver docs/evidencia.md).
export const UMBRALES = {
  frontalSentadilla: { observar: 8, marcado: 15 }, // cambio entre estar de pie y bajar
  frontalPasos: { observar: 10, marcado: 18 }, // sin punto de comparación: más prudente
  diferencia: 8,
  balanceo: { observar: 5, marcado: 10 },
  inclinacionFija: 6,
  desvioCadera: { observar: 6, marcado: 12 },
  troncoRecto: 15,
};
const LADO = { izq: 'izquierda', der: 'derecha' };
const nivel = (v, u) => (v >= u.marcado ? 'marcado' : v >= u.observar ? 'observar' : null);
const g = (v) => `${Math.round(Math.abs(v))}°`;

/** resultados: { idActividad: resultado de analizar() } */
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
    const d = (n, texto, t) => ({ actividad: act.id, nombre: act.nombre, nivel: n, texto, t });

    for (const l of ['izq', 'der']) {
      const f = m[`frontal_${l}`];
      if (!f) continue;
      // Los valores absolutos de la cámara fallan más que los cambios (docs/evidencia.md).
      const angulo = f.valor - (f.dePie ?? 0);
      const dentro = nivel(angulo, act.tipo === 'sentadilla' ? UMBRALES.frontalSentadilla : UMBRALES.frontalPasos);
      if (dentro) agregar(`adentro_${l}`, {
        nivel: dentro, zonas: ['cadera', 'control'], lado: l,
        titulo: `La rodilla ${LADO[l]} se va hacia adentro`,
        significa: 'Cuando la rodilla se mete hacia adentro con el peso encima, la rótula puede recibir más carga de un lado. A veces ayuda fortalecer la cadera y practicar el control. Mucha gente se mueve así y no tiene dolor, así que esto solo no demuestra que sea la causa.',
      }, d(dentro, `unos ${g(angulo)}${f.dePie != null ? ' más al bajar que de pie' : ''}`, f.t));
      // En sentadilla, abrir las rodillas hacia los pies es normal: no se marca.
      const fuera = act.tipo === 'pasos' && nivel(-angulo, UMBRALES.frontalPasos);
      if (fuera) agregar(`afuera_${l}`, {
        nivel: fuera, zonas: ['control', 'cadera'], lado: l,
        titulo: `La rodilla ${LADO[l]} se va hacia afuera`,
        significa: 'Puede ser la forma natural de tus huesos o una manera de apoyar. La forma del hueso no cambia con ejercicio, pero unas piernas más fuertes ayudan a repartir la carga. Un profesional puede distinguir una cosa de la otra.',
      }, d(fuera, `unos ${g(angulo)}`, f.t));
    }

    if (m.frontal_izq && m.frontal_der) {
      const dif = m.frontal_izq.valor - m.frontal_der.valor;
      if (Math.abs(dif) >= UMBRALES.diferencia) agregar('diferencia', {
        nivel: 'observar', zonas: ['control'], titulo: 'Las dos piernas no se mueven igual',
        significa: 'Una diferencia entre lados puede venir del dolor, de menos fuerza o de la costumbre. También puede salir si la cámara no estaba bien de frente.',
      }, d('observar', `${g(dif)} de diferencia`, m.frontal_izq.t));
    }
    const bal = m.balanceo && nivel(m.balanceo.valor, UMBRALES.balanceo);
    if (bal) agregar('balanceo', {
      nivel: bal, zonas: ['cadera'], titulo: 'El cuerpo se inclina hacia la pierna que apoya',
      significa: 'Puede ser una forma de descargar la cadera o la rodilla, por dolor o por poca fuerza en los lados de la cadera.',
    }, d(bal, `unos ${g(m.balanceo.valor)} en cada paso`, m.balanceo.t));

    if (m.inclinacion_fija && Math.abs(m.inclinacion_fija.valor) >= UMBRALES.inclinacionFija) agregar('inclinacion', {
      nivel: 'observar', zonas: ['cadera'], titulo: `El cuerpo se queda inclinado hacia la ${m.inclinacion_fija.valor > 0 ? 'izquierda' : 'derecha'}`,
      significa: 'Antes de darle importancia, repite el video con el teléfono bien derecho: un teléfono torcido da el mismo resultado.',
    }, d('observar', `unos ${g(m.inclinacion_fija.valor)}`, m.inclinacion_fija.t));

    const des = m.desvio_cadera && nivel(Math.abs(m.desvio_cadera.valor), UMBRALES.desvioCadera);
    if (des) agregar('desvio', {
      nivel: des, zonas: ['control', 'muslo'], titulo: `Al bajar, el peso se va hacia la pierna ${m.desvio_cadera.valor > 0 ? 'izquierda' : 'derecha'}`,
      significa: 'Es común cargar más la pierna que duele menos. Conviene practicar repartiendo el peso, sin forzar.',
    }, d(des, 'la cadera se desplaza a ese lado', m.desvio_cadera.t));

    if (act.tipo === 'sentadilla' && m.tronco_adelante && m.flexion_rodilla?.valor > 60 && m.tronco_adelante.valor < UMBRALES.troncoRecto) agregar('tronco_recto', {
      nivel: 'observar', zonas: ['tronco'], titulo: 'Bajas con el tronco muy recto',
      significa: 'Así trabaja más la rodilla y menos la cadera. Llevar la cadera un poco atrás puede aliviar la parte de adelante de la rodilla.',
    }, d('observar', `tronco a ${g(m.tronco_adelante.valor)}, rodilla doblada ${g(m.flexion_rodilla.valor)}`, m.tronco_adelante.t));
  }

  // Primero lo que se repite en más videos; después lo más marcado.
  return [...grupos.values()].sort((a, b) =>
    b.detalles.length - a.detalles.length || (b.nivel === 'marcado') - (a.nivel === 'marcado'));
}
