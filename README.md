# CareFromZero

**Página web: https://melvinbryantt.github.io/CareFromZero/** (español e inglés)

Un programa gratis que mira un video tuyo caminando, haciendo sentadillas o en una escalera, mide cómo se mueven tus rodillas y tu cuerpo, y te propone ejercicios para empezar.

Está pensado para quien tiene dolor de rodilla y hoy no puede pagar un fisioterapeuta.

> **No es un diagnóstico y no reemplaza a un médico ni a un fisioterapeuta.** Una cámara no puede ver el cartílago, los ligamentos ni los huesos. Los límites que usa el programa todavía no los ha revisado ningún profesional de la salud. [Ayúdanos a revisarlos](docs/para-profesionales.md).

## Qué hace hoy

1. Pregunta por señales de alarma. Si hay alguna, no da ejercicios y pide buscar atención.
2. Pide edad, peso (libras o kilos), altura (pies o metros), dolor, si hay un diagnóstico médico y lo que prohibió el médico.
3. Analiza hasta seis videos: caminar (de frente y de lado), sentadilla (de frente y de lado), subir y bajar escaleras.
4. Dice lo que vio en palabras sencillas, con la foto del momento y la cara tapada. Los números y la explicación técnica están aparte, en "Cómo funciona por dentro".
5. Propone un plan de ejercicios de muslo y cadera, y un resumen para enseñar a un profesional.
6. Si quieres, prepara tu caso para que te ayude la IA que prefieras, copiando y pegando o por MCP.

## Privacidad

El video se analiza en tu propio navegador. No se sube ni se guarda, y todo se borra al cerrar la página. El navegador tiene bloqueado cualquier envío de datos; lo único que descarga de fuera es el modelo que reconoce el cuerpo (de Google). Si quieres, puedes llevar tu resultado a la IA que ya uses ([cómo funciona](docs/conectar-ia.md)); lo decides tú, ves antes lo que se comparte y el video no se incluye. Esa regla de bloqueo está en `index.html`: no la quites. También bloquea las estadísticas de uso que MediaPipe envía por defecto.

## Cómo usarlo en tu computadora

Necesitas [Node.js](https://nodejs.org) 22 o más nuevo.

```powershell
npm install
npm run dev
```

Abre la dirección que aparece, normalmente `http://localhost:5173`. En Windows también puedes hacer doble clic en `iniciar.cmd`.

## Ayudar

- Programadores: [CONTRIBUTING.md](CONTRIBUTING.md)
- Médicos y fisioterapeutas: [docs/para-profesionales.md](docs/para-profesionales.md)
- Traducciones: copia `src/idiomas/en.js` ([cómo](CONTRIBUTING.md))
- De dónde salen las ideas y qué falta por comprobar: [docs/evidencia.md](docs/evidencia.md)

Licencia [MIT](LICENSE).
