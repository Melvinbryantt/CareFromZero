// Dibujos hechos con articulaciones: cada postura son puntos [x, y] en un cuadro de 120 x 96.
const linea = (p, clase) => `<polyline class="${clase}" points="${p.map((q) => q.join(',')).join(' ')}"/>`;

/** piernas y brazos: el primero es el más lejano y se pinta detrás, más oscuro. */
function cuerpo({ cabeza, tronco, piernas = [], brazos = [] }) {
  const [lejosP, cercaP] = piernas; const [lejosB, cercaB] = brazos;
  const pierna = (p, l) => (p ? linea(p, `piel ${l}`) + linea(p.slice(0, 2), `ropa ${l}`) : '');
  return `${lejosB ? linea(lejosB, 'brazo lejos') : ''}${pierna(lejosP, 'lejos')}${linea(tronco, 'camisa')}${pierna(cercaP, '')}${cercaB ? linea(cercaB, 'brazo') : ''}<circle class="cara" cx="${cabeza[0]}" cy="${cabeza[1]}" r="7"/>`;
}
const flecha = ([a, b, c, d]) => {
  const g = Math.atan2(d - b, c - a);
  const punta = [2.6, -2.6].map((k) => `M${c},${d} L${c - 6 * Math.cos(g + k / 5)},${d - 6 * Math.sin(g + k / 5)}`).join(' ');
  return `<path class="flecha" d="M${a},${b} L${c},${d} ${punta}"/>`;
};
const suelo = '<path class="suelo" d="M4,92 H116"/>';
const caja = (x, y, w, h) => `<rect class="mueble" x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5"/>`;

const dePie = { cabeza: [56, 11], tronco: [[56, 24], [55, 48]], piernas: [[[55, 48], [57, 68], [54, 87], [61, 89]], [[55, 48], [58, 68], [55, 87], [62, 89]]], brazos: [null, [[56, 25], [54, 37], [57, 48]]] };
const tumbado = { cabeza: [12, 82], tronco: [[23, 86], [46, 86]] };
const frente = (sep, y = 0, rod = sep) => ({ cabeza: [60, 11 + y], tronco: [[60, 24 + y], [60, 46 + y]],
  piernas: [null, null], brazos: [[[55, 25 + y], [48, 37 + y], [50, 49 + y]], [[65, 25 + y], [72, 37 + y], [70, 49 + y]]],
  par: [[[56, 48 + y], [60 - rod, 67 + y / 2], [60 - sep, 87]], [[64, 48 + y], [60 + rod, 67 + y / 2], [60 + sep, 87]]] });
const deFrente = (f) => `${f.par.map((p) => linea(p, 'piel') + linea(p.slice(0, 2), 'ropa')).join('')}${cuerpo(f)}`;

const EJERCICIO = {
  apretar_muslo: [
    '<circle class="mueble" cx="61" cy="88" r="4"/>' + cuerpo({ cabeza: [30, 46], tronco: [[31, 58], [37, 82]], piernas: [null, [[37, 82], [61, 79], [84, 87], [86, 79]]], brazos: [null, [[31, 60], [23, 71], [20, 86]]] }),
    '<circle class="mueble" cx="61" cy="89" r="3"/>' + cuerpo({ cabeza: [30, 46], tronco: [[31, 58], [37, 82]], piernas: [null, [[37, 82], [61, 83], [84, 86], [86, 78]]], brazos: [null, [[31, 60], [23, 71], [20, 86]]] }) + flecha([61, 55, 61, 72])],
  pierna_recta: [
    cuerpo({ ...tumbado, piernas: [[[46, 86], [60, 67], [70, 87], [77, 88]], [[46, 86], [67, 86], [88, 86], [89, 79]]] }),
    cuerpo({ ...tumbado, piernas: [[[46, 86], [60, 67], [70, 87], [77, 88]], [[46, 86], [65, 75], [84, 64], [82, 57]]] }) + flecha([96, 82, 96, 62])],
  almeja: [
    cuerpo({ cabeza: [12, 78], tronco: [[23, 82], [46, 82]], piernas: [[[46, 84], [68, 86], [52, 89]], [[46, 80], [68, 81], [52, 86]]] }),
    cuerpo({ cabeza: [12, 78], tronco: [[23, 82], [46, 82]], piernas: [[[46, 84], [68, 86], [52, 89]], [[46, 80], [62, 62], [53, 84]]] }) + flecha([80, 80, 76, 60])],
  puente: [
    cuerpo({ ...tumbado, piernas: [null, [[46, 86], [62, 67], [68, 87], [75, 88]]] }),
    cuerpo({ cabeza: [12, 84], tronco: [[23, 86], [44, 72]], piernas: [null, [[44, 72], [64, 64], [68, 87], [75, 88]]] }) + flecha([44, 58, 44, 44])],
  abduccion: [
    cuerpo({ cabeza: [12, 78], tronco: [[23, 82], [46, 82]], piernas: [[[46, 85], [66, 86], [56, 89]], [[46, 81], [67, 81], [88, 81]]] }),
    cuerpo({ cabeza: [12, 78], tronco: [[23, 82], [46, 82]], piernas: [[[46, 85], [66, 86], [56, 89]], [[46, 81], [65, 72], [84, 61]]] }) + flecha([96, 82, 96, 60])],
  silla: [
    caja(24, 66, 26, 4) + caja(25, 40, 3, 52) + caja(46, 68, 3, 24) + cuerpo({ cabeza: [51, 27], tronco: [[49, 39], [42, 61]], piernas: [null, [[42, 61], [63, 62], [61, 87], [68, 89]]], brazos: [null, [[49, 41], [60, 46], [71, 44]]] }),
    caja(24, 66, 26, 4) + caja(25, 40, 3, 52) + caja(46, 68, 3, 24) + cuerpo({ cabeza: [63, 11], tronco: [[62, 24], [61, 48]], piernas: [null, [[61, 48], [64, 68], [61, 87], [68, 89]]], brazos: [null, [[62, 25], [73, 32], [84, 31]]] }) + flecha([92, 60, 92, 40])],
  bisagra: [
    caja(22, 6, 5, 86) + cuerpo({ ...dePie, brazos: [null, [[56, 25], [54, 37], [57, 48]]] }),
    caja(22, 6, 5, 86) + cuerpo({ cabeza: [73, 29], tronco: [[62, 34], [38, 49]], piernas: [null, [[38, 49], [54, 67], [54, 87], [61, 89]]], brazos: [null, [[62, 36], [60, 48], [54, 58]]] }) + flecha([54, 22, 38, 30])],
  pasos_banda: [
    deFrente(frente(8, 4, 10)) + '<path class="goma" d="M50,67 H70"/>',
    deFrente(frente(19, 6, 17)) + '<path class="goma" d="M44,68 H76"/>' + flecha([88, 66, 106, 66])],
  talones: [
    caja(82, 6, 5, 86) + cuerpo({ ...dePie, brazos: [null, [[56, 27], [68, 33], [80, 28]]] }),
    caja(82, 6, 5, 86) + cuerpo({ cabeza: [58, 7], tronco: [[58, 18], [57, 42]], piernas: [null, [[57, 42], [58, 62], [55, 80], [62, 89]]], brazos: [null, [[58, 21], [69, 28], [80, 23]]] }) + flecha([38, 86, 38, 66])],
  escalon: [
    caja(60, 80, 40, 12) + cuerpo({ cabeza: [52, 11], tronco: [[51, 24], [49, 48]], piernas: [[[49, 48], [49, 68], [45, 87], [52, 89]], [[49, 48], [68, 56], [68, 75], [75, 77]]], brazos: [null, [[51, 25], [47, 37], [52, 48]]] }),
    caja(60, 80, 40, 12) + cuerpo({ cabeza: [72, 5], tronco: [[71, 16], [69, 38]], piernas: [[[69, 38], [64, 57], [54, 70], [59, 75]], [[69, 38], [71, 57], [68, 75], [75, 77]]], brazos: [null, [[71, 17], [66, 28], [71, 38]]] }) + flecha([100, 66, 100, 44])],
  rodilla_pared: [
    caja(92, 6, 5, 86) + cuerpo({ cabeza: [64, 13], tronco: [[62, 26], [58, 49]], piernas: [[[58, 49], [50, 69], [38, 86], [45, 89]], [[58, 49], [66, 67], [68, 87], [76, 89]]], brazos: [null, [[63, 28], [77, 34], [90, 30]]] }),
    caja(92, 6, 5, 86) + cuerpo({ cabeza: [70, 18], tronco: [[67, 31], [61, 53]], piernas: [[[61, 53], [52, 70], [38, 85], [45, 89]], [[61, 53], [83, 66], [68, 87], [76, 89]]], brazos: [null, [[68, 33], [80, 38], [90, 32]]] }) + flecha([68, 78, 84, 78])],
  deslizar_talon: [
    cuerpo({ ...tumbado, piernas: [null, [[46, 86], [68, 86], [90, 86], [91, 79]]] }),
    cuerpo({ ...tumbado, piernas: [null, [[46, 86], [62, 66], [58, 87], [65, 88]]] }) + flecha([90, 80, 72, 80])],
  una_pierna: [
    caja(78, 44, 34, 4) + caja(104, 48, 4, 44) + cuerpo({ cabeza: [56, 11], tronco: [[56, 24], [55, 48]], piernas: [[[55, 48], [56, 68], [54, 87], [61, 89]], [[55, 48], [58, 68], [55, 87], [62, 89]]], brazos: [null, [[56, 25], [66, 36], [80, 43]]] }),
    caja(78, 44, 34, 4) + caja(104, 48, 4, 44) + cuerpo({ cabeza: [56, 11], tronco: [[56, 24], [55, 48]], piernas: [[[55, 48], [57, 68], [55, 87], [62, 89]], [[55, 48], [60, 66], [44, 75], [42, 82]]], brazos: [null, [[56, 25], [66, 36], [80, 43]]] }) + flecha([26, 86, 26, 68])],
  puente_una: [
    cuerpo({ ...tumbado, piernas: [[[46, 86], [66, 84], [86, 82], [87, 75]], [[46, 86], [62, 67], [68, 87], [75, 88]]] }),
    cuerpo({ cabeza: [12, 84], tronco: [[23, 86], [44, 72]], piernas: [[[44, 72], [65, 61], [84, 51], [82, 44]], [[44, 72], [64, 64], [68, 87], [75, 88]]] }) + flecha([44, 58, 44, 44])],
};
export const dibujoEjercicio = (id, texto) => `<svg class="dibujo" viewBox="0 0 248 96" role="img" aria-label="${texto}">${suelo}<g>${EJERCICIO[id][0]}</g><g transform="translate(128)">${suelo}${EJERCICIO[id][1]}</g></svg>`;

const andando = cuerpo({ cabeza: [60, 13], tronco: [[59, 25], [57, 48]], piernas: [[[57, 48], [52, 67], [38, 82], [43, 88]], [[57, 48], [68, 64], [74, 85], [82, 86]]], brazos: [[[59, 26], [68, 36], [75, 44]], [[59, 26], [50, 36], [48, 48]]] });
const escalera = [0, 1, 2, 3].map((i) => caja(26 + i * 5, 80 - i * 12, 68 - i * 10, 12)).reverse().join('');
const ESCENA = {
  sentadilla_frente: deFrente({ ...frente(12, 16, 17), brazos: [[[55, 42], [47, 50], [56, 54]], [[65, 42], [73, 50], [64, 54]]] }),
  sentadilla_lado: cuerpo({ cabeza: [65, 28], tronco: [[60, 39], [45, 61]], piernas: [null, [[45, 61], [65, 66], [57, 87], [65, 89]]], brazos: [null, [[60, 41], [72, 46], [84, 43]]] }),
  equilibrio: caja(88, 46, 26, 4) + caja(98, 50, 4, 42) + deFrente({ ...frente(6), par: [[[56, 48], [54, 66], [55, 76]], [[64, 48], [66, 67], [66, 87]]] }) + flecha([34, 84, 34, 64]),
  caminar_frente: deFrente(frente(6, 0, 6)) + flecha([88, 56, 88, 80]),
  caminar_lado: andando + flecha([88, 40, 106, 40]),
  mov_rodilla: caja(78, 48, 4, 44) + caja(78, 66, 24, 4) + caja(98, 68, 4, 24) + cuerpo({ cabeza: [60, 11], tronco: [[59, 24], [57, 48]], piernas: [[[57, 48], [59, 68], [56, 87], [63, 89]], [[57, 48], [55, 68], [38, 60], [35, 66]]], brazos: [null, [[60, 26], [70, 36], [79, 47]]] }) + flecha([24, 78, 24, 58]),
  mov_tobillo: caja(92, 6, 5, 86) + cuerpo({ cabeza: [70, 18], tronco: [[67, 31], [61, 53]], piernas: [[[61, 53], [52, 70], [38, 85], [45, 89]], [[61, 53], [83, 66], [68, 87], [76, 89]]], brazos: [null, [[68, 33], [80, 38], [90, 32]]] }) + flecha([68, 78, 84, 78]),
  mov_cadera: caja(18, 48, 4, 44) + caja(18, 66, 22, 4) + caja(36, 68, 4, 24) + cuerpo({ cabeza: [56, 11], tronco: [[55, 24], [54, 48]], piernas: [[[54, 48], [55, 68], [52, 87], [59, 89]], [[54, 48], [72, 40], [72, 60], [79, 62]]], brazos: [null, [[55, 26], [42, 37], [24, 47]]] }) + flecha([94, 60, 94, 38]),
  subir: escalera + `<g transform="translate(24 4) scale(.6)">${deFrente(frente(6, 0, 7))}</g>` + flecha([102, 60, 102, 34]),
  bajar: escalera + `<g transform="translate(24 4) scale(.6)">${deFrente(frente(6, 0, 7))}</g>` + flecha([102, 34, 102, 60]),
};
/** Un teléfono que enseña cómo tiene que verse la persona en la pantalla. */
export const dibujoGrabacion = (id, texto) => `<svg class="dibujo" viewBox="0 0 168 116" role="img" aria-label="${texto}"><rect class="telefono" x="2" y="2" width="164" height="112" rx="14"/><rect class="pantalla" x="14" y="9" width="134" height="98" rx="4"/><circle class="grabar" cx="157" cy="58" r="4.5"/><g transform="translate(21 10)">${suelo}${ESCENA[id]}</g></svg>`;

/** Cuerpo de frente con un punto por zona. mapa = [{ zona, estado }]. Su izquierda queda a la derecha del dibujo. */
const PUNTOS = { tronco: [[60, 32]], cadera: [[60, 47]], rodilla_izq: [[69, 67]], rodilla_der: [[51, 67]], pies: [[69, 88], [51, 88]] };
export const dibujoCuerpo = (mapa, texto) => `<svg class="cuerpo" viewBox="32 0 56 96" role="img" aria-label="${texto}">${suelo}${deFrente(frente(9))}${mapa.map(({ zona, estado }) =>
  PUNTOS[zona].map(([x, y]) => `<circle class="zona ${estado}" cx="${x}" cy="${y}" r="3.6"/>`).join('')).join('')}</svg>`;

/** Tres piernas de frente: adentro, recta y afuera. Es la pierna izquierda de alguien que mira a la cámara. */
export const dibujoAngulos = (textos) => `<svg class="dibujo" viewBox="0 0 300 118" role="img" aria-label="${textos.join(', ')}">${[[-13, '+'], [0, '0°'], [13, '−']].map(([dx, signo], i) => {
  const x = 50 + i * 100;
  return `<path class="eje" d="M${x},14 V88"/>${linea([[x, 14], [x + dx, 50], [x, 88]], 'piel')}${linea([[x, 14], [x + dx, 50]], 'ropa')}<circle class="punto" cx="${x}" cy="14" r="3.5"/><circle class="punto" cx="${x + dx}" cy="50" r="3.5"/><circle class="punto" cx="${x}" cy="88" r="3.5"/><text x="${x + 24}" y="54">${signo}</text><text x="${x}" y="110" text-anchor="middle">${textos[i]}</text>`;
}).join('')}</svg>`;

/** Ejemplo de la portada: piernas de frente. x es la posición de la rodilla izquierda (a la derecha del dibujo). */
export const RODILLA = { adentro: 204, recta: 246, afuera: 288 };
export const piernaEjemplo = (x) => ({ pierna: `M230,96 L${x},226 L262,372`, pantalon: `M230,96 L${230 + (x - 230) * 0.68},184`, x });
export const dibujoEjemplo = (texto) => {
  const p = piernaEjemplo(RODILLA.recta);
  return `<svg class="ejemplo" viewBox="0 0 400 430" role="img" aria-label="${texto}">
  <path d="M0,398 H400 V430 H0Z" fill="#1467c8"/><path d="M0,398 H400 V408 H0Z" fill="#4c9bee"/>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M170,96 L154,226 L138,372" stroke="#a9673f" stroke-width="46"/><path data-p="pierna" d="${p.pierna}" stroke="#a9673f" stroke-width="46"/>
    <path d="M170,96 L159,184" stroke="#1d2530" stroke-width="68"/><path data-p="pantalon" d="${p.pantalon}" stroke="#1d2530" stroke-width="68"/></g>
  <path d="M142,-10 H258 L264,96 Q200,140 136,96Z" fill="#1d2530"/>
  <g fill="#fff"><path d="M112,392 Q110,358 138,356 Q164,358 163,392Z"/><path d="M237,392 Q236,358 262,356 Q290,358 288,392Z"/></g>
  <path d="M110,388 H165 V400 H110Z M235,388 H290 V400 H235Z" fill="#e0236c"/>
  <path d="M230,96 L262,372" stroke="#0f5cb5" stroke-width="3" stroke-dasharray="7 7"/>
  <path data-p="linea" d="${p.pierna}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="1 11" stroke-linecap="round"/>
  <g fill="#fff" stroke="#e0236c" stroke-width="6"><circle cx="230" cy="96" r="11"/><circle data-p="rodilla" cx="${p.x}" cy="226" r="11"/><circle cx="262" cy="362" r="11"/></g></svg>`;
};

/** Portada: unas piernas subiendo escalones, con los puntos que mide el programa. */
export const portada = `<svg class="portada" viewBox="0 0 620 560" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
  <circle cx="452" cy="150" r="104" fill="#fff" opacity=".55"/>
  <path d="M0,560 V500 H210 V420 H400 V340 H620 V560Z" fill="#1467c8"/>
  <path d="M0,500 H210 V516 H0Z M210,420 H400 V436 H210Z M400,340 H620 V356 H400Z" fill="#4c9bee"/>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M262,96 L226,262 L132,404" stroke="#7d4a2f" stroke-width="62"/>
    <path d="M262,96 L232,232" stroke="#10151c" stroke-width="92"/>
    <path d="M270,90 L402,186" stroke="#a9673f" stroke-width="78"/>
    <path d="M402,186 L330,352" stroke="#a9673f" stroke-width="60"/>
    <path d="M414,196 L346,350" stroke="#c07d50" stroke-width="14"/>
    <path d="M266,84 L352,148" stroke="#1d2530" stroke-width="104"/>
    <path d="M352,224 L408,248" stroke="#e0236c" stroke-width="18" stroke-linecap="butt"/>
  </g>
  <path d="M206,-10 H330 L334,96 Q270,140 202,84Z" fill="#1d2530"/>
  <path d="M296,366 Q300,342 330,346 L360,350 Q372,374 412,384 Q424,390 420,418 H290Z" fill="#fff"/>
  <path d="M288,408 H422 V421 H288Z" fill="#e0236c"/>
  <path d="M98,420 Q92,396 118,392 L150,404 Q160,440 196,462 Q204,470 196,494 L176,498 Q120,470 98,420Z" fill="#dfe9f3"/>
  <path d="M92,418 Q110,470 172,500 L196,496 L196,484 L174,486 Q124,462 104,412Z" fill="#e0236c"/>
  <path d="M274,92 L404,186 L332,352" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="2 13" stroke-linecap="round"/>
  <g fill="#fff" stroke="#e0236c" stroke-width="7"><circle cx="274" cy="92" r="14"/><circle cx="404" cy="186" r="14"/><circle cx="332" cy="352" r="14"/></g>
</svg>`;
