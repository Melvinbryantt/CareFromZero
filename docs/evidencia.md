# En qué se basa y qué falta comprobar

## Con respaldo

- **Ejercicio de cadera y rodilla.** La guía de 2019 de la asociación de fisioterapia de Estados Unidos recomienda combinarlos para el dolor femoropatelar ([resumen en AFP](https://www.aafp.org/pubs/afp/issues/2020/1001/p442.html)). Una guía de buenas prácticas de 2024 pone en el centro el ejercicio de rodilla, con o sin cadera, junto con educación ([BJSM 2024](https://repository.essex.ac.uk/39411/1/bjsports-2024-108110.full.pdf)).
- **La lesión y el dolor no siempre coinciden.** En 56 adultos jóvenes con dolor de rodilla, la gravedad de la condromalacia vista por artroscopia no se asoció con los síntomas ([Pihlajamäki 2010](https://pubmed.ncbi.nlm.nih.gov/20360517/)).
- **Señales de alarma.** Parten de las páginas del sistema de salud británico sobre [dolor de rodilla](https://www.nhs.uk/symptoms/knee-pain/) y [dolor articular](https://www.nhs.uk/symptoms/joint-pain/). La de la pantorrilla (posible trombo) y la de fuerza o sensibilidad son criterio general y necesitan revisión.

- **La rodilla que se mete hacia adentro no predice por sí sola el dolor.** Lo dice la misma guía de 2019 ([resumen en AFP](https://www.aafp.org/pubs/afp/issues/2020/1001/p442.html)). Por eso se cuenta como pista, no como causa.

## Límites de medir con una cámara

La lista de qué se puede medir y qué no está en [que-mide-la-camara.md](que-mide-la-camara.md).

- Al comparar MediaPipe con un laboratorio 3D en caídas a una pierna (15 personas), el valor absoluto salió casi 19° más alto, pero el cambio respecto a un punto inicial sí fue fiable ([Heliyon 2024](https://doaj.org/article/2d283f6411874c82988f54dd2e60829f)). Por eso en la sentadilla contamos el cambio entre estar de pie y bajar. **Al caminar y en escaleras no tenemos ese punto de comparación, así que esas medidas son las menos fiables.**
- La fiabilidad del ángulo frontal en 2D se ha estudiado en sentadilla a una pierna con la rodilla a 45° y 60° ([PMC9159712](https://pmc.ncbi.nlm.nih.gov/articles/PMC9159712)). Más abajo, en nuestras pruebas el ángulo se disparaba, por eso medimos a media bajada.
- **De lado, doblar la rodilla se mide bastante bien.** Con un teléfono y MediaPipe, en 27 adultos sanos, el error medio fue de 3° a 4° frente a sensores en el cuerpo. Llega de un resumen de buscador; falta localizar y leer el artículo.
- **Rodilla que se dobla poco al caminar.** Lo habitual es unos 60° con la pierna en el aire. En personas que tuvieron un ictus se han usado cortes de 40° y 44°; no son cortes para dolor de rodilla. Usamos 40° por prudencia.
- **Caída de la cadera.** En video 2D de personas corriendo, la repetibilidad fue de moderada a buena, pero la comparación con 3D da resultados contradictorios ([ejemplo en contra](https://bjsm.bmj.com/content/53/Suppl_1/A10.3)). Por eso nunca se marca como "se nota bastante".
- **Un paso más largo que otro.** Con el sensor de movimiento de un teléfono, la diferencia entre pasos tuvo mala validez ([Universidad de Aalborg](https://vbn.aau.dk/ws/files/626077099/1-s2.0-S0021929023004700-main.pdf)). Es la medida más dudosa: exige un 20 % y pide repetir el video.
- **La cámara comprime los ángulos de la rodilla.** Con el modelo que usamos (BlazePose Heavy), en 15 adultos sanos y frente a posiciones fijadas con un goniómetro, midió unos 10° de más a 30° y 60°, y unos 5° y 11° de menos a 90° y 120° ([estudio de 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13730411/), resumen y resultados leídos). Sus autores no lo ven apto para sustituir al goniómetro ni para seguir cambios pequeños. Por eso no corregimos el número, usamos límites prudentes y damos más peso a comparar una pierna con la otra.
- **Movilidad habitual.** Los CDC dan, entre 45 y 69 años, unos 133° a 138° de rodilla y 127° a 131° de cadera ([tabla](https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html)). No son la misma prueba que hacemos de pie, donde se llega a menos.
- **Tobillo.** La prueba de la rodilla a la pared es repetible con inclinómetro: el cambio mínimo creíble fue de 1,7° en una pierna y 2,1° entre las dos ([Howe 2020](https://insight.cumbria.ac.uk/5050/8/Howe_WithinSessionReliability.pdf)). Con una cámara el error es mayor, así que exigimos 8°.
- No encontramos estudios que validen exactamente lo que hace este programa.

## Proyectos abiertos que comparamos (diciembre de 2026)

| Proyecto | Licencia | Por qué no lo usamos entero |
|---|---|---|
| [Sports2D](https://github.com/davidpagnon/Sports2D) | BSD-3 | Una cámara, pero es un programa de Python que hay que instalar. De él tomamos la idea de quitar saltos y suavizar con Butterworth |
| [Pose2Sim](https://github.com/perfanalytics/pose2sim) | BSD-3 | Más preciso en 3D, pero pide varias cámaras |
| [OpenCap](https://github.com/opencap-org/opencap-core) | Apache-2.0 | Laboratorio en 3D; el video se procesa fuera del teléfono |
| [OpenCap Monocular](https://github.com/utahmobl/opencap-monocular) | revisar | 3D con un solo teléfono, pero no corre dentro de una página |
| [RTMPose / MMPose](https://github.com/open-mmlab/mmpose) | Apache-2.0 | En un resumen de estudio, error de rodilla parecido: 4,0° frente a 4,8° de MediaPipe. No compensa cambiar por ahora |

El filtro nuevo se probó con una persona simulada caminando y con temblor: el error en la rodilla más doblada bajó de 4,6° a 1,8°, y en la más estirada subió de 1,5° a 2,3°. Es una simulación, no una validación con personas. En un video público, el modelo heavy no tembló menos que el normal.

## Decisiones nuestras, sin validar

Los umbrales (`UMBRALES` en `hallazgos.js`), incluidos los de movilidad y los de diferencia entre piernas, el corte del filtro a 4 Hz, el punto de media bajada, exigir que algo salga en 6 de cada 10 pasos, las dosis, la regla de 3 de 10 de dolor, el corte de IMC 30, el de 65 años y el plazo de 6 semanas. En el progreso, los 2 puntos de dolor y los márgenes de cada medida (`METAS` en `progreso.js`). En un solo video, las reglas para distinguir caminar, sentadilla y escalera (`partes.js`). En la consulta, qué respuestas empiezan el plan más suave y los 3 puntos que cuentan como cambio en la prueba de la silla y en lo que más cuesta. Son puntos de partida prudentes que un profesional debe revisar.

Las fuentes se consultaron por resúmenes y buscadores, no leyendo cada artículo completo. Quien colabore debería comprobarlas.
