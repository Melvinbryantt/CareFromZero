// Lo que se lee y lo que dice la voz en "Un solo video con todo". Tienen que ir en el mismo orden.
export const GUION_TODO = [
  'De frente, a unos 3 pasos del teléfono: quédate quieto 2 segundos y haz 3 sentadillas despacio.',
  'De lado: quédate quieto 2 segundos y haz otras 3.',
  'Aléjate unos 7 pasos y camina hacia el teléfono.',
  'Cruza por delante del teléfono, de un lado al otro, ida y vuelta.',
  'Si hay una escalera a la vista, sube y baja 5 escalones.',
];

/** s: segundo de la grabación en que se dice. */
export const VOZ_TODO = [
  { s: 0, texto: 'Quédate quieto, de frente al teléfono.' },
  { s: 4, texto: 'Baja y sube despacio, tres veces.' },
  { s: 20, texto: 'Ahora ponte de lado y quédate quieto.' },
  { s: 26, texto: 'Baja y sube despacio, tres veces.' },
  { s: 42, texto: 'Aléjate unos siete pasos.' },
  { s: 52, texto: 'Camina hacia el teléfono, como caminas siempre.' },
  { s: 62, texto: 'Ahora cruza por delante del teléfono, de un lado al otro, y vuelve.' },
];
export const FIN_SIN_ESCALERA = 82;
export const VOZ_ESCALERA = { s: 82, texto: 'Ahora sube y baja la escalera, agarrándote. Si te duele, no la hagas.' };

/** Un solo movimiento: la voz dice sus mismos pasos. */
export const vozDe = (act) => [{ s: 0, texto: act.pasos[1] }, { s: 5, texto: act.pasos[2] }, ...(act.pasos[3] ? [{ s: 25, texto: act.pasos[3] }] : [])];
