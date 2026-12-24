import '@fontsource-variable/figtree';
import { t, idioma, ponerIdioma, IDIOMAS } from './idiomas/index.js';
import { ACTIVIDADES } from './datos/actividades.js';
import { EJERCICIOS } from './datos/ejercicios.js';
import { ALERTAS } from './datos/seguridad.js';
import { DIAGNOSTICOS, EVITAR } from './datos/diagnosticos.js';
import { verMedida, enPalabras } from './datos/medidas.js';
import { numero, aKilos, deKilos, metrosACm, piesACm, cmAPies, verPeso, verAltura } from './datos/unidades.js';
import { textoDelCaso, mensajeParaIA, archivoDelCaso, MAX_IMAGENES } from './ia/caso.js';
import { dibujoEjercicio, dibujoGrabacion, dibujoAngulos, dibujoEjemplo, dibujoCuerpo, piernaEjemplo, RODILLA, portada } from './dibujos.js';
import { leerArchivos } from './informe/archivos.js';
import { resumirInforme, pistasDelInforme } from './informe/texto.js';
import { leerVideo } from './pose.js';
import { analizar } from './analisis/analisis.js';
import { buscarHallazgos } from './analisis/hallazgos.js';
import { mapaDelCuerpo } from './analisis/mapa.js';
import { crearPlan } from './analisis/plan.js';

// Todo vive en la memoria de esta pestaña. Al cerrarla, se borra.
const estado = { datos: { alertas: [], diagnosticos: [], evitar: [], dolor: 3, imagenes: [], pistas: {} }, resultados: {}, videos: {} };
const app = document.querySelector('#app');
const $ = (s) => app.querySelector(s);
const escapar = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const PASOS = 5;
let guardarPantalla = null; // guarda lo escrito si se cambia de idioma a mitad de una pantalla
let pantallaActual = null;

/** paso: número de paso, o null para pantallas de ancho completo. */
function pantalla(html, { paso = null, acciones = {}, volver = null, guardar = null, ancha = false } = {}) {
  app.className = ancha ? 'ancha' : 'hoja';
  app.innerHTML = `${paso ? `<div class="avance"><p>${t('Paso {n} de {total}', { n: paso, total: PASOS })}</p><progress max="${PASOS}" value="${paso}" aria-hidden="true"></progress></div>` : ''}${html}`;
  app.onchange = null;
  app.onclick = (e) => acciones[e.target.closest('[data-ir]')?.dataset.ir]?.(e);
  pantallaActual = volver;
  guardarPantalla = guardar;
  marco();
  window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}

function marco() {
  const cab = document.querySelector('header');
  cab.innerHTML = `<button class="marca" id="marca">CareFromZero</button>
    ${pantallaActual ? `<label class="lengua"><span>${t('Idioma')}</span><select id="lengua">${Object.entries(IDIOMAS).map(([id, n]) => `<option value="${id}" ${id === idioma() ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}`;
  cab.querySelector('#marca').onclick = () => pantallaActual && inicio();
  const lengua = cab.querySelector('#lengua');
  if (lengua) lengua.onchange = () => { guardarPantalla?.(); ponerIdioma(lengua.value); pantallaActual(); };
  const pie = document.querySelector('footer');
  pie.innerHTML = `<p>${t('CareFromZero no da diagnósticos y no reemplaza a un médico ni a un fisioterapeuta.')}</p>
    <p><button class="enlace" id="tecnico">${t('Cómo funciona por dentro')}</button> · <a href="https://github.com/Melvinbryantt/CareFromZero" target="_blank" rel="noopener">${t('Proyecto abierto en GitHub')}</a></p>`;
  const enlace = pie.querySelector('#tecnico');
  enlace.disabled = !pantallaActual;
  enlace.onclick = () => { guardarPantalla?.(); tecnico(pantallaActual); };
}

/** citas: { id: frase del informe } que se enseña debajo de la opción */
const casillas = (nombre, lista, marcadas, citas = {}) => `<div class="opciones">${lista.map((o) =>
  `<label class="opcion"><input type="checkbox" name="${nombre}" value="${o.id}" ${marcadas.includes(o.id) ? 'checked' : ''}><span>${t(o.texto)}${citas[o.id] ? `<small>${t('Tu informe dice:')} «${escapar(citas[o.id])}»</small>` : ''}</span></label>`).join('')}</div>`;
const marcadas = (nombre) => [...app.querySelectorAll(`[name=${nombre}]:checked`)].map((i) => i.value);
/** Botones de elegir uno: lista = [[valor, texto]] */
const elegir = (nombre, lista, valor) => `<div class="elegir">${lista.map(([v, texto]) =>
  `<label><input type="radio" name="${nombre}" value="${v}" ${v === valor ? 'checked' : ''}><span>${texto}</span></label>`).join('')}</div>`;
const elegido = (nombre) => $(`[name=${nombre}]:checked`)?.value ?? null;
const botones = (principal, extra = '') => `<div class="fila"><button data-ir="seguir">${principal}</button><button class="segundo" data-ir="atras">${t('Atrás')}</button>${extra}</div>`;
const error = (texto, foco) => { $('#error').textContent = texto; $(foco)?.focus(); };

function pedirIdioma() {
  pantalla(`<div class="centro"><h1>¿En qué idioma prefieres leer?<br><span lang="en">Choose your language</span></h1>
    <div class="fila">${Object.entries(IDIOMAS).map(([id, n]) => `<button class="grande" data-ir="${id}" lang="${id}">${n}</button>`).join('')}</div></div>`, {
    acciones: Object.fromEntries(Object.keys(IDIOMAS).map((id) => [id, () => { ponerIdioma(id); inicio(); }])),
  });
}

function inicio() {
  const silla = EJERCICIOS.find((e) => e.id === 'silla');
  const pregunta = (p, r) => `<details><summary>${p}</summary><p>${r}</p></details>`;
  pantalla(`
    <section class="heroe"><div><h1>${t('¿Te duele la rodilla? Mira cómo te mueves')}</h1>
      <p>${t('Grábate con tu teléfono. La página mira cómo se mueven tus piernas y te da ejercicios para empezar en casa. Es gratis.')}</p>
      <button class="grande" data-ir="seguir">${t('Empezar')}</button></div>${portada}</section>
    <section class="banda prueba-ya"><div>${dibujoEjemplo(t('Dibujo de unas piernas de frente, con puntos en la cadera, la rodilla y el tobillo'))}</div>
      <div><h2>${t('Esto es lo que mira')}</h2><p>${t('Mueve la rodilla del dibujo y lee lo que te diría la página.')}</p>
        ${elegir('ejemplo', [['adentro', t('Adentro')], ['recta', t('Recta')], ['afuera', t('Afuera')]], 'recta')}
        <div id="ejemplo" aria-live="polite"></div></div></section>
    <section class="banda como"><h2>${t('Cómo se hace')}</h2><ol>
      <li><h3>${t('Respondes unas preguntas')}</h3><p>${t('Tu edad, cuánto te duele y qué te ha dicho el médico.')}</p></li>
      <li><h3>${t('Te grabas')}</h3><p>${t('Apoya el teléfono, haz el movimiento y elige el video. Con uno ya basta.')}</p></li>
      <li><h3>${t('Ves tu resultado')}</h3><p>${t('Te enseña lo que vio, qué puede significar y qué ejercicios hacer.')}</p></li></ol></section>
    <section class="banda clara"><h2>${t('Elige el movimiento que puedas hacer')}</h2>
      <ul class="movimientos">${ACTIVIDADES.map((a) => `<li>${dibujoGrabacion(a.id, '')}<span>${t(a.nombre)}</span></li>`).join('')}</ul></section>
    <section class="banda muestra"><div><h2>${t('Ejercicios que se entienden')}</h2><p>${t('Cada uno trae su dibujo y te dice cuántas veces hacerlo. Por ejemplo:')}</p>
      <h3>${t(silla.nombre)}</h3><p class="dosis">${t(silla.dosis)}</p><p>${t(silla.como)}</p></div>${dibujoEjercicio('silla', t(silla.nombre))}</section>
    <section class="banda rosa"><div class="dos">
      <div><h2>${t('Tu video se queda contigo')}</h2><p>${t('El video no se envía a nadie. Se mira dentro de tu teléfono o computadora, y al cerrar la página se borra todo.')}</p></div>
      <div><h2>${t('Ayuda, pero no es un médico')}</h2><p>${t('Una cámara no puede ver por dentro de tu rodilla. Si puedes ir a un médico o fisioterapeuta, ve y enséñale tu resultado.')}</p></div>
    </div></section>
    <section class="banda preguntas"><h2>${t('Preguntas')}</h2><div>
      ${pregunta(t('¿Tengo que pagar o crear una cuenta?'), t('No. Abres la página y empiezas.'))}
      ${pregunta(t('¿Qué necesito?'), t('Internet, un teléfono o computadora con un video tuyo, y espacio para que se vea tu cuerpo entero.'))}
      ${pregunta(t('¿Y si me operaron o tengo una resonancia?'), t('La página te lo pregunta. Si tu médico todavía no te deja hacer ejercicio, no te dará ejercicios.'))}
      ${pregunta(t('¿Quién revisó los ejercicios?'), t('Son ejercicios comunes para el muslo y la cadera, apoyados en estudios publicados. Todavía no los ha revisado un profesional de la salud.'))}</div></section>
    <section class="banda ayudar"><div><h2>${t('¿Eres fisioterapeuta, médico o programador?')}</h2><p>${t('Este proyecto es abierto y necesita quien lo revise y lo mejore.')}</p>
      <p><a href="https://github.com/Melvinbryantt/CareFromZero/blob/main/docs/para-profesionales.md" target="_blank" rel="noopener">${t('Revisar como profesional')}</a><a href="https://github.com/Melvinbryantt/CareFromZero/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener">${t('Ayudar con el código')}</a></p></div>
      <button class="grande" data-ir="seguir">${t('Empezar')}</button></section>`, { ancha: true, volver: inicio, acciones: { seguir: seguridad } });

  const explicar = { // las mismas frases que salen en un resultado real
    adentro: [t('Tu rodilla izquierda se va hacia adentro'), t('Cuando apoyas el peso, esa rodilla se acerca a la otra. Eso puede cargar más un lado de la rodilla. Mucha gente se mueve así y no le duele.')],
    recta: [t('Tu rodilla izquierda va casi recta'), t('Aquí la página no marca nada. Eso no descarta un problema: el dolor puede venir de algo que la cámara no ve.')],
    afuera: [t('Tu rodilla izquierda se va hacia afuera'), t('Cuando apoyas el peso, esa rodilla se separa de la otra. Puede ser la forma de tus huesos, y eso no cambia con ejercicio.')],
  };
  const parte = (p) => $(`.ejemplo [data-p=${p}]`);
  const contar = (v) => { $('#ejemplo').innerHTML = `<h3>${explicar[v][0]}</h3><p>${explicar[v][1]}</p>`; };
  let x = RODILLA.recta; let cuadro;
  const mover = (hasta) => {
    cancelAnimationFrame(cuadro);
    const desde = x; const inicio0 = performance.now();
    const duracion = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280;
    const paso = (ahora) => {
      if (!parte('rodilla')) return; // ya se cambió de pantalla
      const k = duracion ? Math.min(1, Math.max(0, ahora - inicio0) / duracion) : 1;
      x = desde + (hasta - desde) * (1 - (1 - k) ** 3);
      const p = piernaEjemplo(x);
      parte('pierna').setAttribute('d', p.pierna); parte('linea').setAttribute('d', p.pierna);
      parte('pantalon').setAttribute('d', p.pantalon); parte('rodilla').setAttribute('cx', x);
      if (k < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
  };
  contar('recta');
  app.onchange = (e) => { if (e.target.name === 'ejemplo') { contar(e.target.value); mover(RODILLA[e.target.value]); } };
}

function seguridad() {
  const guardar = () => { estado.datos.alertas = marcadas('alerta'); };
  pantalla(`
    <h1>${t('¿Te pasa algo de esto ahora?')}</h1>
    <p>${t('Son señales de que hace falta un médico. Marca las que tengas. Si no tienes ninguna, pulsa el botón de abajo.')}</p>
    ${casillas('alerta', ALERTAS, estado.datos.alertas)}
    ${botones(t('Seguir'))}`, { paso: 1, volver: seguridad, guardar, acciones: {
    atras: inicio,
    seguir() { guardar(); (estado.datos.alertas.length ? detener : cuerpo)(); },
  } });
}

function detener() {
  pantalla(`
    <h1>${t('Primero, que te vea un médico')}</h1>
    <div class="aviso fuerte"><p>${t('Marcaste:')}</p><ul>${ALERTAS.filter((a) => estado.datos.alertas.includes(a.id)).map((a) => `<li>${t(a.texto)}</li>`).join('')}</ul></div>
    <p>${t('Esto no se arregla con ejercicios. Llama hoy a un centro de salud.')}</p>
    <p><strong>${t('Ve a urgencias si te falta el aire, si tienes fiebre con la rodilla caliente, o si la pantorrilla está hinchada y duele.')}</strong></p>
    <p>${t('Cuando te hayan revisado, vuelve y seguimos.')}</p>
    <div class="fila"><button class="segundo" data-ir="atras">${t('Cambiar mis respuestas')}</button></div>`, { volver: detener, acciones: { atras: seguridad } });
}

function cuerpo() {
  const d = estado.datos;
  d.unidadPeso ??= idioma() === 'en' ? 'lb' : 'kg';
  d.unidadAltura ??= idioma() === 'en' ? 'ft' : 'm';
  const pies = d.estatura ? cmAPies(d.estatura) : {};
  const leerPeso = () => { const n = numero($('#peso').value); return n == null ? null : aKilos(n, d.unidadPeso); };
  const leerAltura = () => {
    if (d.unidadAltura === 'm') { const n = numero($('#metros').value); return n == null ? null : metrosACm(n); }
    const p = numero($('#pies').value);
    return p == null ? null : piesACm(p, numero($('#pulgadas').value) ?? 0);
  };
  const guardar = () => Object.assign(d, { edad: numero($('#edad').value), peso: leerPeso(), estatura: leerAltura(), dolor: Number($('#dolor').value) });
  const campo = (id, etiqueta, valor, modo = 'decimal') => `<label class="campo" for="${id}">${etiqueta}<input id="${id}" type="text" inputmode="${modo}" autocomplete="off" maxlength="6" value="${valor ?? ''}"></label>`;
  pantalla(`
    <h1>${t('Sobre ti')}</h1>
    <p>${t('Con esto elegimos ejercicios que no sean demasiado difíciles.')}</p>
    ${campo('edad', t('¿Cuántos años tienes?'), d.edad, 'numeric')}
    <fieldset><legend>${t('¿Cuánto pesas?')} <small>${t('(opcional)')}</small></legend>
      ${elegir('unidadPeso', [['lb', t('Libras')], ['kg', t('Kilos')]], d.unidadPeso)}
      ${campo('peso', d.unidadPeso === 'lb' ? t('Libras') : t('Kilos'), d.peso ? deKilos(d.peso, d.unidadPeso) : '')}</fieldset>
    <fieldset><legend>${t('¿Cuánto mides?')} <small>${t('(opcional)')}</small></legend>
      ${elegir('unidadAltura', [['ft', t('Pies y pulgadas')], ['m', t('Metros')]], d.unidadAltura)}
      ${d.unidadAltura === 'm' ? campo('metros', t('Metros, por ejemplo 1.65'), d.estatura ? (d.estatura / 100).toFixed(2) : '')
    : `<div class="par">${campo('pies', t('Pies'), pies.pies, 'numeric')}${campo('pulgadas', t('Pulgadas'), pies.pulgadas, 'numeric')}</div>`}</fieldset>
    <fieldset><legend><label for="dolor">${t('¿Cuánto te duele la rodilla en un día normal?')}</label></legend>
      <p class="dolor"><output id="n">${d.dolor}</output> ${t('de 10')}</p>
      <input id="dolor" type="range" min="0" max="10" value="${d.dolor}">
      <div class="extremos"><span>${t('Nada')}</span><span>${t('Lo peor')}</span></div></fieldset>
    <p role="alert" id="error"></p>
    ${botones(t('Seguir'))}`, { paso: 2, volver: cuerpo, guardar, acciones: {
    atras() { guardar(); seguridad(); },
    seguir() {
      guardar();
      if (!d.edad || d.edad < 5 || d.edad > 120) return error(t('Escribe tu edad en números, por ejemplo 45.'), '#edad');
      if ($('#peso').value.trim() && !(d.peso >= 20 && d.peso <= 350)) return error(t('Revisa tu peso y si elegiste libras o kilos.'), '#peso');
      const escrita = ['#metros', '#pies', '#pulgadas'].some((s) => $(s)?.value.trim());
      if (escrita && !(d.estatura >= 80 && d.estatura <= 230)) return error(t('Revisa tu altura y si elegiste pies o metros.'), d.unidadAltura === 'm' ? '#metros' : '#pies');
      return diagnostico();
    },
  } });
  $('#dolor').oninput = (e) => { $('#n').value = e.target.value; };
  app.onchange = (e) => {
    if (!['unidadPeso', 'unidadAltura'].includes(e.target.name)) return;
    const { name, value } = e.target;
    guardar(); // convierte lo que ya estaba escrito
    d[name] = value;
    cuerpo();
    $(`[name=${name}][value=${value}]`).focus();
  };
}

function diagnostico(aviso = '') {
  const d = estado.datos;
  const guardar = () => {
    d.tieneDiagnostico = elegido('tiene');
    const si = d.tieneDiagnostico === 'si';
    Object.assign(d, { diagnosticos: si ? marcadas('diag') : [], evitar: si ? marcadas('evitar') : [], notas: si ? $('#notas').value.trim() : '' });
  };
  pantalla(`
    <h1>${t('¿Un médico te ha dicho qué tienes en la rodilla?')}</h1>
    ${elegir('tiene', [['si', t('Sí')], ['no', t('No')]], d.tieneDiagnostico)}
    <h2>${t('¿Tienes el informe o las imágenes?')} <small>${t('(opcional)')}</small></h2>
    <p>${t('Sube tu informe en PDF, o fotos de tu resonancia o radiografía. Se quedan en tu equipo: no se envían a nadie.')}</p>
    <label class="boton segundo">${t('Subir informe o imágenes')}<input class="archivo" id="informe" type="file" multiple accept="application/pdf,image/*"></label>
    <p role="status" id="leido">${escapar(aviso)}</p>
    ${d.imagenes.length ? `<ul class="imagenes">${d.imagenes.map((u, i) => `<li><img src="${u}" alt="${t('Imagen {n}', { n: i + 1 })}"><button class="enlace" data-ir="tapar" data-i="${i}">${t('Tapar mi nombre')}</button><button class="enlace" data-ir="quitar" data-i="${i}">${t('Quitar')}</button></li>`).join('')}</ul>
    <p class="nota">${t('La página no interpreta estas imágenes. Las guarda para tu médico y, si tú quieres, para tu IA.')}</p>` : ''}
    <div id="detalle" ${d.tieneDiagnostico === 'si' ? '' : 'hidden'}>
      <h2>${t('¿Qué te dijo?')}</h2><p>${t('Marca lo que te dijo, o lo que pone en tu informe o resonancia.')}</p>
      ${casillas('diag', DIAGNOSTICOS, d.diagnosticos, d.pistas)}
      <label class="campo" for="notas">${t('Si es otra cosa, escríbela aquí con tus palabras')}<textarea id="notas" rows="4" maxlength="1500">${escapar(d.notas ?? '')}</textarea></label>
      <p class="nota">${t('Lo que escribas aquí no cambia los ejercicios, pero sale en tu resumen para enseñárselo a un profesional. Si sale tu nombre, bórralo.')}</p>
      <h2>${t('¿Te prohibió algo de esto?')}</h2><p>${t('Lo que marques no saldrá en tus ejercicios.')}</p>
      ${casillas('evitar', EVITAR, d.evitar)}
    </div>
    <p role="alert" id="error"></p>
    ${botones(t('Seguir'))}`, { paso: 3, volver: () => diagnostico(), guardar, acciones: {
    atras() { guardar(); cuerpo(); },
    seguir() {
      guardar();
      if (!d.tieneDiagnostico) return error(t('Elige sí o no.'), '[name=tiene]');
      if (d.tieneDiagnostico === 'si' && !d.diagnosticos.length && !d.notas && !d.imagenes.length) return error(t('Marca lo que te dijo el médico, o escríbelo. Si no te acuerdas, elige "No".'), '[name=diag]');
      return videos();
    },
    tapar(e) { guardar(); tapar(Number(e.target.dataset.i)); },
    quitar(e) { guardar(); d.imagenes.splice(Number(e.target.dataset.i), 1); diagnostico(t('Imagen quitada.')); $('#informe').focus(); },
  } });
  app.onchange = async (e) => {
    if (e.target.name === 'tiene') $('#detalle').hidden = e.target.value !== 'si';
    if (e.target.id !== 'informe' || !e.target.files.length) return;
    guardar();
    const archivos = [...e.target.files];
    e.target.disabled = true;
    $('#leido').textContent = t('Abriendo tus archivos…');
    const r = await leerArchivos(archivos);
    if (!$('#informe')) return; // se cambió de pantalla mientras tanto
    guardar();
    const avisos = [];
    const caben = r.imagenes.slice(0, MAX_IMAGENES - d.imagenes.length);
    d.imagenes.push(...caben);
    if (caben.length) avisos.push(t('Imágenes añadidas: {n}. Si sale tu nombre, tápalo.', { n: caben.length }));
    if (caben.length < r.imagenes.length) avisos.push(t('Solo caben {n} imágenes.', { n: MAX_IMAGENES }));
    if (r.texto) {
      d.tieneDiagnostico = 'si';
      d.pistas = { ...d.pistas, ...pistasDelInforme(r.texto) };
      const resumen = resumirInforme(r.texto);
      if (resumen && !d.notas?.includes(resumen)) d.notas = [d.notas, resumen].filter(Boolean).join('\n').slice(0, 1500);
      avisos.push(resumen ? t('Leí tu informe. Revisa abajo lo que encontré y marca solo lo que sea correcto.') : t('Leí tu informe, pero no encontré la conclusión. Escríbela abajo.'));
    }
    if (r.fallidos.length) avisos.push(t('No pude abrir: {nombres}. Prueba con PDF, JPG o PNG.', { nombres: r.fallidos.join(', ') }));
    const y = window.scrollY;
    diagnostico(avisos.join(' '));
    window.scrollTo(0, y);
  };
}

/** Pinta rectángulos negros sobre una imagen para tapar el nombre. Lo tapado se borra de verdad. */
async function tapar(i) {
  const d = estado.datos;
  pantalla(`<h1>${t('Tapar mi nombre')}</h1><p>${t('Pasa el dedo o el ratón por encima de tu nombre y de otros datos tuyos.')}</p>
    <canvas class="tapar"></canvas>
    <div class="fila"><button data-ir="listo">${t('Listo')}</button><button class="segundo" data-ir="otra">${t('Empezar de nuevo')}</button><button class="segundo" data-ir="atras">${t('Cancelar')}</button></div>`, { paso: 3, volver: () => tapar(i), acciones: {
    listo() { d.imagenes[i] = lienzo.toDataURL('image/jpeg', 0.9); diagnostico(t('Imagen guardada.')); },
    otra: () => pintar(),
    atras: () => diagnostico(),
  } });
  const lienzo = $('.tapar'); const g = lienzo.getContext('2d');
  const foto = new Image(); foto.src = d.imagenes[i];
  await foto.decode();
  lienzo.width = foto.naturalWidth; lienzo.height = foto.naturalHeight;
  const pintar = () => g.drawImage(foto, 0, 0);
  pintar();
  const punto = (e) => { const c = lienzo.getBoundingClientRect(); return [(e.clientX - c.left) * lienzo.width / c.width, (e.clientY - c.top) * lienzo.height / c.height]; };
  let previo;
  lienzo.onpointerdown = (e) => { lienzo.setPointerCapture(e.pointerId); previo = punto(e); lienzo.onpointermove(e); };
  lienzo.onpointermove = (e) => {
    if (!previo) return;
    const ahora = punto(e);
    Object.assign(g, { strokeStyle: '#000', lineCap: 'square', lineWidth: Math.max(lienzo.width, lienzo.height) / 28 });
    g.beginPath(); g.moveTo(...previo); g.lineTo(ahora[0] + 0.1, ahora[1]); g.stroke();
    previo = ahora;
  };
  lienzo.onpointerup = lienzo.onpointercancel = () => { previo = null; };
}

function videos() {
  const listos = Object.values(estado.resultados).filter((r) => r.valido).length;
  const contado = (a, n) => (a.tipo === 'pasos' ? t('Listo. Vi {n} pasos.', { n }) : n === 1 ? t('Listo. Vi 1 sentadilla.') : t('Listo. Vi {n} sentadillas.', { n }));
  pantalla(`
    <h1>${t('Ahora, tus videos')}</h1>
    <p>${t('Con uno ya tienes resultado. Si puedes hacer solo uno, haz el primero.')}</p>
    <div class="aviso"><h2>${t('Antes de grabar')}</h2><ul>
      <li>${t('Apoya el teléfono en una silla o mesa, acostado, para que no se mueva.')}</li>
      <li>${t('Tienen que verse tu cabeza y tus pies todo el tiempo.')}</li>
      <li>${t('Usa pantalón corto o ropa pegada.')}</li>
      <li>${t('Graba menos de 30 segundos. Si te duele más de 5 de 10, para.')}</li></ul></div>
    ${ACTIVIDADES.map((a) => {
      const r = estado.resultados[a.id];
      return `<section class="prueba"><div>${dibujoGrabacion(a.id, t('Así tienes que verte en la pantalla'))}</div><div>
        <h2>${t(a.nombre)}</h2>
        ${r ? `<p class="estado ${r.valido ? 'bien' : 'mal'}">${r.valido ? contado(a, r.repeticiones) : t(r.motivo)}</p>` : ''}
        <ol>${a.pasos.map((p) => `<li>${t(p)}</li>`).join('')}</ol>
        <div class="fila">
          <label class="boton solotactil">${t('Grabar ahora')}<input class="archivo" type="file" accept="video/*" capture="environment" data-act="${a.id}"></label>
          <label class="boton segundo">${t('Elegir un video')}<input class="archivo" type="file" accept="video/*" data-act="${a.id}"></label>
        </div></div></section>`;
    }).join('')}
    <div class="fila final"><button data-ir="ver" ${listos ? '' : 'disabled'}>${t('Ver mi resultado')}</button><button class="segundo" data-ir="atras">${t('Atrás')}</button></div>
    ${listos ? '' : `<p class="nota">${t('El botón se activa cuando tengas un video listo.')}</p>`}`, { paso: 4, volver: videos, acciones: { ver: resultado, atras: () => diagnostico() } });
  app.querySelectorAll('.archivo').forEach((i) => { i.onchange = () => i.files[0] && procesar(ACTIVIDADES.find((a) => a.id === i.dataset.act), i.files[0]); });
}

async function procesar(act, archivo) {
  pantalla(`<h1>${t('Mirando tu video…')}</h1><p>${t('Tarda uno o dos minutos. No cierres esta página.')}</p>
    <progress id="barra" max="1" value="0" aria-label="${t('Avance')}"></progress><canvas></canvas>`);
  try {
    const video = await leerVideo(archivo, $('canvas'), (v) => { $('#barra').value = v; });
    const r = analizar(video.cuadros, act, video.aspecto);
    estado.videos[act.id]?.cerrar();
    delete estado.videos[act.id];
    estado.resultados[act.id] = r;
    if (r.valido) estado.videos[act.id] = video; else video.cerrar();
    videos();
  } catch (e) {
    console.error(e);
    pantalla(`<h1>${t('No pude abrir este video')}</h1><p>${t('Prueba con otro video, mejor en formato MP4. Comprueba también que tienes internet: hace falta la primera vez.')}</p>
      <div class="fila"><button data-ir="atras">${t('Volver a los videos')}</button></div>`, { acciones: { atras: videos } });
  }
}

/** El cuerpo por zonas, con lo que vio, lo que está sin señal y lo que falta por mirar. */
function mapaHTML(hallazgos) {
  const mapa = mapaDelCuerpo(estado.resultados, hallazgos);
  const nombre = { tronco: t('Tronco'), cadera: t('Cadera'), rodilla_izq: t('Rodilla izquierda'), rodilla_der: t('Rodilla derecha'), pies: t('Pies y pasos') };
  const di = { senal: () => t('Vi algo. Te lo explico abajo.'), bien: () => t('La miré y no vi nada raro.'),
    sinver: (z) => t('Falta por mirar. Graba: {video}.', { video: t(z === 'pies' ? 'Caminar de lado' : 'Sentadilla de frente') }) };
  return `<section class="mapa">${dibujoCuerpo(mapa, t('Tu cuerpo por zonas'))}<div><h2>${t('Tu cuerpo por zonas')}</h2><ul>${mapa.map(({ zona, estado: e }) =>
    `<li class="z-${e}"><strong>${nombre[zona]}</strong> ${di[e](zona)}</li>`).join('')}</ul><p>${t('Que no vea nada no descarta una lesión.')}</p></div></section>`;
}

async function resultado() {
  const d = estado.datos;
  const hallazgos = buscarHallazgos(estado.resultados, ACTIVIDADES);
  const plan = crearPlan(d, hallazgos);
  const hechos = ACTIVIDADES.filter((a) => estado.resultados[a.id]?.valido);
  const nombres = (lista, ids) => lista.filter((x) => ids.includes(x.id)).map((x) => t(x.texto)).join('; ');
  pantalla(`
    <h1>${hallazgos.length ? t('Esto vi en tus videos') : t('No vi nada raro en tus videos')}</h1>
    <p>${hallazgos.length ? t('Son pistas, no la causa segura de tu dolor.') : t('Eso no quiere decir que no tengas nada: hay cosas que una cámara no puede ver. Los ejercicios de abajo te sirven igual.')}</p>
    ${hechos.some((a) => a.vista === 'frente') ? '' : `<p class="aviso">${t('Solo tengo videos de lado. Para ver si la rodilla se va hacia adentro o hacia afuera, haz uno de frente.')}</p>`}
    ${mapaHTML(hallazgos)}
    ${hallazgos.map((h, i) => `<article class="hallazgo">
      <h2>${h.titulo}</h2>
      <p class="estado ${h.nivel}">${h.nivel === 'marcado' ? t('Se nota bastante') : t('Se nota un poco')}. ${t('Lo vi en:')} ${h.detalles.map((x) => x.nombre).join(', ')}.</p>
      <img class="foto" data-h="${i}" alt="${h.titulo}" hidden>
      <h3>${t('Qué significa')}</h3><p>${h.significa}</p><h3>${t('Qué ayuda')}</h3><p>${h.hacer}</p></article>`).join('')}
    <h2>${t('Lo que miré en cada video')}</h2>
    ${hechos.map((a) => `<h3>${t(a.nombre)}</h3><ul class="visto">${Object.entries(estado.resultados[a.id].medidas).map(([k, m]) => `<li>${enPalabras(k, m, a.tipo)}.</li>`).join('')}</ul>`).join('')}
    <p><button class="enlace" data-ir="tecnico">${t('¿Cómo lo sabe? Ver los números y cómo funciona')}</button></p>
    <h2 class="titular">${t('Tus ejercicios')}</h2>
    <p>${t('Hazlos 3 días a la semana, por ejemplo lunes, miércoles y viernes. Una serie es hacer todas las repeticiones seguidas; descansa un minuto entre series.')}</p>
    ${plan.avisos.map((a) => `<p class="aviso">${a}</p>`).join('')}
    ${plan.ejercicios.map((e) => `<article class="ejercicio">${dibujoEjercicio(e.id, t(e.nombre))}<h3>${t(e.nombre)}</h3><p class="dosis">${t(e.dosis)}</p><p>${t(e.como)}</p></article>`).join('') || `<p class="aviso">${t('Con lo que te prohibió tu médico no queda ningún ejercicio. Pídele a un profesional otra opción.')}</p>`}
    <div class="aviso"><h2>${t('¿Cuánto dolor es normal?')}</h2><ul>
      <li><strong>${t('Hasta 3 de 10:')}</strong> ${t('puedes seguir, si al día siguiente estás como siempre.')}</li>
      <li><strong>${t('Más de 3, o amanece hinchada:')}</strong> ${t('la próxima vez haz la mitad.')}</li>
      <li><strong>${t('Si empeora, o en 6 semanas sigue igual:')}</strong> ${t('busca que te vea un profesional.')}</li></ul></div>
    ${plan.despues.length ? `<h2>${t('Cuando te resulten fáciles')}</h2><p>${t('Después de dos semanas sin más dolor, prueba uno de estos:')} ${plan.despues.map((e) => t(e.nombre)).join(', ')}.</p>` : ''}
    <div class="fila noimprimir"><button data-ir="imprimir">${t('Guardar o imprimir')}</button><button class="segundo" data-ir="ia">${t('Preguntarle a mi IA')}</button><button class="segundo" data-ir="atras">${t('Añadir otro video')}</button></div>
    <details><summary>${t('Datos para tu médico o fisioterapeuta')}</summary>
      <p>${t('Edad')}: ${d.edad}${d.peso ? `. ${t('Peso')}: ${verPeso(d.peso, d.unidadPeso)}` : ''}${d.estatura ? `. ${t('Altura')}: ${verAltura(d.estatura, d.unidadAltura)}` : ''}. ${t('Dolor de 0 a 10')}: ${d.dolor}.</p>
      ${d.diagnosticos.length ? `<p>${t('Diagnóstico médico')}: ${nombres(DIAGNOSTICOS, d.diagnosticos)}.</p>` : ''}
      ${d.evitar.length ? `<p>${t('Prohibido por su médico')}: ${nombres(EVITAR, d.evitar)}.</p>` : ''}
      ${d.notas ? `<p>${t('Lo que escribió la persona')}: ${escapar(d.notas)}</p>` : ''}
      ${d.imagenes.length ? `<h3>${t('Imágenes de la resonancia o el informe')}</h3>${d.imagenes.map((u, i) => `<img class="foto" src="${u}" alt="${t('Imagen {n}', { n: i + 1 })}">`).join('')}` : ''}
      ${hechos.map((a) => `<h3>${t(a.nombre)}</h3><ul>${Object.entries(estado.resultados[a.id].medidas).map(([k, m]) => `<li>${verMedida(k, m)}</li>`).join('')}</ul>`).join('')}
      <p class="nota">${t('Medidas en 2D con una sola cámara (MediaPipe Pose). Desvío de rodilla: ángulo de proyección frontal; positivo es hacia adentro. Puede fallar varios grados. Los límites y ejercicios aún no los ha revisado un profesional.')}</p></details>`, {
    paso: 5, volver: resultado, acciones: {
      imprimir() { $('details').open = true; window.print(); },
      ia: () => pedirIA({ datos: d, resultados: estado.resultados, hallazgos, plan }),
      tecnico: () => tecnico(resultado),
      atras: videos,
    } });

  for (const img of app.querySelectorAll('.foto[data-h]')) {
    const x = hallazgos[img.dataset.h].detalles[0];
    try { img.src = await estado.videos[x.actividad].foto(x.t); img.hidden = false; } catch (e) { console.warn('Sin foto', e); }
  }
}

/** Para personas técnicas: cómo se mide, con los números de sus videos si los hay. */
function tecnico(regreso) {
  const hechos = ACTIVIDADES.filter((a) => estado.resultados[a.id]?.valido);
  pantalla(`
    <h1>${t('Cómo funciona por dentro')}</h1>
    <p>${t('Esta parte es para personas técnicas y profesionales. No hace falta leerla para usar la página.')}</p>
    <h2>${t('Del video a los puntos')}</h2>
    <p>${t('El navegador toma 15 imágenes por segundo, hasta 30 segundos. En cada una, el modelo MediaPipe Pose Landmarker (full) busca 33 puntos del cuerpo. Todo corre en tu equipo con WebAssembly; de fuera solo se descarga el modelo.')}</p>
    <p>${t('Se usan hombros, caderas, rodillas y tobillos. Cada punto se promedia con la imagen anterior y la siguiente para quitar el temblor.')}</p>
    <h2>${t('Qué quiere decir el signo del desvío de rodilla')}</h2>
    ${dibujoAngulos([t('Adentro'), t('Recta'), t('Afuera')])}
    <p>${t('Se mide el ángulo entre cadera, rodilla y tobillo visto de frente. 0° es una línea recta. Un número positivo es rodilla hacia adentro y uno negativo, hacia afuera. Entre -10° y 10° al caminar no se marca nada: -1° es prácticamente recta.')}</p>
    <h2>${t('Cuándo se mide')}</h2>
    <ul><li>${t('Al caminar y en escaleras: cuando un tobillo está quieto y el otro avanza, es decir, con el peso en una sola pierna.')}</li>
      <li>${t('En sentadillas: a media bajada, comparado con estar de pie. Más abajo el ángulo en 2D engaña.')}</li>
      <li>${t('Al caminar de lado: solo la pierna que queda más cerca del teléfono. Para mirar la otra, camina en sentido contrario.')}</li>
      <li>${t('Cada paso o sentadilla se mide por separado. Algo se señala solo si aparece en al menos 6 de cada 10.')}</li>
      <li>${t('El balanceo compara los dos lados, y así un teléfono torcido se cancela.')}</li></ul>
    <h2>${t('Qué tan fiable es')}</h2>
    <p>${t('Es una sola cámara en 2D y puede fallar varios grados. En un estudio con 15 personas que saltaban y caían en una pierna, MediaPipe dio unos 19° más que un laboratorio 3D, aunque los cambios sí coincidían. Los límites de esta página los elegimos nosotros y no los ha validado un profesional.')}</p>
    ${hechos.length ? `<h2>${t('Tus números')}</h2>${hechos.map((a) => `<h3>${t(a.nombre)}</h3><ul>${Object.entries(estado.resultados[a.id].medidas).map(([k, m]) => `<li>${verMedida(k, m)}</li>`).join('')}</ul>`).join('')}` : ''}
    <p><a href="https://github.com/Melvinbryantt/CareFromZero/tree/main/src/analisis" target="_blank" rel="noopener">${t('Ver el código')}</a> · <a href="https://github.com/Melvinbryantt/CareFromZero/blob/main/docs/evidencia.md" target="_blank" rel="noopener">${t('Ver los estudios')}</a></p>
    <div class="fila"><button data-ir="atras">${t('Volver')}</button></div>`, { volver: () => tecnico(regreso), acciones: { atras: regreso } });
}

function descargar(url, nombre) {
  const a = document.createElement('a');
  a.href = url; a.download = nombre; a.click();
}

function pedirIA(caso) {
  let fotos = null; // se crean una sola vez, y solo si la persona las pide
  const informe = Object.fromEntries(caso.datos.imagenes.map((u, i) => [`informe_${i + 1}`, u]));
  const hayInforme = caso.datos.imagenes.length > 0;
  const compartidas = () => ({ ...($('#fotos').checked ? fotos : {}), ...($('#imagenes')?.checked ? informe : {}) });
  pantalla(`
    <h1>${t('Preguntarle a mi IA')}</h1>
    <p>${t('Si usas ChatGPT, Claude, Gemini u otra, puede mirar tu resultado y ayudarte más. Es opcional.')}</p>
    <ol class="lista"><li>${t('Elige qué quieres compartir.')}</li><li>${t('Pulsa "Copiar el texto".')}</li><li>${t('Abre tu IA, pega el texto y envíalo.')}</li></ol>
    <div class="aviso fuerte"><p><strong>${t('Lo que pegues allí le llega a la empresa de esa IA.')}</strong> ${t('El video no se comparte. La IA puede equivocarse: no hagas nada que duela o que tu médico te haya prohibido.')}</p></div>
    <div class="opciones">
      <label class="opcion"><input type="checkbox" id="salud" checked><span>${t('Incluir mi edad, peso, dolor y lo que me dijo el médico')}</span></label>
      <label class="opcion"><input type="checkbox" id="fotos"><span>${t('Incluir fotos de mis videos. Mi cara va tapada, pero se ven mi cuerpo, el lugar y otras personas que salgan.')}</span></label>
      ${hayInforme ? `<label class="opcion"><input type="checkbox" id="imagenes"><span>${t('Incluir las imágenes de mi resonancia o informe. Comprueba antes que no sale tu nombre.')}</span></label>` : ''}
    </div>
    <div id="vista"></div>
    <label class="campo" for="texto">${t('Esto es lo que se comparte')}<textarea id="texto" rows="9" readonly></textarea></label>
    <p role="status" id="aviso"></p>
    <div class="fila"><button data-ir="copiar">${t('Copiar el texto')}</button><button class="segundo" data-ir="bajar" id="bajar" hidden>${t('Descargar fotos')}</button><button class="segundo" data-ir="atras">${t('Volver a mi resultado')}</button></div>
    <details><summary>${t('Para quien usa MCP')}</summary><p>${t('Descarga este archivo y tu programa de IA podrá leerlo. Lleva lo mismo que elegiste arriba.')} <a href="https://github.com/Melvinbryantt/CareFromZero/blob/main/docs/conectar-ia.md" target="_blank" rel="noopener">${t('Ver la guía')}</a></p>
      <div class="fila"><button class="segundo" data-ir="mcp">${t('Descargar para MCP')}</button></div></details>`, { volver: () => { resultado(); }, acciones: {
    atras: resultado,
    async copiar() {
      try { await navigator.clipboard.writeText($('#texto').value); $('#aviso').textContent = t('Copiado. Ahora pégalo en tu IA.'); } catch {
        $('#texto').select(); $('#aviso').textContent = t('No pude copiarlo solo. El texto está seleccionado: cópialo tú.');
      }
    },
    bajar: () => Object.entries(compartidas()).forEach(([id, url]) => descargar(url, `carefromzero-${id}.jpg`)),
    mcp() {
      const url = URL.createObjectURL(new Blob([archivoDelCaso(textoDelCaso(caso, { salud: $('#salud').checked }), compartidas())], { type: 'application/json' }));
      descargar(url, `carefromzero-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      $('#aviso').textContent = t('Descargado. Déjalo en tu carpeta de Descargas.');
    },
  } });
  const actualizar = async () => {
    if ($('#fotos').checked && !fotos) {
      $('#aviso').textContent = t('Preparando fotos…');
      const ocupar = (si) => app.querySelectorAll('button, #fotos').forEach((b) => { b.disabled = si; });
      ocupar(true);
      const nuevas = {};
      try {
        for (const [id, v] of Object.entries(estado.videos)) nuevas[id] = await v.hoja(Object.values(caso.resultados[id].medidas).map((m) => m.t));
        fotos = nuevas;
        if ($('#aviso')) $('#aviso').textContent = '';
      } catch (e) {
        console.error(e);
        if ($('#fotos')) { $('#fotos').checked = false; $('#aviso').textContent = t('No pude preparar las fotos. Puedes compartir solo el texto.'); }
      }
      ocupar(false);
    }
    if (!$('#fotos')) return; // se cambió de pantalla mientras tanto
    const lista = Object.entries(compartidas());
    $('#bajar').hidden = !lista.length;
    $('#vista').innerHTML = lista.map(([id, url]) => `<img class="foto" src="${url}" alt="${id in informe ? t('Imágenes de la resonancia o el informe') : t(ACTIVIDADES.find((a) => a.id === id).nombre)}">`).join('');
    $('#texto').value = mensajeParaIA(textoDelCaso(caso, { salud: $('#salud').checked }), $('#fotos').checked, Boolean($('#imagenes')?.checked));
  };
  $('#salud').onchange = actualizar;
  $('#fotos').onchange = actualizar;
  if (hayInforme) $('#imagenes').onchange = actualizar;
  actualizar();
}

pedirIdioma();
