# Cómo colaborar

Gracias por ayudar. Puedes escribir en español o en inglés.

## Reglas que no se negocian

- **Nunca subas videos, fotos, informes ni datos de salud de nadie**, tampoco los tuyos. Para probar, usa personas inventadas como en `pruebas/`.
- El video no sale del dispositivo. Compartir con una IA es siempre opcional, y la persona ve antes lo que comparte. No añadas servidores, analíticas ni permisos nuevos en la política de seguridad de `index.html` sin hablarlo antes.
- El programa describe lo que ve; no diagnostica. Evita frases como "tienes" o "la causa es".
- Los cambios en ejercicios, señales de alarma o umbrales necesitan una fuente y la revisión de un profesional de la salud.

## Empezar

```
npm install
npm run dev
npm test
```

## Dónde está cada cosa

| Archivo | Qué hace |
|---|---|
| `src/main.js` | Las pantallas |
| `src/pose.js` | Lee el video y encuentra el cuerpo (MediaPipe) |
| `src/analisis/geometria.js` | Ángulos y distancias |
| `src/analisis/analisis.js` | Detecta pasos y sentadillas, y los mide |
| `src/analisis/hallazgos.js` | Umbrales y explicaciones |
| `src/analisis/mapa.js` | Resumen del cuerpo por zonas |
| `src/analisis/partes.js` | Separa los movimientos de un solo video |
| `src/analisis/encuadre.js` | Comprueba si se ve a la persona entera antes de grabar |
| `src/camara.js`, `src/voz.js` | Grabar desde la página y guía por voz |
| `src/progreso.js` | Lo único que se guarda, y cómo se compara |
| `src/analisis/plan.js` | Elige los ejercicios |
| `src/informe/` | Abre el informe en PDF y las imágenes, y busca frases útiles |
| `src/ia/caso.js` | Lo que se puede compartir con una IA, y las reglas que recibe |
| `mcp/servidor.mjs` | Conexión MCP, solo lectura |
| `src/idiomas/` | Traducciones |
| `src/dibujos.js` | Dibujos de los ejercicios y de cómo grabarse |
| `src/datos/` | Textos: pruebas, ejercicios, diagnósticos, alarmas |

Lo que está en `analisis/` no depende del navegador, así que se prueba con `npm test`.

## Ideas para ayudar

- Comparar las medidas con un sistema de laboratorio o con la valoración de un fisioterapeuta.
- Probar en más teléfonos, ropa, cuerpos, tonos de piel y ayudas para caminar.
- Comprobar las medidas de cadera, talón y ritmo de los pasos: son las más nuevas y las menos seguras.
- Probar "Un solo video con todo" con videos reales y contar qué movimientos confunde (sin compartir el video).
- Animaciones de los ejercicios.
- Posturas al dormir y al sentarse, empezando por consejos y sin video.
- Otros idiomas.

## Textos y traducciones

Los textos se escriben en español dentro de `t('...')`, y ese mismo texto es la clave en `src/idiomas/en.js`. Si cambias un texto, cambia también su traducción: `npm test` avisa si falta alguna. Escribe para alguien sin estudios médicos ni técnicos.

## Publicación

Lo que entra en `main` se prueba y se publica solo como página web (`.github/workflows/publicar.yml`).
