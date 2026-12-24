// Busca en el texto de un informe médico lo que puede ayudar a rellenar el diagnóstico.
// Solo propone: la persona confirma siempre, porque un informe se puede leer mal.
const PALABRAS = {
  femoropatelar: /condromalacia|condropat[ií]a|chondromalacia|chondropathy|femoropatelar|patellofemoral/i,
  rotula_alta: /(r[oó]tula|patela|patella)\s+alta/i,
  inestable: /luxaci[oó]n|luxaciones|dislocat|sublux/i,
  menisco: /menisc|menisq/i,
  ligamento: /ligament|cruzado|cruciate|\b(LCA|LCP|LLI|LCM|LCL|ACL|PCL|MCL)\b/i,
  artrosis: /artrosis|osteoartr|osteoarthr|cambios degenerativos|degenerative (change|joint)/i,
};
const NEGADO = /(^|[^\p{L}])(sin|no|ni|descarta\w*|ausencia|conservad\w+|[ií]ntegr\w+|normal\w*|negativ\w+|without|intact|unremarkable|preserved)(?![\p{L}])/iu;
const TITULO = /(?:^|\n|\.\s)\s*(?:conclusi[oó]n(?:es)?|impresi[oó]n(?: diagn[oó]stica)?|impression|conclusions?|diagn[oó]stico|opini[oó]n)\s*(?::|\n)/gi;
const FIRMA = /\n\s*(?:atentamente|firma|firmado|dra?\.|m[eé]dico|electronically|signed|dictated)/i;

const limpiar = (s) => s.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
const frases = (texto) => texto.replace(/\n(?=\p{Ll})/gu, ' ').split(/(?<=[.;])\s+|\n/).map((f) => f.trim()).filter((f) => f.length > 3);

/** La conclusión del informe; si no tiene, las frases que hablan de la rodilla. */
export function resumirInforme(texto, maximo = 1200) {
  const limpio = limpiar(texto);
  const ultimo = [...limpio.matchAll(TITULO)].at(-1);
  let parte = '';
  if (ultimo) {
    parte = limpio.slice(ultimo.index + ultimo[0].length);
    const fin = parte.search(FIRMA);
    if (fin > 0) parte = parte.slice(0, fin);
  }
  if (parte.trim().length < 10) parte = frases(limpio).filter((f) => Object.values(PALABRAS).some((p) => p.test(f))).join('\n');
  return parte.trim().slice(0, maximo);
}

/** { idDiagnostico: 'frase del informe' }. Se saltan las frases que lo niegan ("sin lesión de menisco"). */
export function pistasDelInforme(texto) {
  const pistas = {};
  for (const f of frases(limpiar(texto))) {
    if (NEGADO.test(f)) continue;
    for (const [id, p] of Object.entries(PALABRAS)) if (!pistas[id] && p.test(f)) pistas[id] = f.length > 180 ? `${f.slice(0, 177)}…` : f;
  }
  return pistas;
}
