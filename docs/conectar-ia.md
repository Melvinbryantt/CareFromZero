# Usar tu propia inteligencia artificial

Es opcional. Sin IA, CareFromZero funciona igual y nada sale de tu equipo.

**Si la usas, lo que compartas llega a la empresa de esa IA** y se rige por sus reglas de privacidad. Tú ves el texto antes y eliges si van tus datos de salud y tus fotos. El video nunca se comparte. Las fotos llevan tapada tu cara, pero se ven tu cuerpo, el lugar y otras personas que salgan.

Una IA también se equivoca. No reemplaza a un profesional.

## Forma fácil: con cualquier IA

Sirve con ChatGPT, Claude, Gemini u otra, con la cuenta que ya tengas.

1. En tu resultado, pulsa **Preguntarle a mi IA**.
2. Elige qué compartir y pulsa **Copiar el texto**.
3. Si marcaste las fotos o las imágenes de tu resonancia, comprueba que no sale tu nombre y pulsa **Descargar fotos**.
4. Abre tu IA, pega el texto y adjunta las fotos.

## Forma avanzada: MCP

Para programas de IA instalados en la computadora que aceptan servidores MCP locales, como Claude Desktop. Las páginas web y los teléfonos normalmente no pueden usar un servidor local.

1. En la carpeta del proyecto, ejecuta `npm install` y después `npm run conectar-ia`. Copia lo que aparece.
2. Pégalo en la configuración MCP de tu programa. En Claude Desktop: Configuración → Desarrollador → Editar configuración. Si ya hay otros servidores, añade solo la parte `"carefromzero"`. Cierra el programa del todo y ábrelo otra vez.
3. En CareFromZero, pulsa **Preguntarle a mi IA → Descargar para MCP**. Déjalo en Descargas.
4. Pídele a tu IA: "Mira mi caso de CareFromZero".

La conexión solo lee, y solo archivos `carefromzero-*.json` de Descargas. Si los guardas en otra carpeta, indícala en la variable `CAREFROMZERO_CARPETA`. Borra esos archivos cuando ya no los necesites: contienen lo que elegiste compartir.
