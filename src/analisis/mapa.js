// Resume el cuerpo por zonas: con señal, mirada sin señal, o no mirada todavía.
const RODILLAS = ['rodilla_izq', 'rodilla_der'];
export const ZONAS = ['tronco', 'cadera', ...RODILLAS, 'pies'];

// La rodilla solo cuenta como mirada con un video de frente: de lado no se ve si se mete o se abre.
const DE_MEDIDA = (id) => {
  if (id.startsWith('frontal_')) return [`rodilla_${id.slice(8)}`];
  if (/^(tobillo|sube)_/.test(id)) return [id.startsWith('sube') ? 'cadera' : 'pies'];
  return { balanceo: ['tronco'], inclinacion_fija: ['tronco'], tronco_adelante: ['tronco'], tronco_lado: ['tronco'],
    caida_cadera: ['cadera'], desvio_cadera: ['cadera'], talon: ['pies'], ritmo_desigual: ['pies'] }[id] ?? [];
};

/** → [{ zona, estado: 'senal' | 'bien' | 'sinver' }] */
export function mapaDelCuerpo(resultados, hallazgos) {
  const vistas = new Set(Object.values(resultados).filter((r) => r?.valido)
    .flatMap((r) => Object.keys(r.medidas).flatMap(DE_MEDIDA)));
  const senales = new Set(hallazgos.flatMap((h) => h.partes));
  return ZONAS.map((zona) => ({ zona, estado: senales.has(zona) ? 'senal' : vistas.has(zona) ? 'bien' : 'sinver' }));
}
