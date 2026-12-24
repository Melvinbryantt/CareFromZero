/** Nombre y unidad de cada medida que devuelve analizar(). */
export const MEDIDAS = {
  frontal_izq: ['Rodilla izquierda, desvío', '°'], frontal_der: ['Rodilla derecha, desvío', '°'],
  balanceo: ['Inclinación hacia la pierna de apoyo', '°'], inclinacion_fija: ['Inclinación constante', '°'],
  desvio_cadera: ['Desplazamiento de la cadera', '% del largo de la pierna'], flexion_rodilla: ['Rodilla doblada', '°'],
  tronco_adelante: ['Tronco inclinado', '°'], cadencia: ['Ritmo', ' pasos por minuto'],
};
export const verMedida = (id, m) => `${MEDIDAS[id][0]}: ${Math.round(m.valor)}${MEDIDAS[id][1]}${m.dePie != null ? ` (de pie: ${Math.round(m.dePie)}${MEDIDAS[id][1]})` : ''}`;
