// Habla con la voz del propio equipo. Solo dice frases fijas, nunca datos de la persona.
import { idioma } from './idiomas/index.js';

const voz = globalThis.speechSynthesis;
const delIdioma = () => voz.getVoices().filter((v) => v.lang.toLowerCase().startsWith(idioma()));
voz?.getVoices(); // la primera vez suele venir vacía: así va cargando

/** Algunos teléfonos no enseñan su lista de voces pero sí hablan. Si la enseñan y falta el idioma, no se entendería. */
export const hayVoz = () => Boolean(voz && globalThis.SpeechSynthesisUtterance && (!voz.getVoices().length || delIdioma().length));

export function decir(texto) {
  if (!hayVoz()) return;
  voz.cancel();
  const frase = new SpeechSynthesisUtterance(texto);
  frase.lang = idioma();
  const voces = delIdioma();
  // Mejor una voz instalada en el equipo que una de internet.
  const elegida = voces.find((v) => v.localService) ?? voces[0];
  if (elegida) { frase.voice = elegida; frase.lang = elegida.lang; }
  voz.speak(frase);
}
export const callar = () => voz?.cancel();
