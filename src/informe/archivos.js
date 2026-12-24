// Abre el informe (PDF) y las imágenes que elige la persona. Todo ocurre en su equipo.
// Las imágenes no se interpretan: solo se guardan en memoria para enseñarlas.
const LADO = 1600;
const PAGINAS_TEXTO = 20;
const PAGINAS_IMAGEN = 6;

const lienzo = (ancho, alto) => Object.assign(document.createElement('canvas'), { width: Math.round(ancho), height: Math.round(alto) });

/** Se vuelve a dibujar como JPEG: así se pierden los datos ocultos del archivo (lugar, fecha, equipo). */
async function leerImagen(archivo) {
  const mapa = await createImageBitmap(archivo);
  const k = Math.min(1, LADO / Math.max(mapa.width, mapa.height));
  const c = lienzo(mapa.width * k, mapa.height * k);
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(mapa, 0, 0, c.width, c.height);
  mapa.close();
  return c.toDataURL('image/jpeg', 0.85);
}

async function leerPDF(archivo) {
  const [pdfjs, { default: motor }] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.min.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = motor;
  const tarea = pdfjs.getDocument({ data: await archivo.arrayBuffer(), wasmUrl: new URL('wasm/pdf/', document.baseURI).href });
  try {
    const pdf = await tarea.promise;
    let texto = '';
    for (let n = 1; n <= Math.min(pdf.numPages, PAGINAS_TEXTO); n++) {
      const { items } = await (await pdf.getPage(n)).getTextContent();
      texto += `${items.map((i) => (i.str ?? '') + (i.hasEOL ? '\n' : '')).join('')}\n`;
    }
    if (texto.replace(/\s/g, '').length > 60) return { texto, imagenes: [] };
    // Es un papel escaneado: no hay letras que leer, solo la foto de cada página.
    const imagenes = [];
    for (let n = 1; n <= Math.min(pdf.numPages, PAGINAS_IMAGEN); n++) {
      const pagina = await pdf.getPage(n);
      const base = pagina.getViewport({ scale: 1 });
      const vista = pagina.getViewport({ scale: LADO / Math.max(base.width, base.height) });
      const canvas = lienzo(vista.width, vista.height);
      await pagina.render({ canvas, viewport: vista }).promise;
      imagenes.push(canvas.toDataURL('image/jpeg', 0.85));
    }
    return { texto: '', imagenes };
  } finally { await tarea.destroy(); }
}

/** → { texto, imagenes: [dataURL], fallidos: [nombre] } */
export async function leerArchivos(archivos) {
  const todo = { texto: '', imagenes: [], fallidos: [] };
  for (const a of archivos) {
    try {
      const r = a.type === 'application/pdf' || /\.pdf$/i.test(a.name) ? await leerPDF(a) : { texto: '', imagenes: [await leerImagen(a)] };
      todo.texto += r.texto; todo.imagenes.push(...r.imagenes);
    } catch (e) { console.warn('No se pudo abrir', e?.name); todo.fallidos.push(a.name); }
  }
  return todo;
}
