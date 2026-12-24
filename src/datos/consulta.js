// Lo que pregunta un fisioterapeuta antes de tocar la rodilla (docs/consulta-fisioterapeuta.md).
// Sirve para dar pistas, avisar y empezar más suave. Nunca para poner nombre a una lesión.
import { t } from '../idiomas/index.js';

/** Se elige una respuesta */
export const LADO = [{ id: 'izq', texto: 'La izquierda' }, { id: 'der', texto: 'La derecha' }, { id: 'dos', texto: 'Las dos' }];
export const INICIO = [
  { id: 'poco', texto: 'Poco a poco' },
  { id: 'exceso', texto: 'Después de moverme o entrenar más de lo normal' },
  { id: 'golpe', texto: 'Con un golpe, una caída o un giro' },
  { id: 'nose', texto: 'No lo sé' },
];
export const TIEMPO = [
  { id: 'poco', texto: 'Menos de 6 semanas' }, { id: 'medio', texto: 'De 6 semanas a 3 meses' }, { id: 'mucho', texto: 'Más de 3 meses' },
];
/** Se pueden marcar varias */
export const DONDE = [
  { id: 'frente', texto: 'Delante, en la rótula o alrededor' }, { id: 'dentro', texto: 'Por el lado de adentro' },
  { id: 'fuera', texto: 'Por el lado de afuera' }, { id: 'detras', texto: 'Por detrás' },
  { id: 'cadera', texto: 'También en la cadera o la ingle' },
];
export const CUANDO = [
  { id: 'escaleras', texto: 'Al subir o bajar escaleras' }, { id: 'agacharse', texto: 'Al agacharme' },
  { id: 'sentado', texto: 'Después de estar mucho rato sentado' }, { id: 'caminar', texto: 'Al caminar' },
  { id: 'rigida', texto: 'Por la mañana está rígida más de media hora' }, { id: 'noche', texto: 'Me despierta por la noche' },
];
export const PASA = [
  { id: 'hincha', texto: 'Se hincha después de moverme' }, { id: 'falla', texto: 'Siento que se me va o que no me sostiene' },
  { id: 'traba', texto: 'A veces se engancha y luego se suelta' },
];
/** Riesgo de huesos frágiles. No da un número: solo dice si vale la pena preguntar por una densitometría. */
export const HUESOS = [
  { id: 'fractura', texto: 'De adulto me rompí un hueso con una caída o un golpe leve' },
  { id: 'altura', texto: 'He perdido altura o se me ha encorvado la espalda' },
  { id: 'cortisona', texto: 'He tomado pastillas de cortisona (corticoides) más de 3 meses' },
  { id: 'pronto', texto: 'La menopausia me llegó antes de los 45 años' }, { id: 'menopausia', texto: 'Ya pasé la menopausia' },
  { id: 'familia', texto: 'Mi madre o mi padre se rompió la cadera' }, { id: 'tabaco', texto: 'Fumo, o bebo alcohol casi todos los días' },
];
/** Lo que más le cuesta. El id se guarda en el progreso, así que no se cambia. */
export const TAREAS = [
  { id: 'escaleras', texto: 'Subir o bajar escaleras' }, { id: 'silla', texto: 'Levantarme de una silla' },
  { id: 'caminar', texto: 'Caminar un rato' }, { id: 'agacharse', texto: 'Agacharme' }, { id: 'pie', texto: 'Estar de pie' },
  { id: 'trabajo', texto: 'Mi trabajo o las tareas de casa' }, { id: 'deporte', texto: 'Hacer deporte' },
];
export const DOLIO = [{ id: 'no', texto: 'No' }, { id: 'poco', texto: 'Un poco' }, { id: 'mucho', texto: 'Bastante' }];

/** datos: { edad, consulta: { lado, inicio, tiempo, donde: [], cuando: [], pasa: [] } } → { urgente: texto | null, suave, avisos: [] } */
export function leerConsulta({ edad, consulta: c = {} }) {
  const si = (grupo, ...ids) => ids.some((id) => c[grupo]?.includes(id));
  const avisos = [];
  // En menores, un problema de la cadera puede doler solo en la rodilla y no puede esperar.
  if (edad < 18 && si('donde', 'cadera')) {
    return { urgente: t('A tu edad, el dolor de rodilla junto con dolor de cadera o ingle tiene que verlo un médico pronto. Mientras tanto, apoya poco esa pierna.'), suave: true, avisos };
  }
  if (c.inicio === 'golpe' && c.tiempo === 'poco') {
    avisos.push(edad >= 55 ? t('Después de un golpe reciente, y desde los 55 años, conviene que un médico decida si hace falta una radiografía. Ve antes de empezar.')
      : t('Tu dolor empezó con un golpe o un giro hace poco. Enseña este plan a un profesional antes de empezar.'));
  }
  if (si('pasa', 'falla')) avisos.push(t('Si la rodilla se te va, puede ser falta de fuerza o un ligamento. Haz todo agarrándote a algo firme, y que te la mire un profesional.'));
  if (si('pasa', 'traba')) avisos.push(t('Si la rodilla se engancha, no la fuerces ni gires con el pie apoyado. Pide que te la mire un profesional.'));
  if (si('pasa', 'hincha')) avisos.push(t('Si se hincha después de moverte, hiciste demasiado: la próxima vez haz la mitad. Si se repite, que te la mire un profesional.'));
  if (si('cuando', 'noche')) avisos.push(t('El dolor que te despierta por la noche tiene que verlo un médico, aunque los ejercicios te ayuden.'));
  if (si('cuando', 'rigida')) avisos.push(t('Estar rígida más de media hora cada mañana puede ser inflamación. Coméntaselo a un médico.'));
  if (si('donde', 'cadera')) avisos.push(t('A veces el dolor de rodilla viene de la cadera. Pide que te miren también la cadera.'));
  if (c.inicio === 'exceso' && c.tiempo !== 'mucho') avisos.push(t('Empezó al hacer más de lo normal. Baja la cantidad unas dos semanas y vuelve a subirla poco a poco.'));
  if (si('donde', 'frente') && si('cuando', 'escaleras', 'agacharse', 'sentado')) {
    avisos.push(t('El dolor delante de la rodilla en escaleras, al agacharse o tras estar sentado es muy común. Lo que más ayuda es fortalecer el muslo y la cadera. Puede tener otras causas.'));
  }
  const suave = si('pasa', 'falla', 'traba', 'hincha') || si('cuando', 'noche') || (c.inicio === 'golpe' && c.tiempo === 'poco');
  return { urgente: null, suave, avisos };
}

/** → { suave, aviso: texto | null }. Factores de las páginas del NHS y de la recomendación USPSTF de 2025 (docs/que-mide-la-camara.md). */
export function leerHuesos({ edad, peso, estatura, consulta: c = {} }) {
  const si = (...ids) => ids.some((id) => c.huesos?.includes(id));
  const suave = si('fractura', 'altura');
  if (suave) return { suave, aviso: t('Romperte un hueso con un golpe leve, o perder altura, puede ser señal de huesos frágiles. Pide cita y pregunta por una densitometría. Hasta entonces, no cargues peso doblando la espalda.') };
  const delgado = Boolean(peso && estatura && peso / (estatura / 100) ** 2 < 18.5);
  const pesa = si('cortisona', 'pronto') || (si('menopausia') && (edad >= 65 || delgado || si('familia', 'tabaco'))) || (edad >= 50 && (delgado || si('familia', 'tabaco')));
  if (pesa) return { suave, aviso: t('Por lo que contestaste, vale la pena preguntarle a un médico si te conviene una densitometría. No quiere decir que tengas los huesos débiles.') };
  return { suave, aviso: edad >= 65 ? t('A partir de los 65 años se recomienda a las mujeres hacerse una densitometría. Si eres hombre, pregúntale a tu médico si te hace falta.') : null };
}
/** Caminar a menos de 0,8 m/s se asocia con peor salud en personas mayores. */
export const caminaDespacio = (edad, v) => edad >= 60 && v < 0.8;

/** Lo contestado, en frases para el médico o la IA. */
export function resumenConsulta({ consulta: c = {} }) {
  const uno = (lista, id) => lista.filter((x) => x.id === id).map((x) => t(x.texto)).join('');
  const varios = (lista, ids) => lista.filter((x) => ids?.includes(x.id)).map((x) => t(x.texto)).join('; ');
  return [
    [t('Rodilla que duele'), uno(LADO, c.lado)], [t('Dónde duele'), varios(DONDE, c.donde)], [t('Cómo empezó'), uno(INICIO, c.inicio)],
    [t('Desde hace'), uno(TIEMPO, c.tiempo)], [t('Cuándo duele'), varios(CUANDO, c.cuando)], [t('Qué más le pasa'), varios(PASA, c.pasa)], [t('Sobre sus huesos'), varios(HUESOS, c.huesos)],
    [t('Lo que más le cuesta'), c.tarea ? `${uno(TAREAS, c.tarea)} (${t('{n} de 10', { n: c.puede })})` : ''],
  ].filter(([, v]) => v);
}

/**
 * Prueba de la silla, 30 segundos. Tabla de los CDC (STEADI) desde los 60 años. Da un número para hombres y otro
 * para mujeres; no preguntamos el sexo, así que usamos el más bajo: solo avisa cuando es bajo para cualquiera.
 */
const SILLA = [[60, 12], [65, 11], [70, 10], [75, 10], [80, 9], [85, 8], [90, 4]];
export const sillaBaja = (edad, veces) => {
  const fila = SILLA.findLast(([desde]) => edad >= desde);
  return Boolean(fila && veces < fila[1]);
};
