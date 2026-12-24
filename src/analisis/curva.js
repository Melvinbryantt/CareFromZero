// Los ángulos de todo el video, cuadro por cuadro, para enseñarlos sobre la imagen y en una gráfica.
import { P, anguloFrontal } from './geometria.js';
import { preparar } from './analisis.js';
import { miradas, piernaCerca, tibia, dobleces } from './movilidad.js';

/**
 * → [{ t, angulos: [{ clave, lado, punto, v }] }]. clave: 'desvio' | 'rodilla' | 'cadera' | 'tobillo'.
 * De frente, las dos rodillas; de lado, solo la pierna que queda cerca. Sin cuerpo, angulos está vacío.
 */
export function curva(cuadros, vista, aspecto = 1) {
  const todos = preparar(cuadros, aspecto);
  const con = todos.filter((c) => c.puntos);
  const mira = new Map(miradas(con).map((m, i) => [con[i], m]));
  return todos.map((c) => {
    if (!c.puntos) return { t: c.t, angulos: [] };
    const p = c.puntos;
    const visto = (...k) => k.every((i) => p[i].v >= 0.5);
    if (vista === 'frente') {
      return { t: c.t, angulos: ['izq', 'der'].filter((l) => visto(P.cadera[l], P.rodilla[l], P.tobillo[l]))
        .map((l) => ({ clave: 'desvio', lado: l, punto: P.rodilla[l], v: anguloFrontal(p, l) })) };
    }
    const m = mira.get(c); const l = piernaCerca(m);
    if (!l || !visto(P.cadera[l], P.rodilla[l], P.tobillo[l])) return { t: c.t, angulos: [] };
    return { t: c.t, angulos: [
      { clave: 'rodilla', lado: l, punto: P.rodilla[l], v: dobleces.rodilla(p, l) },
      ...(visto(P.hombro[l]) ? [{ clave: 'cadera', lado: l, punto: P.cadera[l], v: dobleces.cadera(p, l) }] : []),
      { clave: 'tobillo', lado: l, punto: P.tobillo[l], v: tibia(p, l, m) },
    ] };
  });
}
