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
| `src/analisis/plan.js` | Elige los ejercicios |
| `src/ia/caso.js` | Lo que se puede compartir con una IA, y las reglas que recibe |
| `mcp/servidor.mjs` | Conexión MCP, solo lectura |
| `src/datos/` | Textos: pruebas, ejercicios, diagnósticos, alarmas |

Lo que está en `analisis/` no depende del navegador, así que se prueba con `npm test`.

## Ideas para ayudar

- Comparar las medidas con un sistema de laboratorio o con la valoración de un fisioterapeuta.
- Probar en más teléfonos, ropa, cuerpos, tonos de piel y ayudas para caminar.
- Medir la caída de la cadera al apoyar una pierna.
- Comparar videos de la misma persona a lo largo de las semanas, guardando solo números y con su permiso.
- Dibujos o animaciones de los ejercicios.
- Posturas al dormir y al sentarse, empezando por consejos y sin video.
- Otros idiomas.
