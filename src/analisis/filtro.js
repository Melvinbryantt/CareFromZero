// Limpia los puntos antes de medir, como hacen los programas de biomecánica (Sports2D, Pose2Sim):
// primero quita saltos sueltos (filtro de Hampel) y después suaviza sin retrasar el movimiento
// (Butterworth de ida y vuelta). El código es propio; no copia el de esos proyectos.
import { mediana } from './geometria.js';

/** Un valor que se aleja mucho de sus 6 vecinos es un fallo del detector: se cambia por la mediana. */
export function sinSaltos(x, minimo = 0) {
  return x.map((v, i) => {
    const cerca = x.slice(Math.max(0, i - 3), i + 4);
    const m = mediana(cerca);
    const normal = 3 * 1.4826 * mediana(cerca.map((q) => Math.abs(q - m)));
    return Math.abs(v - m) > Math.max(normal, minimo) ? m : v;
  });
}

/** corte y porSegundo en Hz. */
export function suavizar(x, porSegundo, corte) {
  if (x.length < 4 || corte >= porSegundo / 2) return x;
  const k = Math.tan((Math.PI * corte) / porSegundo);
  const n = 1 / (1 + Math.SQRT2 * k + k * k);
  const b0 = k * k * n; const a1 = 2 * (k * k - 1) * n; const a2 = (1 - Math.SQRT2 * k + k * k) * n;
  const pasar = (e) => {
    let [x1, x2, y1, y2] = [e[0], e[0], e[0], e[0]];
    return e.map((v) => { const y = b0 * (v + 2 * x1 + x2) - a1 * y1 - a2 * y2; [x2, x1, y2, y1] = [x1, v, y1, y]; return y; });
  };
  // Alarga los extremos en espejo para que el principio y el final no se deformen.
  const m = Math.min(x.length - 1, 12);
  const largo = [...Array.from({ length: m }, (_, i) => 2 * x[0] - x[m - i]), ...x, ...Array.from({ length: m }, (_, i) => 2 * x.at(-1) - x.at(-2 - i))];
  return pasar(pasar(largo).reverse()).reverse().slice(m, m + x.length);
}
