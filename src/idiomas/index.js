// El español es el texto original y también la clave. Otro idioma = otro archivo como en.js.
import en from './en.js';

export const IDIOMAS = { es: 'Español', en: 'English' };
const textos = { en };
let actual = 'es';

export const idioma = () => actual;
export function ponerIdioma(id) {
  actual = id;
  if (typeof document !== 'undefined') document.documentElement.lang = id;
}
/** t('Hola {nombre}', { nombre }) → texto en el idioma elegido. Si falta, sale en español. */
export const t = (es, datos = {}) =>
  (textos[actual]?.[es] ?? es).replace(/\{(\w+)\}/g, (todo, k) => datos[k] ?? todo);
