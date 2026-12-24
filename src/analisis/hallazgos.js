// Traduce medidas a observaciones en palabras sencillas.
// UMBRALES: puntos de partida elegidos para este proyecto, no límites médicos.
// Necesitan revisión de fisioterapeutas (ver docs/evidencia.md).
import { t } from '../idiomas/index.js';
import { movilidadEnPalabras, pocaMovilidad } from '../datos/medidas.js';

export const UMBRALES = {
  frontalSentadilla: { observar: 8, marcado: 15 }, // cambio entre estar de pie y bajar
  frontalPasos: { observar: 10, marcado: 18 }, // sin punto de comparación: más prudente
  diferencia: 8,
  balanceo: { observar: 5, marcado: 10 },
  inclinacionFija: 6,
  desvioCadera: { observar: 6, marcado: 12 },
  troncoRecto: 15,
  troncoLado: { observar: 7, marcado: 14 },
  caidaCadera: 7, // la cámara ve mal la cadera: prudente, y nunca "se nota bastante"
  talon: 5, // % del largo de la pierna, unos 4 cm
  doblaPoco: 40, // al caminar, la rodilla suele doblarse unos 60°
  noEstira: 20,
  ritmoDesigual: 20, // % de diferencia entre pasos
  // Prudentes: por debajo de lo habitual, porque la cámara se queda corta en los ángulos grandes y se pasa en los pequeños.
  movilidad: { tobillo: 28, dobla: 95, recta: 18, sube: 85 },
  entrePiernas: { tobillo: 8, dobla: 15, sube: 15 },
  equilibrio: { poco: 5, diferencia: 10 }, // segundos en una pierna
  repite: 0.6, // parte de los pasos o repeticiones en que tiene que verse
};
const nivel = (v, u) => (v >= u.marcado ? 'marcado' : v >= u.observar ? 'observar' : null);
const g = (v) => Math.round(Math.abs(v));
/** En cuántos pasos o repeticiones se cumple. Sin datos por paso, no se puede exigir. */
const contar = (m, cumple) => (m.porVez ? { si: m.porVez.filter(cumple).length, de: m.porVez.length } : null);
const seRepite = (v) => !v || v.si >= UMBRALES.repite * v.de;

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
    const d = (n, texto, momento, veces) => ({ actividad: act.id, nivel: n, t: momento, texto,
      nombre: t(act.nombre) + (veces?.de > 1 ? ` (${t('{si} de {de} veces', veces)})` : '') });

    for (const l of ['izq', 'der']) {
      const f = m[`frontal_${l}`];
      if (!f) continue;
      // Los valores absolutos de la cámara fallan más que los cambios (docs/evidencia.md).
      const angulo = f.valor - (f.dePie ?? 0);
      const limite = act.tipo === 'sentadilla' ? UMBRALES.frontalSentadilla : UMBRALES.frontalPasos;
      const vecesDentro = contar(f, (v) => v - (f.dePie ?? 0) >= limite.observar);
      const dentro = seRepite(vecesDentro) && nivel(angulo, limite);
      if (dentro) agregar(`adentro_${l}`, {
        nivel: dentro, zonas: ['cadera', 'control'], partes: [`rodilla_${l}`],
        titulo: l === 'izq' ? t('Tu rodilla izquierda se va hacia adentro') : t('Tu rodilla derecha se va hacia adentro'),
        significa: t('Cuando apoyas el peso, esa rodilla se acerca a la otra. Eso puede cargar más un lado de la rodilla. Mucha gente se mueve así y no le duele.'),
        hacer: t('Fortalecer los lados de la cadera y practicar delante de un espejo, con la rodilla apuntando al pie.'),
      }, d(dentro, f.dePie != null ? t('unos {n}° más al bajar que de pie', { n: g(angulo) }) : t('unos {n}°', { n: g(angulo) }), f.t, vecesDentro));
      // En sentadilla, abrir las rodillas hacia los pies es normal: no se marca.
      const vecesFuera = contar(f, (v) => -v >= UMBRALES.frontalPasos.observar);
      const fuera = act.tipo === 'pasos' && seRepite(vecesFuera) && nivel(-angulo, UMBRALES.frontalPasos);
      if (fuera) agregar(`afuera_${l}`, {
        nivel: fuera, zonas: ['control', 'cadera'], partes: [`rodilla_${l}`],
        titulo: l === 'izq' ? t('Tu rodilla izquierda se va hacia afuera') : t('Tu rodilla derecha se va hacia afuera'),
        significa: t('Cuando apoyas el peso, esa rodilla se separa de la otra. Puede ser la forma de tus huesos, y eso no cambia con ejercicio.'),
        hacer: t('Fortalecer las piernas para que aguanten mejor el peso. Un profesional puede decirte si es la forma del hueso.'),
      }, d(fuera, t('unos {n}°', { n: g(angulo) }), f.t, vecesFuera));
    }

    if (m.frontal_izq && m.frontal_der) {
      const dif = m.frontal_izq.valor - m.frontal_der.valor;
      if (Math.abs(dif) >= UMBRALES.diferencia) agregar('diferencia', {
        nivel: 'observar', zonas: ['control'], partes: ['rodilla_izq', 'rodilla_der'], titulo: t('Tus dos piernas no se mueven igual'),
        significa: t('Puede ser por dolor, por tener una pierna más débil o por costumbre. También pasa si el teléfono no estaba justo de frente.'),
        hacer: t('Repetir el video con el teléfono bien de frente. Si vuelve a salir, haz los ejercicios con las dos piernas por separado.'),
      }, d('observar', t('{n}° de diferencia', { n: g(dif) }), m.frontal_izq.t));
    }
    const vecesBal = m.balanceo && contar(m.balanceo, (v) => v >= UMBRALES.balanceo.observar);
    const bal = m.balanceo && seRepite(vecesBal) && nivel(m.balanceo.valor, UMBRALES.balanceo);
    if (bal) agregar('balanceo', {
      nivel: bal, zonas: ['cadera'], partes: ['tronco'], titulo: t('Tu cuerpo se balancea de lado a lado'),
      significa: t('En cada paso te inclinas hacia la pierna que apoyas. A veces el cuerpo lo hace para que duela menos, o porque faltan fuerzas en la cadera.'),
      hacer: t('Fortalecer los lados de la cadera.'),
    }, d(bal, t('unos {n}° en cada paso', { n: g(m.balanceo.valor) }), m.balanceo.t, vecesBal));

    if (m.inclinacion_fija && Math.abs(m.inclinacion_fija.valor) >= UMBRALES.inclinacionFija) agregar('inclinacion', {
      nivel: 'observar', zonas: ['cadera'], partes: ['tronco'],
      titulo: m.inclinacion_fija.valor > 0 ? t('Tu cuerpo se inclina hacia la izquierda') : t('Tu cuerpo se inclina hacia la derecha'),
      significa: t('Puede que no sea nada: si el teléfono estaba torcido, sale lo mismo.'),
      hacer: t('Repetir el video con el teléfono bien derecho antes de darle importancia.'),
    }, d('observar', t('unos {n}°', { n: g(m.inclinacion_fija.valor) }), m.inclinacion_fija.t));

    const des = m.desvio_cadera && nivel(Math.abs(m.desvio_cadera.valor), UMBRALES.desvioCadera);
    if (des) agregar('desvio', {
      nivel: des, zonas: ['control', 'muslo'], partes: ['cadera'],
      titulo: m.desvio_cadera.valor > 0 ? t('Al bajar, cargas más la pierna izquierda') : t('Al bajar, cargas más la pierna derecha'),
      significa: t('Es común apoyarse más en la pierna que duele menos.'),
      hacer: t('Practicar repartiendo el peso en los dos pies, sin forzar.'),
    }, d(des, t('la cadera se mueve hacia ese lado'), m.desvio_cadera.t));

    if (act.tipo === 'sentadilla' && m.tronco_adelante && m.flexion_rodilla?.valor > 60 && m.tronco_adelante.valor < UMBRALES.troncoRecto) agregar('tronco_recto', {
      nivel: 'observar', zonas: ['tronco'], partes: ['tronco'], titulo: t('Bajas con la espalda muy recta'),
      significa: t('Así la rodilla trabaja más y la cadera menos.'),
      hacer: t('Llevar la cadera un poco hacia atrás al bajar, como si fueras a sentarte en una silla.'),
    }, d('observar', t('espalda inclinada {a}°, rodilla doblada {b}°', { a: g(m.tronco_adelante.valor), b: g(m.flexion_rodilla.valor) }), m.tronco_adelante.t));

    const cae = m.caida_cadera; const vecesCae = cae && contar(cae, (v) => v >= UMBRALES.caidaCadera);
    if (cae?.valor >= UMBRALES.caidaCadera && seRepite(vecesCae)) agregar('caida', {
      nivel: 'observar', zonas: ['cadera'], partes: ['cadera'], titulo: t('La cadera se te cae hacia un lado al pisar'),
      significa: t('Cuando te apoyas en una pierna, el otro lado de la cadera baja. Puede pasar si faltan fuerzas en los lados de la cadera. La ropa suelta también puede engañar a la cámara.'),
      hacer: t('Fortalecer los lados de la cadera.'),
    }, d('observar', t('unos {n}° en cada paso', { n: g(cae.valor) }), cae.t, vecesCae));

    const lado = m.tronco_lado; const vecesLado = lado && contar(lado, (v) => v * Math.sign(lado.valor) >= UMBRALES.troncoLado.observar);
    const ladeado = lado && seRepite(vecesLado) && nivel(Math.abs(lado.valor), UMBRALES.troncoLado);
    if (ladeado) agregar('tronco_lado', {
      nivel: ladeado, zonas: ['control', 'cadera'], partes: ['tronco'],
      titulo: lado.valor > 0 ? t('Al bajar, tu cuerpo se va hacia la izquierda') : t('Al bajar, tu cuerpo se va hacia la derecha'),
      significa: t('A veces el cuerpo se ladea para quitarle peso a la pierna que duele o que tiene menos fuerza.'),
      hacer: t('Practicar repartiendo el peso en los dos pies, sin forzar.'),
    }, d(ladeado, t('unos {n}° más al bajar que de pie', { n: g(lado.valor) }), lado.t, vecesLado));

    const tal = m.talon; const vecesTalon = tal && contar(tal, (v) => v >= UMBRALES.talon);
    if (tal?.valor >= UMBRALES.talon && seRepite(vecesTalon)) agregar('talon', {
      nivel: 'observar', zonas: ['control'], partes: ['pies'], titulo: t('Levantas el talón al bajar'),
      significa: t('El peso se va a la punta del pie y la rodilla avanza más. Puede ser porque el tobillo se dobla poco o por costumbre.'),
      hacer: t('Bajar menos, solo hasta donde el talón siga en el suelo, y llevar la cadera hacia atrás.'),
    }, d('observar', t('el talón se separa del suelo'), tal.t, vecesTalon));

    const dob = m.rodilla_dobla;
    if (dob && dob.valor < UMBRALES.doblaPoco) agregar(`dobla_${dob.lado}`, {
      nivel: 'observar', zonas: ['muslo', 'control'], partes: [`rodilla_${dob.lado}`],
      titulo: dob.lado === 'izq' ? t('Doblas poco la rodilla izquierda al caminar') : t('Doblas poco la rodilla derecha al caminar'),
      significa: t('Al llevar la pierna hacia adelante, la rodilla suele doblarse más. El dolor, la hinchazón o la rigidez pueden hacer que la muevas menos.'),
      hacer: t('Moverla a menudo y sin dolor. Si está hinchada o no la puedes doblar, que la vea un profesional.'),
    }, d('observar', t('se dobla unos {n}°', { n: g(dob.valor) }), dob.t));

    const est = m.rodilla_estira;
    if (est?.valor > UMBRALES.noEstira) agregar(`estira_${est.lado}`, {
      nivel: 'observar', zonas: ['muslo'], partes: [`rodilla_${est.lado}`],
      titulo: est.lado === 'izq' ? t('No terminas de estirar la rodilla izquierda al caminar') : t('No terminas de estirar la rodilla derecha al caminar'),
      significa: t('Caminar con la rodilla doblada hace que el muslo trabaje más. Puede pasar por dolor, hinchazón o rigidez.'),
      hacer: t('Fortalecer el muslo con la pierna estirada. Si no la puedes estirar ni acostado, que la vea un profesional.'),
    }, d('observar', t('se queda doblada unos {n}°', { n: g(est.valor) }), est.t));

    if (m.ritmo_desigual?.valor >= UMBRALES.ritmoDesigual) agregar('ritmo', {
      nivel: 'observar', zonas: ['control', 'muslo'], partes: ['pies'], titulo: t('Un paso te dura más que el otro'),
      significa: t('Puede ser una cojera, por dolor o por cuidar una pierna. Con pocos pasos la cámara también se puede equivocar.'),
      hacer: t('Repetir el video con más pasos. Si vuelve a salir o cojeas, que te vea un profesional.'),
    }, d('observar', t('{n}% de diferencia', { n: g(m.ritmo_desigual.valor) }), m.ritmo_desigual.t));
  }

  for (const act of actividades) {
    const r = resultados[act.id];
    if (!r?.valido || act.tipo !== 'movilidad') continue;
    const DI = {
      tobillo: { zonas: ['mov_tobillo'], significa: t('Con el tobillo rígido, al agacharte o bajar escaleras la rodilla y el pie tienen que compensar.'), hacer: t('Llevar la rodilla hacia la pared, todos los días y sin dolor. Está en tus ejercicios.') },
      dobla: { zonas: ['mov_rodilla', 'muslo'], significa: t('Puede ser por dolor, hinchazón o rigidez, o porque el muslo está tenso.'), hacer: t('Deslizar el talón, sin forzar. Si está hinchada o cada vez se dobla menos, que la vea un profesional.') },
      recta: { zonas: ['mov_rodilla', 'muslo'], significa: t('Una rodilla que no se estira hace trabajar más al muslo al estar de pie y caminar. A veces es solo la postura.'), hacer: t('Apretar el muslo con la pierna estirada. Si tampoco se estira acostado, que la vea un profesional.') },
      sube: { zonas: ['cadera'], significa: t('Puede ser rigidez o falta de fuerza en la cadera. Una cadera que se mueve poco también puede dar dolor en la rodilla.'), hacer: t('Fortalecer la cadera. Si te duele la ingle al subir la pierna, que te la mire un profesional.') },
    };
    const parte = (que, l) => ({ tobillo: 'pies', sube: 'cadera' }[que] ?? `rodilla_${l}`);
    const detalle = (texto, momento) => ({ actividad: act.id, nivel: 'observar', t: momento, nombre: t(act.nombre), texto });
    for (const [que, di] of Object.entries(DI)) {
      const [izq, der] = [r.medidas[`${que}_izq`], r.medidas[`${que}_der`]];
      const pocas = [['izq', izq], ['der', der]].filter(([, m]) => m && pocaMovilidad(que, m.valor));
      for (const [l, m] of pocas) {
        agregar(`${que}_${l}`, { nivel: 'observar', partes: [parte(que, l)], titulo: movilidadEnPalabras(que, l, true), ...di }, detalle(t('unos {n}°', { n: g(m.valor) }), m.t));
      }
      const limite = UMBRALES.entrePiernas[que];
      if (pocas.length || !izq || !der || !limite || Math.abs(izq.valor - der.valor) < limite) continue;
      const menos = izq.valor < der.valor ? 'izq' : 'der';
      agregar(`menos_${que}`, { nivel: 'observar', partes: [parte(que, menos)], ...di,
        titulo: menos === 'izq' ? t('Tu pierna izquierda se mueve menos que la derecha') : t('Tu pierna derecha se mueve menos que la izquierda'),
      }, detalle(t('izquierda {a}°, derecha {b}°', { a: g(izq.valor), b: g(der.valor) }), r.medidas[`${que}_${menos}`].t));
    }
  }

  for (const act of actividades) {
    const r = resultados[act.id];
    if (!r?.valido || act.tipo !== 'equilibrio') continue;
    const [izq, der] = [r.medidas.aguanta_izq, r.medidas.aguanta_der];
    const detalle = (texto, momento) => ({ actividad: act.id, nivel: 'observar', t: momento, nombre: t(act.nombre), texto });
    const base = { nivel: 'observar', zonas: ['equilibrio', 'cadera', 'control'], partes: ['pies'],
      significa: t('Al caminar y en las escaleras, cada paso se apoya en una sola pierna. Puede costar por dolor, por falta de fuerza o de equilibrio, y con los años es más difícil.'),
      hacer: t('Practicar agarrado a algo firme. Si te has caído o te mareas, que te vea un profesional.') };
    const pocas = [['izq', izq], ['der', der]].filter(([, m]) => m && m.valor < UMBRALES.equilibrio.poco);
    for (const [l, m] of pocas) agregar(`aguanta_${l}`, { ...base, titulo: l === 'izq' ? t('Te cuesta mantenerte sobre la pierna izquierda') : t('Te cuesta mantenerte sobre la pierna derecha') },
      detalle(t('unos {n} segundos', { n: g(m.valor) }), m.t));
    if (pocas.length || !izq || !der || Math.abs(izq.valor - der.valor) < UMBRALES.equilibrio.diferencia) continue;
    const menos = izq.valor < der.valor ? izq : der;
    agregar('menos_aguanta', { ...base, titulo: menos === izq ? t('Aguantas menos sobre la pierna izquierda') : t('Aguantas menos sobre la pierna derecha') },
      detalle(t('izquierda {a} segundos, derecha {b}', { a: g(izq.valor), b: g(der.valor) }), menos.t));
  }

  // Primero lo que se repite en más videos; después lo más marcado.
  return [...grupos.values()].sort((a, b) =>
    b.detalles.length - a.detalles.length || (b.nivel === 'marcado') - (a.nivel === 'marcado'));
}
