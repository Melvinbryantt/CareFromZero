// Lo que ya dijo un médico o un informe (resonancia, radiografía...).
// El programa NO interpreta imágenes médicas: la persona marca lo que dice su informe.
// suave: el plan empieza en el nivel más fácil.
export const DIAGNOSTICOS = [
  { id: 'femoropatelar', texto: 'Condromalacia o dolor en la rótula (femoropatelar)',
    aviso: 'Condromalacia: fortalecer la cadera y el muslo es de lo más recomendado. Lo que sale en la resonancia no siempre coincide con cuánto duele.' },
  { id: 'rotula_alta', texto: 'Rótula alta', suave: true,
    aviso: 'Rótula alta: el ejercicio no mueve el hueso de sitio, pero sí te da fuerza. Si sientes que la rótula se te sale, pregunta a un profesional antes de empezar.' },
  { id: 'inestable', texto: 'La rótula se ha salido de su sitio (luxación)', suave: true,
    aviso: 'Luxación de rótula: enseña este plan a un profesional antes de empezar.' },
  { id: 'menisco', texto: 'Lesión de menisco', suave: true,
    aviso: 'Menisco: evita doblar mucho la rodilla y girar con el pie apoyado. Enseña este plan a un profesional antes de empezar.' },
  { id: 'ligamento', texto: 'Lesión de ligamento', suave: true,
    aviso: 'Ligamento: enseña este plan a un profesional antes de empezar.' },
  { id: 'artrosis', texto: 'Artrosis o desgaste',
    aviso: 'Artrosis: moverse seguido y poco a poco suele ayudar.' },
];
export const EVITAR = [
  { id: 'sentadilla', texto: 'Sentadillas' },
  { id: 'escalon', texto: 'Subir escalones' },
  { id: 'pie', texto: 'Hacer ejercicio de pie' },
];
