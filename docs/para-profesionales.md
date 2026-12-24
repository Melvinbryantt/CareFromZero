# Para médicos y fisioterapeutas

No hace falta saber programar. Buscamos ojos clínicos que digan qué está mal, qué falta y qué puede hacer daño.

## Qué necesitamos que revises

1. **Señales de alarma** que frenan el programa: [`src/datos/seguridad.js`](../src/datos/seguridad.js)
2. **Diagnósticos** y cómo cambian el plan: [`src/datos/diagnosticos.js`](../src/datos/diagnosticos.js)
3. **Ejercicios**, dosis y niveles: [`src/datos/ejercicios.js`](../src/datos/ejercicios.js)
4. **Umbrales y explicaciones**: [`src/analisis/hallazgos.js`](../src/analisis/hallazgos.js)
5. **Preguntas de la consulta** y qué aviso da cada respuesta: [`src/datos/consulta.js`](../src/datos/consulta.js) ([comparación con una consulta real](consulta-fisioterapeuta.md)), incluidas las del riesgo de huesos frágiles ([de dónde salen](que-mide-la-camara.md))
6. **Reglas del plan** (dolor, edad, peso): [`src/analisis/plan.js`](../src/analisis/plan.js)

Los textos están en español normal dentro de esos archivos.

## Cómo enviar tu revisión

Abre una propuesta ("Issue") en GitHub con: qué cambiarías, por qué, una fuente si la tienes, y tu profesión y país. No incluyas datos de pacientes.

## Lo que el programa todavía no hace

Los profesionales no pueden entrar a ver a una persona ni sus videos. Eso exigiría cuentas, un servidor, consentimiento y cumplir las leyes de datos de salud de cada país. Por ahora, la persona guarda o imprime su resumen y te lo enseña.
