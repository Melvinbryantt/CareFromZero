// Copia los motores de MediaPipe y de PDF a public/ para servirlo desde el propio programa.
import { cpSync, mkdirSync, existsSync } from 'node:fs';
const origen = 'node_modules/@mediapipe/tasks-vision/wasm';
if (existsSync(origen)) {
  mkdirSync('public', { recursive: true });
  cpSync(origen, 'public/wasm', { recursive: true, filter: (f) => !f.includes('mask_tracker') });
}
const pdf = 'node_modules/pdfjs-dist/wasm'; // para informes escaneados
if (existsSync(pdf)) for (const f of ['openjpeg.wasm', 'jbig2.wasm', 'qcms_bg.wasm']) cpSync(`${pdf}/${f}`, `public/wasm/pdf/${f}`);
