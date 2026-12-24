// Conexión MCP: permite que la IA que la persona ya usa lea el caso que ella descargó.
// Solo lectura. No abre puertos ni envía nada: habla con el programa de IA por stdin/stdout.
// Solo mira archivos carefromzero-*.json de una carpeta (Descargas, o CAREFROMZERO_CARPETA).
import { readdir, readFile, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { ACTIVIDADES } from '../src/datos/actividades.js';
import { EJERCICIOS } from '../src/datos/ejercicios.js';
import { FORMATO, MAX_IMAGENES, REGLAS_IA } from '../src/ia/caso.js';

const CARPETA = process.env.CAREFROMZERO_CARPETA || join(homedir(), 'Downloads');
const MAXIMO = 20e6;
const FOTOS = [...ACTIVIDADES.map((a) => a.id), ...Array.from({ length: MAX_IMAGENES }, (_, i) => `informe_${i + 1}`)];
const AYUDA = `No encontré ningún caso en ${CARPETA}. En CareFromZero, abre tu resultado, entra en "Preguntarle a mi IA" y pulsa "Descargar para MCP".`;

async function ultimoCaso() {
  const nombres = (await readdir(CARPETA).catch(() => [])).filter((n) => /^carefromzero-.*\.json$/i.test(n));
  const archivos = await Promise.all(nombres.map(async (n) => ({ ruta: join(CARPETA, n), ...(({ mtimeMs, size }) => ({ mtimeMs, size }))(await stat(join(CARPETA, n))) })));
  for (const a of archivos.filter((x) => x.size < MAXIMO).sort((x, y) => y.mtimeMs - x.mtimeMs)) {
    try {
      const caso = JSON.parse(await readFile(a.ruta, 'utf8'));
      if (caso.formato === FORMATO && typeof caso.texto === 'string') return caso;
    } catch { /* archivo dañado: se prueba el anterior */ }
  }
  return null;
}
const texto = (t) => ({ content: [{ type: 'text', text: t }] });
const soloLectura = { readOnlyHint: true, openWorldHint: false };

serveStdio(() => {
  const servidor = new McpServer({ name: 'carefromzero', version: '0.1.0' }, { instructions: REGLAS_IA });

  servidor.registerTool('ver_mi_caso', {
    title: 'Ver mi caso',
    description: 'Lee el último caso que la persona descargó de CareFromZero: medidas de sus videos, observaciones y plan. Úsala primero.',
    annotations: soloLectura,
  }, async () => {
    const caso = await ultimoCaso();
    if (!caso) return texto(AYUDA);
    const fotos = FOTOS.filter((id) => caso.fotos?.[id]);
    return texto(`${REGLAS_IA}\n\nCaso creado: ${caso.creado}\n\n${caso.texto}\n\nFotos disponibles (herramienta ver_fotos): ${fotos.join(', ') || 'la persona no las compartió'}.`);
  });

  servidor.registerTool('ver_fotos', {
    title: 'Ver fotos',
    description: 'Con el nombre de un video, muestra seis momentos en orden, con la cara tapada y las líneas del cuerpo. Con informe_1, informe_2..., una imagen que la persona subió de su resonancia o informe: no la uses para diagnosticar.',
    inputSchema: z.object({ actividad: z.enum(FOTOS) }),
    annotations: soloLectura,
  }, async ({ actividad }) => {
    const caso = await ultimoCaso();
    if (!caso) return texto(AYUDA);
    const foto = /^data:(image\/jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(caso.fotos?.[actividad] ?? '');
    return foto ? { content: [{ type: 'image', mimeType: foto[1], data: foto[2] }] } : texto('La persona no compartió esa foto.');
  });

  servidor.registerTool('ver_ejercicios', {
    title: 'Ver ejercicios',
    description: 'Lista los ejercicios de CareFromZero con nivel (1 suave, 3 exigente), dosis y explicación.',
    annotations: soloLectura,
  }, async () => texto(JSON.stringify(EJERCICIOS, null, 1)));

  return servidor;
});
