// Lo que ya dijo un médico o un informe (resonancia, radiografía...).
// El programa NO lee imágenes médicas: la persona marca lo que dice su informe.
// suave: el plan empieza en el nivel más fácil.
export const DIAGNOSTICOS = [
  { id: 'femoropatelar', texto: 'Condromalacia o dolor femoropatelar',
    aviso: 'Condromalacia: el dolor y lo que se ve en una resonancia no siempre van a la par. El ejercicio de cadera y muslo es de lo más recomendado para el dolor de esta zona.' },
  { id: 'rotula_alta', texto: 'Rótula alta', suave: true,
    aviso: 'Rótula alta: es la posición de tu hueso y el ejercicio no la cambia, pero sí puede mejorar la fuerza. Si la rótula se te sale o se te va, consulta antes de empezar.' },
  { id: 'inestable', texto: 'La rótula se ha salido de su sitio (luxación)', suave: true,
    aviso: 'Luxación de rótula: enseña este plan a un profesional antes de empezar.' },
  { id: 'menisco', texto: 'Lesión de menisco', suave: true,
    aviso: 'Menisco: evita doblar mucho la rodilla y girar con el pie apoyado. Enseña este plan a un profesional antes de empezar.' },
  { id: 'ligamento', texto: 'Lesión de ligamento', suave: true,
    aviso: 'Ligamento: enseña este plan a un profesional antes de empezar.' },
  { id: 'artrosis', texto: 'Artrosis o desgaste',
    aviso: 'Artrosis: moverse de forma regular y progresiva suele ayudar. Aumenta poco a poco.' },
];
export const EVITAR = [
  { id: 'sentadilla', texto: 'Sentadillas o doblar la rodilla con peso' },
  { id: 'escalon', texto: 'Escalones' },
  { id: 'pie', texto: 'Ejercicios de pie' },
];
