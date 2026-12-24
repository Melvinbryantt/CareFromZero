// Convierte los puntos del cuerpo de un video en medidas.
// Entrada: cuadros = [{ t: segundos, puntos: [{x, y, visibility}] | null }] con x,y de 0 a 1.
import {
  P, otro, medio, distancia, mediana, percentil,
  doblez, anguloFrontal, inclinacionTronco, caidaCadera, anchoRelativo,
} from './geometria.js';
import { medirMovilidad } from './movilidad.js';
import { medirEquilibrio } from './equilibrio.js';
import { suavizar, sinSaltos } from './filtro.js';

const LADOS = ['izq', 'der'];
const VISIBLE = 0.5;
const PIERNA = (l) => [P.cadera[l], P.rodilla[l], P.tobillo[l]];

const CORTE = 4; // Hz: deja pasar el movimiento de caminar y quita el temblor del detector

export function preparar(cuadros, aspecto) {
  const base = cuadros.map((c) => ({
    t: c.t,
    puntos: c.puntos?.map((p) => ({ x: p.x * aspecto, y: p.y, v: p.visibility ?? 1 })) ?? null,
  }));
  // Se limpia cada rato seguido por separado: donde no se vio el cuerpo no se inventa nada.
  const ratos = [];
  base.forEach((c, i) => {
    if (!c.puntos) return;
    const u = ratos.at(-1);
    if (u && u.at(-1) === i - 1 && c.t - base[i - 1].t < 0.2) u.push(i); else ratos.push([i]);
  });
  for (const r of ratos) {
    if (r.length < 4) continue;
    const porSegundo = (r.length - 1) / (base[r.at(-1)].t - base[r[0]].t);
    for (let k = 0; k < base[r[0]].puntos.length; k++) {
      for (const eje of ['x', 'y']) {
        const limpio = suavizar(sinSaltos(r.map((i) => base[i].puntos[k][eje]), 0.015), porSegundo, CORTE);
        r.forEach((i, j) => { base[i].puntos[k][eje] = limpio[j]; });
      }
    }
  }
  return base;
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

/** estatura: en cm, si la persona la dio. Es la única regla que hay en la imagen: sin ella no hay velocidad. */
export function analizar(cuadros, actividad, aspecto = 1, estatura = null) {
  const todos = preparar(cuadros, aspecto);
  const conCuerpo = todos.filter((c) => c.puntos);
  if (conCuerpo.length < 10) return invalido('No pude ver el cuerpo en el video. Graba con más luz y deja que se vea todo tu cuerpo.');

  const ancho = anchoRelativo(conCuerpo.map((c) => c.puntos));
  if (actividad.vista === 'frente' && ancho < 0.55) return invalido('En este video no estás de frente al teléfono. Repítelo mirando justo hacia él, o justo de espaldas.');
  if (actividad.vista === 'lado' && ancho > 0.45) return invalido('En este video no estás de lado al teléfono. Repítelo poniéndote justo de lado.');

  if (actividad.tipo === 'movilidad') {
    const r = medirMovilidad(conCuerpo, actividad.mide);
    return r.valido ? { ...r, calidad: conCuerpo.length / todos.length } : r;
  }

  if (actividad.tipo === 'equilibrio') {
    const r = medirEquilibrio(conCuerpo);
    return r.valido ? { ...r, calidad: conCuerpo.length / todos.length } : r;
  }

  // De lado basta con la pierna que mejor se ve.
  const vis = (l) => mediana(conCuerpo.map((c) => Math.min(...PIERNA(l).map((i) => c.puntos[i].v))));
  const cercano = vis('izq') >= vis('der') ? 'izq' : 'der';
  const necesarios = actividad.vista === 'lado' ? PIERNA(cercano) : [...PIERNA('izq'), ...PIERNA('der')];
  const buenos = conCuerpo.filter((c) => seVe(c.puntos, necesarios));
  const calidad = buenos.length / todos.length;
  if (calidad < 0.4 || buenos.length < 10) return invalido('Tus piernas no se ven completas. Aleja el teléfono hasta que se vean tu cabeza y tus pies.');

  const medir = { sentadilla: actividad.vista === 'lado' ? sentadillaLado : sentadillaFrente, pasos: actividad.vista === 'lado' ? pasosLado : pasosFrente }[actividad.tipo];
  const r = medir(buenos, cercano, estatura);
  return r.valido ? { ...r, calidad } : r;
}

function sentadillaFrente(c) {
  const { fondos, medios, dePie, pierna } = repeticiones(c);
  if (!fondos.length || !medios.length) return invalido('No vi ninguna sentadilla. Empieza de pie, baja despacio y vuelve a subir.');
  // De frente, las rodillas se abren o cierran más o menos en espejo. Si en conjunto se van
  // hacia un lado de la imagen, la cámara estaba en diagonal.
  const corrida = (l) => {
    const m = (is) => mediana(is.map((i) => c[i].puntos[P.rodilla[l]].x - c[i].puntos[P.tobillo[l]].x));
    return (m(fondos.flat()) - (dePie.length ? m(dePie) : 0)) / pierna;
  };
  if (Math.abs(corrida('izq') + corrida('der')) / 2 > 0.09) return invalido('El teléfono no estaba justo de frente a ti. Muévelo y repite el video.');
  const medidas = {};
  const media = medios.flat();
  const abajo = fondos.flat();
  for (const l of LADOS) {
    const angulos = media.map((i) => anguloFrontal(c[i].puntos, l));
    const peor = media[angulos.indexOf(Math.max(...angulos))];
    const porVez = medios.map((f) => mediana(f.map((i) => anguloFrontal(c[i].puntos, l))));
    medidas[`frontal_${l}`] = {
      valor: mediana(porVez), porVez,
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
    // Tronco hacia un lado al bajar. Positivo = hacia su izquierda. Restar lo de pie cancela un teléfono torcido.
    const ladeo = (i) => inclinacionTronco(c[i].puntos) * Math.sign(c[i].puntos[23].x - c[i].puntos[24].x);
    const recto = mediana(dePie.map(ladeo));
    const porVez = fondos.map((f) => mediana(f.map(ladeo)) - recto);
    medidas.tronco_lado = { valor: mediana(porVez), porVez, t: medidas.desvio_cadera.t };
  }
  return { valido: true, repeticiones: fondos.length, medidas };
}

function sentadillaLado(c, l) {
  const { fondos, dePie, pierna } = repeticiones(c);
  if (!fondos.length) return invalido('No vi ninguna sentadilla. Empieza de pie, baja despacio y vuelve a subir.');
  const abajo = fondos.flat();
  const flexion = (i) => doblez(...PIERNA(l).map((k) => c[i].puntos[k]));
  const t = c[fondos[0][Math.floor(fondos[0].length / 2)]].t;
  // Talón: cuánto sube respecto a la punta del pie, comparado con estar de pie.
  const pie = [P.talon[l], P.punta[l]];
  const alza = (i) => ((c[i].puntos[pie[1]].y - c[i].puntos[pie[0]].y) / pierna) * 100;
  const conPie = (is) => is.filter((i) => seVe(c[i].puntos, pie));
  const plano = conPie(dePie);
  const porVez = plano.length ? fondos.map(conPie).filter((f) => f.length).map((f) => mediana(f.map(alza)) - mediana(plano.map(alza))) : [];
  return {
    valido: true,
    repeticiones: fondos.length,
    medidas: {
      flexion_rodilla: { valor: mediana(abajo.map(flexion)), t, lado: l },
      tronco_adelante: { valor: mediana(abajo.map((i) => Math.abs(inclinacionTronco(c[i].puntos)))), t },
      ...(porVez.length ? { talon: { valor: mediana(porVez), porVez, t } } : {}),
    },
  };
}

function pasosFrente(c) {
  const ap = apoyos(c);
  const pasos = { izq: tramos(ap.izq).filter((x) => x.length >= 2), der: tramos(ap.der).filter((x) => x.length >= 2) };
  if (pasos.izq.length < 2 || pasos.der.length < 2) return invalido('No vi suficientes pasos. Apoya el teléfono para que no se mueva y da 6 pasos o más.');
  const medidas = {};
  const haciaApoyo = {};
  const caida = {};
  for (const l of LADOS) {
    const cs = pasos[l].flat();
    const angulos = cs.map((i) => anguloFrontal(c[i].puntos, l));
    // Un valor por paso: así un solo paso raro no cambia el resultado.
    const porVez = pasos[l].map((paso) => mediana(paso.map((i) => anguloFrontal(c[i].puntos, l))));
    const valor = mediana(porVez);
    const extremo = valor >= 0 ? Math.max(...angulos) : Math.min(...angulos);
    medidas[`frontal_${l}`] = { valor, porVez, t: c[cs[angulos.indexOf(extremo)]].t };
    const porPaso = (f) => pasos[l].map((paso) => mediana(paso.map((i) => f(c[i].puntos))));
    haciaApoyo[l] = porPaso((p) => inclinacionTronco(p) * Math.sign(p[P.cadera[l]].x - p[P.cadera[otro(l)]].x));
    caida[l] = porPaso((p) => caidaCadera(p, l));
  }
  // Un teléfono torcido suma en un lado y resta en el otro: promediar ambos lo cancela.
  const sinTorcer = ({ izq, der }) => {
    const torcido = (mediana(izq) - mediana(der)) / 2;
    return { valor: (mediana(izq) + mediana(der)) / 2, porVez: [...izq.map((v) => v - torcido), ...der.map((v) => v + torcido)], t: medidas.frontal_izq.t };
  };
  medidas.balanceo = sinTorcer(haciaApoyo);
  medidas.caida_cadera = sinTorcer(caida);
  // Esto no se puede separar de un teléfono torcido; se avisa en el resultado.
  medidas.inclinacion_fija = { valor: (mediana(haciaApoyo.izq) - mediana(haciaApoyo.der)) / 2, t: medidas.frontal_izq.t };
  return { valido: true, repeticiones: pasos.izq.length + pasos.der.length, medidas };
}

/** Diferencia entre los pasos de una pierna y los de la otra, en % de lo que dura un paso. */
function ritmoDesigual(c, cruces) {
  // Se pisa cuando los pies están más separados. El cruce de las piernas no sirve: cojeando, cae siempre a mitad de camino.
  const pisadas = cruces.slice(1).map((fin, i) => c.filter((x) => x.t > cruces[i] && x.t < fin)
    .map((x) => ({ t: x.t, s: Math.abs(x.puntos[27].x - x.puntos[28].x) }))
    .reduce((m, x) => (x.s > m.s ? x : m), { s: -1 }).t);
  if (pisadas.some((t) => t == null)) return null;
  const dura = pisadas.slice(1).map((t, i) => t - pisadas[i]);
  // Pasos de menos de 0,25 s no son reales: el detector confundió las piernas.
  if (dura.length < 4 || dura.some((d) => d < 0.25)) return null;
  const [a, b] = [0, 1].map((r) => mediana(dura.filter((_, i) => i % 2 === r)));
  return (Math.abs(a - b) / ((a + b) / 2)) * 100;
}

/** Del hombro al tobillo hay unas 0,78 veces la estatura (tablas de Drillis y Contini). */
const HOMBRO_TOBILLO = 0.78;

/** Metros por segundo al cruzar de lado, o null si no se puede saber. El teléfono tiene que estar quieto. */
export function velocidad(c, estatura) {
  if (!estatura) return null;
  const alto = ({ puntos: p }) => Math.max(p[27].y, p[28].y) - medio(p[11], p[12]).y;
  const x = ({ puntos: p }) => medio(p[23], p[24]).x;
  const ratos = [];
  for (let i = 7; i < c.length - 7; i++) {
    const [a, b] = [c[i - 7], c[i + 7]];
    const dt = b.t - a.t;
    if (dt > 1.5) continue; // faltan cuadros en medio
    const porMetro = mediana(c.slice(i - 7, i + 8).map(alto)) / ((HOMBRO_TOBILLO * estatura) / 100);
    if (porMetro > 0) ratos.push({ v: (x(b) - x(a)) / porMetro / dt, porMetro });
  }
  // Si se ve cada vez más grande o más chico, no cruza: se acerca o se aleja, y la cuenta no vale.
  const tam = ratos.map((r) => r.porMetro);
  if (ratos.length < 15 || percentil(tam, 0.9) > 1.3 * percentil(tam, 0.1)) return null;
  // Fuera los ratos parado o dándose la vuelta.
  const rapido = percentil(ratos.map((r) => Math.abs(r.v)), 0.9);
  const v = mediana(ratos.map((r) => Math.abs(r.v)).filter((q) => q > 0.5 * rapido));
  return v >= 0.2 && v <= 3 ? v : null; // en una cinta no avanza en la imagen
}

function pasosLado(c, l, estatura) {
  const cruces = [];
  let signo = 0;
  let ultimo = 0; // última vez que las piernas estaban claramente separadas
  for (const { t, puntos: p } of c) {
    const s = (p[27].x - p[28].x) / largoPierna(p, 'izq');
    if (Math.abs(s) < 0.15) continue;
    if (signo && Math.sign(s) !== signo) cruces.push((ultimo + t) / 2);
    signo = Math.sign(s);
    ultimo = t;
  }
  if (cruces.length < 3) return invalido('No vi suficientes pasos. Cruza por delante del teléfono dando 6 pasos o más.');
  const t = c[Math.floor(c.length / 2)].t;
  // La pierna cercana, solo mientras camina: lo más doblada (en el aire) y lo más estirada (apoyada).
  const andando = c.filter((x) => x.t >= cruces[0] && x.t <= cruces.at(-1));
  const flexion = andando.map((x) => doblez(...PIERNA(l).map((k) => x.puntos[k])));
  const cuando = (v) => andando[flexion.reduce((m, f, i) => (Math.abs(f - v) < Math.abs(flexion[m] - v) ? i : m), 0)].t;
  const dobla = percentil(flexion, 0.93); const estira = percentil(flexion, 0.1);
  const desigual = ritmoDesigual(c, cruces);
  const rapidez = velocidad(andando, estatura);
  return {
    valido: true,
    repeticiones: cruces.length,
    medidas: {
      rodilla_dobla: { valor: dobla, t: cuando(dobla), lado: l },
      rodilla_estira: { valor: estira, t: cuando(estira), lado: l },
      ...(desigual == null ? {} : { ritmo_desigual: { valor: desigual, t } }),
      ...(rapidez == null ? {} : { velocidad: { valor: rapidez, t } }),
      cadencia: { valor: (60 * (cruces.length - 1)) / (cruces.at(-1) - cruces[0]), t },
      tronco_adelante: { valor: mediana(c.map((x) => Math.abs(inclinacionTronco(x.puntos)))), t },
    },
  };
}
