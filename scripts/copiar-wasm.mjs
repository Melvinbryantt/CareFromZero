// Copia el motor de MediaPipe a public/ para servirlo desde el propio programa.
import { cpSync, mkdirSync, existsSync } from 'node:fs';
const origen = 'node_modules/@mediapipe/tasks-vision/wasm';
if (existsSync(origen)) {
  mkdirSync('public', { recursive: true });
  cpSync(origen, 'public/wasm', { recursive: true, filter: (f) => !f.includes('mask_tracker') });
}
