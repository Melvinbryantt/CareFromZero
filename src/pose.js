// Lee el video cuadro por cuadro DENTRO del navegador. El video no se envía a ningún sitio.
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';

const modelo = (cual) => `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_${cual}/float16/1/pose_landmarker_${cual}.task`;
// El más preciso pesa 30 MB y el normal 9. Con ahorro de datos, mala conexión o poca memoria se usa el normal.
const puedeConElPreciso = () => {
  const { connection: red, deviceMemory: memoria } = navigator;
  return !red?.saveData && !/2g|3g/.test(red?.effectiveType ?? '') && !(memoria < 4);
};
const CUADROS_POR_SEGUNDO = 15;
const MAX_SEGUNDOS = 30;
export const MAX_TODO = 120; // segundos de un video con varios movimientos
const HUESOS = [[11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];

const esperar = (el, evento) => new Promise((ok, mal) => {
  const limpiar = () => { el.removeEventListener(evento, bien); el.removeEventListener('error', error); };
  const bien = () => { limpiar(); ok(); };
  const error = () => { limpiar(); mal(new Error('No pude abrir este video. Prueba con otro formato, como MP4.')); };
  el.addEventListener(evento, bien);
  el.addEventListener('error', error);
});

async function irA(video, t) {
  if (Math.abs(video.currentTime - t) < 1e-4 && video.readyState >= 2) return;
  const listo = esperar(video, 'seeked');
  video.currentTime = t;
  await listo;
}

async function abrir(archivo) {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  const listo = esperar(video, 'loadeddata');
  video.src = URL.createObjectURL(archivo);
  await listo;
  if (!Number.isFinite(video.duration)) { // algunas grabaciones no guardan su duración
    const d = esperar(video, 'seeked');
    video.currentTime = 1e6;
    await d;
  }
  return video;
}

/** etiquetas: [{ punto, texto }], para escribir el ángulo al lado de la articulación. */
function dibujar(lienzo, video, puntos, etiquetas = []) {
  const escala = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
  lienzo.width = video.videoWidth * escala;
  lienzo.height = video.videoHeight * escala;
  const c = lienzo.getContext('2d');
  c.drawImage(video, 0, 0, lienzo.width, lienzo.height);
  if (!puntos) return;
  const xy = (i) => [puntos[i].x * lienzo.width, puntos[i].y * lienzo.height];
  // Tapa la cara: la persona puede enseñar el resultado sin ser reconocida.
  const [nx, ny] = xy(0);
  const radio = Math.max(Math.hypot(xy(11)[0] - xy(12)[0], xy(11)[1] - xy(12)[1]) * 0.45, Math.abs((xy(11)[1] + xy(12)[1]) / 2 - ny) * 0.75,
    Math.hypot(xy(11)[0] - xy(23)[0], xy(11)[1] - xy(23)[1]) * 0.32); // de lado los hombros se ven juntos
  c.fillStyle = '#1d3b36';
  c.beginPath(); c.arc(nx, ny, radio, 0, 7); c.fill();
  c.lineWidth = Math.max(3, lienzo.height / 160);
  c.strokeStyle = '#ffd23f';
  for (const [a, b] of HUESOS) { c.beginPath(); c.moveTo(...xy(a)); c.lineTo(...xy(b)); c.stroke(); }
  c.fillStyle = '#fff';
  for (const i of [23, 24, 25, 26, 27, 28]) { c.beginPath(); c.arc(...xy(i), c.lineWidth * 1.4, 0, 7); c.fill(); }
  const alto = Math.max(16, lienzo.height / 22);
  c.font = `700 ${alto}px sans-serif`; c.textBaseline = 'middle';
  for (const { punto, texto } of etiquetas) {
    const [x, y] = xy(punto); const ancho = c.measureText(texto).width + alto * 0.7;
    const izquierda = Math.min(x + alto * 0.8, lienzo.width - ancho); // que no se salga de la imagen
    c.fillStyle = '#10151c'; c.fillRect(izquierda, y - alto * 0.7, ancho, alto * 1.4);
    c.fillStyle = '#fff'; c.fillText(texto, izquierda + alto * 0.35, y);
  }
}

async function crearDetector(cual = 'full') {
  const motor = await FilesetResolver.forVisionTasks(new URL('wasm', document.baseURI).href);
  const crear = (delegate) => PoseLandmarker.createFromOptions(motor, {
    baseOptions: { modelAssetPath: modelo(cual), delegate }, runningMode: 'VIDEO', numPoses: 1,
  });
  return crear('GPU').catch(() => crear('CPU')).catch((e) => {
    if (cual === 'full') throw e;
    return crearDetector('full');
  });
}

/** Para mirar la cámara en directo antes de grabar. mirar() → puntos o null */
export async function detectorEnVivo() {
  const detector = await crearDetector();
  return {
    mirar: (video) => (video.readyState >= 2 && video.videoWidth ? detector.detectForVideo(video, performance.now()).landmarks[0] ?? null : null),
    cerrar: () => detector.close(),
  };
}

export async function leerVideo(archivo, lienzo, avance, maximo = MAX_SEGUNDOS, cual = puedeConElPreciso() ? 'heavy' : 'full') {
  const video = await abrir(archivo);
  let detector;
  try {
    detector = await crearDetector(cual);
    const fin = Math.min(video.duration, maximo);
    const total = Math.floor(fin * CUADROS_POR_SEGUNDO);
    const cuadros = [];
    for (let i = 0; i < total; i++) {
      const t = i / CUADROS_POR_SEGUNDO;
      await irA(video, t);
      const r = detector.detectForVideo(video, Math.round(t * 1000) + 1);
      const puntos = r.landmarks[0]?.map(({ x, y, visibility }) => ({ x, y, visibility })) ?? null;
      cuadros.push({ t, puntos });
      dibujar(lienzo, video, puntos);
      avance((i + 1) / total);
      if (i % 3 === 0) await new Promise((ok) => setTimeout(ok)); // deja respirar a la pantalla
    }
    return {
      cuadros,
      aspecto: video.videoWidth / video.videoHeight,
      recortado: video.duration > maximo,
      async foto(t) {
        await irA(video, t);
        const lienzoFoto = document.createElement('canvas');
        dibujar(lienzoFoto, video, cuadros.find((c) => Math.abs(c.t - t) < 1e-6)?.puntos);
        return lienzoFoto.toDataURL('image/jpeg', 0.8);
      },
      /** Seis momentos en una sola imagen. Solo cuadros con cuerpo detectado: sin él no se puede tapar la cara. */
      async hoja(importantes, [desde, hasta] = [0, Infinity]) {
        const conCuerpo = cuadros.filter((c) => c.puntos && c.t >= desde && c.t <= hasta);
        const elegidos = new Set(conCuerpo.filter((c) => importantes.some((t) => Math.abs(t - c.t) < 1e-6)).slice(0, 2));
        for (let i = 0; i < 6 && elegidos.size < 6; i++) elegidos.add(conCuerpo[Math.round(((i + 0.5) / 6) * (conCuerpo.length - 1))]);
        const orden = [...elegidos].sort((a, b) => a.t - b.t);
        const ancho = video.videoWidth > video.videoHeight ? 400 : 260;
        const alto = Math.round((ancho * video.videoHeight) / video.videoWidth);
        const hoja = document.createElement('canvas');
        hoja.width = ancho * 3;
        hoja.height = alto * Math.ceil(orden.length / 3);
        const c = hoja.getContext('2d');
        const uno = document.createElement('canvas');
        for (const [i, cuadro] of orden.entries()) {
          await irA(video, cuadro.t);
          dibujar(uno, video, cuadro.puntos);
          const [x, y] = [(i % 3) * ancho, Math.floor(i / 3) * alto];
          c.drawImage(uno, x, y, ancho, alto);
          c.fillStyle = '#000'; c.fillRect(x, y, 64, 24);
          c.fillStyle = '#fff'; c.font = '16px sans-serif'; c.fillText(`${cuadro.t.toFixed(1)} s`, x + 6, y + 18);
        }
        return hoja.toDataURL('image/jpeg', 0.75);
      },
      /** Reproduce el video con el esqueleto. etiquetas(t) → lo que se escribe; alCambiar(t, andando) en cada imagen. */
      ver(lienzoVer, { desde = 0, hasta = Infinity, etiquetas, alCambiar }) {
        const tope = Math.min(hasta, cuadros.at(-1).t);
        const pintar = () => {
          const t = Math.min(tope, video.currentTime);
          const { puntos } = cuadros[Math.min(cuadros.length - 1, Math.round(t * CUADROS_POR_SEGUNDO))];
          if (puntos) dibujar(lienzoVer, video, puntos, etiquetas(t));
          else { const c = lienzoVer.getContext('2d'); c.fillStyle = '#1d3b36'; c.fillRect(0, 0, lienzoVer.width, lienzoVer.height); } // sin cuerpo no se puede tapar la cara
          alCambiar(t, !video.paused);
        };
        const seguir = () => {
          if (!lienzoVer.isConnected || video.currentTime >= tope) video.pause();
          if (!lienzoVer.isConnected) return;
          pintar();
          if (!video.paused) requestAnimationFrame(seguir);
        };
        let pedido = null; let yendo = false;
        const ir = async (t) => {
          video.pause(); pedido = Math.max(desde, Math.min(tope, t));
          if (yendo) return; // al arrastrar llegan muchos: solo importa el último
          yendo = true;
          try { while (pedido != null) { const a = pedido; pedido = null; await irA(video, a); if (lienzoVer.isConnected) pintar(); } } finally { yendo = false; }
        };
        return {
          ir,
          async andar(velocidad) {
            if (!video.paused) { video.pause(); return; }
            if (video.currentTime >= tope - 0.05 || video.currentTime < desde) await ir(desde);
            video.playbackRate = velocidad;
            await video.play();
            seguir();
          },
          parar: () => video.pause(),
        };
      },
      cerrar() { URL.revokeObjectURL(video.src); video.removeAttribute('src'); },
    };
  } catch (e) {
    URL.revokeObjectURL(video.src);
    throw e;
  } finally {
    detector?.close();
  }
}
