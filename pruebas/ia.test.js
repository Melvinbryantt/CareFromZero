import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { textoDelCaso, archivoDelCaso } from '../src/ia/caso.js';

const caso = {
  datos: { edad: 41, peso: 77, unidadPeso: 'kg', dolor: 4, diagnosticos: ['menisco'], evitar: ['escalon'], notas: 'nota-privada' },
  resultados: { sentadilla_lado: { valido: true, repeticiones: 3, medidas: { flexion_rodilla: { valor: 88, t: 1 } } } },
  hallazgos: [], plan: { ejercicios: [{ nombre: 'Puente', dosis: '2 series' }] },
};

test('sin permiso, los datos de salud no aparecen', () => {
  const con = textoDelCaso(caso, { salud: true });
  for (const x of ['41', '77 kg', 'menisco', 'escalones', 'nota-privada']) assert.ok(con.includes(x), x);
  const sin = textoDelCaso(caso, { salud: false });
  for (const x of ['41', '77', 'menisco', 'escalones', 'nota-privada']) assert.ok(!sin.includes(x), x);
  assert.ok(sin.includes('88°'));
});

test('la conexión MCP entrega el caso, las fotos y nada de otros archivos', async () => {
  const carpeta = await mkdtemp(join(tmpdir(), 'cfz-'));
  const hijo = spawn(process.execPath, ['mcp/servidor.mjs'], { env: { ...process.env, CAREFROMZERO_CARPETA: carpeta } });
  try {
    let salida = '';
    const espera = new Map();
    hijo.stdout.on('data', (d) => {
      salida += d;
      const lineas = salida.split('\n');
      salida = lineas.pop();
      for (const l of lineas.filter(Boolean)) { const m = JSON.parse(l); espera.get(m.id)?.(m); }
    });
    let n = 0;
    const enviar = (m) => hijo.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...m })}\n`);
    const pedir = (method, params) => new Promise((ok) => { const id = ++n; espera.set(id, ok); enviar({ id, method, params }); });
    const usar = async (name, args = {}) => (await pedir('tools/call', { name, arguments: args })).result;

    await pedir('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'prueba', version: '1' } });
    enviar({ method: 'notifications/initialized' });
    assert.deepEqual((await pedir('tools/list', {})).result.tools.map((t) => t.name).sort(), ['ver_ejercicios', 'ver_fotos', 'ver_mi_caso']);

    assert.match((await usar('ver_mi_caso')).content[0].text, /No encontré/);
    await writeFile(join(carpeta, 'otro.json'), '{"texto":"secreto"}');
    await writeFile(join(carpeta, 'carefromzero-roto.json'), '{');
    await writeFile(join(carpeta, 'carefromzero-a.json'), archivoDelCaso(textoDelCaso(caso, { salud: false }), { sentadilla_lado: 'data:image/jpeg;base64,AAAA', informe_1: 'data:image/jpeg;base64,BBBB' }));
    const t = (await usar('ver_mi_caso')).content[0].text;
    assert.ok(t.includes('88°') && t.includes('sentadilla_lado') && !t.includes('secreto'));
    assert.deepEqual((await usar('ver_fotos', { actividad: 'sentadilla_lado' })).content[0], { type: 'image', mimeType: 'image/jpeg', data: 'AAAA' });
    assert.equal((await usar('ver_fotos', { actividad: 'informe_1' })).content[0].data, 'BBBB');
    assert.match((await usar('ver_fotos', { actividad: 'subir' })).content[0].text, /no compartió/);
    assert.match((await usar('ver_ejercicios')).content[0].text, /Puente/);
  } finally {
    hijo.kill();
    await rm(carpeta, { recursive: true, force: true });
  }
});
