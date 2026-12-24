// ¿Se ve a la persona entera antes de empezar a grabar? Matemática pura.
const dentro = (p) => (p.visibility ?? 1) >= 0.5 && p.y > 0.01 && p.y < 0.99 && p.x > 0 && p.x < 1;

/**
 * puntos: los 33 del detector, o null. enSuSitio: false si va a caminar y puede empezar lejos o a un lado.
 * → 'nadie' | 'pies' | 'cabeza' | 'centro' | 'cerca' | 'bien'
 */
export function encuadre(puntos, enSuSitio = true) {
  if (!puntos) return 'nadie';
  // De lado, un tobillo tapa al otro: basta con ver uno.
  if (!dentro(puntos[27]) && !dentro(puntos[28])) return 'pies';
  if (!dentro(puntos[0])) return 'cabeza';
  if (!enSuSitio) return 'bien';
  const x = (puntos[23].x + puntos[24].x) / 2;
  if (x < 0.2 || x > 0.8) return 'centro';
  if (Math.max(puntos[27].y, puntos[28].y) - puntos[0].y < 0.35) return 'cerca';
  return 'bien';
}
