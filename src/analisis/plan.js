import { t } from '../idiomas/index.js';
import { EJERCICIOS } from '../datos/ejercicios.js';
import { leerConsulta, leerHuesos } from '../datos/consulta.js';
import { DIAGNOSTICOS } from '../datos/diagnosticos.js';

/** datos: { edad, peso, estatura, dolor (0-10), alertas: [], diagnosticos: [], evitar: [], consulta, dolioAl: { idActividad: 'no' | 'poco' | 'mucho' } } */
export function crearPlan(datos, hallazgos) {
  const consulta = leerConsulta(datos);
  if (datos.alertas?.length || consulta.urgente) return { bloqueado: true, ejercicios: [], avisos: [] };
  const avisos = [];
  const imc = datos.peso && datos.estatura ? datos.peso / (datos.estatura / 100) ** 2 : null;
  let nivel = datos.dolor >= 5 ? 1 : 2;
  // Con más peso corporal cada repetición de pie carga más la rodilla: se empieza sin peso encima.
  if (imc >= 30 && datos.dolor >= 3) nivel = 1;
  if (datos.edad >= 65) { nivel = 1; avisos.push(t('Haz los ejercicios de pie junto a algo firme donde agarrarte, y con alguien cerca.')); }
  if (datos.edad < 18) avisos.push(t('Haz este plan con una persona adulta, y pregúntale antes a un profesional.'));
  if (datos.dolor >= 7) avisos.push(t('Tienes mucho dolor. Intenta que te vea un profesional antes de empezar.'));

  if (consulta.suave || leerHuesos(datos).suave) nivel = 1;
  avisos.push(...consulta.avisos);
  if (Object.values(datos.dolioAl ?? {}).includes('mucho')) {
    nivel = 1;
    avisos.push(t('Te dolió bastante al moverte para el video. Empieza por lo más suave y no repitas ese movimiento por ahora.'));
  }

  for (const d of DIAGNOSTICOS.filter((x) => datos.diagnosticos?.includes(x.id))) {
    if (d.suave) nivel = 1;
    avisos.push(t(d.aviso));
  }

  // Lo que prohibió el médico manda sobre todo lo demás.
  const permitidos = EJERCICIOS.filter((e) => !e.tipos?.some((t) => datos.evitar?.includes(t)));
  // La base siempre combina muslo y cadera; lo visto en el video decide qué va primero.
  const zonas = [...new Set([...hallazgos.flatMap((h) => h.zonas), 'muslo', 'cadera'])];
  const puntaje = (e) => e.zonas.reduce((s, z) => s + (zonas.includes(z) ? zonas.length - zonas.indexOf(z) : 0), 0);
  const elegir = (n) => permitidos.filter((e) => e.nivel === n && !e.movilidad).sort((a, b) => puntaje(b) - puntaje(a));

  const ahora = elegir(nivel).slice(0, 4);
  for (const z of ['muslo', 'cadera']) {
    const falta = !ahora.some((e) => e.zonas.includes(z)) && elegir(nivel).find((e) => e.zonas.includes(z));
    if (falta) ahora[ahora.length - 1] = falta;
  }
  const movilidad = permitidos.filter((e) => e.movilidad && zonas.includes(e.zonas[0]));
  return { bloqueado: false, nivel, ejercicios: [...movilidad, ...ahora], despues: elegir(nivel + 1).slice(0, 3), avisos };
}
