// Un solo video con varios movimientos: encuentra dónde está cada uno y lo analiza por separado.
import { ACTIVIDADES } from '../datos/actividades.js';
import { P, medio, distancia, mediana, percentil } from './geometria.js';
import { analizar, preparar } from './analisis.js';

const act = (id) => ACTIVIDADES.find((a) => a.id === id);

/** Junta cuadros seguidos con la misma clave. Los huecos (null) cortos no cortan el tramo. */
function tramosDe(c, clave, hueco = 1) {
  const r = [];
  c.forEach((x, i) => {
    const k = clave(i);
    if (k == null) return;
    const u = r.at(-1);
    if (u && u.k === k && x.t - c[u.fin].t <= hueco) u.fin = i;
    else r.push({ k, ini: i, fin: i });
  });
  return r;
}

/** Lo que cambia de posición la cadera en la imagen, en largos de pierna. Negativo = sube. */
function desnivel(c) {
  const y = (l) => mediana(l.map((x) => medio(x.puntos[23], x.puntos[24]).y));
  const pierna = mediana(c.map(({ puntos: p }) => Math.max(p[27].y, p[28].y) - medio(p[23], p[24]).y));
  return (y(c.slice(-5)) - y(c.slice(0, 5))) / pierna;
}

/**
 * → { partes: [{ id, desde, hasta, resultado }], motivos: [texto] }
 * motivos: sentadillas que se vieron pero no se pudieron medir.
 */
export function separar(cuadros, aspecto = 1, estatura = null) {
  const c = preparar(cuadros, aspecto).filter((x) => x.puntos);
  const partes = []; const motivos = [];
  if (c.length < 10) return { partes, motivos };
  const cerca = (i, n) => c.slice(Math.max(0, i - n), i + n + 1);
  const hombros = (p) => Math.abs(p[11].x - p[12].x);
  const tronco = (p) => distancia(medio(p[11], p[12]), medio(p[23], p[24])) || 1;

  const vista = c.map((_, i) => {
    const v = mediana(cerca(i, 7).map(({ puntos: p }) => hombros(p) / tronco(p)));
    return v > 0.55 ? 'frente' : v < 0.45 ? 'lado' : null;
  });
  // Los dos pies quietos: así una sentadilla no se confunde con un paso.
  const quieto = c.map((_, i) => {
    const l = cerca(i, 4); const [a, b] = [l[0].puntos, l.at(-1).puntos];
    return [27, 28].every((k) => distancia(a[k], b[k]) < 0.15 * tronco(b));
  });

  const probar = (id, ini, fin) => {
    const desde = c[ini].t; const hasta = c[fin].t;
    const resultado = analizar(cuadros.filter((x) => x.t >= desde && x.t <= hasta), act(id), aspecto, estatura);
    if (resultado.valido) partes.push({ id, desde, hasta, resultado });
    return resultado;
  };

  for (const { k, ini, fin } of tramosDe(c, (i) => vista[i])) {
    // Altura de la cadera sobre los pies. Se compara con el ancho de hombros o el tronco para que acercarse no cuente.
    const alto = [];
    for (let i = ini; i <= fin; i++) {
      const p = c[i].puntos;
      alto[i] = (Math.max(p[27].y, p[28].y) - medio(p[23], p[24]).y) / (k === 'frente' ? hombros(p) : tronco(p));
    }
    const dePie = percentil(alto.slice(ini, fin + 1), 0.8);
    const bajadas = tramosDe(c, (i) => (i >= ini && i <= fin && quieto[i] && alto[i] < 0.85 * dePie ? 1 : null), 0.2).filter((b) => b.fin - b.ini >= 2);
    const grupos = [];
    for (const b of bajadas) {
      const u = grupos.at(-1);
      const entre = u ? quieto.slice(u.fin, b.ini) : [];
      const sinPasos = u && entre.filter(Boolean).length >= 0.7 * entre.length; // el detector tiembla: no se exige todo
      if (sinPasos && c[b.ini].t - c[u.fin].t < 5) u.fin = b.fin; else grupos.push({ ini: b.ini, fin: b.fin });
    }
    let libre = ini;
    const ratos = [];
    for (const g of grupos) {
      // Incluye el rato de pie de antes y de después: es el punto de comparación.
      const [a, z] = [c[g.ini].t - 3, c[g.fin].t + 1.5];
      while (g.ini > libre && quieto[g.ini - 1] && c[g.ini - 1].t >= a) g.ini--;
      while (g.fin < fin && quieto[g.fin + 1] && c[g.fin + 1].t <= z) g.fin++;
      const r = probar(`sentadilla_${k}`, g.ini, g.fin);
      if (!r.valido) motivos.push(r.motivo);
      if (g.ini > libre) ratos.push([libre, g.ini - 1]);
      libre = g.fin + 1;
    }
    if (libre <= fin) ratos.push([libre, fin]);

    // Lo demás pueden ser pasos. Se corta al darse la vuelta: cambia la pierna cercana, o si va o viene.
    for (const [a, z] of ratos) {
      const sentido = (i) => {
        if (i < a || i > z) return null;
        if (k === 'frente') return Math.sign(mediana(cerca(i, 7).map((x) => x.puntos[23].x - x.puntos[24].x))) || null;
        const l = cerca(i, 7); const x = (q) => medio(q.puntos[P.cadera.izq], q.puntos[P.cadera.der]).x;
        const dx = (x(l.at(-1)) - x(l[0])) / tronco(c[i].puntos);
        return Math.abs(dx) > 0.3 ? Math.sign(dx) : null;
      };
      const cortes = tramosDe(c, sentido, Infinity);
      // Quien camina sin avanzar en la imagen (en una cinta) no tiene sentido: se prueba el rato entero.
      for (const s of cortes.length ? cortes : [{ k: 0, ini: a, fin: z }]) {
        if (k === 'lado') { probar('caminar_lado', s.ini, s.fin); continue; }
        const d = desnivel(c.slice(s.ini, s.fin + 1));
        // De espaldas y subiendo en la imagen, o de frente y bajando: escalera vista desde abajo.
        probar(s.k < 0 && d < -0.5 ? 'subir' : s.k > 0 && d > 0.5 ? 'bajar' : 'caminar_frente', s.ini, s.fin);
      }
    }
  }
  return { partes: partes.sort((x, y) => x.desde - y.desde), motivos: [...new Set(motivos)] };
}
