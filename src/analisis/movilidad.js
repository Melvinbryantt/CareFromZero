// Pruebas de movilidad, siempre de lado: cuánto se dobla cada tobillo, rodilla y cadera, y si una pierna llega menos que la otra.
import { P, otro, medio, distancia, mediana, percentil, doblez } from './geometria.js';

const LADOS = ['izq', 'der'];
const grados = (r) => (r * 180) / Math.PI;
const invalido = (motivo) => ({ valido: false, motivo });
const seVe = (p, indices) => indices.every((i) => p[i].v >= 0.5);

/** Hacia dónde mira en la imagen, en cada cuadro: 1 derecha, -1 izquierda, 0 no está claro. */
export function miradas(c) {
  const una = c.map(({ puntos: p }) => (p[0].x - medio(p[7], p[8]).x) / (distancia(medio(p[11], p[12]), medio(p[23], p[24])) || 1));
  return una.map((_, i) => {
    const v = mediana(una.slice(Math.max(0, i - 7), i + 8));
    return Math.abs(v) < 0.03 ? 0 : Math.sign(v);
  });
}
/** Si mira hacia la derecha de la imagen, la pierna que queda cerca del teléfono es la derecha. */
export const piernaCerca = (mira) => (mira > 0 ? 'der' : mira < 0 ? 'izq' : null);

/** Tibia respecto a la vertical, hacia donde mira la persona. */
export const tibia = (p, l, mira) => grados(Math.atan2((p[P.rodilla[l]].x - p[P.tobillo[l]].x) * mira, p[P.tobillo[l]].y - p[P.rodilla[l]].y));
export const dobleces = {
  rodilla: (p, l) => doblez(p[P.cadera[l]], p[P.rodilla[l]], p[P.tobillo[l]]),
  cadera: (p, l) => doblez(p[P.hombro[l]], p[P.cadera[l]], p[P.rodilla[l]]),
};

/** Cada vez que llega arriba del todo. valores: [{ t, v }] en orden. → [{ v, t }] */
function veces(valores, minimo) {
  if (valores.length < 6) return [];
  const v = valores.map((x) => x.v);
  const [bajo, alto] = [percentil(v, 0.1), percentil(v, 0.97)];
  if (alto - bajo < minimo) return [];
  const grupos = [];
  let previo = null;
  for (const x of valores) {
    if (x.v > bajo + 0.6 * (alto - bajo)) {
      if (previo && x.t - previo.t < 0.35) grupos.at(-1).push(x); else grupos.push([x]);
      previo = x;
    }
  }
  // Menos de 0,2 s arriba no es una repetición: es un salto del detector.
  return grupos.filter((g) => g.length >= 3).map((g) => {
    const tope = percentil(g.map((x) => x.v), 0.9);
    return { v: tope, t: g.reduce((m, x) => (Math.abs(x.v - tope) < Math.abs(m.v - tope) ? x : m)).t };
  });
}

/** Cuánto está torcido el teléfono: al darse la vuelta, la postura cambia de lado en la imagen y el teléfono no. */
function torcido(c, mira) {
  const de = (s) => c.filter(({ puntos: p }, i) => mira[i] === s && LADOS.every((l) => dobleces.rodilla(p, l) < 25))
    .map(({ puntos: p }) => { const [a, h] = [medio(p[27], p[28]), medio(p[11], p[12])]; return grados(Math.atan2(h.x - a.x, a.y - h.y)); });
  const [d, i] = [de(1), de(-1)];
  return d.length >= 8 && i.length >= 8 ? (mediana(d) + mediana(i)) / 2 : 0;
}

/** c: cuadros ya preparados y con cuerpo. que: 'tobillo' | 'rodilla' | 'cadera' */
export function medirMovilidad(c, que) {
  const mira = miradas(c);
  const giro = que === 'tobillo' ? torcido(c, mira) : 0;
  const medidas = {}; let repeticiones = 0; let vistos = 0; let alzados = 0;
  for (const l of LADOS) {
    const puntos = [P.cadera[l], P.rodilla[l], P.tobillo[l], ...(que === 'cadera' ? [P.hombro[l]] : [])];
    const suyos = c.map((x, i) => ({ ...x, mira: mira[i] })).filter((x) => piernaCerca(x.mira) === l && seVe(x.puntos, puntos));
    vistos += suyos.length;
    let sirven = suyos;
    if (que === 'tobillo') {
      const largo = (p) => distancia(p[P.cadera[l]], p[P.rodilla[l]]) + distancia(p[P.rodilla[l]], p[P.tobillo[l]]);
      const alza = (p) => ((p[P.punta[l]].y - p[P.talon[l]].y) / largo(p)) * 100;
      const conPie = suyos.filter((x) => seVe(x.puntos, [P.talon[l], P.punta[l]]));
      const plano = mediana(conPie.filter((x) => dobleces.rodilla(x.puntos, l) < 25).map((x) => alza(x.puntos)));
      // Solo vale con el talón en el suelo y si la pierna cercana es la de delante.
      alzados += conPie.filter((x) => alza(x.puntos) - plano > 5).length;
      sirven = conPie.filter(({ puntos: p, mira: m }) => !(alza(p) - plano > 5) && (p[P.tobillo[l]].x - p[P.tobillo[otro(l)]].x) * m > -0.1 * largo(p));
    }
    if (que !== 'tobillo') {
      // La otra pierna sostiene el cuerpo: si la cadera baja, es una sentadilla y no esta prueba.
      const alto = (p) => Math.max(p[27].y, p[28].y) - medio(p[23], p[24]).y;
      const dePie = percentil(suyos.map((x) => alto(x.puntos)), 0.9);
      sirven = suyos.filter((x) => alto(x.puntos) > 0.85 * dePie);
    }
    const valor = { tobillo: (x) => tibia(x.puntos, l, x.mira) - giro * x.mira, rodilla: (x) => dobleces.rodilla(x.puntos, l), cadera: (x) => dobleces.cadera(x.puntos, l) }[que];
    const serie = sirven.map((x) => ({ t: x.t, v: valor(x) }));
    const reps = veces(serie, { tobillo: 10, rodilla: 30, cadera: 30 }[que]);
    if (!reps.length) continue;
    repeticiones += reps.length;
    const mejores = [...reps].sort((a, b) => b.v - a.v).slice(0, 3);
    const m = mediana(mejores.map((x) => x.v));
    medidas[`${{ tobillo: 'tobillo', rodilla: 'dobla', cadera: 'sube' }[que]}_${l}`] = { valor: m, t: mejores.reduce((a, b) => (Math.abs(b.v - m) < Math.abs(a.v - m) ? b : a)).t };
    if (que === 'rodilla') {
      const recta = percentil(serie.map((x) => x.v), 0.1);
      medidas[`recta_${l}`] = { valor: recta, t: serie.reduce((a, b) => (Math.abs(b.v - recta) < Math.abs(a.v - recta) ? b : a)).t };
    }
  }
  if (!repeticiones) {
    if (alzados > 10) return invalido('Levantaste el talón. Repite el video llevando la rodilla solo hasta donde el talón siga en el suelo.');
    return vistos < 10 ? invalido('No vi bien tus piernas de lado. Ponte justo de lado, y que se vean tu cabeza y tus pies.')
      : invalido('No vi el movimiento. Hazlo despacio y con la pierna que queda más cerca del teléfono.');
  }
  const piernas = LADOS.filter((l) => Object.keys(medidas).some((k) => k.endsWith(l)));
  return { valido: true, repeticiones, medidas, falta: piernas.length === 2 ? null : otro(piernas[0]) };
}
