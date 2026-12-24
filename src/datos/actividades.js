export const ACTIVIDADES = [
  { id: 'sentadilla_frente', nombre: 'Sentadilla de frente', tipo: 'sentadilla', vista: 'frente',
    pasos: ['Ponte de frente al teléfono, a unos 3 pasos.', 'Quédate de pie, quieto, 2 segundos.', 'Baja y sube despacio 3 veces, solo hasta donde no te duela.'] },
  { id: 'sentadilla_lado', nombre: 'Sentadilla de lado', tipo: 'sentadilla', vista: 'lado',
    pasos: ['Ponte de lado al teléfono, a unos 3 pasos.', 'Quédate de pie, quieto, 2 segundos.', 'Baja y sube despacio 3 veces, solo hasta donde no te duela.'] },
  { id: 'caminar_frente', nombre: 'Caminar hacia el teléfono', tipo: 'pasos', vista: 'frente',
    pasos: ['Aléjate unos 7 pasos del teléfono.', 'Camina hacia él como caminas siempre.', 'Para cuando estés cerca.'] },
  { id: 'caminar_lado', nombre: 'Caminar de lado', tipo: 'pasos', vista: 'lado',
    pasos: ['Pon el teléfono a unos 5 pasos de donde vas a caminar.', 'Cruza por delante de él, de un lado al otro.', 'Tienen que verse al menos 5 pasos tuyos.'] },
  { id: 'subir', nombre: 'Subir escaleras', tipo: 'pasos', vista: 'frente',
    pasos: ['Deja el teléfono abajo, mirando a la escalera.', 'Sube 5 escalones o más, de espaldas al teléfono.', 'Usa el pasamanos si lo necesitas.'] },
  { id: 'bajar', nombre: 'Bajar escaleras', tipo: 'pasos', vista: 'frente',
    pasos: ['Deja el teléfono abajo, mirando a la escalera.', 'Baja 5 escalones o más, de frente al teléfono.', 'Usa el pasamanos. Si te duele mucho, no hagas esta.'] },
  // Movilidad: primero la pierna cercana al teléfono; luego se da la vuelta y repite con la otra.
  { id: 'mov_rodilla', nombre: 'Doblar la rodilla', tipo: 'movilidad', mide: 'rodilla', vista: 'lado', segundos: 50, evita: ['pie'],
    pasos: ['Ponte de lado al teléfono, a unos 3 pasos, agarrado a una silla.', 'Quédate de pie, quieto y bien estirado, 2 segundos.', 'Con la pierna más cercana al teléfono, lleva el talón hacia el glúteo, despacio, 3 veces.', 'Date la vuelta, quédate quieto 2 segundos y hazlo con la otra pierna.'] },
  { id: 'mov_tobillo', nombre: 'Doblar el tobillo', tipo: 'movilidad', mide: 'tobillo', vista: 'lado', segundos: 50, evita: ['pie', 'sentadilla'],
    pasos: ['Ponte de lado al teléfono, a unos 3 pasos, con las manos en una pared.', 'Quédate de pie, quieto, 2 segundos.', 'Adelanta la pierna más cercana al teléfono y lleva esa rodilla hacia la pared, sin levantar el talón, 3 veces.', 'Date la vuelta, quédate quieto 2 segundos y hazlo con la otra pierna.'] },
  { id: 'mov_cadera', nombre: 'Subir la rodilla', tipo: 'movilidad', mide: 'cadera', vista: 'lado', segundos: 50, evita: ['pie'],
    pasos: ['Ponte de lado al teléfono, a unos 3 pasos, agarrado a una silla.', 'Quédate de pie, quieto, 2 segundos.', 'Sube la rodilla más cercana al teléfono hacia el pecho, sin echarte hacia atrás, despacio, 3 veces.', 'Date la vuelta, quédate quieto 2 segundos y hazlo con la otra pierna.'] },
  // voz: segundo en que se dice cada paso, para dar 30 segundos a cada pierna.
  { id: 'equilibrio', nombre: 'Equilibrio en una pierna', tipo: 'equilibrio', vista: 'frente', segundos: 80, voz: [0, 5, 42], evita: ['pie'],
    pasos: ['Ponte de frente al teléfono, a unos 3 pasos, con una mesa o una pared al alcance de la mano. Si te mareas o te has caído hace poco, no hagas esta.', 'Quédate de pie, quieto, con los dos pies en el suelo, 2 segundos.', 'Levanta un pie y aguanta hasta 30 segundos. Si te vas a caer, agárrate y apoya el pie.', 'Descansa con los dos pies en el suelo y hazlo con la otra pierna.'] },
];
