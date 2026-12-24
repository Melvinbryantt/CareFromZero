import '@fontsource-variable/figtree';
import { t, idioma, ponerIdioma, IDIOMAS } from './idiomas/index.js';
import { curva } from './analisis/curva.js';
import { ACTIVIDADES } from './datos/actividades.js';
import { EJERCICIOS } from './datos/ejercicios.js';
import { ALERTAS } from './datos/seguridad.js';
import { LADO, INICIO, TIEMPO, DONDE, CUANDO, PASA, HUESOS, TAREAS, DOLIO, leerConsulta, leerHuesos, caminaDespacio, resumenConsulta, sillaBaja } from './datos/consulta.js';
import { DIAGNOSTICOS, EVITAR } from './datos/diagnosticos.js';
import { MEDIDAS, verMedida, enPalabras } from './datos/medidas.js';
import { numero, aKilos, deKilos, metrosACm, piesACm, cmAPies, verPeso, verAltura } from './datos/unidades.js';
import { textoDelCaso, mensajeParaIA, archivoDelCaso, MAX_IMAGENES } from './ia/caso.js';
import { dibujoEjercicio, dibujoGrabacion, dibujoAngulos, dibujoEjemplo, dibujoCuerpo, piernaEjemplo, RODILLA, portada } from './dibujos.js';
import { leerArchivos } from './informe/archivos.js';
import { resumirInforme, pistasDelInforme } from './informe/texto.js';
import { GUION_TODO, VOZ_TODO, VOZ_ESCALERA, FIN_SIN_ESCALERA, vozDe } from './datos/guion.js';
import { leerVideo, detectorEnVivo, MAX_TODO } from './pose.js';
import { decir, callar, hayVoz } from './voz.js';
import { leerProgreso, guardarProgreso, borrarProgreso, anotar, medidasParaGuardar, cambios, cambiosPruebas, dolorAhora, serieDolor, hoy } from './progreso.js';
import { encuadre } from './analisis/encuadre.js';
import { grabarConCamara, hayCamara } from './camara.js';
import { analizar } from './analisis/analisis.js';
import { separar } from './analisis/partes.js';
import { buscarHallazgos } from './analisis/hallazgos.js';
import { mapaDelCuerpo } from './analisis/mapa.js';
import { crearPlan } from './analisis/plan.js';

// Todo vive en la memoria de esta pestaña y se borra al cerrarla. La única excepción es progreso.js.
const estado = { datos: { alertas: [], diagnosticos: [], evitar: [], consulta: {}, dolioAl: {}, dolor: 3, imagenes: [], pistas: {} }, resultados: {}, videos: {} };
const app = document.querySelector('#app');
const $ = (s) => app.querySelector(s);
const escapar = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const PASOS = 6;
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
      <div class="fila"><button class="grande" data-ir="seguir">${t('Empezar')}</button>${leerProgreso().length ? `<button class="segundo" data-ir="progreso">${t('Ver mi progreso')}</button>` : ''}</div></div>${portada}</section>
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
      <div><h2>${t('Tu video se queda contigo')}</h2><p>${t('El video no se envía a nadie. Se mira dentro de tu teléfono o computadora, y se borra al cerrar la página. Solo se guarda tu progreso, si tú lo pides.')}</p></div>
      <div><h2>${t('Ayuda, pero no es un médico')}</h2><p>${t('Una cámara no puede ver por dentro de tu rodilla. Si puedes ir a un médico o fisioterapeuta, ve y enséñale tu resultado.')}</p></div>
    </div></section>
    <section class="banda preguntas"><h2>${t('Preguntas')}</h2><div>
      ${pregunta(t('¿Tengo que pagar o crear una cuenta?'), t('No. Abres la página y empiezas.'))}
      ${pregunta(t('¿Qué necesito?'), t('Internet, un teléfono o computadora con un video tuyo, y espacio para que se vea tu cuerpo entero.'))}
      ${pregunta(t('¿Qué puede ver la cámara y qué no?'), t('Ve cómo te mueves: cuánto doblas las piernas, si una rodilla se va hacia un lado, tu equilibrio y tu velocidad al caminar. No ve los huesos, el cartílago ni los ligamentos, y no mide tu fuerza ni tu densidad ósea.'))}
      ${pregunta(t('¿Y si me operaron o tengo una resonancia?'), t('La página te lo pregunta. Si tu médico todavía no te deja hacer ejercicio, no te dará ejercicios.'))}
      ${pregunta(t('¿Quién revisó los ejercicios?'), t('Son ejercicios comunes para el muslo y la cadera, apoyados en estudios publicados. Todavía no los ha revisado un profesional de la salud.'))}</div></section>
    <section class="banda ayudar"><div><h2>${t('¿Eres fisioterapeuta, médico o programador?')}</h2><p>${t('Este proyecto es abierto y necesita quien lo revise y lo mejore.')}</p>
      <p><a href="https://github.com/Melvinbryantt/CareFromZero/blob/main/docs/para-profesionales.md" target="_blank" rel="noopener">${t('Revisar como profesional')}</a><a href="https://github.com/Melvinbryantt/CareFromZero/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener">${t('Ayudar con el código')}</a></p></div>
      <button class="grande" data-ir="seguir">${t('Empezar')}</button></section>`, { ancha: true, volver: inicio, acciones: { seguir: seguridad, progreso: () => progreso() } });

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
      return consulta();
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

/** Las preguntas de un fisioterapeuta. Todas se pueden saltar. */
function consulta() {
  const d = estado.datos; const c = d.consulta;
  c.puede ??= 5;
  const guardar = () => { d.consulta = { lado: elegido('lado'), inicio: elegido('inicio'), tiempo: elegido('tiempo'), donde: marcadas('donde'), cuando: marcadas('cuando'), pasa: marcadas('pasa'), huesos: marcadas('huesos'),
    tarea: $('#tarea').value || null, puede: Number($('#puede').value) }; };
  const una = (nombre, titulo, lista) => `<fieldset><legend>${titulo}</legend>${elegir(nombre, lista.map((o) => [o.id, t(o.texto)]), c[nombre])}</fieldset>`;
  const varias = (nombre, titulo, lista) => `<h2>${titulo}</h2>${casillas(nombre, lista, c[nombre] ?? [])}`;
  pantalla(`
    <h1>${t('Lo que te preguntaría un fisioterapeuta')}</h1>
    <p>${t('Contesta lo que sepas y sáltate lo demás. Con esto elijo mejor tus ejercicios y te aviso de lo que conviene revisar.')}</p>
    ${una('lado', t('¿Qué rodilla te duele más?'), LADO)}
    ${varias('donde', t('¿Dónde te duele?'), DONDE)}
    ${una('inicio', t('¿Cómo empezó?'), INICIO)}
    ${una('tiempo', t('¿Desde hace cuánto?'), TIEMPO)}
    ${varias('cuando', t('¿Cuándo te duele?'), CUANDO)}
    ${varias('pasa', t('¿Te pasa algo de esto?'), PASA)}
    ${varias('huesos', t('Sobre tus huesos, ¿te ha pasado algo de esto?'), HUESOS)}
    <label class="campo" for="tarea">${t('¿Qué es lo que más te cuesta hacer?')}<select id="tarea"><option value="">${t('Nada en especial')}</option>${TAREAS.map((o) => `<option value="${o.id}" ${o.id === c.tarea ? 'selected' : ''}>${t(o.texto)}</option>`).join('')}</select></label>
    <fieldset id="cuanto" ${c.tarea ? '' : 'hidden'}><legend><label for="puede">${t('¿Cuánto puedes hacerlo hoy?')}</label></legend>
      <p class="dolor"><output id="n">${c.puede}</output> ${t('de 10')}</p><input id="puede" type="range" min="0" max="10" value="${c.puede}">
      <div class="extremos"><span>${t('No puedo')}</span><span>${t('Como siempre')}</span></div></fieldset>
    ${botones(t('Seguir'))}`, { paso: 3, volver: consulta, guardar, acciones: {
    atras() { guardar(); cuerpo(); },
    seguir() { guardar(); if (leerConsulta(d).urgente) detenerConsulta(); else diagnostico(); },
  } });
  $('#puede').oninput = (e) => { $('#n').value = e.target.value; };
  app.onchange = (e) => { if (e.target.id === 'tarea') $('#cuanto').hidden = !e.target.value; };
}

function detenerConsulta() {
  pantalla(`<h1>${t('Primero, que te vea un médico')}</h1><div class="aviso fuerte"><p>${leerConsulta(estado.datos).urgente}</p></div>
    <p>${t('Cuando te hayan revisado, vuelve y seguimos.')}</p>
    <div class="fila"><button class="segundo" data-ir="atras">${t('Cambiar mis respuestas')}</button></div>`, { volver: detenerConsulta, acciones: { atras: consulta } });
}

/** Levantarse de una silla durante 30 segundos: mide la fuerza de las piernas sin aparatos. */
function silla() {
  const d = estado.datos;
  let vivo = true;
  const limpiar = () => { vivo = false; callar(); };
  const guardar = () => {
    const texto = $('#veces').value.trim();
    const n = numero(texto);
    if (texto && !(Number.isInteger(n) && n >= 0 && n <= 60)) { error(t('Escribe cuántas veces te levantaste, por ejemplo 9.'), '#veces'); return false; }
    d.silla = texto ? n : null;
    return true;
  };
  pantalla(`<h1>${t('La prueba de la silla')}</h1>
    <p>${t('Mide la fuerza de tus piernas. Repítela cada pocas semanas, con la misma silla.')}</p>
    <ol class="lista"><li>${t('Pon una silla firme, sin ruedas, pegada a la pared.')}</li><li>${t('Siéntate en el centro, con los pies en el suelo y los brazos cruzados sobre el pecho.')}</li>
      <li>${t('Levántate del todo y siéntate, tantas veces como puedas en 30 segundos. Cuéntalas.')}</li><li>${t('Si necesitas las manos para levantarte, para y escribe 0.')}</li></ol>
    <p class="aviso">${t('Para si te duele más de 5 de 10, te mareas o sientes que la rodilla se te va. Si te cuesta mantener el equilibrio, hazla con alguien al lado.')}</p>
    <p class="reloj" id="cuenta" role="timer"></p>
    <div class="fila"><button data-ir="empezar" id="empezar">${t('Empezar la cuenta')}</button></div>
    <label class="campo" for="veces">${t('¿Cuántas veces te levantaste?')}<input id="veces" type="text" inputmode="numeric" autocomplete="off" maxlength="2" value="${d.silla ?? ''}"></label>
    <p role="alert" id="error"></p>
    <div class="fila"><button data-ir="listo">${t('Guardar')}</button><button class="segundo" data-ir="atras">${t('Volver a los videos')}</button></div>`, { acciones: {
    atras() { limpiar(); videos(); },
    listo() { if (guardar()) { limpiar(); videos(); } },
    async empezar() {
      $('#empezar').disabled = true;
      const contar = async (segundos) => {
        const fin = performance.now() + segundos * 1000;
        for (let q = segundos; q > 0 && vivo; q = Math.ceil((fin - performance.now()) / 1000)) { $('#cuenta').textContent = q; await new Promise((ok) => setTimeout(ok, 100)); }
      };
      decir(t('Siéntate. Empezamos en cinco segundos.'));
      await contar(5);
      if (!vivo) return;
      decir(t('Ya'));
      await contar(30);
      if (!vivo) return;
      decir(t('Para')); $('#cuenta').textContent = t('Para'); $('#empezar').disabled = false; $('#veces').focus();
    },
  } });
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
    ${botones(t('Seguir'))}`, { paso: 4, volver: () => diagnostico(), guardar, acciones: {
    atras() { guardar(); consulta(); },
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
    <div class="fila"><button data-ir="listo">${t('Listo')}</button><button class="segundo" data-ir="otra">${t('Empezar de nuevo')}</button><button class="segundo" data-ir="atras">${t('Cancelar')}</button></div>`, { paso: 4, volver: () => tapar(i), acciones: {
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
  const contado = (a, n) => (a.tipo === 'equilibrio' ? t('Listo. Vi cuánto aguantas en una pierna.') : a.tipo === 'movilidad' ? t('Listo. Vi el movimiento {n} veces.', { n }) : a.tipo === 'pasos' ? t('Listo. Vi {n} pasos.', { n }) : n === 1 ? t('Listo. Vi 1 sentadilla.') : t('Listo. Vi {n} sentadillas.', { n }));
  // Sin la prueba de la silla si puede hacerle daño.
  const conSilla = estado.datos.dolor < 7 && !estado.datos.evitar.includes('sentadilla') && !estado.datos.consulta.pasa?.includes('falla');
  const puede = estado.datos.dolor < 7 && !estado.datos.consulta.pasa?.includes('falla');
  const deMovilidad = puede ? ACTIVIDADES.filter((a) => a.evita && !a.evita.some((e) => estado.datos.evitar.includes(e))) : [];
  const seccion = (a) => {
    const r = estado.resultados[a.id];
    return `<section class="prueba"><div>${dibujoGrabacion(a.id, t('Así tienes que verte en la pantalla'))}</div><div>
      <h2>${t(a.nombre)}</h2>
      ${r ? `<p class="estado ${r.valido ? 'bien' : 'mal'}">${r.valido ? contado(a, r.repeticiones) : t(r.motivo)}</p>` : ''}
      ${r?.falta && a.tipo === 'equilibrio' ? `<p>${r.falta === 'izq' ? t('No vi que te apoyaras solo en la pierna izquierda. Si no pudiste, díselo a un profesional.') : t('No vi que te apoyaras solo en la pierna derecha. Si no pudiste, díselo a un profesional.')}</p>` : r?.falta ? `<p>${r.falta === 'izq' ? t('Me faltó ver la pierna izquierda. Para comparar, repite el video dándote la vuelta.') : t('Me faltó ver la pierna derecha. Para comparar, repite el video dándote la vuelta.')}</p>` : ''}
      ${r?.valido ? `<fieldset class="dolio"><legend>${t('¿Te dolió al hacerlo?')}</legend>${elegir(`dolio_${a.id}`, DOLIO.map((o) => [o.id, t(o.texto)]), estado.datos.dolioAl[a.id])}</fieldset>` : ''}
      <ol>${a.pasos.map((p) => `<li>${t(p)}</li>`).join('')}</ol>
      ${botonesVideo(a.id)}</div></section>`;
  };
  pantalla(`
    <h1>${t('Ahora, tus videos')}</h1>
    <p>${t('Con uno ya tienes resultado. Si puedes hacer solo uno, haz el primero.')}</p>
    <div class="aviso"><h2>${t('Antes de grabar')}</h2><ul>
      <li>${t('Apoya el teléfono en una silla o mesa, acostado, para que no se mueva.')}</li>
      <li>${t('Tienen que verse tu cabeza y tus pies todo el tiempo.')}</li>
      <li>${t('Usa pantalón corto o ropa pegada.')}</li>
      <li>${t('Si te duele más de 5 de 10, para.')}</li></ul></div>
    <section class="todo"><h2>${t('Un solo video con todo')}</h2>
      <p>${t('Haz varios movimientos seguidos, en el orden que quieras. Yo reconozco cada uno.')}</p>
      <ol>${guionTodo()}</ol>
      ${botonesVideo('todo')}</section>
    <h2>${t('O un video por movimiento')}</h2>
    ${ACTIVIDADES.filter((a) => !a.evita).map(seccion).join('')}
    ${deMovilidad.length ? `<h2>${t('Pruebas de movilidad y equilibrio')}</h2><p>${t('Miden cuánto se doblan tu tobillo, tu rodilla y tu cadera, si una pierna llega menos que la otra y cuánto aguantas en una sola. Van en videos aparte.')}</p>${deMovilidad.map(seccion).join('')}` : ''}
    ${conSilla ? `<section class="prueba"><div>${dibujoEjercicio('silla', '')}</div><div><h2>${t('La prueba de la silla')} <small>${t('(opcional)')}</small></h2>
      ${Number.isFinite(estado.datos.silla) ? `<p class="estado bien">${t('Te levantaste {n} veces.', { n: estado.datos.silla })}</p>` : ''}
      <p>${t('Cuántas veces te levantas de una silla en 30 segundos. Es una prueba de fuerza que usan los fisioterapeutas. No hace falta video.')}</p>
      <div class="fila"><button class="segundo" data-ir="silla">${t('Hacer la prueba')}</button></div></div></section>` : ''}
    <div class="fila final"><button data-ir="ver" ${listos ? '' : 'disabled'}>${t('Ver mi resultado')}</button><button class="segundo" data-ir="atras">${t('Atrás')}</button></div>
    ${listos ? '' : `<p class="nota">${t('El botón se activa cuando tengas un video listo.')}</p>`}`, { paso: 5, volver: videos, acciones: { ver: resultado, silla, atras: () => diagnostico() } });
  app.onchange = (e) => { if (e.target.name?.startsWith('dolio_')) estado.datos.dolioAl[e.target.name.slice(6)] = e.target.value; };
  const usar = (id, archivo) => (id === 'todo' ? procesarTodo(archivo) : procesar(ACTIVIDADES.find((a) => a.id === id), archivo));
  app.querySelectorAll('.archivo').forEach((i) => { i.onchange = () => i.files[0] && usar(i.dataset.act, i.files[0]); });
  app.querySelectorAll('[data-grabar]').forEach((b) => { b.onclick = () => grabar(b.dataset.grabar, (archivo) => usar(b.dataset.grabar, archivo)); });
}

const guionTodo = () => GUION_TODO.map((p) => `<li>${t(p)}</li>`).join('') + `<li>${t('Sáltate lo que te duela. Tienes hasta {n} segundos.', { n: MAX_TODO })}</li>`;
const botonesVideo = (id) => `<div class="fila">
  ${hayCamara() ? `<button data-grabar="${id}">${t('Grabar ahora')}</button>` : ''}
  <label class="boton segundo">${t('Elegir un video')}<input class="archivo" type="file" accept="video/*" data-act="${id}"></label></div>`;

/** Graba desde la propia página. El video se queda en la memoria de esta pestaña. */
async function grabar(id, usar) {
  const act = ACTIVIDADES.find((a) => a.id === id);
  let camara = null; let delante = true;
  const salir = () => { callar(); camara?.cerrar(); camara = null; };
  const hablar = (texto) => { if ($('#letrero')) $('#letrero').textContent = texto; if ($('#voz')?.checked) decir(texto); };
  const DI = { nadie: t('No te veo. Ponte delante del teléfono.'), pies: t('Aléjate un poco. No se te ven los pies.'), cabeza: t('Aléjate un poco. No se te ve la cabeza.'),
    centro: t('Ponte en el centro.'), cerca: t('Acércate un poco.'), bien: t('Así se te ve bien. Empezamos.') };

  /** Mira la cámara hasta que la persona se vea entera un par de segundos. Si no puede mirar, sigue sin ayuda. */
  const colocarse = async (mia, saltar) => {
    let detector;
    try { detector = await detectorEnVivo(); } catch (e) { console.warn('Sin ayuda para colocarse', e); return false; }
    try {
      let bien = 0; let dicho = null; let cuando = 0; let igual = 0; let anterior = null;
      while (camara === mia && !saltar.ya) {
        const estadoAhora = encuadre(detector.mirar($('#vivo')), !act || act.tipo !== 'pasos');
        bien = estadoAhora === 'bien' ? bien + 1 : 0;
        igual = estadoAhora === anterior ? igual + 1 : 0;
        anterior = estadoAhora;
        if (bien >= 6) { $('#aviso').textContent = DI.bien; hablar(DI.bien); return true; }
        // Solo habla si lo mismo dura casi un segundo, y lo repite cada 6.
        if (estadoAhora !== 'bien' && igual >= 2 && (estadoAhora !== dicho || performance.now() - cuando > 6000)) {
          dicho = estadoAhora; cuando = performance.now();
          $('#aviso').textContent = DI[estadoAhora]; hablar(DI[estadoAhora]);
        }
        await new Promise((ok) => setTimeout(ok, 300));
      }
      return Boolean(saltar.ya);
    } finally { detector.cerrar(); }
  };

  const saltar = {};
  pantalla(`<h1>${act ? t(act.nombre) : t('Un solo video con todo')}</h1>
    <ol class="lista" id="pasos">${act ? act.pasos.map((p) => `<li>${t(p)}</li>`).join('') : guionTodo()}</ol>
    <div class="opciones" id="ajustes">
      ${hayVoz() ? `<label class="opcion"><input type="checkbox" id="voz" checked><span>${t('Guía por voz: te digo cómo colocarte y qué toca. Sube el volumen.')}</span></label>` : `<p class="nota">${t('Este navegador no tiene voz en español. Las indicaciones salen en letras grandes sobre el video.')}</p>`}
      ${act ? '' : `<label class="opcion"><input type="checkbox" id="escalera"><span>${t('Tengo una escalera a la vista del teléfono')}</span></label>`}</div>
    <div class="camara"><video id="vivo" muted playsinline autoplay></video><p id="cuenta"></p><p id="letrero"></p></div>
    <p role="status" id="aviso">${t('Tu navegador te pedirá permiso para usar la cámara.')}</p>
    <div class="fila"><button data-ir="empezar" id="empezar" disabled>${t('Empezar')}</button><button data-ir="saltar" id="saltar" hidden>${t('Empezar sin esperar')}</button><button data-ir="parar" id="parar" hidden>${t('Terminar')}</button>
      <button class="segundo" data-ir="girar" id="girar" disabled>${t('Cambiar de cámara')}</button><button class="segundo" data-ir="atras">${t('Cancelar')}</button></div>`, { acciones: {
    atras() { salir(); videos(); },
    async girar() { delante = !delante; await abrir(); },
    parar: () => camara?.parar(),
    saltar: () => { saltar.ya = true; },
    async empezar() {
      const mia = camara;
      const escalera = $('#escalera')?.checked;
      const guion = act ? vozDe(act) : escalera ? [...VOZ_TODO, VOZ_ESCALERA] : VOZ_TODO;
      $('#empezar').hidden = $('#girar').hidden = $('#ajustes').hidden = $('#pasos').hidden = true;
      window.scrollTo(0, 0);
      $('#saltar').hidden = false;
      $('#aviso').textContent = t('Ponte en tu sitio. Te aviso cuando se te vea bien.');
      hablar($('#aviso').textContent); // tiene que ser dentro del toque: algunos teléfonos no dejan hablar si no
      const poner = (texto) => { if (camara === mia && $('#cuenta')) $('#cuenta').textContent = texto; };
      try {
        const visto = await colocarse(mia, saltar);
        if (camara !== mia) return;
        $('#saltar').hidden = true;
        if (!visto) $('#aviso').textContent = t('Ponte en tu sitio. Suena un pitido al empezar y otro al terminar.');
        let toca = 0;
        const archivo = await mia.grabar({ espera: visto && !saltar.ya ? 5 : 10, maximo: act ? act.segundos ?? 30 : escalera ? MAX_TODO : FIN_SIN_ESCALERA, cuenta: poner,
          alEmpezar: () => { $('#parar').hidden = false; $('#parar').focus(); },
          alSegundo: (s) => {
            if (camara !== mia || !guion[toca] || s < guion[toca].s) return;
            const texto = t(guion[toca++].texto);
            $('#aviso').textContent = texto; hablar(texto);
          } });
        if (camara !== mia || !archivo) return;
        hablar(t('Listo. Ya puedes venir.'));
        camara.cerrar(); camara = null;
        revisar(archivo, () => grabar(id, usar), usar);
      } catch (e) {
        console.error(e);
        if (camara !== mia) return;
        salir();
        fallo();
      }
    },
  } });
  const fallo = () => {
    if (!$('#vivo')) return;
    $('#aviso').textContent = t('No pude usar la cámara. Revisa el permiso del navegador, o graba con la cámara de tu teléfono y elige ese video.');
    $('#empezar').hidden = false; $('#empezar').disabled = true; $('#parar').hidden = $('#saltar').hidden = true;
  };
  const abrir = async () => {
    salir();
    const vivo = $('#vivo');
    $('#empezar').disabled = $('#girar').disabled = true;
    try {
      const nueva = await grabarConCamara(vivo, delante);
      if (!vivo.isConnected) { nueva.cerrar(); return; }
      camara = nueva;
      vivo.classList.toggle('espejo', delante);
      $('#empezar').disabled = $('#girar').disabled = false;
      $('#aviso').textContent = t('Apoya el teléfono y pulsa "Empezar".');
    } catch (e) { console.error(e); fallo(); if ($('#girar')) $('#girar').disabled = false; }
  };
  await abrir();
}

function revisar(archivo, repetir, usar) {
  const url = URL.createObjectURL(archivo);
  const y = (f) => () => { URL.revokeObjectURL(url); f(); };
  pantalla(`<h1>${t('¿Se te ve bien?')}</h1><p>${t('Tienen que verse tu cabeza y tus pies todo el tiempo.')}</p>
    <video class="foto" src="${url}" controls playsinline></video>
    <div class="fila"><button data-ir="usar">${t('Usar este video')}</button><button class="segundo" data-ir="repetir">${t('Repetir')}</button><button class="segundo" data-ir="atras">${t('Cancelar')}</button></div>
    <p class="nota">${t('El video no se guarda: se borra al cerrar esta página.')}</p>`, { acciones: { usar: y(() => usar(archivo)), repetir: y(repetir), atras: y(videos) } });
}

/** Un video y varios movimientos: cada resultado apunta a su parte del mismo video. */
async function procesarTodo(archivo) {
  const video = await leer(archivo, MAX_TODO);
  if (video) reconocido(video, separar(video.cuadros, video.aspecto, estado.datos.estatura));
}

const minuto = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

async function reconocido(video, { partes, motivos }) {
  const aviso = `${motivos.map((m) => `<p class="aviso">${t('Vi sentadillas que no pude medir.')} ${t(m)}</p>`).join('')}${video.recortado ? `<p class="aviso">${t('El video era largo: solo miré los primeros {n} segundos.', { n: MAX_TODO })}</p>` : ''}`;
  if (!partes.length) {
    video.cerrar();
    pantalla(`<h1>${t('No reconocí ningún movimiento')}</h1>${aviso}<p>${t('Comprueba que el teléfono no se movió y que se te ve de la cabeza a los pies. Camina 6 pasos o más, y quédate quieto 2 segundos antes de cada sentadilla.')}</p>
      <div class="fila"><button data-ir="atras">${t('Volver a los videos')}</button></div>`, { acciones: { atras: videos } });
    return;
  }
  // Si un movimiento sale varias veces, se usa el rato con más repeticiones.
  const mejor = (id) => partes.filter((p) => p.id === id).reduce((a, b) => (b.resultado.repeticiones > a.resultado.repeticiones ? b : a));
  const opciones = (id) => (['caminar_frente', 'subir', 'bajar'].includes(id) ? ['caminar_frente', 'subir', 'bajar'] : [id]);
  pantalla(`<h1>${t('Esto reconocí')}</h1><p>${t('Si me equivoqué en algo, cámbialo aquí.')}</p>${aviso}
    ${partes.map((p, i) => `<section class="parte"><img class="foto" alt="" hidden><label class="campo">${t('Del {a} al {b}', { a: minuto(p.desde), b: minuto(p.hasta) })}
      <select data-parte="${i}">${opciones(p.id).map((id) => `<option value="${id}" ${id === p.id && mejor(p.id) === p ? 'selected' : ''}>${t(ACTIVIDADES.find((a) => a.id === id).nombre)}</option>`).join('')}
      <option value="" ${mejor(p.id) === p ? '' : 'selected'}>${t('No usar esta parte')}</option></select></label></section>`).join('')}
    <p role="alert" id="error"></p>
    <div class="fila"><button data-ir="seguir">${t('Está bien')}</button><button class="segundo" data-ir="atras">${t('Descartar este video')}</button></div>`, { acciones: {
    atras() { video.cerrar(); videos(); },
    seguir() {
      const usadas = {};
      app.querySelectorAll('[data-parte]').forEach((s) => {
        const p = partes[s.dataset.parte];
        if (s.value && !(usadas[s.value]?.resultado.repeticiones >= p.resultado.repeticiones)) usadas[s.value] = p;
      });
      const lista = Object.entries(usadas);
      if (!lista.length) { error(t('Deja al menos una parte, o descarta el video.')); return; }
      let quedan = lista.length; // el video se cierra cuando ya nadie lo usa
      for (const [id, p] of lista) {
        estado.videos[id]?.cerrar();
        estado.resultados[id] = p.resultado;
        delete estado.datos.dolioAl[id];
        estado.videos[id] = { foto: video.foto, cuadros: video.cuadros, aspecto: video.aspecto, ver: (l, o) => video.ver(l, { ...o, desde: p.desde, hasta: p.hasta }), desde: p.desde, hasta: p.hasta, hoja: (ts) => video.hoja(ts, [p.desde, p.hasta]), cerrar: () => { if (!--quedan) video.cerrar(); } };
      }
      videos();
    },
  } });
  const fotos = [...app.querySelectorAll('.parte img')];
  for (const [i, p] of partes.entries()) {
    if (!fotos[i].isConnected) return;
    try { fotos[i].src = await video.foto(Object.values(p.resultado.medidas)[0].t); fotos[i].hidden = false; } catch (e) { console.warn('Sin foto', e); }
  }
}

/** Lee el video enseñando el avance. Devuelve null si no se pudo, y ya lo ha explicado. */
async function leer(archivo, maximo) {
  pantalla(`<h1>${t('Mirando tu video…')}</h1><p>${t('Tarda uno o dos minutos. No cierres esta página.')}</p>
    <progress id="barra" max="1" value="0" aria-label="${t('Avance')}"></progress><canvas></canvas>`);
  try {
    return await leerVideo(archivo, $('canvas'), (v) => { $('#barra').value = v; }, maximo);
  } catch (e) {
    console.error(e);
    pantalla(`<h1>${t('No pude abrir este video')}</h1><p>${t('Prueba con otro video, mejor en formato MP4. Comprueba también que tienes internet: hace falta la primera vez.')}</p>
      <div class="fila"><button data-ir="atras">${t('Volver a los videos')}</button></div>`, { acciones: { atras: videos } });
    return null;
  }
}

async function procesar(act, archivo) {
  const video = await leer(archivo, act.segundos);
  if (!video) return;
  const r = analizar(video.cuadros, act, video.aspecto, estado.datos.estatura);
  estado.videos[act.id]?.cerrar();
  delete estado.videos[act.id];
  estado.resultados[act.id] = r;
  delete estado.datos.dolioAl[act.id];
  if (r.valido) estado.videos[act.id] = video; else video.cerrar();
  videos();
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

const verFecha = (f) => new Date(`${f}T12:00:00`).toLocaleDateString(idioma(), { day: 'numeric', month: 'short' });

/** Dolor y movimiento de una vez a otra. Lo guarda este navegador, solo si la persona lo pidió. */
function progreso(aviso = '') {
  const lista = leerProgreso();
  const { cambio, semanas } = dolorAhora(lista);
  const vistos = cambios(lista);
  const pruebas = cambiosPruebas(lista);
  const DICE = { mejor: t('Mejor'), igual: t('Parecido'), peor: t('Ahora se nota más') };
  const dolor = { mejor: t('Te duele menos que al empezar'), igual: t('Te duele parecido que al empezar'), peor: t('Te duele más que al empezar') };
  const p = lista.length ? serieDolor(lista).map((q) => ({ ...q, cx: 34 + q.x * 430, cy: 150 - q.dolor * 13 })) : [];
  const actual = lista.at(-1)?.dolor ?? estado.datos.dolor;
  pantalla(`<h1>${cambio ? dolor[cambio] : t('Tu progreso')}</h1>
    ${lista.length < 2 ? `<p>${t('Anota tu dolor una vez por semana. Con dos semanas ya puedes comparar.')}</p>` : ''}
    ${cambio === 'peor' ? `<p class="aviso fuerte">${t('Haz la mitad de los ejercicios y busca que te vea un profesional.')}</p>` : ''}
    ${semanas >= 6 && cambio === 'igual' ? `<p class="aviso">${t('Ya pasaron 6 semanas y el dolor no ha bajado. Busca que te vea un profesional.')}</p>` : ''}
    ${p.length ? `<h2>${t('Tu dolor, de 0 a 10')}</h2><svg class="grafica" viewBox="0 0 490 185" role="img" aria-label="${lista.map((e) => `${verFecha(e.fecha)}: ${e.dolor}`).join('; ')}">
      ${[0, 5, 10].map((n) => `<line x1="34" x2="464" y1="${150 - n * 13}" y2="${150 - n * 13}"/><text x="24" y="${155 - n * 13}" text-anchor="end">${n}</text>`).join('')}
      <polyline points="${p.map((q) => `${q.cx},${q.cy}`).join(' ')}"/>${p.map((q) => `<circle cx="${q.cx}" cy="${q.cy}" r="6"><title>${verFecha(q.fecha)}: ${q.dolor}</title></circle>`).join('')}
      <text x="${p[0].cx}" y="177" text-anchor="${p.length > 1 ? 'start' : 'middle'}">${verFecha(p[0].fecha)}</text>${p.length > 1 ? `<text x="464" y="177" text-anchor="end">${verFecha(p.at(-1).fecha)}</text>` : ''}</svg>` : ''}
    ${pruebas.length ? `<h2>${t('Lo que puedes hacer')}</h2><ul class="cambios">${pruebas.map((c) => `<li class="${c.cambio}"><strong>${{ mejor: t('Mejor'), igual: t('Parecido'), peor: t('Te cuesta más') }[c.cambio]}</strong> ${c.id === 'silla'
    ? t('Levantarte de la silla: antes {a} veces, ahora {b}.', { a: c.antes, b: c.ahora }) : `${t(TAREAS.find((x) => x.id === c.tarea)?.texto ?? '')}: ${t('antes {a} de 10, ahora {b}.', { a: c.antes, b: c.ahora })}`}</li>`).join('')}</ul>` : ''}
    ${vistos.length ? `<h2>${t('Cómo te mueves')}</h2><p>${t('Comparo tu primer video con el último.')}</p><ul class="cambios">${vistos.map((c) =>
    `<li class="${c.cambio}"><strong>${DICE[c.cambio]}</strong> ${t(MEDIDAS[c.id][0])}${c.lado ? ` (${c.lado === 'izq' ? t('izquierda') : t('derecha')})` : ''}. <small>${t(ACTIVIDADES.find((a) => a.id === c.act).nombre)}</small></li>`).join('')}</ul>
      <p class="nota">${t('Pon el teléfono siempre en el mismo sitio. Si lo mueves, el cambio puede ser del teléfono y no tuyo.')}</p>`
    : lista.length ? `<p>${t('Para comparar cómo te mueves, guarda el resultado de tus videos dos veces, en días distintos.')}</p>` : ''}
    <fieldset><legend><label for="dolor">${t('¿Cuánto te duele la rodilla en un día normal?')}</label></legend>
      <p class="dolor"><output id="n">${actual}</output> ${t('de 10')}</p><input id="dolor" type="range" min="0" max="10" value="${actual}">
      <div class="extremos"><span>${t('Nada')}</span><span>${t('Lo peor')}</span></div></fieldset>
    <p role="status" id="aviso">${aviso}</p>
    <div class="fila"><button data-ir="anotar">${t('Anotar mi dolor de hoy')}</button><button class="segundo" data-ir="grabar">${t('Hacer videos nuevos')}</button><button class="segundo" data-ir="atras">${t('Volver')}</button></div>
    <p class="nota">${t('Se guarda solo en este navegador: la fecha, tu dolor, tus pruebas y las medidas. Ni videos ni diagnósticos. Quien use este equipo podría verlo.')}</p>
    ${lista.length ? `<button class="enlace" data-ir="borrar">${t('Borrar mi progreso')}</button>` : ''}`, { volver: () => progreso(), acciones: {
    anotar() { progreso(guardarProgreso(anotar(leerProgreso(), { fecha: hoy(), dolor: Number($('#dolor').value) })) ? t('Anotado.') : t('Tu navegador no deja guardar. Puede ser una ventana privada.')); },
    grabar: seguridad,
    atras: () => (Object.values(estado.resultados).some((r) => r.valido) ? resultado() : inicio()),
    borrar(e) {
      const b = e.target;
      if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = t('¿Seguro? Pulsa otra vez para borrarlo todo'); return; }
      borrarProgreso();
      progreso(t('Borrado.'));
    },
  } });
  $('#dolor').oninput = (e) => { $('#n').value = e.target.value; };
}

async function resultado() {
  const d = estado.datos;
  const hallazgos = buscarHallazgos(estado.resultados, ACTIVIDADES);
  const plan = crearPlan(d, hallazgos);
  const huesos = leerHuesos(d);
  const hechos = ACTIVIDADES.filter((a) => estado.resultados[a.id]?.valido);
  const nombres = (lista, ids) => lista.filter((x) => ids.includes(x.id)).map((x) => t(x.texto)).join('; ');
  pantalla(`
    <h1>${hallazgos.length ? t('Esto vi en tus videos') : t('No vi nada raro en tus videos')}</h1>
    <p>${hallazgos.length ? t('Son pistas, no la causa segura de tu dolor.') : t('Eso no quiere decir que no tengas nada: hay cosas que una cámara no puede ver. Los ejercicios de abajo te sirven igual.')}</p>
    ${hechos.some((a) => a.vista === 'frente' && a.tipo !== 'equilibrio') ? '' : `<p class="aviso">${t('Solo tengo videos de lado. Para ver si la rodilla se va hacia adentro o hacia afuera, haz uno de frente.')}</p>`}
    ${mapaHTML(hallazgos)}
    ${hallazgos.map((h, i) => `<article class="hallazgo">
      <h2>${h.titulo}</h2>
      <p class="estado ${h.nivel}">${h.nivel === 'marcado' ? t('Se nota bastante') : t('Se nota un poco')}. ${t('Lo vi en:')} ${h.detalles.map((x) => x.nombre).join(', ')}.</p>
      <img class="foto" data-h="${i}" alt="${h.titulo}" hidden>
      <h3>${t('Qué significa')}</h3><p>${h.significa}</p><h3>${t('Qué ayuda')}</h3><p>${h.hacer}</p></article>`).join('')}
    <h2>${t('Lo que miré en cada video')}</h2>
    ${hechos.map((a) => `<h3>${t(a.nombre)}</h3><ul class="visto">${Object.entries(estado.resultados[a.id].medidas).map(([k, m]) => `<li>${enPalabras(k, m, a.tipo)}.</li>`).join('')}</ul><p class="noimprimir"><button class="segundo" data-ver="${a.id}">${t('Ver mi movimiento')}</button></p>`).join('')}
    ${Number.isFinite(d.silla) ? `<h3>${t('La prueba de la silla')}</h3><p>${t('Te levantaste {n} veces.', { n: d.silla })} ${sillaBaja(d.edad, d.silla) ? t('Es poco para tu edad y puede subir el riesgo de caerte. Coméntaselo a un profesional.') : t('Repítela en unas semanas para ver si ganas fuerza.')}</p>` : ''}
    ${caminaDespacio(d.edad, estado.resultados.caminar_lado?.medidas?.velocidad?.valor) ? `<p class="aviso">${t('Caminas despacio. Desde los 60 años conviene contárselo a un médico, porque puede ser falta de fuerza o de equilibrio. En un sitio pequeño también se camina más despacio.')}</p>` : ''}
    <h2>${t('Tus huesos')}</h2>
    <p>${t('Una cámara no puede ver si tus huesos son fuertes o débiles. Eso lo mide una densitometría, una prueba rápida con muy pocos rayos X que pide un médico.')}</p>
    ${huesos.aviso ? `<p class="aviso">${huesos.aviso}</p>` : ''}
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
    <div class="aviso noimprimir"><h2>${t('Mira si mejoras')}</h2><p>${t('Guarda el resultado de hoy y compáralo cada semana. Se queda solo en este navegador: la fecha, tu dolor, tus pruebas y las medidas, sin videos.')}</p>
      <div class="fila"><button data-ir="guardar">${t('Guardar en mi progreso')}</button></div><p role="status" id="guardado"></p></div>
    <div class="fila noimprimir"><button data-ir="imprimir">${t('Guardar o imprimir')}</button><button class="segundo" data-ir="ia">${t('Preguntarle a mi IA')}</button><button class="segundo" data-ir="atras">${t('Añadir otro video')}</button></div>
    <details><summary>${t('Datos para tu médico o fisioterapeuta')}</summary>
      <p>${t('Edad')}: ${d.edad}${d.peso ? `. ${t('Peso')}: ${verPeso(d.peso, d.unidadPeso)}` : ''}${d.estatura ? `. ${t('Altura')}: ${verAltura(d.estatura, d.unidadAltura)}` : ''}. ${t('Dolor de 0 a 10')}: ${d.dolor}.</p>
      ${resumenConsulta(d).map(([k, v]) => `<p>${k}: ${v}.</p>`).join('')}
      ${Number.isFinite(d.silla) ? `<p>${t('Veces que se levanta de una silla en 30 segundos')}: ${d.silla}.</p>` : ''}
      ${hechos.some((a) => d.dolioAl[a.id]) ? `<p>${t('¿Le dolió al hacerlo?')} ${hechos.filter((a) => d.dolioAl[a.id]).map((a) => `${t(a.nombre)}: ${t(DOLIO.find((o) => o.id === d.dolioAl[a.id]).texto)}`).join('; ')}.</p>` : ''}
      ${d.diagnosticos.length ? `<p>${t('Diagnóstico médico')}: ${nombres(DIAGNOSTICOS, d.diagnosticos)}.</p>` : ''}
      ${d.evitar.length ? `<p>${t('Prohibido por su médico')}: ${nombres(EVITAR, d.evitar)}.</p>` : ''}
      ${d.notas ? `<p>${t('Lo que escribió la persona')}: ${escapar(d.notas)}</p>` : ''}
      ${d.imagenes.length ? `<h3>${t('Imágenes de la resonancia o el informe')}</h3>${d.imagenes.map((u, i) => `<img class="foto" src="${u}" alt="${t('Imagen {n}', { n: i + 1 })}">`).join('')}` : ''}
      ${hechos.map((a) => `<h3>${t(a.nombre)}</h3><ul>${Object.entries(estado.resultados[a.id].medidas).map(([k, m]) => `<li>${verMedida(k, m)}</li>`).join('')}</ul>`).join('')}
      <p class="nota">${t('Medidas en 2D con una sola cámara (MediaPipe Pose). Desvío de rodilla: ángulo de proyección frontal; positivo es hacia adentro. Puede fallar varios grados. Los límites y ejercicios aún no los ha revisado un profesional.')}</p></details>`, {
    paso: 6, volver: resultado, acciones: {
      imprimir() { $('details').open = true; window.print(); },
      guardar() {
        if (guardarProgreso(anotar(leerProgreso(), { fecha: hoy(), dolor: d.dolor, medidas: medidasParaGuardar(estado.resultados), silla: d.silla, ...(d.consulta.tarea ? { tarea: d.consulta.tarea, puede: d.consulta.puede } : {}) }))) progreso(t('Resultado guardado.'));
        else $('#guardado').textContent = t('Tu navegador no deja guardar. Puede ser una ventana privada.');
      },
      ia: () => pedirIA({ datos: d, resultados: estado.resultados, hallazgos, plan }),
      tecnico: () => tecnico(resultado),
      atras: videos,
    } });

  app.querySelectorAll('[data-ver]').forEach((b) => { b.onclick = () => movimiento(b.dataset.ver); });
  for (const img of app.querySelectorAll('.foto[data-h]')) {
    if (!img.isConnected) return; // el video se está usando en otra pantalla
    const x = hallazgos[img.dataset.h].detalles[0];
    try { img.src = await estado.videos[x.actividad].foto(x.t); img.hidden = false; } catch (e) { console.warn('Sin foto', e); }
  }
}

/** El video con el esqueleto, el ángulo de cada articulación y su gráfica. */
function movimiento(id) {
  const act = ACTIVIDADES.find((a) => a.id === id);
  const video = estado.videos[id];
  const [desde, hasta] = [video.desde ?? 0, Math.min(video.hasta ?? Infinity, video.cuadros.at(-1).t)];
  const datos = curva(video.cuadros, act.vista, video.aspecto);
  const deFrente = act.vista === 'frente';
  const clave = deFrente ? 'desvio' : act.mide ?? 'rodilla';
  const cerca = (s) => datos[Math.max(0, Math.min(datos.length - 1, Math.round(s * 15)))].angulos;
  // De frente van las dos rodillas; de lado, la pierna que se ve en cada momento.
  const serie = (l) => datos.filter((c) => c.t >= desde && c.t <= hasta).map((c) => ({ t: c.t, v: c.angulos.find((a) => a.clave === clave && a.lado === l)?.v }));
  const series = ['izq', 'der'].map((l) => ({ l, puntos: serie(l) })).filter((x) => x.puntos.some((p) => p.v != null));
  const todos = series.flatMap((x) => x.puntos.map((p) => p.v)).filter((v) => v != null);
  const [bajo, alto] = deFrente ? [-30, 30] : [0, Math.max(60, Math.ceil(Math.max(0, ...todos) / 30) * 30)];
  const x = (s) => 44 + ((s - desde) / (hasta - desde || 1)) * 430;
  const y = (v) => 150 - ((Math.max(bajo, Math.min(alto, v)) - bajo) / (alto - bajo)) * 134;
  const trazo = (puntos) => { let sigue = false; return puntos.map((p) => { if (p.v == null) { sigue = false; return ''; } const c = `${sigue ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`; sigue = true; return c; }).join(' '); };
  const que = { desvio: t('Cuánto se va cada rodilla hacia adentro (arriba) o hacia afuera (abajo)'), rodilla: t('Cuánto doblas la rodilla'), tobillo: t('Cuánto doblas el tobillo'), cadera: t('Cuánto doblas la cadera') }[clave];
  pantalla(`<h1>${t('Tu movimiento')}</h1><p>${t(act.nombre)}. ${deFrente ? t('0° es la pierna recta. Fíjate en la pierna que tiene el peso: la que está en el aire no cuenta.') : t('0° es la pierna recta. Cuanto más alto el número, más doblas.')}</p>
    <canvas id="ver" role="img" aria-label="${t('Tu video con las líneas del cuerpo dibujadas')}"></canvas>
    <input id="momento" type="range" min="${desde}" max="${hasta}" step="any" value="${desde}" aria-label="${t('Momento del video')}">
    <div class="fila"><button data-ir="andar" id="andar">${t('Reproducir')}</button><label class="opcion"><input type="checkbox" id="lento" checked><span>${t('Más despacio')}</span></label></div>
    <h2>${que}</h2>
    <svg class="grafica curva" viewBox="0 0 490 172" role="img" aria-label="${que}">${[bajo, (bajo + alto) / 2, alto].map((n) => `<line x1="44" x2="474" y1="${y(n)}" y2="${y(n)}"/><text x="38" y="${y(n) + 5}" text-anchor="end">${n}°</text>`).join('')}
      ${series.map((s) => `<path class="c-${s.l}" d="${trazo(s.puntos)}"/>`).join('')}<line id="ahora" class="ahora" x1="44" x2="44" y1="10" y2="156"/></svg>
    <p class="leyenda">${series.map((s) => `<span class="c-${s.l}">${s.l === 'izq' ? t('Pierna izquierda') : t('Pierna derecha')}</span>`).join('')}</p>
    <p class="nota">${t('La cámara puede fallar varios grados. Sirve para ver la forma del movimiento y compararte contigo, no como medida exacta.')}</p>
    <div class="fila"><button class="segundo" data-ir="atras">${t('Volver a mi resultado')}</button></div>`, { volver: () => { visor.parar(); movimiento(id); }, acciones: {
    andar: () => visor.andar($('#lento').checked ? 0.5 : 1).catch((e) => console.warn('No se pudo reproducir', e)),
    atras() { visor.parar(); resultado(); },
  } });
  const visor = video.ver($('#ver'), { desde, hasta,
    etiquetas: (s) => cerca(s).map((a) => ({ punto: a.punto, texto: `${Math.round(a.v)}°` })),
    alCambiar(s, andando) {
      if (!$('#ahora')) return;
      $('#momento').value = s; $('#andar').textContent = andando ? t('Pausa') : t('Reproducir');
      $('#ahora').setAttribute('x1', x(s)); $('#ahora').setAttribute('x2', x(s));
    } });
  $('#momento').oninput = (e) => visor.ir(Number(e.target.value));
  visor.ir(estado.resultados[id].medidas[Object.keys(estado.resultados[id].medidas)[0]].t);
}

/** Para personas técnicas: cómo se mide, con los números de sus videos si los hay. */
function tecnico(regreso) {
  const hechos = ACTIVIDADES.filter((a) => estado.resultados[a.id]?.valido);
  pantalla(`
    <h1>${t('Cómo funciona por dentro')}</h1>
    <p>${t('Esta parte es para personas técnicas y profesionales. No hace falta leerla para usar la página.')}</p>
    <h2>${t('Del video a los puntos')}</h2>
    <p>${t('El navegador toma 15 imágenes por segundo, hasta 30 segundos (50 en las pruebas de movilidad, 80 en la de equilibrio, 120 si es un solo video con todo). En cada una, el modelo MediaPipe Pose Landmarker busca 33 puntos del cuerpo: la versión más precisa (heavy, 30 MB), o la normal (full, 9 MB) si tu conexión es lenta, ahorras datos o tu equipo tiene poca memoria. Todo corre en tu equipo con WebAssembly; de fuera solo se descarga el modelo.')}</p>
    <p>${t('Se usan sobre todo hombros, caderas, rodillas, tobillos y pies. Antes de medir se quitan los saltos sueltos (filtro de Hampel) y el temblor (Butterworth de ida y vuelta a 4 Hz), que recorta menos el movimiento que un promedio.')}</p>
    <h2>${t('Qué quiere decir el signo del desvío de rodilla')}</h2>
    ${dibujoAngulos([t('Adentro'), t('Recta'), t('Afuera')])}
    <p>${t('Se mide el ángulo entre cadera, rodilla y tobillo visto de frente. 0° es una línea recta. Un número positivo es rodilla hacia adentro y uno negativo, hacia afuera. Entre -10° y 10° al caminar no se marca nada: -1° es prácticamente recta.')}</p>
    <h2>${t('Cuándo se mide')}</h2>
    <ul><li>${t('Al caminar y en escaleras: cuando un tobillo está quieto y el otro avanza, es decir, con el peso en una sola pierna.')}</li>
      <li>${t('En sentadillas: a media bajada, comparado con estar de pie. Más abajo el ángulo en 2D engaña.')}</li>
      <li>${t('Al caminar de lado: solo la pierna que queda más cerca del teléfono. Para mirar la otra, camina en sentido contrario.')}</li>
      <li>${t('Movilidad: la mediana de las 3 veces que más se movió cada pierna, siempre la más cercana al teléfono. En el tobillo solo cuenta con el talón en el suelo, y al darte la vuelta se cancela un teléfono torcido.')}</li>
      <li>${t('Equilibrio: el rato más largo, hasta 30 segundos, con un tobillo más alto que el otro y sin saltos. No mide el temblor del cuerpo ni sabe si te agarraste.')}</li>
      <li>${t('Velocidad al caminar: lo que avanza la cadera en la imagen, usando tu altura como regla. Sin tu altura no sale. Es aproximada.')}</li>
      <li>${t('Cada paso o sentadilla se mide por separado. Algo se señala solo si aparece en al menos 6 de cada 10.')}</li>
      <li>${t('En un solo video con todo: los pies quietos y la cadera bajando son una sentadilla; un pie quieto y el otro avanzando, un paso. La escalera se distingue porque la cadera sube o baja en la imagen, y puede confundirse con caminar.')}</li>
      <li>${t('El balanceo compara los dos lados, y así un teléfono torcido se cancela.')}</li></ul>
    <h2>${t('Qué tan fiable es')}</h2>
    <p>${t('Es una sola cámara en 2D y puede fallar varios grados. En un estudio con 15 personas que saltaban y caían en una pierna, MediaPipe dio unos 19° más que un laboratorio 3D, aunque los cambios sí coincidían. Los límites de esta página los elegimos nosotros y no los ha validado un profesional.')}</p>
    ${hechos.length ? `<h2>${t('Tus números')}</h2>${hechos.map((a) => `<h3>${t(a.nombre)}</h3><ul>${Object.entries(estado.resultados[a.id].medidas).map(([k, m]) => `<li>${verMedida(k, m)}</li>`).join('')}</ul>`).join('')}` : ''}
    <p><a href="https://github.com/Melvinbryantt/CareFromZero/tree/main/src/analisis" target="_blank" rel="noopener">${t('Ver el código')}</a> · <a href="https://github.com/Melvinbryantt/CareFromZero/blob/main/docs/evidencia.md" target="_blank" rel="noopener">${t('Ver los estudios')}</a> · <a href="https://github.com/Melvinbryantt/CareFromZero/blob/main/docs/que-mide-la-camara.md" target="_blank" rel="noopener">${t('Qué mide la cámara y qué no')}</a></p>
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
