// Convierte los puntos del cuerpo de un video en medidas.
// Entrada: cuadros = [{ t: segundos, puntos: [{x, y, visibility}] | null }] con x,y de 0 a 1.
import {
  P, otro, medio, distancia, mediana, percentil,
  doblez, anguloFrontal, inclinacionTronco, anchoRelativo,
} from './geometria.js';

const LADOS = ['izq', 'der'];
const VISIBLE = 0.5;
const PIERNA = (l) => [P.cadera[l], P.rodilla[l], P.tobillo[l]];

function preparar(cuadros, aspecto) {
  const base = cuadros.map((c) => ({
    t: c.t,
    puntos: c.puntos?.map((p) => ({ x: p.x * aspecto, y: p.y, v: p.visibility ?? 1 })) ?? null,
  }));
  // Promedio con los cuadros vecinos para quitar temblor del detector.
  return base.map((c, i) => {
    if (!c.puntos) return c;
    const cerca = base.slice(Math.max(0, i - 1), i + 2).filter((d) => d.puntos && Math.abs(d.t - c.t) < 0.2);
    return {
      t: c.t,
      puntos: c.puntos.map((p, k) => ({
        x: cerca.reduce((s, d) => s + d.puntos[k].x, 0) / cerca.length,
        y: cerca.reduce((s, d) => s + d.puntos[k].y, 0) / cerca.length,
        v: p.v,
      })),
    };
  });
}

const seVe = (puntos, indices) => indices.every((i) => puntos[i].v >= VISIBLE);
const largoPierna = (p, l) =>
  distancia(p[P.cadera[l]], p[P.rodilla[l]]) + distancia(p[P.rodilla[l]], p[P.tobillo[l]]);

/** Agrupa posiciones consecutivas: [3,4,5,9,10] → [[3,4,5],[9,10]] */
function tramos(indices) {
  const r = [];
  for (const i of indices) {
    if (r.length && i === r.at(-1).at(-1) + 1) r.at(-1).push(i);
    else r.push([i]);
  }
  return r;
}

/**
 * Pierna de apoyo: el tobillo que casi no se mueve mientras el otro avanza.
 * Funciona al caminar y en escaleras, siempre que el teléfono esté quieto.
 */
export function apoyos(cuadros) {
  const recorrido = (i, l) => {
    let s = 0;
    for (let k = i - 1; k <= i + 2; k++) {
      s += distancia(cuadros[k].puntos[P.tobillo[l]], cuadros[k - 1].puntos[P.tobillo[l]]);
    }
    return s;
  };
  const r = { izq: [], der: [] };
  for (let i = 2; i < cuadros.length - 2; i++) {
    const largo = (largoPierna(cuadros[i].puntos, 'izq') + largoPierna(cuadros[i].puntos, 'der')) / 2;
    const m = { izq: recorrido(i, 'izq') / largo, der: recorrido(i, 'der') / largo };
    for (const l of LADOS) if (m[otro(l)] > 0.06 && m[l] < 0.5 * m[otro(l)]) r[l].push(i);
  }
  return r;
}

/** Repeticiones de sentadilla según cuánto baja la cadera. */
export function repeticiones(cuadros) {
  const cadY = cuadros.map((c) => medio(c.puntos[23], c.puntos[24]).y);
  const pierna = percentil(cuadros.map((c, i) => medio(c.puntos[27], c.puntos[28]).y - cadY[i]), 0.9);
  const arriba = percentil(cadY, 0.1);
  const bajada = cadY.map((y) => (y - arriba) / pierna);
  const reps = [];
  let actual = null;
  bajada.forEach((b, i) => {
    if (!actual && b > 0.1) actual = [];
    if (actual) {
      if (b < 0.05) { reps.push(actual); actual = null; } else actual.push(i);
    }
  });
  if (actual) reps.push(actual);
  const buenas = reps.filter((r) => r.length >= 3);
  const fondos = buenas.map((r) => {
    const max = Math.max(...r.map((i) => bajada[i]));
    return r.filter((i) => bajada[i] >= 0.85 * max);
  });
  // La desviación de la rodilla se mide a media bajada. Muy abajo, el muslo apunta a la
  // cámara y el ángulo en 2D se dispara aunque la rodilla esté bien.
  const medios = buenas.map((r) => r.filter((i) => bajada[i] >= 0.08 && bajada[i] <= 0.22)).filter((r) => r.length >= 2);
  return { fondos, medios, dePie: bajada.flatMap((b, i) => (b < 0.04 ? [i] : [])), pierna };
}

const invalido = (motivo) => ({ valido: false, motivo });

export function analizar(cuadros, actividad, aspecto = 1) {
  const todos = preparar(cuadros, aspecto);
  const conCuerpo = todos.filter((c) => c.puntos);
  if (conCuerpo.length < 10) return invalido('No pude ver el cuerpo en el video. Prueba con más luz y con el cuerpo completo en la imagen.');

  const ancho = anchoRelativo(conCuerpo.map((c) => c.puntos));
  if (actividad.vista === 'frente' && ancho < 0.55) return invalido('Este video parece grabado de lado o en diagonal. Para esta prueba hace falta verte de frente o de espaldas.');
  if (actividad.vista === 'lado' && ancho > 0.45) return invalido('Este video parece grabado de frente o en diagonal. Para esta prueba hace falta verte de lado.');

  // De lado basta con la pierna que mejor se ve.
  const vis = (l) => mediana(conCuerpo.map((c) => Math.min(...PIERNA(l).map((i) => c.puntos[i].v))));
  const cercano = vis('izq') >= vis('der') ? 'izq' : 'der';
  const necesarios = actividad.vista === 'lado' ? PIERNA(cercano) : [...PIERNA('izq'), ...PIERNA('der')];
  const buenos = conCuerpo.filter((c) => seVe(c.puntos, necesarios));
  const calidad = buenos.length / todos.length;
  if (calidad < 0.4 || buenos.length < 10) return invalido('Las piernas se ven completas en muy pocas partes del video. Aleja el teléfono para que entren desde la cabeza hasta los pies.');

  const medir = { sentadilla: actividad.vista === 'lado' ? sentadillaLado : sentadillaFrente, pasos: actividad.vista === 'lado' ? pasosLado : pasosFrente }[actividad.tipo];
  const r = medir(buenos, cercano);
  return r.valido ? { ...r, calidad } : r;
}

function sentadillaFrente(c) {
  const { fondos, medios, dePie, pierna } = repeticiones(c);
  if (!fondos.length || !medios.length) return invalido('No encontré ninguna sentadilla. Empieza de pie, baja despacio y vuelve a subir.');
  // De frente, las rodillas se abren o cierran más o menos en espejo. Si en conjunto se van
  // hacia un lado de la imagen, la cámara estaba en diagonal.
  const corrida = (l) => {
    const m = (is) => mediana(is.map((i) => c[i].puntos[P.rodilla[l]].x - c[i].puntos[P.tobillo[l]].x));
    return (m(fondos.flat()) - (dePie.length ? m(dePie) : 0)) / pierna;
  };
  if (Math.abs(corrida('izq') + corrida('der')) / 2 > 0.09) return invalido('La cámara parece estar en diagonal. Ponla justo de frente a ti y repite.');
  const medidas = {};
  const media = medios.flat();
  const abajo = fondos.flat();
  for (const l of LADOS) {
    const angulos = media.map((i) => anguloFrontal(c[i].puntos, l));
    const peor = media[angulos.indexOf(Math.max(...angulos))];
    medidas[`frontal_${l}`] = {
      valor: mediana(medios.map((f) => mediana(f.map((i) => anguloFrontal(c[i].puntos, l))))),
      dePie: dePie.length ? mediana(dePie.map((i) => anguloFrontal(c[i].puntos, l))) : null,
      t: c[peor].t,
    };
  }
  // Desvío de la cadera hacia un lado, comparado con estar de pie. Positivo = hacia su izquierda.
  const desvio = (i) => {
    const p = c[i].puntos;
    const haciaIzq = Math.sign(p[23].x - p[24].x);
    return ((medio(p[23], p[24]).x - medio(p[27], p[28]).x) * haciaIzq) / pierna;
  };
  if (dePie.length) {
    medidas.desvio_cadera = {
      valor: (mediana(abajo.map(desvio)) - mediana(dePie.map(desvio))) * 100,
      t: c[fondos[0][Math.floor(fondos[0].length / 2)]].t,
    };
  }
  return { valido: true, repeticiones: fondos.length, medidas };
}

function sentadillaLado(c, l) {
  const { fondos } = repeticiones(c);
  if (!fondos.length) return invalido('No encontré ninguna sentadilla. Empieza de pie, baja despacio y vuelve a subir.');
  const abajo = fondos.flat();
  const flexion = (i) => doblez(...PIERNA(l).map((k) => c[i].puntos[k]));
  const t = c[fondos[0][Math.floor(fondos[0].length / 2)]].t;
  return {
    valido: true,
    repeticiones: fondos.length,
    medidas: {
      flexion_rodilla: { valor: mediana(abajo.map(flexion)), t },
      tronco_adelante: { valor: mediana(abajo.map((i) => Math.abs(inclinacionTronco(c[i].puntos)))), t },
    },
  };
}

function pasosFrente(c) {
  const ap = apoyos(c);
  const pasos = { izq: tramos(ap.izq).filter((x) => x.length >= 2), der: tramos(ap.der).filter((x) => x.length >= 2) };
  if (pasos.izq.length < 2 || pasos.der.length < 2) return invalido('No pude distinguir suficientes pasos. Deja el teléfono quieto y apoyado, y da al menos 4 a 6 pasos.');
  const medidas = {};
  const haciaApoyo = {};
  for (const l of LADOS) {
    const cs = pasos[l].flat();
    const angulos = cs.map((i) => anguloFrontal(c[i].puntos, l));
    const valor = mediana(angulos);
    const extremo = valor >= 0 ? Math.max(...angulos) : Math.min(...angulos);
    medidas[`frontal_${l}`] = { valor, t: c[cs[angulos.indexOf(extremo)]].t };
    haciaApoyo[l] = mediana(cs.map((i) => {
      const p = c[i].puntos;
      return inclinacionTronco(p) * Math.sign(p[P.cadera[l]].x - p[P.cadera[otro(l)]].x);
    }));
  }
  // Promediar ambos lados cancela un teléfono torcido.
  medidas.balanceo = { valor: (haciaApoyo.izq + haciaApoyo.der) / 2, t: medidas.frontal_izq.t };
  // Esto no se puede separar de un teléfono torcido; se avisa en el resultado.
  medidas.inclinacion_fija = { valor: (haciaApoyo.izq - haciaApoyo.der) / 2, t: medidas.frontal_izq.t };
  return { valido: true, repeticiones: pasos.izq.length + pasos.der.length, medidas };
}

function pasosLado(c) {
  const cruces = [];
  let signo = 0;
  for (const { t, puntos: p } of c) {
    const s = (p[27].x - p[28].x) / largoPierna(p, 'izq');
    if (Math.abs(s) < 0.15) continue;
    if (signo && Math.sign(s) !== signo) cruces.push(t);
    signo = Math.sign(s);
  }
  if (cruces.length < 3) return invalido('No pude contar suficientes pasos. Camina de lado a la cámara, al menos 4 a 6 pasos.');
  const t = c[Math.floor(c.length / 2)].t;
  return {
    valido: true,
    repeticiones: cruces.length,
    medidas: {
      cadencia: { valor: (60 * (cruces.length - 1)) / (cruces.at(-1) - cruces[0]), t },
      tronco_adelante: { valor: mediana(c.map((x) => Math.abs(inclinacionTronco(x.puntos)))), t },
    },
  };
}
