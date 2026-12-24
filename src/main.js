import { ACTIVIDADES } from './datos/actividades.js';
import { ALERTAS } from './datos/seguridad.js';
import { DIAGNOSTICOS, EVITAR } from './datos/diagnosticos.js';
import { verMedida } from './datos/medidas.js';
import { textoDelCaso, mensajeParaIA, archivoDelCaso } from './ia/caso.js';
import { leerVideo } from './pose.js';
import { analizar } from './analisis/analisis.js';
import { buscarHallazgos } from './analisis/hallazgos.js';
import { crearPlan } from './analisis/plan.js';

// Todo vive en la memoria de esta pestaña. Al cerrarla, se borra.
const estado = { datos: { alertas: [], diagnosticos: [], evitar: [], dolor: 3 }, resultados: {}, videos: {} };
const app = document.querySelector('#app');
const $ = (s) => app.querySelector(s);
const escapar = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function pantalla(html, acciones = {}) {
  app.innerHTML = html;
  app.onclick = (e) => acciones[e.target.closest('[data-ir]')?.dataset.ir]?.(e);
  window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}
const casillas = (nombre, lista, marcadas) => lista.map((o) =>
  `<label class="opcion"><input type="checkbox" name="${nombre}" value="${o.id}" ${marcadas.includes(o.id) ? 'checked' : ''}><span>${o.texto}</span></label>`).join('');
const marcadas = (nombre) => [...app.querySelectorAll(`[name=${nombre}]:checked`)].map((i) => i.value);

function inicio() {
  pantalla(`
    <h1>Mira cómo se mueven tus rodillas y tu cuerpo</h1>
    <p>Grábate caminando, haciendo sentadillas o en una escalera. El programa mide lo que se ve en el video, te explica qué podría estar pasando y te propone ejercicios.</p>
    <div class="caja"><h3>Tu video no sale de tu teléfono o computadora</h3>
      <p>Se analiza aquí mismo y no se guarda. Las fotos del resultado llevan la cara tapada. Al cerrar la página se borra todo. Solo sale algo si tú decides compartirlo con tu propia IA, y nunca el video.</p></div>
    <div class="caja"><h3>Es una ayuda, no un diagnóstico</h3>
      <p>Una cámara no puede ver el cartílago, los ligamentos ni los huesos. Si puedes ir a un médico o fisioterapeuta, hazlo y enséñale el resultado.</p></div>
    <div class="fila"><button data-ir="seguir">Empezar</button></div>`, { seguir: seguridad });
}

function seguridad() {
  pantalla(`
    <h1>Primero, tu seguridad</h1>
    <p>Marca lo que te pase ahora. Si nada de esto te pasa, sigue adelante.</p>
    <div class="caja">${casillas('alerta', ALERTAS, estado.datos.alertas)}</div>
    <div class="fila"><button data-ir="seguir">Seguir</button><button class="segundo" data-ir="atras">Atrás</button></div>`, {
    atras: inicio,
    seguir() { estado.datos.alertas = marcadas('alerta'); estado.datos.alertas.length ? detener() : datos(); },
  });
}

function detener() {
  pantalla(`
    <h1>Busca atención antes de seguir</h1>
    <div class="caja alto"><p>Marcaste:</p><ul>${ALERTAS.filter((a) => estado.datos.alertas.includes(a.id)).map((a) => `<li>${a.texto}</li>`).join('')}</ul>
      <p>Esto necesita que te revise una persona, no un programa. Llama hoy a un centro de salud o a la línea médica de tu país. Si te falta el aire, tienes fiebre con la rodilla caliente, o la pantorrilla hinchada y dolorida, ve a urgencias.</p></div>
    <p>Cuando te hayan revisado, vuelve y seguimos.</p>
    <div class="fila"><button class="segundo" data-ir="atras">Corregir mis respuestas</button></div>`, { atras: seguridad });
}

function datos() {
  const d = estado.datos;
  pantalla(`
    <h1>Cuéntanos de ti</h1>
    <div class="caja campos">
      <label>Edad<input id="edad" type="number" inputmode="numeric" min="5" max="120" value="${d.edad ?? ''}"></label>
      <label>Peso (kg)<input id="peso" type="number" inputmode="decimal" min="20" max="350" step="0.1" value="${d.peso ?? ''}"></label>
      <label>Estatura (cm)<input id="estatura" type="number" inputmode="numeric" min="80" max="230" value="${d.estatura ?? ''}"></label>
    </div>
    <p class="nota">1 libra son 0.45 kg. El peso y la estatura son opcionales y solo sirven para elegir con qué dificultad empezar.</p>
    <div class="caja"><label for="dolor"><h3>¿Cuánto te duele la rodilla en un día normal? <output id="n">${d.dolor}</output> de 10</h3></label>
      <input id="dolor" type="range" min="0" max="10" value="${d.dolor}"></div>
    <h2>¿Qué te ha dicho un médico?</h2>
    <p>Si tienes una resonancia o un informe, marca lo que dice. El programa no lee las imágenes.</p>
    <div class="caja">${casillas('diag', DIAGNOSTICOS, d.diagnosticos)}</div>
    <h3>¿Te prohibió algo?</h3>
    <div class="caja">${casillas('evitar', EVITAR, d.evitar)}</div>
    <label for="notas"><h3>Otras indicaciones o datos del informe</h3></label>
    <textarea id="notas" rows="3" maxlength="1500">${escapar(d.notas ?? '')}</textarea>
    <p class="nota">Este texto aparece en tu resumen para enseñarlo a un profesional. El programa no lo interpreta.</p>
    <p role="alert" id="error"></p>
    <div class="fila"><button data-ir="seguir">Seguir</button><button class="segundo" data-ir="atras">Atrás</button></div>`, {
    atras: seguridad,
    seguir() {
      for (const id of ['edad', 'peso', 'estatura']) if (!$(`#${id}`).checkValidity()) { $('#error').textContent = `Revisa el dato de ${id}.`; return; }
      const n = (id) => Number($(`#${id}`).value) || null;
      if (!n('edad')) { $('#error').textContent = 'Escribe tu edad. Hace falta para elegir ejercicios seguros.'; return; }
      Object.assign(d, { edad: n('edad'), peso: n('peso'), estatura: n('estatura'), dolor: Number($('#dolor').value), notas: $('#notas').value.trim(), diagnosticos: marcadas('diag'), evitar: marcadas('evitar') });
      videos();
    },
  });
  $('#dolor').oninput = (e) => { $('#n').value = e.target.value; };
}

function videos() {
  const listos = Object.values(estado.resultados).filter((r) => r.valido).length;
  pantalla(`
    <h1>Tus videos</h1>
    <p>Haz los que puedas; con uno ya hay resultado. Con varios se ve mejor qué se repite. Usa ropa ajustada o pantalón corto, y videos de menos de 30 segundos. Para si el dolor pasa de 5 de 10.</p>
    ${ACTIVIDADES.map((a) => {
      const r = estado.resultados[a.id];
      return `<section class="caja"><h3>${a.nombre}</h3>
        ${r ? `<p class="etiqueta ${r.valido ? 'bien' : 'marcado'}">${r.valido ? `Listo: ${r.repeticiones} ${a.tipo === 'sentadilla' ? (r.repeticiones === 1 ? 'sentadilla' : 'sentadillas') : 'pasos'}` : r.motivo}</p>` : ''}
        <ol>${a.pasos.map((p) => `<li>${p}</li>`).join('')}</ol>
        <div class="fila">
          <label class="boton">Grabar<input class="archivo" type="file" accept="video/*" capture="environment" data-act="${a.id}"></label>
          <label class="boton segundo">Elegir un video<input class="archivo" type="file" accept="video/*" data-act="${a.id}"></label>
        </div></section>`;
    }).join('')}
    <div class="fila"><button data-ir="ver" ${listos ? '' : 'disabled'}>Ver mi resultado</button><button class="segundo" data-ir="atras">Atrás</button></div>`, { ver: resultado, atras: datos });
  app.querySelectorAll('.archivo').forEach((i) => { i.onchange = () => i.files[0] && procesar(ACTIVIDADES.find((a) => a.id === i.dataset.act), i.files[0]); });
}

async function procesar(act, archivo) {
  pantalla(`<h1>Mirando el video: ${act.nombre.toLowerCase()}</h1><p>Puede tardar uno o dos minutos. Deja esta página abierta.</p>
    <progress max="1" value="0" aria-label="Avance"></progress><canvas></canvas>`);
  try {
    const video = await leerVideo(archivo, $('canvas'), (v) => { $('progress').value = v; });
    const r = analizar(video.cuadros, act, video.aspecto);
    estado.videos[act.id]?.cerrar();
    delete estado.videos[act.id];
    estado.resultados[act.id] = r;
    if (r.valido) estado.videos[act.id] = video; else video.cerrar();
    videos();
  } catch (e) {
    console.error(e);
    pantalla(`<h1>No se pudo analizar el video</h1><p>${escapar(e.message)}</p><p>La primera vez hace falta conexión a internet para bajar el modelo que reconoce el cuerpo.</p>
      <div class="fila"><button data-ir="atras">Volver a los videos</button></div>`, { atras: videos });
  }
}

async function resultado() {
  const d = estado.datos;
  const hallazgos = buscarHallazgos(estado.resultados, ACTIVIDADES);
  const plan = crearPlan(d, hallazgos);
  const hechos = ACTIVIDADES.filter((a) => estado.resultados[a.id]?.valido);
  const ejercicio = (e) => `<div class="caja"><h3>${e.nombre}</h3><p><strong>${e.dosis}</strong></p><p>${e.como}</p></div>`;
  pantalla(`
    <h1>${hallazgos.length ? 'Esto es lo que se vio en tus videos' : 'No se vio nada llamativo en tus videos'}</h1>
    <p>${hallazgos.length ? 'Primero aparece lo que más se repite. Son pistas de dónde mirar, no la causa segura de tu dolor.' : 'Eso no descarta un problema: hay cosas que una cámara no puede ver. Si te duele, el plan de abajo sigue siendo útil.'}</p>
    ${hechos.some((a) => a.vista === 'frente') ? '' : '<p class="caja">Con videos de lado no se puede ver si la rodilla se va hacia adentro o hacia afuera. Añade uno de frente.</p>'}
    ${hallazgos.map((h, i) => `<article class="caja">
      <p class="etiqueta ${h.nivel}">${h.nivel === 'marcado' ? 'Se nota bastante' : 'Se nota un poco'}${h.detalles.length > 1 ? ` · se repite en ${h.detalles.length} videos` : ''}</p>
      <h3>${h.titulo}</h3><ul>${h.detalles.map((x) => `<li>${x.nombre}: ${x.texto}</li>`).join('')}</ul>
      <img class="foto" data-h="${i}" alt="Momento del video donde se ve: ${h.titulo.toLowerCase()}" hidden><p>${h.significa}</p></article>`).join('')}
    <h2>Tu plan para empezar</h2>
    <p>Hazlo 3 días por semana, con un día de descanso en medio.</p>
    ${plan.avisos.map((a) => `<p class="caja">${a}</p>`).join('')}
    ${plan.ejercicios.map(ejercicio).join('') || '<p class="caja">Con lo que te prohibió tu médico no queda ningún ejercicio de este programa. Pídele a un profesional una alternativa.</p>'}
    <div class="caja"><h3>Cómo saber si vas bien</h3><ul>
      <li>Hasta 3 de 10 de dolor durante el ejercicio suele ser aceptable, si al día siguiente estás como siempre.</li>
      <li>Si duele más, o amanece hinchada, haz la mitad la próxima vez.</li>
      <li>Si a las 6 semanas no mejora, o empeora antes, busca que te revisen.</li></ul></div>
    ${plan.despues.length ? `<h2>Más adelante</h2><p>Cuando dos semanas seguidas te resulten fáciles y sin más dolor, cambia poco a poco a: ${plan.despues.map((e) => e.nombre.toLowerCase()).join(', ')}.</p>` : ''}
    <h2>Datos para un profesional</h2>
    <div class="caja"><p>Edad: ${d.edad}${d.peso ? ` · Peso: ${d.peso} kg` : ''}${d.estatura ? ` · Estatura: ${d.estatura} cm` : ''} · Dolor: ${d.dolor}/10</p>
      ${d.diagnosticos.length ? `<p>Diagnósticos que indicó la persona: ${DIAGNOSTICOS.filter((x) => d.diagnosticos.includes(x.id)).map((x) => x.texto).join('; ')}</p>` : ''}
      ${d.evitar.length ? `<p>Prohibido por su médico: ${EVITAR.filter((x) => d.evitar.includes(x.id)).map((x) => x.texto).join('; ')}</p>` : ''}
      ${d.notas ? `<p>Notas: ${escapar(d.notas)}</p>` : ''}
      ${hechos.map((a) => `<h3>${a.nombre}</h3><ul>${Object.entries(estado.resultados[a.id].medidas).map(([k, m]) => `<li>${verMedida(k, m)}</li>`).join('')}</ul>`).join('')}
      <p class="nota">Medidas en 2D con una sola cámara (MediaPipe Pose). Desvío de rodilla: ángulo de proyección frontal; positivo es hacia adentro. El error puede ser de varios grados. Sirven mejor para comparar a la misma persona en el tiempo que como valor exacto.</p></div>
    <div class="fila noimprimir"><button data-ir="imprimir">Guardar o imprimir</button><button class="segundo" data-ir="ia">Pedir ayuda a mi IA</button><button class="segundo" data-ir="atras">Añadir otro video</button></div>`, { imprimir: () => window.print(), ia: () => pedirIA({ datos: d, resultados: estado.resultados, hallazgos, plan }), atras: videos });

  for (const img of app.querySelectorAll('.foto')) {
    const x = hallazgos[img.dataset.h].detalles[0];
    try { img.src = await estado.videos[x.actividad].foto(x.t); img.hidden = false; } catch (e) { console.warn('Sin foto', e); }
  }
}

function descargar(url, nombre) {
  const a = document.createElement('a');
  a.href = url; a.download = nombre; a.click();
}

function pedirIA(caso) {
  let fotos = null; // se crean una sola vez, y solo si la persona las pide
  pantalla(`
    <h1>Pedir ayuda a mi IA</h1>
    <p>Puedes llevar tu resultado a la inteligencia artificial que ya uses, con tu propia cuenta. Aquí no se envía nada: tú copias y pegas.</p>
    <div class="caja alto"><p><strong>Lo que pegues allí llega a la empresa de esa IA.</strong> El video no se comparte. Una IA puede equivocarse: si te propone algo que duele o que tu médico prohibió, no lo hagas.</p></div>
    <div class="caja">
      <label class="opcion"><input type="checkbox" id="salud" checked><span>Incluir mi edad, peso, dolor, diagnósticos y notas</span></label>
      <label class="opcion"><input type="checkbox" id="fotos"><span>Incluir fotos de mis videos, con mi cara tapada. Se ven mi cuerpo, el lugar y otras personas que salgan.</span></label>
    </div>
    <div id="vista"></div>
    <label for="texto"><h3>Esto es lo que se comparte</h3></label>
    <textarea id="texto" rows="12" readonly></textarea>
    <p role="status" id="aviso"></p>
    <div class="fila"><button data-ir="copiar">Copiar el texto</button><button class="segundo" data-ir="bajar" id="bajar" hidden>Descargar fotos</button></div>
    <h2>Si tu IA se conecta por MCP</h2>
    <p>Descarga este archivo y tu programa de IA podrá leerlo. Lleva lo mismo que elegiste arriba. La guía está en docs/conectar-ia.md.</p>
    <div class="fila"><button class="segundo" data-ir="mcp">Descargar para MCP</button><button class="segundo" data-ir="atras">Volver a mi resultado</button></div>`, {
    atras: resultado,
    async copiar() {
      try { await navigator.clipboard.writeText($('#texto').value); $('#aviso').textContent = 'Copiado. Pégalo en tu IA.'; } catch {
        $('#texto').select(); $('#aviso').textContent = 'No pude copiarlo solo. El texto está seleccionado: cópialo tú.';
      }
    },
    bajar: () => Object.entries(fotos).forEach(([id, url]) => descargar(url, `carefromzero-${id}.jpg`)),
    mcp() {
      const url = URL.createObjectURL(new Blob([archivoDelCaso(textoDelCaso(caso, { salud: $('#salud').checked }), $('#fotos').checked ? fotos : {})], { type: 'application/json' }));
      descargar(url, `carefromzero-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      $('#aviso').textContent = 'Descargado. Déjalo en tu carpeta de Descargas.';
    },
  });
  const actualizar = async () => {
    const conFotos = $('#fotos').checked;
    if (conFotos && !fotos) {
      $('#aviso').textContent = 'Preparando fotos…';
      app.querySelectorAll('button, #fotos').forEach((b) => { b.disabled = true; });
      const nuevas = {};
      try {
        for (const [id, v] of Object.entries(estado.videos)) nuevas[id] = await v.hoja(Object.values(caso.resultados[id].medidas).map((m) => m.t));
        fotos = nuevas;
        $('#aviso').textContent = '';
      } catch (e) {
        console.error(e);
        $('#fotos').checked = false;
        $('#aviso').textContent = 'No pude preparar las fotos. Puedes compartir solo el texto.';
      }
      app.querySelectorAll('button, #fotos').forEach((b) => { b.disabled = false; });
    }
    const listas = $('#fotos').checked;
    $('#bajar').hidden = !listas;
    $('#vista').innerHTML = listas ? Object.entries(fotos).map(([id, url]) => `<img class="foto" src="${url}" alt="Fotos que se comparten: ${ACTIVIDADES.find((a) => a.id === id).nombre}">`).join('') : '';
    $('#texto').value = mensajeParaIA(textoDelCaso(caso, { salud: $('#salud').checked }), listas);
  };
  $('#salud').onchange = actualizar;
  $('#fotos').onchange = actualizar;
  actualizar();
}

inicio();
