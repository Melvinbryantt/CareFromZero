// Graba con la cámara dentro de la página. Sin sonido, y sin enviar nada.
export const hayCamara = () => Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

const TIPOS = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];

export async function grabarConCamara(vista, delante) {
  const flujo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: delante ? 'user' : 'environment', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
  vista.srcObject = flujo;
  let grabadora = null; let cerrada = false; let sonido = null; let despierta = null;
  const pitar = (tono) => {
    try {
      sonido ??= new AudioContext();
      const o = sonido.createOscillator(); const v = sonido.createGain();
      o.frequency.value = tono; v.gain.value = 0.3;
      o.connect(v).connect(sonido.destination); o.start(); o.stop(sonido.currentTime + 0.35);
    } catch { /* sin sonido también se puede */ }
  };
  const segundos = async (n, cada, seguir) => {
    const fin = performance.now() + n * 1000;
    for (let queda = n; queda > 0 && seguir(); queda = Math.ceil((fin - performance.now()) / 1000)) {
      cada(queda);
      await new Promise((ok) => setTimeout(ok, 200));
    }
  };
  return {
    get abierta() { return !cerrada; },
    /** Cuenta atrás, graba y devuelve el video. null si se canceló antes de terminar. alSegundo(s): segundos ya grabados. */
    async grabar({ espera, maximo, cuenta, alEmpezar, alSegundo }) {
      navigator.wakeLock?.request('screen').then((w) => { if (cerrada) w.release(); else despierta = w; }).catch(() => {});
      let dicho = null;
      await segundos(espera, (s) => { cuenta(String(s)); if (s <= 3 && s !== dicho) { dicho = s; pitar(500); } }, () => !cerrada);
      if (cerrada) return null;
      const trozos = [];
      const tipo = TIPOS.find((x) => MediaRecorder.isTypeSupported(x));
      grabadora = new MediaRecorder(flujo, { ...(tipo ? { mimeType: tipo } : {}), videoBitsPerSecond: 4e6 });
      grabadora.ondataavailable = (e) => e.data.size && trozos.push(e.data);
      const listo = new Promise((ok, mal) => { grabadora.onstop = ok; grabadora.onerror = (e) => mal(e.error ?? new Error('No se pudo grabar')); });
      grabadora.start(1000);
      pitar(900);
      alEmpezar();
      const activa = () => grabadora.state === 'recording';
      await Promise.race([listo, segundos(maximo, (s) => { cuenta(`● ${s}`); alSegundo(maximo - s); }, activa)]);
      if (activa()) grabadora.stop();
      await listo;
      if (cerrada) return null;
      pitar(900);
      return new File(trozos, 'video', { type: grabadora.mimeType });
    },
    parar() { if (grabadora?.state === 'recording') grabadora.stop(); },
    cerrar() {
      cerrada = true;
      if (grabadora?.state === 'recording') grabadora.stop();
      flujo.getTracks().forEach((p) => p.stop());
      vista.srcObject = null;
      despierta?.release().catch(() => {});
      setTimeout(() => sonido?.close(), 600);
    },
  };
}
