// Dentro del programa todo va en kilos y centímetros. Esto solo cambia cómo se escribe y se lee.
export const LB = 0.45359237;
export const PULGADA = 2.54;

/** Acepta coma o punto. Vacío o inválido → null. */
export const numero = (texto) => {
  const s = String(texto ?? '').trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null;
};
export const aKilos = (valor, unidad) => (unidad === 'lb' ? valor * LB : valor);
export const deKilos = (kg, unidad) => Math.round((unidad === 'lb' ? kg / LB : kg) * 10) / 10;
/** Si alguien escribe 170 en metros, quiso decir centímetros. */
export const metrosACm = (m) => (m > 3 ? m : m * 100);
export const piesACm = (pies, pulgadas) => (pies * 12 + pulgadas) * PULGADA;
export const cmAPies = (cm) => {
  const total = Math.round(cm / PULGADA);
  return { pies: Math.floor(total / 12), pulgadas: total % 12 };
};
export const verPeso = (kg, unidad) => `${deKilos(kg, unidad)} ${unidad}`;
export const verAltura = (cm, unidad) => {
  if (unidad === 'm') return `${(cm / 100).toFixed(2)} m`;
  const { pies, pulgadas } = cmAPies(cm);
  return `${pies} ft ${pulgadas} in`;
};
