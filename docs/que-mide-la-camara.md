# Qué puede medir la cámara de un teléfono y qué no

Revisión del 24 de diciembre de 2026, dato por dato. No la ha revisado un profesional: [ayúdanos](para-profesionales.md).

**La densidad de los huesos no se puede medir con una cámara.** Se mide con una densitometría (DXA), que usa rayos X. Las herramientas de inteligencia artificial que encontramos para estimarla parten de radiografías, no de fotos ni videos ([ejemplo](https://pmc.ncbi.nlm.nih.gov/articles/PMC12628433/)). CareFromZero no da ningún número de densidad: hace preguntas y dice cuándo vale la pena pedir la prueba.

## Lo que sale bastante bien

| Dato | Cómo lo usa CareFromZero | Límite |
|---|---|---|
| Contar repeticiones, pasos y tiempo | Sentadillas, pasos, ritmo al caminar | El teléfono tiene que estar quieto |
| Segundos en una pierna (nuevo) | "Equilibrio en una pierna", hasta 30 segundos | No sabe si te agarraste. Nuestro contador solo se probó con datos simulados |
| Cuánto doblas la rodilla y la cadera, de lado | Caminar, sentadilla y movilidad | Varios grados de error. Sirve más para comparar una pierna con la otra |

## Lo que sale solo aproximado

| Dato | Cómo lo usa CareFromZero | Límite |
|---|---|---|
| Rodilla hacia adentro o hacia afuera | Se marca con límites amplios, y en la sentadilla se compara con estar de pie | El número absoluto falla mucho; el cambio, menos |
| Velocidad al caminar (nuevo) | Solo si diste tu altura, que hace de regla | Los estudios no coinciden: ver abajo |
| Tobillo | Pide 8° de diferencia para decir algo | Es la articulación que peor se ve |
| Caída de la cadera y balanceo | Nunca se marca la caída como "se nota bastante" | La ropa suelta engaña a la cámara |
| Talón que se levanta | Solo si es claro | El modelo ve mal el pie |
| Diferencia entre un paso y otro | Exige un 20 % y pide repetir | Es la medida más dudosa |

## Lo que se podría intentar y no hacemos

| Dato | Por qué no |
|---|---|
| Largo del paso | Con un iPad frente a ocho cámaras coincidió poco |
| Temblor del cuerpo al estar de pie | Para uso clínico hacen falta otros aparatos ([revisión](https://pmc.ncbi.nlm.nih.gov/articles/PMC13363847/)) |
| Grasa del cuerpo por foto | Hay aplicaciones dedicadas que aciertan en promedio, pero fallan varios puntos en cada persona ([estudio](https://www.nature.com/articles/s41746-024-01380-6)). No ayuda a elegir ejercicios de rodilla |
| Pulso | Algunas aplicaciones lo miden con el dedo sobre la cámara. No ayuda a encontrar un problema al caminar |

## Lo que no puede hacer

- **Densidad ósea, forma interna del hueso, cartílago, meniscos y ligamentos.** Hacen falta una densitometría, una radiografía o una resonancia, y alguien que las lea.
- **Fuerza de cada músculo.** La cámara ve el movimiento, no la fuerza. La prueba de la silla da una idea.
- **Hinchazón por dentro, temperatura, sensibilidad y dolor.** Se preguntan.
- **La causa del dolor.** Eso lo decide un profesional.

## De dónde sale

- **Caminar con una sola cámara.** En 16 adultos sanos, la velocidad y el largo del paso coincidieron bien con un laboratorio, y el tobillo peor ([Park 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC12942615/); varios autores tienen relación con la empresa del sistema). En 36 jóvenes sanos, un iPad frente a ocho cámaras coincidió solo a medias en velocidad (correlación 0,59) y poco en el largo del paso (0,33), aunque la velocidad fue repetible ([PLOS One](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0363369)). No usaron nuestro método.
- **Una pierna.** MediaPipe sirvió para puntuar la prueba de una pierna, pero no vio bien el movimiento del pie ([Lee 2025](https://pubmed.ncbi.nlm.nih.gov/40318308/)). Aguantar menos de 5 segundos se ha asociado con caídas con lesión en personas mayores, y lo habitual baja mucho con la edad ([Physiopedia](https://www.physio-pedia.com/Single_Leg_Stance_Test)).
- **Velocidad en personas mayores.** Por debajo de 0,8 m/s se asocia con peor salud ([revisión](https://pmc.ncbi.nlm.nih.gov/articles/PMC11006824/)). Solo avisamos desde los 60 años.
- **Huesos.** Los factores vienen del [NHS](https://www.nhs.uk/conditions/osteoporosis/). La recomendación de Estados Unidos (USPSTF, 2025) es hacer la prueba a las mujeres desde los 65 años, y antes si pasaron la menopausia y tienen más riesgo. En hombres dice que faltan datos ([resumen](https://rrmacademy.org/library/screening-for-osteoporosis-to-prevent-fractures-us-preventive-services-task-forc-cck7rozn/)).
- Los ángulos de rodilla, tobillo y cadera están en [evidencia.md](evidencia.md).

De Park, Lee y PLOS One se leyó el resumen; del NHS, la página completa. Lo demás viene de extractos de buscador.

## Decisiones nuestras, sin validar

Los 5 segundos y los 10 de diferencia en una pierna; que un pie cuente como levantado al 5 % del largo de la pierna; calcular la escala con el hombro y el tobillo (0,78 de la altura); qué respuestas sobre los huesos dan aviso, y empezar más suave si hubo una fractura con un golpe leve o pérdida de altura.
