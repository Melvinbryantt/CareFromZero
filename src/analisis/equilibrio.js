// Cuánto aguanta en una pierna, de frente. Mide tiempo, no temblor: para eso una cámara no basta (docs/que-mide-la-camara.md).
import { P, otro, distancia, mediana } from './geometria.js';

export const TOPE = 30; // segundos: aguantar más no cambia lo que se dice
const LADOS = ['izq', 'der'];
const invalido = (motivo) => ({ valido: false, motivo });

/** c: cuadros ya preparados y con cuerpo. → medidas aguanta_izq y aguanta_der: segundos apoyado solo en esa pierna. */
export function medirEquilibrio(c) {
  const vistos = c.filter(({ puntos: p }) => [23, 24, 27, 28].every((i) => p[i].v >= 0.5));
  if (vistos.length < 10) return invalido('Tus piernas no se ven completas. Aleja el teléfono hasta que se vean tu cabeza y tus pies.');
  const largo = mediana(vistos.map(({ puntos: p }) => Math.max(distancia(p[23], p[27]), distancia(p[24], p[28]))));
  const altura = ({ puntos: p }) => (p[27].y - p[28].y) / largo; // positivo: el pie derecho está más alto
  // Con los dos pies en el suelo, un teléfono torcido también da diferencia: se resta.
  const base = mediana(vistos.filter((x) => x.t - vistos[0].t < 1.5).map(altura));
  const suelo = Math.abs(base) < 0.08 ? base : 0;

  const ratos = [];
  let actual = null;
  for (const x of vistos) {
    const d = altura(x) - suelo;
    const apoyo = d > 0.05 ? 'izq' : d < -0.05 ? 'der' : null;
    const pie = apoyo && x.puntos[P.tobillo[apoyo]];
    // Se acaba al tocar el suelo, al dar un salto o si se deja de ver medio segundo.
    const sigue = actual && apoyo === actual.lado && x.t - actual.fin < 0.5 && distancia(pie, actual.pie) < 0.15 * largo;
    if (sigue) actual.fin = x.t;
    else if (apoyo) { actual = { lado: apoyo, ini: x.t, fin: x.t, pie }; ratos.push(actual); } else actual = null;
  }
  const medidas = {}; let repeticiones = 0;
  for (const l of LADOS) {
    const suyos = ratos.filter((r) => r.lado === l && r.fin - r.ini >= 1);
    if (!suyos.length) continue;
    repeticiones += suyos.length;
    const m = suyos.reduce((a, b) => (b.fin - b.ini > a.fin - a.ini ? b : a));
    medidas[`aguanta_${l}`] = { valor: Math.min(TOPE, m.fin - m.ini), t: (m.ini + m.fin) / 2 };
  }
  const piernas = LADOS.filter((l) => medidas[`aguanta_${l}`]);
  if (!piernas.length) return invalido('No vi que levantaras un pie al menos 1 segundo. Empieza con los dos pies en el suelo y luego levanta uno.');
  return { valido: true, repeticiones, medidas, falta: piernas.length === 2 ? null : otro(piernas[0]) };
}
