import { t } from '../idiomas/index.js';
import { UMBRALES } from '../analisis/hallazgos.js';

/** Nombre, unidad y decimales de cada medida que devuelve analizar(). */
export const MEDIDAS = {
  frontal_izq: ['Rodilla izquierda, desvío', '°'], frontal_der: ['Rodilla derecha, desvío', '°'],
  balanceo: ['Inclinación hacia la pierna de apoyo', '°'], inclinacion_fija: ['Inclinación constante', '°'],
  desvio_cadera: ['Desplazamiento de la cadera', '% del largo de la pierna'], flexion_rodilla: ['Rodilla doblada', '°'],
  tronco_adelante: ['Tronco inclinado', '°'], tronco_lado: ['Tronco hacia un lado al bajar', '°'], caida_cadera: ['Caída de la cadera al pisar', '°'],
  talon: ['Talón levantado', '% del largo de la pierna'], rodilla_dobla: ['Rodilla al caminar, lo más doblada', '°'],
  rodilla_estira: ['Rodilla al caminar, lo más estirada', '°'], ritmo_desigual: ['Diferencia entre un paso y otro', '%'], cadencia: ['Ritmo', ' pasos por minuto'],
  tobillo_izq: ['Tobillo izquierdo, cuánto se dobla', '°'], tobillo_der: ['Tobillo derecho, cuánto se dobla', '°'],
  dobla_izq: ['Rodilla izquierda, lo más doblada', '°'], dobla_der: ['Rodilla derecha, lo más doblada', '°'],
  recta_izq: ['Rodilla izquierda, de pie y estirada', '°'], recta_der: ['Rodilla derecha, de pie y estirada', '°'],
  sube_izq: ['Cadera izquierda, cuánto sube la rodilla', '°'], sube_der: ['Cadera derecha, cuánto sube la rodilla', '°'],
  aguanta_izq: ['En la pierna izquierda sola', ' segundos'], aguanta_der: ['En la pierna derecha sola', ' segundos'],
  velocidad: ['Velocidad al caminar', ' metros por segundo', 1],
};
export const verMedida = (id, m) => `${t(MEDIDAS[id][0])}: ${m.valor.toFixed(MEDIDAS[id][2] ?? 0)}${t(MEDIDAS[id][1])}${m.dePie != null ? ` (${t('de pie')}: ${Math.round(m.dePie)}°)` : ''}`;

/** Movilidad: poca o suficiente, dicho igual en el resultado y en los hallazgos. */
export function movilidadEnPalabras(que, lado, poca) {
  const pierna = lado === 'izq' ? t('Pierna izquierda') : t('Pierna derecha');
  if (que === 'tobillo') return poca ? t('{pierna}: el tobillo se dobla poco', { pierna }) : t('{pierna}: el tobillo se dobla bien', { pierna });
  if (que === 'dobla') return poca ? t('{pierna}: la rodilla se dobla poco', { pierna }) : t('{pierna}: la rodilla se dobla bien', { pierna });
  if (que === 'recta') return poca ? t('{pierna}: la rodilla no se estira del todo', { pierna }) : t('{pierna}: la rodilla se estira bien', { pierna });
  return poca ? t('{pierna}: la rodilla sube poco hacia el pecho', { pierna }) : t('{pierna}: la rodilla sube bien hacia el pecho', { pierna });
}
export const pocaMovilidad = (que, v) => (que === 'recta' ? v > UMBRALES.movilidad.recta : v < UMBRALES.movilidad[que]);

/** La misma medida dicha en palabras, sin grados. Usa los mismos umbrales que los hallazgos. */
export function enPalabras(id, m, tipo) {
  const v = m.valor;
  const [que, lado] = id.split('_');
  if (que in UMBRALES.movilidad && lado) return movilidadEnPalabras(que, lado, pocaMovilidad(que, v));
  if (que === 'aguanta') {
    const pierna = lado === 'izq' ? t('Pierna izquierda') : t('Pierna derecha');
    return Math.round(v) >= 30 ? t('{pierna}: aguantaste los 30 segundos', { pierna }) : t('{pierna}: aguantaste {n} segundos', { pierna, n: Math.round(v) });
  }
  if (id.startsWith('frontal')) {
    const izq = id.endsWith('izq');
    const angulo = v - (m.dePie ?? 0);
    const limite = (tipo === 'sentadilla' ? UMBRALES.frontalSentadilla : UMBRALES.frontalPasos).observar;
    if (angulo >= limite) return izq ? t('Tu rodilla izquierda se va hacia adentro') : t('Tu rodilla derecha se va hacia adentro');
    if (tipo === 'sentadilla') return izq ? t('Tu rodilla izquierda no se mete hacia adentro') : t('Tu rodilla derecha no se mete hacia adentro');
    if (angulo <= -limite) return izq ? t('Tu rodilla izquierda se va hacia afuera') : t('Tu rodilla derecha se va hacia afuera');
    return izq ? t('Tu rodilla izquierda va casi recta') : t('Tu rodilla derecha va casi recta');
  }
  switch (id) {
    case 'balanceo': return v >= UMBRALES.balanceo.observar ? t('Tu cuerpo se balancea de lado a lado') : t('Tu cuerpo casi no se balancea');
    case 'inclinacion_fija':
      if (Math.abs(v) < UMBRALES.inclinacionFija) return t('Tu cuerpo va casi derecho');
      return v > 0 ? t('Tu cuerpo se inclina hacia la izquierda') : t('Tu cuerpo se inclina hacia la derecha');
    case 'desvio_cadera':
      if (Math.abs(v) < UMBRALES.desvioCadera.observar) return t('Repartes el peso parecido en las dos piernas');
      return v > 0 ? t('Al bajar, cargas más la pierna izquierda') : t('Al bajar, cargas más la pierna derecha');
    case 'flexion_rodilla': return v < 60 ? t('Bajas poco') : v <= 100 ? t('Bajas hasta la mitad, más o menos') : t('Bajas mucho');
    case 'tronco_adelante': return v < UMBRALES.troncoRecto ? t('Tu espalda va casi recta') : v <= 45 ? t('Te inclinas un poco hacia adelante') : t('Te inclinas bastante hacia adelante');
    case 'tronco_lado':
      if (Math.abs(v) < UMBRALES.troncoLado.observar) return t('Bajas sin irte hacia un lado');
      return v > 0 ? t('Al bajar, tu cuerpo se va hacia la izquierda') : t('Al bajar, tu cuerpo se va hacia la derecha');
    case 'caida_cadera': return v >= UMBRALES.caidaCadera ? t('La cadera se te cae hacia un lado al pisar') : t('Tu cadera se mantiene nivelada al pisar');
    case 'talon': return v >= UMBRALES.talon ? t('Levantas el talón al bajar') : t('Tu talón se queda en el suelo');
    case 'rodilla_dobla':
      if (v >= UMBRALES.doblaPoco) return m.lado === 'izq' ? t('Doblas bien la rodilla izquierda al caminar') : t('Doblas bien la rodilla derecha al caminar');
      return m.lado === 'izq' ? t('Doblas poco la rodilla izquierda al caminar') : t('Doblas poco la rodilla derecha al caminar');
    case 'rodilla_estira':
      if (v <= UMBRALES.noEstira) return m.lado === 'izq' ? t('Estiras bien la rodilla izquierda al caminar') : t('Estiras bien la rodilla derecha al caminar');
      return m.lado === 'izq' ? t('No terminas de estirar la rodilla izquierda al caminar') : t('No terminas de estirar la rodilla derecha al caminar');
    case 'velocidad': return t('Caminas a unos {n} metros por segundo', { n: v.toFixed(1) });
    case 'ritmo_desigual': return v >= UMBRALES.ritmoDesigual ? t('Un paso te dura más que el otro') : t('Tus dos pasos duran parecido');
    default: return t('Das unos {n} pasos por minuto', { n: Math.round(v) });
  }
}
