// Matemática pura: sin navegador, sin video. Todo se puede probar con `npm test`.
export const P = {
  hombro: { izq: 11, der: 12 },
  cadera: { izq: 23, der: 24 },
  rodilla: { izq: 25, der: 26 },
  tobillo: { izq: 27, der: 28 },
  talon: { izq: 29, der: 30 },
  punta: { izq: 31, der: 32 },
};
export const otro = (lado) => (lado === 'izq' ? 'der' : 'izq');
const grados = (r) => (r * 180) / Math.PI;

export const medio = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
export const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function percentil(lista, p) {
  if (!lista.length) return NaN;
  const o = [...lista].sort((a, b) => a - b);
  const i = (o.length - 1) * p;
  const b = Math.floor(i);
  return o[b] + (o[Math.min(b + 1, o.length - 1)] - o[b]) * (i - b);
}
export const mediana = (lista) => percentil(lista, 0.5);

/** Cuánto se dobla la pierna en la imagen: 0 = cadera, rodilla y tobillo en línea recta. */
export function doblez(cadera, rodilla, tobillo) {
  const a = { x: cadera.x - rodilla.x, y: cadera.y - rodilla.y };
  const b = { x: tobillo.x - rodilla.x, y: tobillo.y - rodilla.y };
  const c = (a.x * b.x + a.y * b.y) / (Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y) || 1);
  return 180 - grados(Math.acos(Math.max(-1, Math.min(1, c))));
}

/**
 * Ángulo de proyección frontal (FPPA) con signo.
 * Positivo = la rodilla va hacia la otra pierna (adentro). Negativo = afuera.
 * Usa la otra cadera para saber qué lado es "adentro", así que sirve de frente,
 * de espaldas y con videos en espejo.
 */
export function anguloFrontal(puntos, lado) {
  const c = puntos[P.cadera[lado]];
  const r = puntos[P.rodilla[lado]];
  const t = puntos[P.tobillo[lado]];
  const adentro = Math.sign(puntos[P.cadera[otro(lado)]].x - c.x);
  const alto = t.y - c.y;
  if (Math.abs(alto) < 1e-6) return 0;
  const xLinea = c.x + ((t.x - c.x) * (r.y - c.y)) / alto;
  return doblez(c, r, t) * (Math.sign((r.x - xLinea) * adentro) || 1);
}

/** Inclinación del tronco respecto a la vertical. Positivo = hacia la derecha de la imagen. */
export function inclinacionTronco(puntos) {
  const h = medio(puntos[11], puntos[12]);
  const c = medio(puntos[23], puntos[24]);
  return grados(Math.atan2(h.x - c.x, c.y - h.y));
}

/** Cuánto baja la cadera del lado que está en el aire. Positivo = más baja que la de apoyo. */
export function caidaCadera(puntos, apoyo) {
  const a = puntos[P.cadera[apoyo]]; const b = puntos[P.cadera[otro(apoyo)]];
  return grados(Math.atan2(b.y - a.y, Math.abs(b.x - a.x) || 1e-6));
}

/**
 * Ancho de hombros entre largo del tronco: alto de frente, bajo de lado.
 * Se queda con los valores bajos del video, que son los de estar erguido: al agacharse
 * el tronco se ve más corto y la proporción sube aunque la cámara no cambie.
 */
export function anchoRelativo(lista) {
  return percentil(lista.map((p) =>
    Math.abs(p[11].x - p[12].x) / (distancia(medio(p[11], p[12]), medio(p[23], p[24])) || 1)), 0.25);
}
