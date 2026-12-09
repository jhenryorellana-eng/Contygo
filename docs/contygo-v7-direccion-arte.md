# ContyGo · V7 «El hilo verde» · Dirección de arte

Propuesta del 27 de septiembre de 2026. Se ve en **`/contygo-app/v7`**. La V6 sigue intacta en `/` y en `/contygo-app/v5`. Código: `components/contygo/v7/` (`ContygoLanding.tsx`, `GreenThread.tsx`, `ContygoLanding.module.css`).

## La idea en una frase

El símbolo de ContyGo ya cuenta la historia: una **curva marina** que desemboca en un **check verde**. El titular «Tu historia sigue. El siguiente paso, ContyGo.» dice lo mismo con palabras. La V7 convierte esa lectura en el sistema de toda la página: la cinta de papel del hero sale de su imagen y se convierte en un hilo. Ese hilo acompaña la lectura, enciende los cuatro pasos del recorrido y termina convertido en el trazo largo del check. «Siempre contigo. Paso a paso» deja de ser un eslogan y se ve en la página.

> **APUESTA:** «la curva es tu historia, el check es tu siguiente paso» es una interpretación nuestra, no el significado oficial del logotipo. Si el usuario la adopta, pasa a ser la narrativa de marca. Hoy aparece como frase bajo el símbolo del cierre.

## Tres materiales, tres significados

Regla de uso del color. Los storyboards de `material-de-diseno/storyboards-digitales/` ya la cumplen: base marina, hoja verde que asciende y papel crema.

| Material | Color | Significa | Se usa en |
|---|---|---|---|
| Tinta marina | `#061B3D` | Tu historia: base, suelo, confianza | Texto principal, bases de las esculturas, lámina del registro |
| Hilo verde | `#25D366` · texto `#087F46` | El siguiente paso: lo que avanza o se puede pulsar | Hilo, botones, pasos alcanzados, números de paso |
| Papel | `#FFFFFF` · `#F6F8F7` | Tu información | Tarjetas, documentos, pantallas |

El verde **nunca es decoración**. Si algo es verde, avanza o se puede pulsar. En modo oscuro el fondo es el marino de marca, nunca negro.

## Vocabulario de movimiento

Sale directamente del mecanismo de los storyboards: pieza compacta → se abre → ordena → se guarda.

| Verbo | En la web | Estado |
|---|---|---|
| **Desplegar** | Las piezas entran girando desde su línea de pliegue (`rotateX 22° → 0`, 0,95 s, ligera amortiguación). Sustituye al *fade-up* genérico. | Implementado |
| **Enhebrar** | El hilo se dibuja con el scroll. Por delante se ve un camino punteado y detrás queda verde lo recorrido. | Implementado |
| **Ordenar** | Al filtrar el catálogo, las filas se colocan como fichas en separadores. | Pendiente |
| **Guardar** | El diálogo del servicio se abre desde su tarjeta y vuelve a ella (`ServiceCinemaDialog`). | Ya existía |

Reglas:

- Un solo protagonista en movimiento por pantalla, y el movimiento explica algo.
- Con `prefers-reduced-motion` el hilo aparece completo y quieto, el símbolo visible y sin entradas animadas.
- Sin JavaScript la página se lee entera: los pasos aparecen encendidos y el símbolo visible.

## Cómo funciona el hilo

`GreenThread.tsx` lee anclas `data-thread` del DOM y traza una curva Bézier que pasa por estos puntos:

1. Salida de la cinta de la imagen del hero (23 % del ancho de la imagen).
2. El margen izquierdo durante los servicios.
3. Los cuatro puntos del recorrido. En escritorio el hilo los cruza en horizontal y ese tramo se dibuja mientras la sección pasa por la pantalla. En móvil se convierte en una línea de tiempo vertical.
4. El margen derecho en escritorio, o el izquierdo en móvil, junto a la plataforma, el registro y las preguntas.
5. La punta del trazo largo del check (73,7 %, 23,4 % de `symbol-*.png`). Al llegar, el símbolo se revela desde esa punta hasta la curva.

La cabeza del hilo sigue una línea situada al 62 % de la altura de la pantalla. Las posiciones se miden con `offsetTop`, así que no las alteran las animaciones de despliegue. El trazado se recalcula cuando la página cambia de tamaño, por ejemplo al filtrar el catálogo. Si la persona salta con un ancla, el hilo aterriza cerca del destino sin repetir el recorrido.

## Tipografía y legibilidad

La V6 tenía etiquetas de 6–9 px en móvil y textos de lectura de 11–12 px. La V7 fija este suelo: **12 px** para etiquetas en mayúsculas, **14 px** para texto secundario y **16–18 px** para lectura. Se mantienen Nunito 800 para títulos, por su parentesco con el logotipo redondeado, y Nunito Sans para el cuerpo.

- Referencia: Apple HIG usa 17 pt como tamaño de cuerpo por defecto y fija 11 pt como mínimo ([HIG Typography](https://developer.apple.com/design/human-interface-guidelines/typography)). La página oficial no se pudo leer sin JavaScript. El dato está verificado a través de un resumen secundario ([learnui.design](https://www.learnui.design/blog/ios-font-size-guidelines.html)), nivel **B**.
- **APUESTA:** entre los visitantes hay padres y tutores que leen en el celular y agradecen texto grande. No hay analítica en esta carpeta que lo confirme.

## Confianza: por qué el registro va arriba y en tinta marina

USCIS advierte que un *notario público* no está autorizado a prestar servicios legales de inmigración. En muchos países hispanohablantes, en cambio, el «notario» sí es abogado ([USCIS · Common Scams](https://www.uscis.gov/scams-fraud-and-misconduct/avoid-scams/common-scams), nivel **A**). El visitante puede llegar con una desconfianza aprendida. Consecuencias en el diseño:

- La prueba verificable se ve desde el hero. «Consultor de inmigración registrado en Utah» enlaza al registro.
- El registro vive en una lámina marina con grano de papel, en los dos temas: es el momento más serio de la página.
- El aviso «no es abogado» se mantiene visible. Nunca se usan sellos, escudos oficiales ni lenguaje de aprobación. El check significa *paso dado*, no *caso aprobado*.

## De V6 a V7, sección por sección

| Sección | Cambio |
|---|---|
| Cabecera | Fija y translúcida al bajar. Cuando el botón del hero sale de pantalla aparece «Mi servicio». Se añade «Preguntas». |
| Hero | Mismo titular. El subrayado de «ContyGo.» se dibuja como hilo. Tres pruebas legibles sustituyen a la barra de micro-textos. La imagen se apoya en su borde inferior para que la cinta salga del marco y continúe como hilo. |
| Servicios destacados | Tarjetas como hojas de papel con sombra de contacto y esquina doblada, que se despliega al pasar el cursor. La insignia dice «Guía en vídeo · 2:05». |
| Catálogo | Iconos por categoría (familia, asilo, corte, impuestos, empresa), etiqueta de categoría en cada fila y filtros desplazables en móvil. |
| Recorrido | El hilo cruza los cuatro pasos. Cada número se enciende cuando el hilo llega a él. |
| Plataforma | El teléfono con la UI real se apoya en una base marina, como las esculturas de los storyboards, en lugar de flotar entre elipses. |
| Registro | Lámina marina con grano, en claro y en oscuro. El componente `CertificateShowcase` no se modificó. |
| Cierre | El hilo llega y el símbolo se revela. Debajo: «La curva es tu historia. El check, tu siguiente paso.» |

Los textos comerciales y legales son los de la V6, salvo las tres pruebas del hero y la frase del símbolo.

## Pendiente para culminar (requiere decisión del usuario)

1. **Clips de Grok.** Recomendación: el hero se queda con la cinta, porque es el origen del hilo. El storyboard `01-HERO` (el símbolo que se abre, ordena y se guarda) va al **cierre**, como bucle que sustituye al barrido estático cuando el hilo llega. Los storyboards `02–04` se integran en sus tarjetas: el póster es el estado compacto y el vídeo se reproduce sólo mientras la tarjeta está en pantalla.
2. **Prueba social.** El 14 de septiembre el usuario confirmó «más de 500 clientes atendidos» (no son casos aprobados). La V6 pidió respaldo antes de publicarlo. No se muestra hasta que se decida.
3. **Precio «desde» en los destacados.** La estructura comercial lo pide cerca de la acción. El catálogo tiene precios verificados el 10 de septiembre. No se muestra hasta que se decida.
4. **Presencia humana.** La marca dice «Personas + tecnología» y la página no muestra ninguna persona real. Opciones: foto del consultor junto al registro, o testimonios de `public/testimonios/`, con el consentimiento confirmado.
5. **Ordenar.** Falta la animación del catálogo al filtrar.
6. **Micro-textos del registro.** `CertificateShowcase` conserva etiquetas de 9–10 px. Se comparte con la V6, así que sólo se ajusta si se aprueba.
7. **Bono del primer permiso de trabajo.** Sus condiciones siguen pendientes. No se muestra.

## Modo día del recorrido de servicio · 27 sep 2026

**Diagnóstico.** El usuario observó que el modo claro del recorrido parecía «configurado para la noche» y que las animaciones no contrastaban. Es correcto. `scripts/contygo-light-theme.cjs` generó el modo claro cambiando sólo tres colores: blanco → marino en textos, marino → blanco en fondos y `#25D366` → `#087F46` en textos. No tocó los efectos, que están pensados como *luz sobre marino*:

- **Resplandor líquido** (`ThinkingOverlay` · `LiquidGlow`). Se compone de cuatro nubes: marino, bosque, marfil y verde. El script convirtió en blanco el marino de las nubes, así que en claro sólo quedaban capas claras: un lavado menta plano, sin volumen.
- **Bandas alrededor del vídeo.** Recortadas en rectángulo. En marino el borde se funde; sobre blanco se ve.
- **Final del vídeo.** El último fotograma, oscuro e incrustado en el MP4, se cerraba como una cápsula negra.
- **Vidrio del campo de respuesta.** Fijado en `tone="dark"`: relleno marino y borde blanco. Sobre blanco parecía metal gris.
- **Contraste del verde de marca.** `#25D366` da 8,60:1 sobre marino, pero 1,98:1 sobre blanco. Queda por debajo de 3:1 para gráficos y de 4,5:1 para texto ([WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), nivel **A**). `#087F46` da 5,08:1 y el marino 17,05:1.

**Principio.** *De noche la marca emite luz; de día, la marca es tinta sobre papel.* En claro:

- Los resplandores se pintan con pigmento verde en modo *multiply*.
- La profundidad la da el verde bosque. El marino a baja opacidad sobre blanco se vuelve gris y sólo tiñe el núcleo.
- Los controles son papel blanco con sombra de contacto marina.
- Los brillos blancos pasan a ser verde o marino.
- `#25D366` sólo se usa como relleno con texto marino. El texto y los trazos verdes usan `#087F46`.

El blanco puro sigue siendo la base; `#F6F8F7` crea capas.

**Implementación.** Cada módulo lleva un bloque `/* CONTYGO DÍA: hand-tuned light appearance */` después del bloque generado. El script se actualizó para conservarlo si se vuelve a ejecutar. Módulos: `ThinkingOverlay`, `VisaJuvenilExperience` y `LiquidGlassPlate`. Todas las reglas dependen de `[data-contygo-theme=light]`, así que el modo oscuro no cambia. Como el diálogo es compartido, la V6 recibe la misma mejora.

Verificado con capturas a 390×844 del recorrido Visa Juvenil: vídeo, transición de marca y conversación.

**Segunda pasada, tras la revisión del usuario.** La primera corrección no se notaba: seguía pareciendo blanco con neblina menta. El lavado venía también de los desenfoques de 55–80 px, que diluyen el color. Ahora hay tres opciones para elegir, comparadas en `material-de-diseno/revisiones/recorrido-modo-claro-opciones.png`:

- **A · Tinta intensa.** Es el modo claro actual de la V7. Nubes con la mitad de desenfoque y saturadas, y el vídeo enmarcado como una fotografía con sombra.
- **B · Papel verde.** Igual que A, pero el escenario es `#EAF2ED` (`data-contygo-dia="papel"`). Ojo: `#087F46` sobre ese papel da unos 4,5:1, así que el texto verde pequeño queda al límite.
- **C · Cine.** El recorrido siempre en marino, aunque la landing esté en claro. Recomendación del asistente: todos los efectos, el WebGL del contrato y los finales de los MP4 están hechos para marino, y «apagar las luces» al entrar al servicio centra la atención. Implica cambiar la decisión de la V6, según la cual el selector de tema controla también el diálogo; decide el usuario.

Para verlo en movimiento: `/contygo-motion/visa-transicion`. El botón «Aspecto del recorrido» alterna entre A, B y C, y «Probar vídeo y chat» llega a la conversación en 6 segundos.

**Tercera pasada: humo en los vídeos y cierre del avión.** Correcciones del usuario:
- Las bandas verdes alrededor del primer vídeo «no tienen sentido». La intención era una sombra que enmarca el reproductor y se mueve como humo.
- En el cierre, el avión blanco y los cohetes verdes no se veían sobre blanco.

Cambios, sin alterar tiempos ni la secuencia:

- **`SmokeFrame.tsx`, nuevo** (sustituido después por `BrandFluid`; ver la cuarta pasada). Shader WebGL con ruido fbm deformado que dibuja una sombra densa pegada al borde del reproductor. La sombra se disuelve hacia fuera en volutas que suben lentamente. En claro es tinta marina; en oscuro, sombra casi negra con volutas marfil. Se dibuja a media resolución y a unos 30 fps, con un cuadro fijo si el usuario prefiere movimiento reducido y una sombra CSS si no hay WebGL. Sustituye las bandas `filmGlowTop/Bottom` del primer vídeo y rodea también el segundo vídeo del cierre, cuyo resplandor verde de suelo espera ahora a que aparezca el avión. Se aplica en ambos temas.
- **El avión dibuja el hilo verde de la landing** mientras vuela, y ese hilo termina en el botón del contrato. Se aplica en ambos temas.
- **Cierre en claro:**
  - El avión lleva sombra proyectada, bordes marinos y un ala inferior más oscura.
  - La costura en la que se convierte el avión es marina, y su brillo pasa a ser sombra verde.
  - Los rayos del impacto y los cohetes (`VisaJourneyReveal`) son de tinta: cabezas marinas, estelas y chispas verde profundo.
  - El botón de invitación es una píldora marina: la blanca desaparecía sobre blanco.

La lámina de esa pasada se retiró al sustituir el humo; los cambios del avión, los rayos, los cohetes y el botón siguen vigentes. Las 64 pruebas se aprobaron.

**Cuarta pasada: fluido de marca en todas las tarjetas.** El usuario rechazó el humo porque el efecto debía llevar los colores de la marca. Aclaró además que el fondo de todas las tarjetas, chat incluido, pretendía ser un fluido como su referencia: pintura líquida marmoleada con borde orgánico, vetas que siguen la corriente, filo irisado, brillo satinado y polvo en el vacío. Lo quería «no tan intenso», en movimiento y con versión clara y oscura. Con nubes CSS desenfocadas no se había podido conseguir.

- **`BrandFluid.tsx`, WebGL.** Doble deformación de dominio con ruido fbm, a baja frecuencia para que salgan formas grandes vertidas, con vetas finas dentro de la masa, filo verde vivo en el borde, brillo y destellos.
  - Paleta de noche: azul profundo, verde azulado, bosque, verde de marca, menta y marfil suave, sobre marino.
  - Paleta de día: menta pálida, menta, verde de marca, bosque y una veta azul verdosa. Sin marino a baja opacidad, porque sobre blanco se vuelve gris.
  - Dos modos: `field`, en el que el fluido sube desde abajo, y `frame`, en el que rodea el reproductor y deja libre el centro.
  - Rendimiento: media resolución y unos 30 fps. El contexto WebGL se crea la primera vez que la superficie está visible, y sólo se dibuja mientras se ve y no es transparente. Con movimiento reducido muestra un cuadro fijo.
- **Integración sin romper.** `LiquidGlow` monta `BrandFluid` dentro de su envolvente. Así cambian a la vez el chat, la transición, el portal, el cierre, el estado de «pensando» y las luces del diálogo, y todos siguen reaccionando a la voz. Las nubes CSS quedan como respaldo sin WebGL: se ocultan con `data-fluid="webgl"`. El marco de ambos vídeos usa `mode="frame"`, y se eliminó `SmokeFrame`.

Rechazado después (ver la quinta pasada); su lámina se retiró.

**Quinta pasada · «Hilos» con la «y» (vigente).** El usuario rechazó el fluido por varias razones:
- reaccionaba a la voz sin que lo hubiera pedido;
- se veía tosco y con mal contraste;
- al pulsar «Conocer la propuesta» quedaba parte del efecto anterior y luego cambiaba de golpe, porque cada etapa montaba su propio efecto.

Pidió un solo flujo, elegante y no invasivo, con patrones, pensado para móvil y con un gesto creativo propio en cada etapa. Después pidió que las líneas formaran la «y» del logo en cada escena.

- **`JourneyBackdrop.tsx`, WebGL.** Se monta **una sola vez** en `ServiceCinemaDialog`, detrás de todo el contenido (`z-index:-1`). Nunca se desmonta, así que entre etapas no hay cortes: los parámetros se interpolan en unos 0,6 s y los hilos se transforman. Lee la etapa de los atributos existentes (`data-visa-phase` del diálogo y `data-phase` del cierre) y del vídeo visible, sin tocar la lógica de las etapas. No usa la voz.
- **Dibujo.** Campo de hilos de un píxel, isolíneas de un campo de ruido lento separadas 17 px. Cada quinto hilo es un acento verde por el que viaja una luz. Noche: menta y verde sobre marino. Día: tinta marina y bosque sobre papel. El fondo lleva una luz suave en el foco de cada escena.
- **Gestos por escena:**
  - Vídeo: los hilos se abren alrededor del reproductor, como agua alrededor de una piedra.
  - Marca: ondas concéntricas alrededor del logotipo.
  - Chat: marea calma en la parte baja.
  - Paso al segundo vídeo: la marea sube y rodea el nuevo reproductor en cuanto aparece.
  - Vuelo: los hilos se inclinan como viento.
  - Invitación: ondas alrededor del botón del contrato.
  - Contrato: los hilos se desvanecen, porque esa página tiene su propio arte.
- **La «y» como marca de agua.** Distancia firmada del símbolo medida en `symbol-*.png` (caja de 1024; check desde (313, 421) por el vértice (473, 583) hasta (755, 241); cola bezier desde (460, 605) hasta (288, 780); trazos de 99). Dentro de la silueta los hilos se desplazan en relieve, duplican su densidad y toman los colores del logo: check verde; cola marina de día y marfil de noche. La «y» viaja entre escenas:
  - grande detrás del vídeo;
  - eco al 55 % detrás del logotipo;
  - firma asomando en la esquina bajo el chat;
  - centrada donde el avión forma el logo;
  - al 70 % alrededor del botón.
- **Sin romper.** Con el fondo activo (`dialog[data-journey-backdrop=on]`), las etapas vuelven transparentes sus fondos y ocultan sus capas de luz: `LiquidGlow`, bandas, portal y brillo de salida. Si no hay WebGL o falta `OES_standard_derivatives`, no se activa y cada etapa conserva su fondo anterior. `BrandFluid` y `SmokeFrame` se eliminaron.

Lámina: `material-de-diseno/revisiones/recorrido-hilos.png`: seis escenas en oscuro y claro, a 390×844. Las 64 pruebas se aprobaron.

**Sexta pasada · la «y» protagonista y el paso a los cohetes.** Correcciones del usuario:
- En el primer vídeo, la «y» detrás del reproductor no se lucía: la quería arriba, en movimiento, acompañando la animación al terminar el vídeo.
- En el chat, la «y» salía cortada.
- Los dos vídeos deben llevar subtítulos.
- En el cierre claro sobraba la línea que seguía al avión: sólo debe moverse el papel.
- Al terminar el vuelo, los hilos debían hacer un efecto previo a los cohetes, «como si el logo se convirtiera en los cohetes».

Cambios:

- **Vídeos.** La «y» flota en el espacio libre sobre el reproductor, con una respiración lenta de ±5 px y una luz diagonal que la cruza. Al terminar el vídeo viaja con la animación hasta la marca. Los hilos se retiran detrás de los subtítulos (`data-film-captions`) para que se lean limpios.
- **Chat.** La «y» se coloca completa en el hueco libre bajo las respuestas; lo mide a partir del control más bajo. Si no hay sitio, no aparece.
- **Del logo a los cohetes.** Al pasar a la invitación, la «y» que formó el avión se carga de luz durante 0,5 s. Después se estira hacia arriba como una estela y se disuelve mientras sube el primer cohete. Una «y» oculta ya no cruza la pantalla: reaparece donde la quiere la escena siguiente.
- **Avión.** Se eliminó la línea que dejaba al volar.
- **Subtítulos del segundo vídeo.** `PaperPlaneClosing` ahora admite `film.captions`, igual que el primero. Aún no existe ningún archivo `.vtt` para ese vídeo, que es provisional. Tampoco lo tienen los primeros vídeos de Apelación ni de Reforzamiento de Asilo: sólo Visa Juvenil tiene `visa-juvenil-v1.es.vtt`.

Su lámina se retiró al llegar la séptima pasada. Las 64 pruebas se aprobaron.

**Séptima pasada · la «y» se convierte en los cohetes.** Correcciones del usuario:
- La transformación de la «y» en cohetes debía ser definida y notoria, tanto en la pantalla del nombre como en el cierre.
- En el chat, la «y» no debía ir en medio, porque el logotipo ya está arriba: la quería abajo a la derecha, con movimiento.
- El círculo del botón final se veía poco refinado. Eran las ondas concéntricas de los hilos, que formaban una diana.

Cambios:

- **Ignición (`ignite` en `JourneyBackdrop`).** Al empezar una celebración (`data-celebration`, que ahora exponen ambas `Celebration`), la «y» de hilos se sustituye por el logotipo sólido en SVG, en su misma posición y tamaño. Secuencia:
  - los trazos se dibujan en 0,4 s;
  - el logotipo sube un 8 % y se contrae como antes de un salto;
  - los trazos se recogen hacia sus puntas;
  - salen cinco cohetes desde la punta larga, la punta corta, el vértice, el final de la cola y el centro del brazo largo. Cada uno lleva cabeza y estela y sigue una curva hasta su punto de estallido;
  - cada estallido es una corona de 16 chispas con un brillo y un anillo pequeños.

  Colores del logotipo: check verde, cola marfil de noche y marina de día. Las ráfagas habituales de `Celebration` esperan 2,5 s para que la primera sea la de la «y», y sus brillos y anillos se redujeron para que dominen las chispas. Con movimiento reducido no hay ignición.
- **La «y» en reposo.** En el chat y en la pantalla del nombre (y en el cierre tras la ignición) va completa abajo a la derecha, bajo el control más bajo. Si no cabe, no aparece. Se balancea despacio sobre su vértice y los hilos fluyen dentro de ella.
- **Pantalla del nombre.** Su fondo y su `.ambient` se vuelven transparentes con el fondo activo, así que ahora se ven los hilos y la ignición.
- **Botón final.** Sin ondas: los hilos lo rodean como a una piedra, igual que a los vídeos.

Lámina: `material-de-diseno/revisiones/recorrido-y-a-cohetes.png`. Las 64 pruebas se aprobaron.

**Octava pasada · prueba en iPhone real (27 sep).** Primera prueba en el teléfono del usuario, por la red local.

- **Campo de fecha en iOS.** Safari pintaba el control nativo como una píldora oscura, vacía hasta elegir fecha. Ahora el campo se reinicia (`appearance:none`) y dibuja su propio icono de calendario y el texto guía «Elige día, mes y año». La fecha se alinea a la izquierda y todo el campo abre el selector del sistema.
- **Zoom al escribir.** iOS amplía cualquier campo de menos de 16 px; el del nombre tenía 13 px. En pantallas táctiles (`hover:none` y `pointer:coarse`), todos los campos del diálogo miden 16 px. No se bloquea el zoom del usuario (`maximum-scale`), porque eso impediría ampliar en Android.
- **Salto del reproductor al entrar al segundo vídeo.** El portal calculaba su marco con `(alto − alto_vídeo) / 2,45`; el cierre centra el vídeo en su escena. Con la barra de Safari (≈ 664 px visibles) aterrizaba unos 41 px más arriba, y en 844 px, 57 px. Ahora el portal deja su marco final en `dialog[data-portal-from]` y `PaperPlaneClosing` arranca el vídeo exactamente ahí y lo desliza a su sitio en 0,6 s. El atributo se consume al terminar, así que sobrevive al doble montaje de React en desarrollo.
- **El diálogo del chat (respuesta al usuario).** Las preguntas y su orden son fijos, y los dicta el servidor. Gemini sólo interpreta las respuestas libres, escritas o grabadas por voz: extrae el dato, elige uno de tres reconocimientos fijos, decide si añade la explicación fija de esa pregunta y repite la pregunta si no entiende. Los botones, la fecha y el selector de estado no pasan por el modelo. Es así por diseño, para que no invente conclusiones legales. «Con mi voz» graba la respuesta; no es una llamada en vivo.

Verificado a 390×664 con táctil emulado: campos a 16 px; fecha en claro y en oscuro; posiciones del vídeo 182→401 (portal), 181→400 y 222→442 (cierre). Lo que no se puede emular es el pintado nativo de iOS: queda pendiente de la prueba del usuario.

**Novena pasada · menos marca en el recorrido (27 sep).** El propietario prefirió su estilo a la V8 (que queda en `/contygo-app/v8` como referencia) y pidió reducir la presencia de la marca. En `JourneyBackdrop`:

- La «y» de hilos se queda **sólo sobre el primer vídeo**, que es donde el propietario la pidió. Al terminar el vídeo viaja hacia la marca y se disuelve en ella en 0,6 s.
- Se quitó la «y» de hilos del chat, de la pantalla del nombre, del segundo vídeo, del vuelo y de la invitación final.
- Los cohetes ya no salen de una «y» añadida, sino **del logo real que ya está en pantalla**:
  - en el nombre, del símbolo sobre «Primer paso completado»;
  - en el cierre, de la «y» del logotipo que forma el avión. El símbolo ocupa, dentro de `logo-*.png`, el centro (59,56 %, 57,99 %) con un 28,19 % del ancho, medido sobre su check verde.
- Si el logo está cerca del borde superior, los cinco cohetes se abren hacia los lados.

Lámina: `material-de-diseno/revisiones/recorrido-menos-marca.png`. Las 64 pruebas se aprobaron.

**Décima pasada · landing V7 más completa (27 sep).** Con el estilo V7 intacto (titular, escultura de papel, hilo verde) se añade lo que ayuda a decidir:

- **Franja de cifras** bajo el hero: 12 servicios con precio publicado, honorarios desde $50, +500 clientes atendidos y 100 % en español. El «+500» sale de `lib/contygo-claims.ts`, que sólo publica afirmaciones con verificación registrada; el propietario lo confirmó el 14 sep y no son casos aprobados. El hilo recorre el borde superior de la franja y baja por el margen, sin cruzar las cifras.
- **Precio «desde»** en las tres tarjetas destacadas y en cada fila del catálogo, con la nota de que las tasas del gobierno van aparte.
- **«No tienes que entenderlo todo hoy» con personas**: las tres escenas de la misma mujer (elige, decide, aporta), tomadas de los pósteres del hero de septiembre. El hilo enciende cada escena. Se conserva el mensaje de voz o escrito del agente.
- **Nueva sección «Todo por escrito»**: precio publicado, contrato antes de pagar y la garantía de `CONTYGO_COMMERCIAL_OFFER`, más «Somos consultores, no abogados».
- **Dos preguntas nuevas**: «¿Cuánto cuesta?», con cifras del catálogo, y «¿Qué es un consultor de inmigración registrado?».

Lámina: `material-de-diseno/revisiones/landing-v7-mejoras.png`. Verificado a 1440×900 y 390×664, en claro y en oscuro: sin desbordamiento, el hilo llega al símbolo y enciende las tres escenas, y al tocar «Apelación» se abre su recorrido. Las 64 pruebas se aprobaron.

**Undécima pasada · diseño y experiencia en celular (27 sep).** El propietario pidió mejorar más el diseño, sobre todo en móvil, y crear imágenes propias con su sistema.

- **Imágenes nuevas** con el plugin `codex-image`: cinco esculturas de categoría (Familia, Asilo, Corte, Impuestos, Empresa) y un contrato de papel, en el estilo de los creativos V6 y con fondo transparente. Prompts y originales en `material-de-diseno/imagenes-v7/`; WebP (22–75 KB) en `public/contygo/v7/`.
- **Categorías como fichas con escultura** que filtran el catálogo. En celular se desplazan de lado. Las filas del catálogo usan las mismas esculturas en miniatura.
- **Celular:**
  - Hero con la imagen arriba. El hilo gira al margen justo en el borde inferior de la imagen y baja junto al texto.
  - Botón principal visible en la primera pantalla a 664 px de alto.
  - Destacados en carrusel con desplazamiento magnético y puntos.
  - Catálogo que arranca con 5 servicios y un botón «Ver los N servicios».
  - Escenas más bajas (16:10).
  - Barra inferior «Encontrar mi servicio · Precios desde $50», visible siempre que el botón del hero no esté a la vista. Se oculta en Servicios, en el cierre y con el recorrido abierto. En celular sustituye al botón de la cabecera.
- **«Todo por escrito»**: el contrato de papel junto al titular (en celular, encima).
- **Tableta**: el catálogo pasa a una columna por debajo de 1000 px y las seis fichas se mantienen en una fila.

Láminas: `material-de-diseno/revisiones/landing-v7-movil.png` (antes y ahora) y `landing-v7-escritorio.png`. Verificado a 390×664, 390×560, 390×844, 820×1100 y 1440×900, en claro y en oscuro:
- sin desbordamiento horizontal;
- 5 → 12 filas al pulsar «Ver»;
- el filtro Impuestos funciona;
- la barra aparece y se oculta donde corresponde;
- al tocar Apelación se abre su recorrido.

Las 64 pruebas y ESLint pasaron sin errores.

**Pendiente:**
- Crear los subtítulos `.vtt` del segundo vídeo y de los vídeos de Apelación y Reforzamiento de Asilo, a partir de su guion o de una transcripción revisada.
- Revisar en un teléfono real el rendimiento del fondo de hilos (dibuja a 1,5× y unos 30 fps), sobre todo en gama baja.
- La invitación al contrato conserva su panel WebGL marino: el shader tiene el marino fijado en el código. Hay que decidir si se mantiene como «lámina de tinta», coherente con el registro, o si se crea una variante de día del shader.
- El cierre de la marca incrustado en los MP4 necesita una versión clara producida.
- Revisar el segundo vídeo y el cierre con avión.

## Comprobaciones

- TypeScript sin errores. `npm test`: 64 de 64 pruebas aprobadas. No se tocó código compartido.
- Navegador controlado por CDP (Edge headless) a 1440×900 y en móvil emulado a 390×844, en claro y oscuro. Los cuatro pasos se encienden en orden, el hilo llega al símbolo, no hay desbordamiento horizontal y el retroceso apaga los pasos.
- Al pulsar «Apelación» en móvil se abre su diálogo con el vídeo en 16:9 y `?servicio=apelacion`.
- **No comprobado:** Safari iOS real, rendimiento en gama baja, lector de pantalla y flujo completo del diálogo más allá de su apertura (no se modificó).

## 28 sep 2026 · Hero «Personas + tecnología», fotos del recorrido y entrada de marca

**Hero.** El usuario eligió el concepto C entre tres opciones montadas en la página (`material-de-diseno/revisiones/hero-opciones-*-2026-09-28.png`). Es la misma mujer del recorrido: de su celular sale la cinta verde, que forma el check y baja por la izquierda. La imagen la generó Codex y está hecha para la página:

- **Punto de salida medido.** La cinta sale por el borde inferior convertida en una línea fina. Su posición se midió sobre cada archivo: 17,46 % del ancho en `public/contygo/v7/hero-claro.webp` y 17,48 % en `hero-oscuro.webp`. Se declara en `data-exit` y `GreenThread` lo lee, junto con `data-exit-dir="down"`. Ahí nace el hilo: en escritorio baja, recorre la línea de cifras y sigue por el margen; en celular baja al margen antes del primer texto.
- **Versión oscura.** Se hizo con una edición de Codex de la clara (mismo encuadre al píxel). El fondo se llevó al marino exacto #061B3D y el de la clara a blanco puro, para que se fundan sin borde.
- **Composición.** La imagen es cuadrada y se apoya en la línea de cifras. Arriba y a los lados se funde con la página; abajo solo se funde a la derecha, en celular, y nunca donde sale la cinta. La nota flotante se retiró.

**Fotos del recorrido.** Son tres escenas nuevas de Codex con la misma protagonista, una acción por paso: entiende con la guía en vídeo, revisa su contrato en la tableta y aporta un documento con el celular. Los prompts están en `material-de-diseno/v7-fotos/prompts/`.

**Diagnóstico corregido** (`revisiones/landing-v7-diagnostico-2026-09-28.png`):

- números de paso legibles antes de que llegue el hilo;
- nota de la plataforma al pie de la base, sin tapar la pantalla;
- «Todo por escrito» en dos columnas equilibradas y sin hueco en móvil.

**Entrada de marca en lugar de loading.** Según [web.dev](https://web.dev/articles/lcp), un LCP bueno es de 2,5 s o menos, y los elementos con opacidad 0 no cuentan como candidatos hasta que se ven (nivel A: documentación de Google). Un telón de 2 s retrasaría el contenido principal. Por eso hay una entrada de 0,85 s que no oculta el titular: la imagen «aterriza», el aura verde se abre y el hilo arranca cuando la cinta ya está en su sitio. Se ve solo en la primera visita de la sesión (`INTRO` marca `data-cg-intro` antes de pintar) y nunca con «reducir movimiento».

### 28 sep · El símbolo oficial en el hero y el hilo que activa la página

**Símbolo oficial.** El usuario pidió que se viera la marca en lugar del check genérico de la cinta:

- Probé primero a pedirle a Codex el símbolo en 3D. Lo deformó (la curva marina se torcía hacia arriba), así que se descartó.
- Codex quitó el check de la foto en las dos versiones y la cinta termina en un rizo.
- Encima va el PNG oficial: `public/contygo/v7/simbolo-claro.png` y `simbolo-oscuro.png`, recortados de `06_Branding/Logos`. Es fiel al píxel y su cola toca la punta del rizo en los dos temas.
- El hero tiene un 10 % de aire arriba para el símbolo.
- En la primera visita el símbolo se dibuja desde la curva hasta el check y luego flota suavemente.

**El hilo activa lo que toca** (`GreenThread`, atributo `data-react`):

| Qué | Efecto al pasar el hilo |
|---|---|
| Cabeza del hilo | Cometa con halo y estela corta |
| Lo cercano | Se aparta al paso de la cabeza y vuelve (`--near`, `--side`) |
| Cifras | Cuentan desde 0 y la celda se enciende por arriba |
| Palabra verde de cada título | Se subraya |
| Tarjetas | Se elevan con un destello verde en el borde |
| Filas del catálogo | El icono salta |
| Fotos del recorrido | Revelan su color |
| Teléfono de la plataforma | Sube de su base |
| Lista de la plataforma | Se marca |
| Lámina del registro | Se ilumina |

- Las animaciones se suman a las entradas existentes gracias a la Web Animations API en modo aditivo.
- Con «reducir movimiento» nada se mueve, y sin JavaScript nada espera al hilo.
- Comprobado en celular: sin scroll lateral durante todo el recorrido (`.page` usa `overflow: clip`).
- GIF: `material-de-diseno/revisiones/recorrido-hilo-*-2026-09-28.gif`.

### 28 sep · La app en código, «Conoce quién te acompaña» y el botón de tono con gota

**La app (`components/contygo/v7/AppPhone.tsx`).** Sustituye a la captura borrosa y a la base marina:

- El teléfono y la app están dibujados en código, con medidas en `cqw`. Se ve nítido a cualquier tamaño, lleva el logo de la marca y sigue el tono de la página.
- Es una ilustración con datos de ejemplo (Ana, Visa Juvenil, paso 3 de 5) y el rótulo lo dice. Muestra solo lo que promete la sección: documentos, qué sigue y Soporte.
- Cuando llega el hilo, el anillo avanza, la prueba de domicilio termina de subir (4 → 5 de 6) y llega un aviso de Soporte.

**Registro (`components/contygo/v7/RegistryStage.tsx`).** Sustituye a `CertificateShowcase` en la V7 y reutiliza su visor, que ahora se exporta:

- La credencial muestra los datos que ya se publicaban (titular, clasificación, número, vigencia y consulta pública) y el enlace al registro público.
- El certificado va bajo un visor, como cuando la app fotografía un documento. Cuando llega el hilo se endereza, una línea verde lo escanea y las esquinas se encienden.
- El aviso legal se mantiene. Sin sellos ni lenguaje de aprobación.

**Botón de tono (`components/contygo/v7/themeDrop.ts`).**

- Se forma una gota con los colores del tema al que se cambia (marina con borde verde hacia oscuro, blanca hacia claro).
- Cae con aceleración constante y se estira con la velocidad. Al tocar el borde inferior se aplasta y salpica, y desde ese punto entra el nuevo tono en círculo (View Transitions; si no existen, una inundación de color).
- El icono gira de luna a sol. Con «reducir movimiento», el cambio es directo.
- Antes y ahora: `revisiones/app-antes-ahora-*`, `revisiones/registro-antes-ahora-*` y `revisiones/boton-tono-gota-*.gif`.

### 28 sep · Lupa del registro, filas deslizables y catálogo que se ilumina

- **Registro: lupa en lugar de escáner.** El usuario rechazó el escáner. Cuando llega el hilo, una lupa entra desde el lado del hilo y compara el certificado con la credencial en tres paradas: nombre, vigencia y número. Cada parada tiene su aumento para que el dato se lea entero, y la fila de la credencial se ilumina a la vez. Pasar el cursor por una fila o tocarla lleva la lupa a ese dato. El rótulo inferior dice qué coincide («Mismo número de registro»).
- **Filas deslizables en celular** (tarjetas destacadas y categorías): empiezan después del hilo, nunca lo tapan, y se desvanecen a la derecha. Cuando llega el hilo, una ola las recorre, se asoman 78 px y aparece «Desliza para ver más» con una manita, que desaparece en cuanto la persona desliza. En escritorio solo hay ola.
- **Catálogo:** cada fila se ilumina con una franja verde al pasar el hilo, queda marcada en el margen y su precio pasa a verde.
- **La guía en vídeo es la puerta principal:** el sello «Guía en vídeo» se vuelve verde y su botón late al llegar el hilo, y el botón de la tarjeta dice «Ver la guía».
- GIF: `revisiones/registro-lupa-2026-09-28.gif` y `revisiones/deslizar-y-catalogo-movil-2026-09-28.gif`.

### 28 sep (tarde) · Celular fluido, recorrido en zigzag, dos secciones nuevas, cierre que lleva al flujo y gota con física

Copia de seguridad de la versión anterior: `versiones/v7-2026-09-28-antes-de-movil-y-final.tar.gz`.

**Por qué iba lento en el celular (medido, no supuesto).** Medición en un celular emulado (390×844, CPU a ¼, `scratchpad/perf.mjs`):

- Servicios iba a 18 cuadros/s con picos de 632 ms y el recorrido a 9 cuadros/s. El 47 % del tiempo se iba en `getPointAtLength`: el hilo pedía al navegador unos 2.300 puntos de su trazado cada vez que la página cambiaba de alto.
- El aviso «Desliza para ver más» animaba su altura. Eso cambiaba el alto de la página en cada cuadro, así que el hilo se recalculaba entero en cada cuadro.

**Arreglo (GreenThread).**

- La geometría se calcula con las mismas curvas que se dibujan (Bézier muestreadas cada ~4 px) y `pathLength` ata los trazos a esa medida. El hilo solo se recalcula cuando cambia de verdad el tamaño, una vez por ráfaga.
- Nada que se anime al paso del hilo cambia el alto de la página. Brillos con opacidad (no sombras animadas), sin máscaras ni desenfoques sobre lo que se desliza, y la estela física solo en textos e iconos.
- Resultado en desarrollo: servicios pasó de 18 a 75 cuadros/s y el recorrido de 9 a 85. El cuadro más lento en el 95 % de los casos ronda los 21 ms en todas las secciones; la de la app, la más pesada, llega a 48–62 ms en producción.

**Filas deslizables: el hilo es el indicador (`ThreadRail.tsx`).** El usuario no quería la ola, el asomo ni la manita:

- Bajo cada fila, el hilo se abre en un riel desde el margen.
- La cuenta del riel avanza mientras deslizas (verde lo recorrido, punteado lo que falta) y cada nudo lleva a su tarjeta.
- Cuando llega el hilo, el riel crece y la cuenta se adelanta y vuelve: «hay más por aquí».

**Recorrido en celular: zigzag.**

- Cada paso cuelga del hilo en lados alternos. Su número es un medallón sobre el hilo que se llena al llegar y suelta un anillo.
- El hilo cruza al siguiente paso por el hueco entre ellos, y la foto llega desde el lado del hilo.
- Después pasa por detrás del teléfono de la app («entra en la app») y cruza de lado antes de las preguntas.

**«Claro desde el principio»: el contrato a la vista.**

- Una hoja de contrato (ilustración, y lo dice) con las tres cláusulas que la página ya prometía: precio publicado, contrato antes de pagar y la garantía de `contygo-commercial-offer`.
- Cuando llega el hilo, la hoja se endereza, las frases clave se marcan en verde por orden y el cursor de la firma espera.
- El botón abre la guía en vídeo de Visa Juvenil, es decir, el flujo.

**«Preguntar también es avanzar»: una conversación.**

- Cada pregunta es un mensaje tuyo. Al tocarla se envía, ContyGo escribe y llega la respuesta.
- Sigue siendo `<details>`, así que funciona sin JavaScript.
- Otra pregunta va por WhatsApp; «Prefiero verlo en vídeo» baja al cierre.

**Cierre (`Finale.tsx`): épico y siempre hacia el flujo.**

- Escenario marino. El hilo se vuelve el check con un destello y la luz se abre.
- Se reparten las tres guías en vídeo, con fotogramas de las propias guías (ffmpeg). Cada una abre su flujo: vídeo, conversación y contrato. El botón que solo subía a servicios ya no existe.

**Gota del tono, con física (`themeDrop.ts`, canvas).**

- La gota se forma colgando: el bulbo crece y el cuello solo aparece al final y adelgaza rápido.
- Se rompe: el resto vuelve al botón, que rebota, y queda una gotita satélite.
- Cae con aceleración constante (3.400 px/s²), vibra al soltarse y su sombra se concentra al acercarse al piso.
- El piso es la barra «Encontrar mi servicio» si está visible. Ahí se aplasta en una lámina y salta una corona de gotitas que vuelven a caer.
- El tono nuevo se extiende con borde líquido y un filo verde que sigue exactamente al recorte (View Transitions; el canvas es su propio grupo vivo).
- GIF: `revisiones/gota-claro-a-oscuro.gif`, `revisiones/gota-oscuro-a-claro.gif` y `revisiones/gota-formacion-camara-lenta.png`.

**Probar en el celular.** El modo desarrollo es bastante más lento que lo publicado. Hay una vista previa de producción:

- Carpeta `.next-movil` (`NEXT_DIST_DIR`) en el puerto 3002, con la contratación contra el simulador (puerto 3999), sesiones en memoria, Turnstile de prueba y el píxel apagado.
- `next build` añade `.next-movil/types` a `tsconfig.json`: hay que restaurarlo después.

### 28 sep (noche) · Más ligera sin quitar efectos: el tramo app → certificado

El usuario notó tirones en el celular entre la sección de la app y el certificado. Medición: celular emulado (390×844, dsf 3, CPU a ¼), desplazamiento del compositor y traza del navegador (`scratchpad/gesto.mjs`, `perf.mjs`, `peso.mjs`).

**Causas encontradas (confirmadas por Chrome):**

- **Animaciones infinitas que repintaban la página en cada cuadro, aunque estuviera quieta.** El pulso de sombra de la app, el pulso SVG de la cabeza del hilo, el latido de los sellos de vídeo, los anillos del cierre y el símbolo flotante del hero.
- **La lupa del certificado se movía con `left`/`top`/`width`.** Eso obligaba a maquetar y repintar una imagen grande en cada cuadro de sus tres paradas.
- **Desenfoques de fondo.** `backdrop-filter` en la credencial y en el aviso de la app.
- **Fusión sin aislar.** El grano de la lámina marina usaba `mix-blend-mode` sin aislar.
- **Estela del hilo en el hilo principal.** Movía bloques de texto enteros cambiando una variable CSS en cada cuadro.
- **Peso de la página:** un ícono de pestaña de 935 KB (`/logo.png`), el logo del encabezado servido a 3.840 px y el flujo de vídeo completo (gsap, voz, contrato) dentro de la carga inicial.

**Arreglos, con el mismo aspecto:**

- **Pulsos y anillos:** son transform/opacidad, van en la GPU y se detienen fuera de pantalla (`data-anim` / `data-inview` / `data-loop`, solo en el elemento que se anima).
- **Cabeza del hilo:** es una capa propia que se traslada.
- **Estela:** es una animación de una vez en la GPU sobre el titular.
- **Lupa:** se mueve con transformaciones, con unidades de contenedor (`cqw`) y capas fijas.
- **Credencial y aviso de la app:** sin desenfoque de fondo; debajo hay un fondo liso y no se nota.
- **Lámina marina:** tiene `isolation`.
- **Hilo:** lee el scroll una vez por cuadro dentro de su propio cuadro.
- **Flujo de vídeo:** se carga aparte (`next/dynamic`) cuando el celular está libre.
- **Imágenes del otro tono:** se piden al acercarse al botón de tono.
- **Ícono de pestaña:** 64 px (6 KB); el de Apple, 180 px.
- **Probado y descartado:** partir el hilo en un tramo por curva pintaba más en el hilo principal (73 ms frente a 43).

**Resultado (producción, antes → ahora):**

| Medida | Antes | Ahora |
|---|---|---|
| Descarga recorriendo toda la página | 1.976 KB | 888 KB |
| Primera carga | 808 KB | 670 KB |
| JS inicial de la página | 195 KB | 122 KB |
| App, 5 % de cuadros más lentos | 62,5 ms | 20,9 ms |
| Registro, 5 % de cuadros más lentos | 34,8 ms | 14 ms |
| Peor tirón (gesto app → certificado) | 292 ms | ~174 ms |
| 99 % de los cuadros | por debajo de 153 ms | por debajo de 83–90 ms |

Lo que queda de cuadros lentos en el emulador viene de su GPU por software. Hay que confirmarlo en el celular.

**Vista previa:** para que no mande datos al píxel real, se compila con `NEXT_PUBLIC_FACEBOOK_PIXEL_ID=0` (en Windows una variable vacía no existe y el código cae en el ID real).

### 28 sep (noche) · Sistema de ilustraciones V8: una por servicio, válida en los dos tonos

El usuario pidió ilustraciones propias por servicio, porque el catálogo repetía la de la categoría. También señaló que en modo oscuro las imágenes perdían color y contraste, y que la foto del paso 1 tenía el teléfono mal hecho.

**Decisión: una sola imagen para los dos tonos, no dos versiones.** El usuario ya había descartado los vídeos porque cada versión salía distinta, y con imágenes pasaría lo mismo. La paleta de marfil, cobalto y verde, más la luz de contorno, se lee sobre blanco y sobre marino. En oscuro, el CSS añade una luz suave detrás. Queda prohibido el marino oscuro en superficies grandes, que era lo que desaparecía.

**Qué se hizo:**

- 18 esculturas de papel: 6 categorías (incluida «Todos», que sustituye a los iconos de línea) y 12 servicios, cada uno con su porqué (`material-de-diseno/ilustraciones-v8/LEEME.md`).
- Las tarjetas destacadas y la lista del catálogo usan la ilustración de cada servicio. En la lista, el recuadro crece a 66 px.
- Fotos de los pasos 1 y 3 rehechas: por encima del hombro, con el teléfono físicamente correcto.
- Peso: de 21 a 43 KB por ilustración (antes, 104–134 KB cada imagen destacada).
- Lámina de revisión: `revisiones/ilustraciones-v8-sistema-claro-oscuro.png`.

**Vocabulario para pedir este trabajo:**

- **Sistema de ilustraciones:** las reglas comunes de material, paleta, luz y cámara.
- **Ilustraciones spot:** una por servicio o categoría.
- **Iconos:** los trazos de línea pequeños de la interfaz.
- **Isotipo:** solo el símbolo de la marca, el check de ContyGo.
- **Assets theme-aware:** pensados para modo claro y oscuro.

### 29 sep · El segundo vídeo sigue el modelo del primero

El fondo desenfocado del segundo vídeo (su propio fotograma) se descartó: el dueño dijo que no tenía concordancia ni estilo con el primero, que era «un bajón de creatividad».

Ahora el segundo vídeo usa el mismo modelo que el primero:

- los hilos del recorrido de fondo, con la «y» de ContyGo arriba (JourneyBackdrop, `stream(film, true)`);
- el vídeo al centro;
- el texto debajo, con la misma tipografía que los subtítulos del primero: `public/contygo/hero-video-v2/01-elige.es.vtt`.

El clip no tiene narración (audio de −52 dB de media), así que no se presenta como subtítulos: no lleva el botón «Subtítulos activados».

Desde el avión de papel, los hilos se retiran y entra la luz de escenario de la invitación.

## 30 sep 2026 · «Vitrina»: los más solicitados en escena y el catálogo, directo

**Por qué.** Al publicar, al dueño le dijeron dos cosas:
- La fila de los tres servicios estrella parecía un catálogo más, cuando son sus servicios más vendidos y los más pedidos.
- Las categorías (Todos, Familia, Asilo…) no gustaron: prefieren ver los servicios directamente.

Un primer arreglo (un anillo de luz en el borde de la misma tarjeta y la cinta «Más solicitado») fue rechazado por «baja creatividad». Se construyeron entonces tres conceptos completos en la página real, para elegir en el celular:
- **vitrina**: escenario;
- **colección**: bandas de revista con un sello que gira;
- **hilo**: tarjetas envueltas como regalo y una guirnalda.

El dueño eligió **Vitrina**. El código de los otros dos está en el historial de git (commit «Servicios: tres conceptos para elegir»).

**Cómo es** (`components/contygo/v7/ServiceShowcase.tsx`):

- **Escenario.** Los tres más solicitados suben a un escenario azul noche que ocupa todo el ancho y arranca justo bajo las cifras.
  - Encabezado: laureles a los lados de «Los más solicitados», el título «Los favoritos *de nuestras familias.*» y debajo: «Los tres servicios que más nos piden. Cada uno con su guía en vídeo y su precio a la vista.»
  - Cada favorito tiene un foco de luz, su escultura V8 flotando sobre un pedestal de papel con borde verde, la insignia «★ Más solicitado», el nombre, una línea («Para el futuro de tus hijos», «Cuando cada día cuenta», «Tu historia, con más respaldo»), el precio y «Ver la guía · duración».
  - En el celular es un carrusel con el riel del hilo.
- **Todo nuestro catálogo.** Los otros 9 servicios van directos, sin filtros.
  - Cada tarjeta lleva su dibujo sobre un fondo del color de su familia de trámites: verde familia, azul asilo, azul grisáceo corte, arena impuestos y empresa. El color agrupa sin obligar a elegir.
  - Cuando pasa el hilo, cada dibujo sube a su sitio.
- **Movimiento.** Solo `transform`: la escultura flota y está pausada fuera de pantalla; con «reducir movimiento» queda quieta.
- **Limpieza.** Se retiraron del CSS principal las reglas de los diseños anteriores (tarjetas, anillo, cuadrícula): pasó de 56,7 KB a 44,7 KB.

**Afirmación.** «Más solicitado» y «Los favoritos de nuestras familias» se basan en la palabra del dueño (30-09-2026): son sus servicios más vendidos y pedidos. No se publica ninguna cifra.

**Rendimiento.** Medido con `gesto.mjs`: deslizamiento táctil real a 390×844, CPU 4× más lenta, de «Servicios» al final del catálogo. p95 del hilo principal: 27,8 ms, sin cuadros de más de 50 ms. Es igual o mejor que la versión anterior en la misma prueba (35–49 ms).

## 28 oct 2026 · «De temporada» y el catálogo en dos grupos

**Por qué.** El dueño quiere distinguir tres niveles en los servicios: los **de temporada** (hoy, la Lotería de Visas DV-2027, que solo tiene sentido mientras la inscripción está abierta), **los más solicitados** y el resto del catálogo. El catálogo ahora va en su orden y agrupado. No vuelven los filtros por categoría del 30-09: son dos encabezados, no botones.

**Cómo es** (`components/contygo/v7/ServiceShowcase.tsx`, datos en `ContygoLanding.tsx`):

- **De temporada.** Un boleto de papel marfil arriba del escenario de los favoritos, igual en los dos tonos, porque es papel: tu información.
  - La escultura del servicio flota sobre un fondo arena y un borde punteado separa el dibujo del texto, como el troquel de un boleto.
  - Lleva la insignia ámbar «De temporada» (el ámbar marca la temporada y nunca se pulsa), el nombre, una línea y la ventana de fechas con su calendario.
  - Precio a la derecha («Gratis») y «Empezar» en verde, lo único que se pulsa.
  - Los datos viven en `season` del catálogo (`lib/contygo-catalog.ts`): `headline`, `dates` y `until`. Al pasar `until` desaparece sola; el navegador lee la fecha tras el primer pintado. El aviso del hero («Nuevo · Gratis») se va con ella.
- **Todo nuestro catálogo, en dos grupos** y en el orden del dueño:
  - **Inmigración:** Asilo Político, Cambio de Corte, Permiso de Trabajo, I-360, Reapertura y Evaluación de Asilo.
  - **Impuestos y negocios:** ITIN, Impuestos y LLC.
  - Cada encabezado lleva las esculturas de categoría V8 superpuestas en círculos (asilo, corte y familia; impuestos y empresa), una línea y cuántos servicios hay.
  - Desde el 12-11-2026 los grupos tienen otros nombres y son carpetas: ver «12 nov 2026 · El catálogo en dos carpetas».
  - Un servicio nuevo que no esté en la lista entra al final de su grupo según su categoría: nunca desaparece.
- **Movimiento.** Solo `transform`. La escultura de temporada flota con `data-loop` y se queda quieta con «reducir movimiento».

## 28 oct 2026 · Abrir un servicio: el dibujo que viaja y la espera de la marca

**Por qué.** El dueño pidió un loading que hiciera sentir premium la página. No se pone una pantalla de carga fija: al tocar un servicio, la ventana ya se abría en unos 0,2 s, y una espera sin motivo la haría sentir más lenta. Se trabaja la continuidad, y la espera solo aparece cuando de verdad hay que esperar. El celular manda.

- **El dibujo viaja** (`components/contygo/rebuild/flight.ts`). La escultura de la tarjeta tocada sale de su sitio, sube en arco y se posa en la cabecera de «¿Cómo quieres empezar?» mientras el círculo abre la ventana.
  - Viaja en una capa propia del *top layer* (popover) para que el círculo no la recorte.
  - Se mide el marco del dibujo (`data-flight-art`), no la imagen, que puede estar subiendo con el hilo.
  - Sin popover o con «reducir movimiento» no viaja: el dibujo aparece en su sitio.
- **La cabecera de la ventana** (`ServiceRoute` desde el 29-10-2026; antes `ServiceStartChooser`): el dibujo del servicio sobre el color de su familia, el mismo del catálogo, con el sello de ContyGo. Un servicio de temporada lleva el papel cálido de su tarjeta.
- **La espera de la marca** (`BrandLoader`). El check verde se dibuja con el hilo, lo sigue la cola marina de la «y» y un aro verde gira.
  - Nace invisible y aparece a los 300 ms: con buena conexión casi nunca se ve.
  - Se usa al abrir la ventana si su código aún no llegó, y mientras carga o se queda sin búfer el vídeo 1 o el vídeo 2 (`useVideoWaiting`), en lugar del recuadro gris.
- **En la mano** (pantallas táctiles): la tarjeta cede bajo el dedo (`scale(.97)`) y en Android hay un toque de vibración de 8 ms.
- **Adelantar la carga.** Al tocar, pasar el puntero o enfocar una tarjeta empiezan a cargar el código de la ventana, el póster del vídeo y el dibujo del servicio.

## 28 oct 2026 · El recorrido de cada servicio: claridad para no abandonar a mitad

**Por qué.** Un recorrido completo en un iPhone mostró que el diseño ya se sentía premium. Lo que fallaba era la claridad:
- no se sabía cuánto faltaba (unos 6 minutos en 6 etapas);
- en las preguntas de opciones había que decir o escribir la opción exacta («no te entendí»);
- el vídeo ocupaba un tercio de la pantalla, sin avance ni tiempo;
- el resultado quedaba dentro de la última frase del asistente;
- el precio no estaba junto a la decisión.

El dueño aprobó las cinco mejoras; el celular manda.

- **Mapa del recorrido** (`components/contygo/rebuild/JourneyMap.tsx`).
  - Una línea fina en el borde de arriba, con un tramo por etapa: Conoce el servicio, Tu caso, Tu proceso y Tu contrato. «Conoce el servicio» solo aparece si la persona ve el vídeo.
  - Al llegar a una etapa nueva aparece unos segundos «Paso 2 de 4 · Tu caso · Quedan unos 5 min», y vuelve al tocar la línea.
  - No ocupa sitio. Se oculta en el contrato, que tiene sus propios pasos.
- **Respuestas para tocar** (`VisaJuvenilExperience`), en voz y por escrito:
  - hasta seis opciones son botones del ancho del pulgar;
  - una lista larga (países, estados) abre el selector del teléfono;
  - una fecha abre el calendario.
  - Tocar corta el micrófono y responde.
  - Bajo el reloj, «Pregunta 2 de 6» con su barra.
  - En el celular, el círculo del asistente se achica cuando hay botones, y el texto siempre muestra su final, porque la pregunta está ahí.
- **La felicitación** (`VisaJourneyReveal`).
  - Una tarjeta corta: un check verde, «¡Felicidades! Respondiste las 5 preguntas con éxito», un punto verde por respuesta y el veredicto en una etiqueta («Puedes participar», «Tus respuestas encajan con este servicio», «Te acompaña un asesor por WhatsApp»).
  - Sin el detalle de cada respuesta: el dueño lo encontró demasiado extenso (28-10-2026). `lib/agent/answer-summary.ts` sigue guardando las respuestas, por si un paso posterior las usa.
  - Los campos explican para qué son, tienen etiquetas reales y letra de 16 px o más.
  - En el celular, «Conocer la propuesta» queda fijo a mano del pulgar.
- **Mandos del vídeo** (`components/contygo/rebuild/FilmControls.tsx`): avance, «Quedan 1:47», pantalla completa en el celular y «Ya lo entendí, seguir» o «Ir al final», que hacen lo mismo que el final del vídeo.
- **El precio junto a la decisión.** Dentro de «Revisar mi contrato», el precio publicado en vivo: «Desde $700 · precio publicado», o «Gratis por tu cuenta».

## 29 oct 2026 · La ruta del servicio: una sola tarjeta al empezar y el pliegue en el vídeo

**Por qué.** El dueño pidió quitar la elección «Es mi primera vez» / «Ya conozco mi caso». La ventana empieza con un solo cuadro que explica todo el proceso, con palabras profesionales del sector, y una transición creativa que lo conecte con el vídeo.

- **Una tarjeta** (`components/contygo/rebuild/ServiceRoute.tsx`):
  - el dibujo del servicio asoma arriba;
  - el título es «Así funciona tu proceso», con «Cuatro etapas, unos 8 minutos. Sin compromiso: firmas solo si estás de acuerdo.»;
  - las etapas van unidas por una línea, cada una con su duración real (sale de la duración de los vídeos):
    - Orientación del servicio;
    - Evaluación de elegibilidad;
    - Propuesta de servicio;
    - Contrato y firma electrónica;
  - la Lotería usa sus propias etapas;
  - un solo botón: «Conoce la propuesta» (hasta el 09-12-2026 decía «Comenzar mi evaluación»).
- **Saltar el vídeo.** Quien ya conoce el servicio lo salta con «Ya lo entendí, seguir». Los enlaces con `?ruta=rapida` siguen saltando la tarjeta.
- **La transición:**
  1. la línea se carga de verde y las palabras se retiran;
  2. la tarjeta se pliega (blanco, verde de marca, marino) en el marco del vídeo 1;
  3. las etapas suben y se vuelven la línea de avance de arriba (`JourneyMap`);
  4. el dibujo se funde en el centro, donde el vídeo escribe «contygo».
- **El vídeo arranca dentro del toque.** El iPhone solo reproduce con sonido muy cerca del toque, así que el vídeo empieza a los 0,34 s debajo de una capa que sobrevive a la tarjeta (`flushSync`). La capa se va cuando el vídeo ya está en su sitio.
- **Vídeo 1 sin póster.** Todos los vídeos 1 empiezan en el marino de la marca y su marco ya es marino mientras carga. Así no aparece una foto entre el pliegue y el vídeo.
- **En el celular**, el botón queda fijo abajo mientras la ruta se desplaza.

## 30 oct 2026 · Los favoritos responden a la mano

**Por qué.** El dueño pidió mejorar la sensación de uso de los más solicitados. En el celular la tarjeta era tan alta que el nombre quedaba fuera de la pantalla, «1 de 5» no decía qué más había, y tocar una tarjeta de lado la abría sin querer.

- **Celular** (`StarCarousel`):
  - los cinco por su nombre, arriba, en lugar de flechas y «1 de 5»;
  - el nombre se llena de verde durante los 5 s que le quedan a la tarjeta cuando avanzan solas;
  - la tarjeta de delante sigue al dedo: crece y se enciende, y las demás se apagan (`--focus`, solo `transform` y opacidad);
  - tocar una de atrás la trae delante; solo la de delante abre el servicio;
  - la tarjeta entera cabe en una pantalla, con el precio y un botón verde;
  - la que llega delante empieza a cargar su ventana.
- **Escritorio:** la tarjeta bajo el puntero se enciende, su escultura sube y gira hacia él, y las demás se apagan un poco.
- Con «reducir movimiento» no hay avance solo, ni escala, ni giro.

## 31 oct 2026 · Los botones del hero y la puerta a ContyGo Club

**Por qué.** El dueño pidió un botón a la nueva comunidad y mejores nombres.

- **«Elige tu trámite»** sustituye a «Encontrar mi servicio» (hero y barra inferior del celular) y «Elegir trámite» a «Mi servicio» (cabecera). «Trámite» es la palabra de la portada y la que usa el cliente.
- **«Únete a ContyGo Club»** (`CommunityButton`): dos personas y un asiento libre con un «+» que late, y una luz que recorre el borde. Sin caras ni cifras de miembros.
- **El link** va en `COMMUNITY_URL` (`lib/config.ts`): `club.contygo.app` desde el 03-11-2026, cuando volvió el botón (estuvo oculto del 02 al 03-11-2026; con `null` no aparece).
- **El paso al Club: tu lugar en la mesa** (`ClubDoorway`).
  1. Desde el asiento libre del botón se abre una ola verde y, detrás, la noche.
  2. Aparece una mesa redonda con la marca, las personas llegan a sus sillas y el hilo verde las une.
  3. El «+» vuela a la silla libre y se vuelve un visto (1 s).
  4. Amanece en el marfil del Club (`#f6f3ea`, su fondo) y el navegador ya está yendo allí (1,45 s), para que el cambio de sitio no se note. Si tarda, aparece `BrandLoader`.
  - Sigue siendo un enlace: abrir en otra pestaña, sin JavaScript o con «reducir movimiento» va directo.
  - Al volver con «Atrás» la transición desaparece (`pageshow`).

## 03 nov 2026 · El chat de la esquina: asistente de cierre

**Por qué.** El dueño pidió un chat abajo a la derecha que responda preguntas rápidas y que siempre termine ofreciendo un asesor con el botón directo a WhatsApp. El mismo día lo subió de nivel: que entienda todos los servicios, que use las preguntas del workflow de cada uno y que todo termine en el contrato hecho por la persona o en alguien del equipo especializado en cierres.

- **Diseño** (`components/contygo/v7/LandingChat.tsx`; segunda versión del mismo día, porque la primera —encabezado azul y esculturas de plastilina— no le gustó al dueño):
  - **el botón** es el símbolo de ContyGo dibujándose solo (la cola de la «y» y después el check) dentro de un nodo azul noche, como los nodos del hilo de la página. En escritorio es una píldora con «Tu siguiente paso» y una línea que se escribe sola con los trámites («¿Asilo o corte?», «¿Permiso de trabajo?»…, hasta «Te digo cuál es tu trámite»); en el celular, el nodo solo con esa línea en una burbuja. Siempre está vivo (06-11-2026, lo pidió el dueño): flota suave y el nodo late dos veces («lub-dub») cada 3,6 s, con un anillo verde por latido; solo `translate`/`scale`/opacidad, quieto con la ventana abierta, al pasar el mouse y con movimiento reducido. La primera visita de la pestaña, a los 7 s, el símbolo se vuelve a dibujar y la línea se escribe;
  - **la ventana** se abre desde el botón (un círculo que se despliega). Arriba, el hilo verde con los tres pasos —Tu trámite, Tus preguntas, Tu contrato— que se llena al avanzar; la conversación cuelga de un hilo punteado con un nodo por cada cosa que dice el asistente (el último, encendido) y un nodo grande en el cierre;
  - **las imágenes** son la cinta verde satinada del hero, hechas con Codex (`public/contygo/chat/`): una burbuja de diálogo hecha de cinta (bienvenida), el contrato con la cinta, sello y pluma (cierre en línea) y un teléfono del que sale la cinta (cierre con una persona). Las necesidades y los servicios usan las esculturas de la página;
  - el botón principal es el de la página: verde, el texto a la izquierda y un círculo azul con la flecha;
  - en escritorio, una tarjeta flotante; en el celular, una hoja desde abajo. El botón sube por encima de la barra «Elige tu trámite» y del aviso de cookies, y se aparta mientras hay un servicio abierto. Los efectos de pasar el mouse solo existen con mouse.
- **Bienvenida:** la escultura sobre su sombra, «¿Qué trámite necesitas resolver?» y cinco necesidades con las esculturas de categoría (`LANDING_NEEDS`). Asilo y menores preguntan antes «¿En qué punto está tu caso?» / «¿En qué etapa está el caso del menor?» y eligen el servicio exacto (p. ej. «Tengo audiencia en corte» → Preparación de Audiencia).
- **Texto libre:** la IA responde y propone hasta tres servicios (`serviceIds`), que salen como tarjetas con su escultura, su «desde» en vivo, «Revisar si califico» y «Ver el servicio».
- **Las preguntas del servicio:** «Revisar si califico» hace allí mismo las preguntas del recorrido de ese servicio con `/api/agent/service-intake`, las mismas de la guía (evaluación y guion; no la versión corta, que deja asilo, permiso y LLC sin preguntas). Botones para sí/no y opciones, una lista si son más de seis, fecha con su botón «Listo» (la rueda del iPhone cambia el valor antes de elegir) y, en las preguntas abiertas, la caja de texto. Barra y «Pregunta X de N» arriba.
- **El final, «tu caso»** como el teléfono de la página («Así va tu trámite»): el servicio, «Ya puedes crear tu contrato», la lista (elegiste tu servicio, respondiste N preguntas, tu contrato) y «Ver mis respuestas» plegado:
  - si las respuestas permiten contratar en línea: «Crear mi contrato yo mismo» abre ese servicio directamente en el contrato con las respuestas puestas (`saveJourney(..., origin: "chat")`; el contrato avisa «Tus respuestas del chat ya están aquí.») y «Que me atienda una persona» va a WhatsApp;
  - si no (no califica, no está disponible en línea, o asilo/audiencia/fecha de prioridad piden asesor): primero «Hablar con una persona», con la orientación del caso.
  - El WhatsApp de cierre lleva el servicio, las respuestas en corto y la referencia WEB-XXXXXX.
- **Siempre un asesor:** después de cada respuesta suelta aparece «¿Quieres hablar con un asesor?» con el botón de WhatsApp. Lo pone la pantalla, no la IA. Cuenta como `Contact` en el Pixel.
- **Lo que sabe** (`lib/agent/landing-chat.ts`, `app/api/agent/landing-chat`): las preguntas frecuentes aprobadas de la portada (`lib/contygo-landing-faq.ts`), los hechos de `service-faq` y cada servicio visible con su «desde» en vivo. Lo que va al navegador vive aparte, en `lib/agent/landing-chat-ui.ts`: `landing-chat.ts` usa `doubts.ts`, que trae el cliente de Gemini (solo servidor), y meterlo en la portada la rompía («Element type is invalid»).
- **Reglas:** sin asesoría legal, sin decir si alguien califica (eso lo dice la evaluación del servicio) y sin inventar precios ni plazos. Lo que no sabe, a un asesor. Sin la IA responde lo que coincide con claridad con esas preguntas o con un servicio.
- **Privacidad:** no guarda la conversación. Solo registra que una respuesta no se pudo dar, sin el texto. Límite de 20 preguntas libres por persona cada 10 minutos.

## 07 nov 2026 · «Citas con Henry» en el hero

**Por qué.** El dueño pidió un tercer botón para las citas 1 a 1 con Henry, con una transición tan buena como la del Club.

- **El botón** (`AppointmentButton`): una hoja clara con borde, debajo de «Únete a ContyGo Club» (el verde sigue siendo «Elige tu trámite»). Un calendario marfil con banda verde y un reloj que marca las diez y diez, que es también el check de ContyGo; las agujas solo giran al pasar el mouse. «Citas con Henry» y debajo «Reserva tu espacio 1 a 1». En el celular, ancho completo.
- **El link** va en `APPOINTMENT_URL` (`lib/config.ts`): `citas.contygo.app`, con `utm_medium=hero`; con `null` no aparece.
- **El paso a la agenda: tu hora con Henry** (`HenryDoorway`).
  1. Desde el calendario del botón se abre una ola verde y, detrás, la noche; el calendario vuela al centro y crece.
  2. Se dibuja el reloj y las agujas giran como buscando la hora hasta frenar en las diez y diez, que se pone verde: el check (1,25 s), con una onda y una vibración.
  3. «Tu hora con Henry · Abriendo su agenda…».
  4. Amanece en el fondo de la agenda (`#f6f8f7`, o `#04122b` con el teléfono en modo oscuro) y el navegador ya está yendo allí (1,65 s). Si tarda, aparece `BrandLoader`.
  - Sigue siendo un enlace: otra pestaña, sin JavaScript o con «reducir movimiento» va directo. Al volver con «Atrás» la transición desaparece.

## 12 nov 2026 · El catálogo en dos carpetas

> Desde el 14 nov 2026 las carpetas son «Trámites migratorios» y «Licencia de conducir», dentro del paso 1 de la ruta; ITIN, taxes y LLC pasaron a los pasos Finanzas y Negocios. Ver «La ruta del inmigrante», más abajo. Lo que sigue describe el diseño de las carpetas, que no cambió.

**Por qué.** El dueño pidió que las categorías se vean categorizadas de verdad, en el celular y en escritorio, y les puso nombre: **Procesos Migratorios** (todo lo que no es taxes ni negocios) y **Taxes y Negocios** («taxes» es la palabra que usa la gente). Antes eran dos encabezados pequeños sobre una línea fina y las tarjetas de los dos grupos se veían iguales.

**Cómo es** (`components/contygo/v7/ServiceShowcase.tsx`, datos en `CATALOG_ORDER` de `ContygoLanding.tsx`):

- **Cada categoría es una carpeta de su color**, con pestaña: azul para Procesos Migratorios y arena para Taxes y Negocios, en los dos tonos. Viene del propio oficio (un expediente se guarda en carpetas) y del verbo «ordenar» del vocabulario de movimiento.
  - La carpeta solo lleva relleno, sin sombra ni filtro. Las tarjetas de dentro siguen siendo el papel y no cambian.
  - La pestaña lleva el nombre y cuántos servicios guarda. Dentro, arriba, las esculturas de categoría y la línea que la explica.
- **Escritorio (desde 1240 px): las dos carpetas lado a lado.** Procesos Migratorios ocupa dos tercios, con dos columnas de tarjetas; Taxes y Negocios, un tercio, con una. Con 6 y 3 servicios las dos tienen tres filas y terminan a la misma altura.
  - Solo se ponen lado a lado si son dos y la primera tiene más servicios. Si las filas no coinciden, cada una mide lo suyo. En cualquier otro caso van una bajo la otra.
- **Celular y tableta: una bajo la otra.** Al lado de la pestaña de cada carpeta asoma, detrás y en su color, la pestaña de la otra («Taxes ⌄», «Migratorios ⌃»). Así se sabe desde el principio que hay dos categorías, y al tocarla la página baja o sube hasta esa carpeta.
  - No son filtros (rechazados el 30-09): no se oculta ningún servicio.
  - En el celular la carpeta entra 6 px en el margen de la página, para que las tarjetas conserven su ancho.
  - En pantallas angostas la pestaña suelta primero el número (menos de 380 px) y después la pestaña de la otra carpeta (menos de 340 px): el nombre nunca se corta.
  - En tableta las tarjetas van de dos en dos y una tarjeta impar ocupa toda la última fila.
- **El hilo.** Una tarjeta del catálogo se enciende con su fila: toma como referencia el tramo del hilo junto al borde izquierdo de las carpetas (`data-react-root`, en `GreenThread.tsx`). Antes, una tarjeta de una columna lejana se guiaba por un tramo posterior del hilo y seguía apagada mientras estaba en pantalla.

**Comprobado** con Playwright en 320, 340, 360, 375, 380, 390, 414, 430, 760, 761, 900, 1024, 1239, 1240, 1440 y 1920 px: las pestañas caben, ningún texto se corta y la página no se desplaza de lado. En 390 px, tocar la pestaña que asoma lleva a la otra carpeta y una tarjeta sigue abriendo su servicio.

## 14 nov 2026 · La ruta del inmigrante

**Por qué.** Henry entregó dos documentos el 13 nov 2026: «Landing ContyGo: categorías y servicios» (la estructura de la página) y «Simulador ContyGo: brief para la propuesta técnica» (de él, solo la parte que va en la landing). ContyGo deja de presentarse como un catálogo de trámites y pasa a ser «la ruta del inmigrante»: cinco pasos para crecer en Estados Unidos, de los que hoy se ofrece sobre todo el primero. El dueño pidió seguir esa estructura **con nuestro diseño**, no con el del documento (azul plano, Nunito, tarjetas grises).

**La idea.** El hilo verde ya era el camino de la página; ahora es, literalmente, la ruta. Cada paso es una **estación** del hilo.

**La página, de arriba abajo** (`ContygoLanding.tsx`):

1. **Portada.** Sobre el titular, «Henry Orellana · Consultor de inmigración registrado en Utah». Titular: «La ruta del inmigrante, paso a paso, ContyGo.» (cuatro líneas; el subrayado verde sigue en «ContyGo.»). Dos botones: «Empezar mi ruta» (verde, baja a la ruta) y el del Club. «Citas con Henry» sale del hero: ahora es una de las tres tarjetas de abajo.
2. **Cifras.** Sin cambios: por su borde entra el hilo.
3. **«¿Cómo te ayudamos hoy?»** (`HelpWays.tsx`): tres hojas de papel, una por forma de acompañar. Cada una lleva la pieza de marca de su producto, no un icono genérico:
   - **Servicios:** la plaza de papel con los cinco caminos. Botón verde «Ver servicios».
   - **Comunidad, ContyGo Club:** la mesa del Club vista desde arriba, con el hilo uniendo las sillas y un asiento libre con «+» que late. Al tocar «Unirme al Club», ese «+» vuela a su silla (`ClubDoorway`).
   - **Sesión con Henry:** el calendario cuyo reloj marca las diez y diez, el check. Al tocar «Agendar sesión», crece hasta el centro (`HenryDoorway`).
   - En el celular cada tarjeta es corta: la pieza junto al nombre, el texto y el botón a todo el ancho.
4. **«Tu ruta, paso a paso»** (`RouteSteps.tsx`, datos en `lib/contygo-route.ts`):
   - **Itinerario:** los cinco pasos en una línea punteada, cada uno con su número y si está disponible; al tocarlo se baja a ese paso. Hace falta porque el paso 1 es largo y los demás quedarían lejos. En el celular se desliza de lado. No es un filtro: no oculta nada.
   - **Estación:** un medallón con el número, la etiqueta «Disponible» o «Próximamente», el nombre, su línea y su escultura. En pantalla ancha (desde 1200 px) el medallón va sobre el hilo, en el margen; en pantallas menores va junto a la etiqueta, unido al hilo por una rama corta.
   - **El código de color:** verde relleno = ya se puede empezar; **punteado = está por llegar**, igual que el hilo dibuja punteada la ruta que falta. Vale para el medallón, la hoja del paso, las etiquetas de lo que viene y los cuatro movimientos del simulador.
   - **Un paso está «Disponible» si ya tiene al menos un servicio en el catálogo.** Lo decide el catálogo, no un texto fijo. Por eso Finanzas (ITIN y taxes) y Negocios (LLC) salen disponibles, aunque el documento los traía como «Próximamente»; el propio documento pide cambiar Finanzas si ya se ofrecen ITIN y taxes.
   - **Paso 1, Migratorio:** la vitrina de los favoritos (sin cambios, ahora bajo la cabecera del paso) y dos carpetas: **Trámites migratorios** (azul, los seis servicios restantes, con la línea «Henry Orellana no es abogado y no puede dar asesoría legal») y **Licencia de conducir** (arena, etiqueta «Nuevo», de SG Services Group). Debajo, la banda marina del permiso de trabajo.
     - La licencia no está en el catálogo de contygo: no tiene guía ni contrato aquí. «Empezar» escribe al equipo por WhatsApp; «¿Aún no tienes ITIN? Empieza aquí» abre la guía del ITIN.
   - **Pasos 2 a 5:** una hoja por paso. Arena si ya tiene servicios (sus tarjetas del catálogo, que abren la guía como siempre); gris con borde punteado si está por llegar. Dentro, lo que viene en etiquetas punteadas, «Avísame cuando llegue» y «Apréndelo en ContyGo Club».
   - **Paso 3, Certificaciones: la cara del Simulador ContyGo en la landing.** Las cuatro licencias (seguros de vida marcada «Primero en llegar», la única con borde verde), los cuatro movimientos (mira el video, elige tu estado, revisa los requisitos antes de pagar, practica en el simulador) y «Con tu licencia, eliges libremente la empresa con la que quieres trabajar».
     - **Sin precio y sin promesas.** El brief del simulador manda que nadie pague, ni vea el precio, antes de saber si califica en su estado; y prohíbe «100 % de aprobación» o ingresos garantizados. La landing solo anuncia.
   - Al final: «En los pasos 2 a 5 te informamos, educamos y preparamos. No vendemos seguros, inversiones, préstamos ni propiedades.»
5. **Lo que se queda** después de la ruta, porque sostiene la confianza y la venta de un trámite: cómo funciona cada trámite, la app, el registro de Henry, el contrato a la vista, las preguntas y el cierre con el check. Sus rótulos ya no llevan «02 ·», «03 ·», «04 ·»: los números son ahora de los pasos de la ruta.
6. **Aliados**, tras el cierre: «Cada aliado presta y responde por su propio servicio» y SG Services Group.
7. **Pie:** el aviso del documento, con el número de registro (14304807-IC00), «ContyGo es una marca de USA LATINO PRIME LLC · Highland, Utah» y el enlace al registro público de Utah.

**Menú:** Servicios, Comunidad, Sesión con Henry y Preguntas; «Mi cuenta» pasa a llamarse «Entrar».

**Lo que el dueño aún debe dar** (`OWNER_PENDING` en `lib/contygo-route.ts`; el documento lo lista en «Por completar antes de publicar»). Mientras falte, la página no lo inventa:

| Dato | Mientras falta |
|---|---|
| Precio y duración de la sesión con Henry | La tarjeta dice «Elige tu horario en su agenda» |
| Lugares que quedan en el Club (de 100) | Solo «Fundadores: $25 al mes» |
| Qué incluye «Empieza gratis: tu permiso de trabajo» | La banda dice «Empieza por tu permiso de trabajo» y muestra su precio real: hoy es un servicio de pago, y «gratis» sería falso |
| Logo de SG Services Group | Sus iniciales, «SG» |

**«Avísame cuando llegue»** abre WhatsApp con el mensaje ya escrito («Hola, avísame cuando llegue Certificaciones a ContyGo.»). No guarda nada en ninguna base de datos.

**De dónde viene cada visita al Club y a la agenda.** El mismo enlace lleva `utm_medium` distinto según dónde se tocó (`via` en `lib/config.ts`): `hero`, `nav`, `ayuda` (las tres tarjetas) y `ruta` («Apréndelo en ContyGo Club»).

**Ilustraciones nuevas** (Codex, misma familia V8; encargo en `material-de-diseno/ilustraciones-v8/prompts/lote-d-ruta.txt`):

| Archivo | Porqué |
|---|---|
| servicio-licencia-conducir | Un auto y la tarjeta de la licencia |
| categoria-certificaciones | Un certificado con su sello y un birrete: la licencia profesional |
| categoria-patrimonio | Una casa junto a barras que crecen, con un brote arriba |

**Detalles de construcción.**

- Los títulos siguen su lugar en la página: sección (h2), paso (h3), «Los favoritos» y «Más trámites» (h4), pestañas de carpeta (h5).
- El medallón va fuera de la cabecera del paso. La cabecera se despliega con una animación y eso la convierte en una capa propia: dentro de ella, el hilo pasaba por encima del número.
- La lista de estaciones usa `minmax(0,1fr)`: sin eso, una fila de pestañas ancha ensanchaba toda la página en el celular.
- La carpeta de la licencia nunca baja de 400 px junto a la de trámites, y en el celular no muestra la pestaña de la otra carpeta: su propia pestaña lleva «Nuevo» y no caben las dos.
- La barra inferior del celular («Elige tu trámite») se esconde mientras se ven las tres tarjetas y la ruta: ahí la persona ya está eligiendo.

**Comprobado** con Playwright:

- Pestañas y ancho de página en 320, 340, 360, 375, 390, 414, 430, 600, 768, 1024, 1239, 1240, 1300, 1440, 1920 y 2560 px: todo cabe y nada es más ancho que la pantalla.
- En 390 y 1440 px: el itinerario lleva a su paso (queda a 96 px del borde), los medallones se encienden al paso del hilo y nada tapa su número; las tarjetas de Finanzas y Negocios, la banda del permiso y el enlace del ITIN abren su guía; la tarjeta del Club hace su transición y sale con `utm_medium=ayuda`.
- Visto en claro y oscuro, en 390, 768, 1024 y 1440 px.
- Pruebas: `tests/ruta-inmigrante.test.cjs`.


## Los recuadros de la ruta (14-11-2026)

Pedido del dueño sobre la versión publicada: «que marque bien cada sección al hacer scroll… así se diferenciaría una sección de otra».

- Cada paso es un recuadro que cuelga del hilo verde. El hilo es su lado izquierdo; los otros tres los dibuja al pasar: cruza por arriba, baja por la derecha (el carril espejo del hilo) y vuelve por abajo. El último cuarto de vuelta lo cierra el propio hilo al llegar.
- Punteado = lo que falta por recorrer, igual que la ruta. Verde = recorrido. Al subir, se desdibuja.
- El estado («Disponible», «Próximamente») va sobre el borde de arriba, como el título de una ficha. El medallón también, salvo en pantalla ancha, donde sigue sobre el hilo junto al nombre.
- La línea vive en `GreenThread.tsx` (`data-thread="frame"`); en CSS solo queda el aire entre la línea y el contenido. En celular nada invade ya el margen: por ahí pasa la línea.

### El cuadro de cada paso, en tinta (16-11-2026)

El dueño: «que esos cuadros tengan más resalte… llamativo pero elegante», en los cinco pasos.

- La hoja de los pasos 2 a 5 pasa del papel arena al azul de la marca, con las tarjetas blancas encima, una sombra debajo y un filo fino. Una luz verde en la esquina si el paso ya se puede empezar; azul y con borde punteado si está por llegar. En Migratorio, el volumen lo llevan sus dos carpetas.
- Cuando el hilo está en un paso, su hoja se alza, toma un filo verde y la cruza un brillo, una sola vez. Nada más se mueve.
- Probado y descartado ese día por exagerado («parece ya hasta chusco»): una ola de color que llenaba el recuadro, cuentas de luz por el borde y la figura que saltaba. También se le ofrecieron una hoja blanca con luces de color y el papel arena con relieve; eligió la tinta.

## Black Friday 2026 (19-11-2026)

50 % en los honorarios, solo el viernes 27 de noviembre (hora de Utah). Fechas y reglas en `lib/black-friday.ts`; el sábado 28 el anuncio desaparece solo.

- Referencia del dueño: una etiqueta de neón rojo «BLACK FRIDAY». Lo nuestro: el mismo letrero en el verde del hilo, como foto (`public/contygo/v8/black-friday-neon.webp`, hecha con Codex).
- Piezas: la franja de arriba, la placa que cuelga en la foto del hero («Faltan 8 días»), el cartel grande con cuenta atrás bajo las cifras y la etiqueta «−50 %» en cada servicio con precio y en la tarjeta del Club.
- Descartado: una etiqueta plana en cuatro colores («sé mucho más creativo… más detallista») y, de la segunda tanda, la etiqueta con cinta de raso, el cartel con sello y las cintas de precinto (guardados en un stash: «Black Friday · los cuatro carteles…»).
- La landing solo anuncia: el descuento lo aplican contygo.app y el Club al cobrar.

## «¿Cómo te ayudamos hoy?»: tres productos, tres colores, y se revelan al bajar (20-11-2026)

El dueño pidió que un producto se distinga del otro («actualmente no se nota la diferencia») y menos texto. De cuatro composiciones eligió las pestañas y pidió que «mientras se hace scroll vaya cambiando de producto, o sea, vaya revelándose».

- **Un color y una ilustración por producto:** verde, Servicios; azul noche, ContyGo Club; papel claro con un toque de verde, Sesión con Henry. Solo colores de la marca: un ámbar para la sesión se probó y el dueño lo quitó («no va en el diseño de la marca»). Las ilustraciones (`public/contygo/v8/producto-*.webp`) se hicieron para esto, en la arcilla de los dibujos de los servicios.
- **Cuatro datos por producto:** nombre, una frase, un dato (la píldora) y su botón. Se quitó el párrafo.
- **Al bajar, la sección se queda quieta** y la hoja del siguiente producto sube sobre la anterior, al ritmo del dedo; la de abajo se atenúa. Las pestañas marcan cuál se ve y, al tocarlas, llevan a ese producto.
- **En el celular** el título se va y las pestañas quedan bajo la cabecera; la hoja termina encima del botón del asistente. **En pantalla ancha** se queda todo, centrado.
- **Pantalla muy baja** (celular acostado): nada se fija; las pestañas cambian el producto al tocarlas. **Con «reducir movimiento»** el cambio es un fundido.
- Las otras tres composiciones (portadas, mosaico, baraja) están en un stash: «Productos · las cuatro composiciones…».
- **Pantalla alta (21-11-2026):** la hoja dejaba un hueco en blanco debajo («podrían llenarlo… sé creativo»). Desde 780 px de alto en el celular y la tableta (800 en escritorio) cada hoja usa el alto y asoma lo que hay dentro (`.peek` en `HelpWays`), solo con datos que la página ya da: los tres trámites más pedidos con su precio en vivo, el programa de la semana del Club y los tres pasos de la sesión. El programa es el de la página del propio Club (leída el 21-11-2026): lunes y jueves, Paso a Paso con Henry; martes, Inglés que Abre Puertas; miércoles, La Ruta del Inmigrante. La primera versión encendía cuatro días bajo «Sesiones en vivo con Henry» y el dueño la hizo quitar: Henry no está todos los días. En pantallas más bajas no sale y la hoja queda como estaba.

## Paso 1 por tramos: los servicios migratorios segmentados por tipo (20-11-2026, en elección)

El dueño pidió segmentar los servicios por tipo, «siguiendo el concepto de la ruta», en cuatro diseños para elegir. Sus cinco tipos, en su orden: autoservicio y bajo costo, costo medio, masivos, premium y alto costo (`lib/contygo-tiers.ts`).

- **Cinco tramos, y el color baja con la ruta:** papel claro, verde, azul, azul noche y tinta. Solo colores de la marca. Cada tramo tiene su escena de arcilla (`public/contygo/v8/escena-*.webp`, 21-11-2026): personas con los mismos objetos de los íconos de sus servicios, para que se entienda qué ofrece (el dueño pidió imágenes «más creativas y mucho más claras en lo que estamos proponiendo»). Hechas con Codex, con los íconos del tramo como referencia.
- **Composición elegida: las paradas** («me gusta el 3»). Las otras tres (estaciones, escalera, carteles) están en un stash: «Tramos · las cuatro composiciones…».
- **Con control de scroll, como los productos:** la sección se queda quieta mientras se baja; la barra de paradas marca por cuál se va (y una línea verde se llena con el dedo), el tramo siguiente llega y sus servicios se abren uno tras otro. Si un tramo tiene más servicios de los que caben (masivos en el celular), su lista sube bajo la portada a la velocidad del dedo. Tocar una parada lleva a su tramo. En un celular acostado no se fija nada: es la lista de los cinco.
- **Efecto del cambio de tramo: el barrido** («me gusta la 2», 21-11-2026): el color del tramo que llega cruza la hoja en diagonal, con un filo de luz. Los otros tres (hoja, vía, portada) están en un stash: «Tramos con scroll · los cuatro efectos…». El interruptor de desarrollo solo cambia entre «Hoy» (la página publicada) y «Tramos».
- **Las filas de servicio son boletos de la ruta (21-11-2026):** con las escenas en las portadas el dueño sintió que «los servicios no resaltan tanto». De cuatro diseños le gustaron dos («el 2 y el 4») y pidió filas más grandes, que aprovechen el alto de la pantalla y digan «al menos de qué trata un poco». Cada servicio es un boleto: dibujo, nombre grande y una línea de qué trata (`TIER_BLURBS` en `lib/contygo-tiers.ts`, condensada de la descripción del catálogo, sin promesas); pasada la línea de corte, el talón del color del tramo con el precio. Espera bajo una franja de ese color que se barre al abrirse, como llega el tramo. En pantallas altas las filas crecen (hasta ~150 px) y la portada toma el resto. Las cuatro propuestas están en un stash: «Tramos · las cuatro propuestas de filas…».
- **Los tramos ocupan el lugar de la vitrina de favoritos y de la carpeta de trámites.** La licencia de conducir sigue en su carpeta, debajo.
- **Servicios que el dueño nombró y no están en el catálogo** (pago de anualidades, cambio de estatus, EB-2, petición familiar): sin precio ni guía; su fila escribe al equipo por WhatsApp. No se inventa nada.
- **Mientras no elija,** la página publicada sigue con la vitrina y las carpetas (opción «A»).

## La ruta con el lenguaje de los tramos (21-11-2026)

El dueño: la sección «Tu ruta, paso a paso» «no encaja con las nuevas estructuras y no se nota lo que tratamos de transmitir»; quiere que la persona entienda qué es la ruta «y luego darle paso a los servicios», y que Finanzas, Certificaciones y los demás pasos tengan «su diseño como el de migratorio para tener coherencia visual» (`RouteSheets.tsx`).

- **De cuatro presentaciones le gustaron dos cosas y pidió mezclarlas:** «lo de la ruta del primero, ese detalle» (la línea punteada que va de un paso a otro, a un lado y al otro) y la clasificación de los pasos en hojas. Las cuatro (camino, escalera, pase, nada) están en un stash: «Ruta · las cuatro presentaciones…».
- **La presentación es un cartel** en el azul de la marca (también en el tema claro): el título, la frase y el mapa de la ruta, con las cinco paradas sobre la línea punteada, cada una con su escena, su frase y si ya está disponible; aparecen una tras otra al llegar. La primera versión, solo el título con pastillas, le pareció «muy simple».
- **Cada paso es una parada de la ruta:** su número va sobre la línea punteada, que llega desde el paso anterior cruzando al otro lado. Los pasos impares paran a la izquierda y los pares a la derecha, y su hoja se compone hacia ese lado. El hilo verde sigue dibujando el recuadro de cada paso al pasar (se probó sin él y, en escritorio, «la línea no sigue el camino de los servicios, solo aparece en el costado izquierdo»); el número de la parada va sobre ese borde.
- **Cada paso es una hoja como las de los tramos:** portada de su color con su escena de arcilla (`public/contygo/v8/ruta-*.webp`, hechas con Codex con los íconos del paso como referencia) y, debajo, sus servicios como boletos. Lo que está por llegar va en boletos en contorno («Próximamente», «Primero en llegar»), sin precio ni promesa. El paso 1 lleva solo la portada; debajo siguen sus tramos.
- **La hoja del paso 1 lleva dos boletos, «lo que viene con tu estatus»:** el permiso de trabajo (antes un banner al pie del paso) y la licencia de conducir, del aliado SG Services Group (antes una carpeta; su boleto escribe al equipo, y debajo van su nota y el enlace al ITIN). Sueltos al pie del paso «están separando y estorban». En esta versión el paso 1 ya no usa `ServiceShowcase`: si vuelve un servicio de temporada (la lotería), hay que darle su lugar aquí.
- **Los efectos son los de Migratorio, al ritmo del dedo:** la línea se dibuja hasta la parada y su número se asienta; el color del paso barre la hoja en diagonal con su filo de luz, desde el lado de su parada; la escena entra con ella; los boletos se abren con su franja, y después llegan, uno tras otro, lo que viene, los pasos de «Así funcionará» y los botones.
- **El color de cada paso es el de su lugar en la ruta,** los mismos cinco de los tramos: papel claro, verde, azul, azul noche y tinta.
- **Los textos son los de `lib/contygo-route.ts`.** Solo se añadió una línea a ITIN, Impuestos y LLC (`TIER_BLURBS`), condensada de su descripción del catálogo.
- **Mientras no pida publicarlo,** la página publicada sigue como estaba (interruptor «Hoy / Nueva», solo en desarrollo).

## El hero, vivo (21-11-2026, en revisión)

El dueño: «quiero que se sienta viva… me gusta la imagen de la chica pero me gustaría que también muestre el celular… más imágenes que pasen la una y la otra y se sienta como un video corto de 3 o 5 segundos… ella mira y luego muestra la pantalla, y en esta debe estar el logo y la plataforma de ContyGo bien diseñado», en el celular y en escritorio; y la franja de cifras, «horrible, ordinario» (`HeroStory.tsx`).

- **Tres fotos de la misma escena, en bucle** (unos 9 segundos): mira su celular, levanta la mirada y lo muestra a la cámara. Las dos nuevas se hicieron con Codex a partir de la foto del hero de cada tema, con la cinta en su sitio (`public/contygo/v8/hero-{claro,oscuro}-{2,3}.webp`). La primera foto sigue siendo la de siempre: de su cinta sale el hilo de la página.
- **La pantalla del teléfono es la app dibujada en código,** no parte de la foto: nítida a cualquier tamaño. Se coloca sobre el teléfono con la perspectiva de la foto (sus cuatro esquinas se midieron sobre una pantalla azul lisa, que luego se pintó de tinta). Primero el símbolo y el logo; luego un trámite de ejemplo que avanza («Hola, Ana», Permiso de trabajo, paso 3 de 4, un aviso de Soporte). A media escena la pantalla sale del teléfono hacia quien mira, para que se lea también en un celular. Es una ilustración con datos de ejemplo.
- **En el celular la foto ocupa más** (casi cuadrada), y el letrero de Black Friday se achica para no taparle la cara. El botón «Empezar mi ruta» queda algo más abajo que antes.
- **Las cifras son un rótulo que cambia** (`HeroCaption`), como el de una película: una cifra a la vez, con las mismas palabras de antes. En el celular va sobre el pie de la foto; en pantalla ancha, en la franja bajo el hero, al pie de la foto.
- **El hilo verde pasa bajo el hero como siempre** (`HeroLane`, `data-thread="facts"`): sale de la cinta, corre por esa franja hasta el margen y baja. Al quitar la franja de cifras se quedó un rato sin ese punto y cruzaba la página por el medio: «se ve pésimo… quiero que siga estando la ruta de la línea verde como estaba antes». Cualquier cambio bajo el hero tiene que conservar un elemento con `data-thread="facts"`.
- **Una bandera de Estados Unidos flamea junto al titular** (`HeroFlag`, pedido del dueño): la bandera exacta, dibujada en un lienzo, con la onda de la tela y su brillo de satén. Sus colores son los de la bandera, no los de la marca. Se probó antes como boleto de la ruta en tinta: «no me gusta». Ya no cuentan desde cero (se llegaba a ver «+0» y «0 %»).
- **El titular, «más cinematográfico»:** entra línea por línea desde detrás de su borde, enfocándose; su tinta va del azul noche al azul de la marca; «ContyGo.» lleva el brillo de satén de la cinta, que lo recorre despacio; lo demás llega después, en calma. Detrás del hero, dos resplandores (verde y azul) se mueven muy lento, y el aura detrás de ella respira. Las palabras del titular no cambian.
- **Menos cosas (21-11-2026):** el dueño lo sintió «muy cargado… hay cosas que no quiero que vayan», sin decir cuáles. El hero arranca sin las tres piezas que él no pidió: el rótulo de cifras, la pantalla que sale del teléfono (la app queda dentro del teléfono) y las luces de fondo. Un panel solo de desarrollo («Hero: quitar o poner», `useHeroParts`) apaga y enciende cada pieza (también el letrero de Black Friday, la bandera, el símbolo y las tres comprobaciones) para que él decida viéndolo; lo que elija se deja fijo y el panel se quita.
- **Con «reducir movimiento»** no hay secuencia: queda la tercera foto con la app ya abierta.
- **Mientras no pida publicarlo,** la página publicada sigue con su foto única y su franja (`useFresh`, el mismo interruptor «Hoy / Nueva» de la ruta).

## «De la mano de Henry Orellana» (21-11-2026, en revisión)

Al final de todos los servicios y antes de «Así funciona cada trámite» (`HenryHand.tsx`). El dueño: «algo como "de la mano del asesor acreditado Henry Orellana" y una imagen de Henry como CEO… que se vea bien y corto».

- **Una hoja en tinta,** como el cartel que abre la ruta: la ruta empieza y termina en el azul de la marca. A un lado, su foto; al otro, el título, lo que es, una frase suya, el enlace a su registro y el aviso de que no es abogado.
- **El título dice «consultor de inmigración registrado en Utah», no «asesor acreditado».** En inmigración, «acreditado» nombra a los representantes que acredita el Departamento de Justicia; Henry no lo es y no puede dar asesoría legal. Si el dueño tiene otra acreditación que quiera nombrar, hay que ver el documento antes de escribirla.
- **La foto es suya,** de su sesión de estudio (proyecto «CARPETA DE PROYECTO AUTOMATIZADO DE IMAGENES PARA REDES», `motor-contygo/referencias/henry/840.jpg`): recortada, sin retoque (`public/contygo/v8/henry-ceo.webp`). Hay 115 fotos más ahí, con traje gris, traje azul y camiseta.
- **«CEO de ContyGo»** es como lo nombró el dueño. La frase «No enseño una ruta que leí. Enseño la que recorrí» es de él, de la página de su Club.
- **«ContyGo está hecho con su experiencia. Cada proceso y cada automatización de la plataforma siguen la forma en que Henry resolvió sus propios trámites.»** El dueño pidió decirlo «en pocas palabras y claras». Habla de lo que él hizo; no promete un resultado a quien lee.
- **La foto llega con el barrido en diagonal** de las hojas, al ritmo del dedo.

## El sonido de la marca (21-11-2026)

El dueño compuso un sonido («sonido para landing.wav»: casi 4 segundos, una subida de notas y un acorde que se apaga) y pidió ponerlo en la landing, como el arranque de una Mac (`brandSound.ts`).

- **Suena entero y en un solo lugar:** al tocar «Empezar mi ruta». Nunca suena solo.
- **Lo que se probó y no quedó:** su acorde final, corto, al abrir cada servicio y al entrar al Club o a la agenda de Henry; y solo su subida de notas («el tututuru»), sin el final. Al probarlo: «no tiene sentido… no me gusta». Eligió volver al sonido completo, solo en ese botón.
- **Se puede silenciar:** la primera vez que suena sale un aviso («Sonido activado · Silenciar») y en el pie de la página hay un interruptor; el silencio se recuerda. En el iPhone respeta el interruptor de silencio.
- **Archivos** (`public/contygo/audio/marca.*`): AAC, y WAV para los navegadores que no leen AAC. Suena quien lleva `data-sound`.

## Sin «Claro desde el principio. Nada escondido.» (21-11-2026)

El dueño pidió quitar la sección `#respaldo` (el contrato de ejemplo con sus tres cláusulas). Después de «Tu expediente» sigue el registro de Utah y luego las preguntas.

- Con ella se fue de la landing el compromiso de reembolso de `CONTYGO_COMMERCIAL_OFFER.guarantee` («Tu tiempo importa. Nuestro compromiso también.»): ya no se muestra en ninguna parte de la portada. La pregunta «¿ContyGo garantiza la aprobación de mi trámite?» sigue remitiendo al contrato.
- «Somos consultores, no abogados» estaba ahí; el aviso sigue junto al nombre de Henry (su sección, el registro, los tramos y el pie).
- Sus estilos (`.backing`, `.contract*`, `.clause*`) quedaron en `ContygoLanding.module.css` sin uso: se quitan junto con la página anterior.

## «Tu expediente, conectado», como un recorrido (21-11-2026)

El dueño pidió rediseñarla: «mucho más creativo y profesional y claro» (`PlatformTour.tsx`). Antes era un teléfono quieto junto a una lista de tres frases, sin nada que las uniera.

- **El teléfono muestra una cosa a la vez, y la frase que se lee es la de esa cosa:** tus documentos (uno termina de subir), el recorrido de tu trámite (avanza) y Soporte (te escribe). La parte de la app que se mira lleva un aro verde y el resto se aparta (`AppPhone`, `focus`).
- **Pasa solo, despacio (4,8 s cada momento),** mientras la sección está en pantalla; al tocar un momento, se queda en él. Con «reducir movimiento» no pasa solo.
- **En un celular,** el teléfono entero no cabe junto a su explicación: se ve por una ventana, con la app ampliada para que se lea, que se desplaza hasta la parte que toca. Debajo, tres botones con su número y la frase del encendido.
- **En pantalla ancha,** el teléfono entero a un lado y las tres frases al otro, todas a la vista; la encendida, en su hoja, con una línea que marca cuánto le queda.
- **Las frases son las que la sección ya tenía.** La app es una ilustración con datos de ejemplo, y lo dice.
- **El hilo verde sigue pasando por detrás del teléfono:** `data-thread="platform"` en la sección y `"phone"` en la ventana.

## Felicitaciones: en el panel de Henry, para mostrarlas en vivo (21-11-2026, sin publicar)

El dueño pidió primero una sección en la landing («un dashboard donde Henry pueda enseñar cuántas personas están siendo aprobadas…», «con todo e imágenes… como una sección de felicitaciones») y, al verla, la cambió de sitio: **«que no salga en la página principal, sino que esté en el dashboard de Henry y que él pueda enseñarlo cuando él quiera, ya que quiere mostrarlo en un live»**. La landing no lleva nada de esto.

- **Lo que ya existía (de la web anterior, USA Latino Prime):** `/califica`, `/api/reviews` (guarda «pendiente» en Supabase, tabla `ulp_reviews`) y `/admin` (Henry aprueba o rechaza). En producción (proyecto `contygo` de Vercel) no hay ni almacén ni clave del panel: `/api/reviews` y `/api/admin/login` responden `not_configured`. De aprobaciones no había ningún dato: `clientsServed` (+500) son clientes atendidos, no aprobados.
- **`/califica` es «Cuéntanos cómo te fue»** (`ShareStory.tsx`), con el aspecto de ContyGo: «Me aprobaron mi trámite» o «Quiero contar mi experiencia», estrellas, nombre (vale nombre e inicial), trámite, desde dónde, mensaje y una foto opcional. Lo usa el cliente con el enlace que le mande Henry («Copiar enlace para clientes», en su panel) o Henry mismo, con el permiso del cliente («Subir una felicitación»). La casilla de permiso nombra las transmisiones en vivo.
- **La foto es lo delicado** (suele ser la de una aprobación, con número A, fecha de nacimiento y dirección). Antes de salir del teléfono se reduce (1400 px) y la persona tapa lo que quiera arrastrando el dedo; se envía ya tapada. El servidor solo admite JPEG de hasta 1,5 MB, le quita los datos ocultos (EXIF: lugar, cámara; `lib/review-photo.ts`) y la rechaza sin la casilla de permiso. Nada se muestra hasta que Henry la aprueba, y su panel le recuerda abrir la foto en grande antes.
- **En el panel** (`/admin` → Reseñas): cada felicitación con su foto, «Aprobar» / «Rechazar» / «Quitar de la presentación», y el botón **«Presentar en vivo»**.
- **La presentación** (`/admin/felicitaciones`, `CongratsShow.tsx`): pantalla entera en la tinta de la marca, solo con la sesión del dueño (lee `/api/admin/reviews?status=approved`; no hay lista pública). Dos modos: **«Una por una»** (portada «Aprobados, uno por uno.» con la cuenta en cifras de paletas; luego cada felicitación ocupa la pantalla, con su foto entera, el sello «Aprobado», estrellas, mensaje, nombre, trámite y lugar; pasa sola cada 9 s; flechas del teclado, barra para pausar) y **«Muro»** (todas, con el tablero por servicio). De pie (live desde el teléfono) la foto va arriba; apaisada (compartir pantalla), a un lado. Los mandos se esconden solos a los 3 s. El texto largo se compone más pequeño para que quepa.
- **Las cifras:** las que el dueño confirme (`CONTYGO_RESULTS.verified`: quién, cuándo y con qué respaldo) o, si no, la cuenta de las aprobaciones que los propios clientes compartieron, a partir de cinco (`BOARD_FROM`), diciéndolo. La pantalla lleva siempre: «Cada caso es distinto: un resultado anterior no garantiza el tuyo. La decisión es de la autoridad.» (lo que se enseña en un live es publicidad).
- **Sin datos inventados:** los de EJEMPLO solo salen en desarrollo, bajo una marca que lo dice, cuando aún no hay nada aprobado. Una prueba vigila que nada de esto llegue a la landing.
- **Dónde se guarda (22-11-2026):** en un almacén **privado** de Vercel Blob del proyecto `contygo` (`contygo-felicitaciones`, conectado solo a producción; `BLOB_READ_WRITE_TOKEN`), sin base de datos: cada felicitación es un JSON (`felicitaciones/historias/<id>.json`) y su foto, un JPEG al lado (`felicitaciones/fotos/<id>.jpg`). Nada tiene dirección pública: la foto sale por `/api/admin/reviews/<id>/photo`, que pide la sesión del dueño (`lib/reviews.ts`). Se pensó en Supabase (el código venía de ahí), pero su plan gratuito está deshabilitado para la cuenta de Vercel de Henry y el dueño solo aprobó un almacén sin costo.
- **La clave del panel:** `ADMIN_PASSWORD` en Vercel (producción), creada el 22-11-2026 y entregada al dueño. Sin la base del CRM (Supabase, sin conectar), el panel abre directamente en «Reseñas»; sus otras pestañas no tienen datos.
- **Para probar en local:** sin almacén, en desarrollo se guarda en `.felicitaciones-local/` (fuera de git). Basta arrancar con `ADMIN_PASSWORD=prueba`.
- **Queda:** `/admin` sigue con el aspecto de la web anterior; `components/reviews/RateForm.tsx` ya no se usa; el freno a envíos repetidos vive en memoria (es un freno, no un muro); la primera felicitación real en producción la envía el dueño (no se escribieron datos de prueba en el almacén real).

## El celular de «Tu expediente, conectado», en el teléfono (22-11-2026)

El dueño: «me gustaría que el celular tenga mejores efectos para la versión mobile, debe de verse mucho mejor y funcional para el modo mobile. Usa más tu creatividad». En el teléfono la sección era una ventana recortada sobre la app, que cambiaba sola: no se veía nunca el celular entero y los botones flotantes de la página lo tapaban (`PlatformTour.tsx`).

- **Ahora el dedo lo recorre:** la sección se queda quieta (como los tramos y los productos, que el dueño eligió así) y lo que pasa en pantalla sigue al scroll: primero el teléfono entero, ladeado, con su sombra; luego sus tres partes. Arriba, los tres botones (dicen por dónde va y llevan a cada parte); debajo, la frase de esa parte; y el teléfono ocupa el resto, a todo el ancho. El pie de la escena queda libre: ahí se posa el botón del asistente.
- **El efecto es una cámara:** se acerca a cada parte de la app y pasa de una a otra; el teléfono se endereza al acercarse. Se ofrecieron tres en la página local (cámara, una lupa de cristal que recorría el teléfono y tres ventanas que se pasaban de lado); el dueño: **«la cámara me gustó mucho»**. Los otros dos se quitaron del código (quedan en el historial de la sesión, no en git).
- Un destello cruza la escena cada vez que llega una parte; nada más se mueve por su cuenta mientras el dedo manda.
- **Sin quedarse quieta** (pantalla muy baja o «reducir movimiento»): los botones cambian la parte y la cámara va sola.
- **Escritorio: igual que antes** (el teléfono entero a un lado y las tres frases al otro).
- **El hilo verde:** en el teléfono su ancla es `.anchor` (no se queda quieta con la sección); en escritorio, el teléfono. `GreenThread` toma, de las anclas con el mismo nombre, la que está en pantalla. Comprobado: en escritorio el hilo es idéntico al de antes.
- Medidas de la app dentro del teléfono (para la cámara): documentos al 69 % de su alto, recorrido al 39 %, Soporte al 10 %; la parte más alta ocupa el 30,6 %. Si cambia `AppPhone`, hay que volver a medirlas (`MOMENTS`).

## El asistente de autoservicio: el contrato dentro de la conversación (22-11-2026, sin publicar)

El dueño: «"Preguntar también es avanzar" lo vamos a cambiar… tenemos un chat que también sabe vender… puede ayudar al usuario a crear su contrato rápidamente… que pueda mostrar los videos de cada servicio… la idea es hacer el producto de autoservicio de la landing, debe de verse y sentirse único, personalizado, que el usuario pueda escuchar lo que tiene que hacer si así lo desea… un sistema de autocompletado de contrato para que al usuario se le haga rápido y fácil de hacerlo desde la web». Él comisiona por cada contrato firmado sin pasar por una persona. De siete propuestas, las aprobó todas: «me gustan todas tus recomendaciones, haz los 7».

1. **El contrato, dentro del chat** (`LandingChat.tsx`): «Llenar mi contrato aquí» ya no salta a otra pantalla. Se abre en la conversación la ficha de siempre (`ContractCheckout`: sus pasos, su voz, su código y su firma, sin reescribir nada de su lógica) con las respuestas ya puestas, y a su lado **la hoja del contrato se llena sola** (`ContractSheet`): servicio, a nombre de, contacto, dirección, plan, código y firma; cada dato que llega se escribe y gana su check, y al final, el sello. En el teléfono la hoja es una línea que se abre; en pantalla ancha el chat crece y la hoja va a su lado. Una duda a mitad del contrato se responde encima, sin mover la ficha. (Un servicio con dos versiones sigue abriendo su selector en la guía.)
2. **La sección** (`AssistantDoor.tsx`, donde estaba «Preguntar también es avanzar»; conserva `id="preguntas"` y `data-thread="faq"`): «Dime qué necesitas. Lo armamos aquí.» Una escena en tinta enseña una conversación de ejemplo y su contrato llenándose (marcado «Ejemplo»), y se empieza de tres maneras: escribir o dictar el caso, tocar una necesidad, o «Prefiero que me lo lea en voz alta». Las preguntas aprobadas siguen, como botones: las responde el asistente y su respuesta termina en «¿Vemos cuál es tu trámite?». La lista anterior terminaba en «Escríbele al equipo».
3. **Los vídeos, en el chat:** cada servicio propuesto lleva «Ver el vídeo aquí» (el del servicio y «Cómo se hace en la app», con subtítulos) y «Ya lo vi, quiero mi contrato».
4. **Escuchar y dictar:** un altavoz en la cabecera lee en voz alta cada respuesta (`ChatVoice`, la voz de la guía: `/api/agent/visa-live-speech`); apagado hasta que la persona lo enciende, y se carga solo entonces. El micrófono dicta en la caja donde el navegador lo permite (no en todos); la persona lee lo que se oyó y lo envía.
5. **Personalizado:** con el nombre escrito, la cabecera dice «Ana, tu contrato» y el paso en que va. Lo que queda a medias se recuerda **48 horas, solo en ese aparato** (`assistantBus.ts`): al volver, «Seguimos donde quedaste, Ana» y «Continuar mi contrato»; «Empezar de nuevo» lo borra. Lo escrito en la ficha vive en la pestaña, como antes.
6. **Invitaciones:** el botón del pie dice «Haz tu contrato aquí» y abre el asistente; bajo los servicios, «¿No sabes cuál es el tuyo?»; la página lo abre con lo que la persona ya dijo (`openAssistant`). Las tarjetas de servicio y el final de sus vídeos siguen llevando a la ficha de la guía (la misma ficha, sin la hoja al lado): no se cambió ese recorrido.
7. **La marca para contar:** cada contrato lleva cómo se hizo en `attribution.utm.utm_via`: `asistente-web` (en el chat) o `ficha-web` (en la guía). El servidor ya dejaba pasar las claves `utm_*`. Falta comprobar en x-legal dónde se lee.

- **La persona, a un toque pero en una línea:** dentro del chat, «Prefiero que me atienda una persona» ya no es una tarjeta. Los casos que ContyGo no acepta en línea siguen yendo a una persona, y la ficha conserva su «Terminar con un asesor».
- **No se dijo «en 3 minutos»** (propuesto en un principio): nadie ha medido cuánto tarda; la página dice «paso a paso».
- **Lo que no cambia:** el asistente no dice si alguien califica ni da asesoría legal; los precios que dice son los publicados.
- Probado en local con la plataforma simulada (ningún contrato real): de la necesidad al contrato en el chat, en teléfono y escritorio; el vídeo; seguir tras recargar; empezar de nuevo; una pregunta frecuente con voz; una duda con el contrato abierto.

### Segunda vuelta del mismo día: mejor estructura y un botón que lo diga

El dueño, al verlo: «¿puedes mejorar mucho más el diseño? quiero que esté mejor estructurado. Además el tema del icono flotante me gusta, pero mejoremos el diseño o que llame más la atención, para que el usuario que entre sepa que puede hacer su contrato él mismo y en menos de 3 minutos».

- **«En menos de 3 minutos» es su frase** y ahora es la promesa de la sección, del botón flotante, del botón del pie y del saludo del chat. Nadie lo ha medido con clientes reales: vive en una sola constante (`CONTRACT_TIME`, `lib/agent/landing-chat-ui.ts`) para cambiarlo si la medida dice otra cosa. Se le avisó al dueño.
- **La sección, en cuatro bloques con un orden** (`AssistantDoor`): 1) la promesa («Haz tu contrato tú mismo. En menos de 3 minutos.») y un solo botón principal, «Empezar mi contrato», con «Prefiero que me lo lea en voz alta» al lado; 2) cómo funciona, en tres pasos numerados (es una secuencia de verdad) que se encienden al compás del ejemplo; 3) por dónde empezar: las cinco necesidades en una cuadrícula y «O cuéntamelo con tus palabras»; 4) las preguntas de siempre, en una fila que se desliza. La primera versión apilaba seis cosas del mismo peso.
- **El botón flotante dice para qué es:** «Haz tu contrato tú mismo · En menos de 3 minutos», con un reloj; una luz lo cruza cada pocos segundos. Donde no caben las palabras (con la barra verde del pie, que dice lo mismo), queda el símbolo con «3 min». Se ofrecieron tres aspectos (píldora verde; el símbolo como un contrato pequeño que se llena; la promesa girando alrededor del símbolo, como un sello). El dueño: **«me gusta la 1»**: quedó la píldora y los otros dos se quitaron del código.

### Dónde va la sección (22-11-2026)

El dueño, tras elegir el botón: «dime dónde crees que sea el lugar adecuado para mover esta sección». Estaba al final, tras cinco secciones largas (dos de ellas se quedan quietas mientras se recorren): ahí llega poca gente. Se partió en dos:

- **Arriba, justo bajo el hero (y la franja de Black Friday), antes de «¿Cómo te ayudamos hoy?»:** la promesa, el botón «Empezar mi contrato» y cómo funciona en tres pasos con su ejemplo (`AssistantDoor`, `id="contrato"`). Es lo primero que ve quien baja: qué puede hacer aquí y cuánto tarda.
- **Al final, donde ya estaba:** «¿Listo? Tu contrato, en menos de 3 minutos.», las cinco necesidades, «O cuéntamelo con tus palabras» y las preguntas de siempre (`AssistantStart`). Conserva `id="preguntas"` (el menú «Preguntas» sigue llevando ahí) y `data-thread="faq"`: el hilo verde no cambia de recorrido.
- Propuesto y puesto en la página local para que el dueño lo vea; pendiente de su visto bueno.

## Henry en el hero, los servicios más pedidos primero y la voz a la vista (22-11-2026, sin publicar)

El dueño, tras publicarse el asistente: «quiero cambiar la figura de la chica por Henry en el hero con las mismas poses, pero viste a Henry de tal forma que combine su ropa tanto con el modo noche y modo día; además, en el autoservicio de 3 minutos los que deben de aparecer primero son Visa Juvenil, Apelación ante la BIA y Reforzamiento de asilo, ya que son nuestros servicios más utilizados; además el botón para que el usuario invoque a la voz del chat debe de ser muy visible, y apenas el cliente entra este debe de enfocarse para que sea lo primero que active».

- **Henry en el hero** (`HeroStory.tsx`, `public/contygo/v8/hero-henry-{claro,oscuro}-{1,2,3}.webp`): las mismas tres poses (mira el celular, levanta la mirada, lo muestra a la cámara), en los dos temas. Hechas con Codex a partir de las fotos de la modelo y de tres retratos de estudio de Henry (`motor-contygo/referencias/henry`: 840, 852 y 908). Ropa: blazer verde bosque sobre camisa blanca de cuello abierto, sin corbata; se despega del fondo blanco y del azul marino. Una sola toma por foto y las seis sirvieron. La cinta sale por el mismo punto (claro .1746, oscuro .1754) y la pantalla del teléfono se volvió a medir (`henryframes.cjs`, en el scratchpad de la sesión). El letrero de Black Friday es algo más pequeño en el teléfono para no taparle la cara. **Son imágenes generadas de una persona real: Henry debe verlas y aprobarlas antes de publicarse.** Las fotos de la modelo siguen en `public/contygo`.
- **Los más pedidos, primero** (`LANDING_NEEDS`, `top: true`): Visa Juvenil, Apelación ante la BIA y Reforzamiento de asilo abren la lista del asistente («Los más pedidos», con borde verde) y la del final de la página (tres filas en tinta, con su dibujo y para quién es); después, «Otros trámites». «Para mi hijo menor» pasó a «Residencia del menor» (I-360 e I-485), porque la Visa Juvenil ya va arriba. El ejemplo de la sección es ahora una Visa Juvenil.
- **La voz, a la vista:** bajo la cabecera del chat, una barra en tinta con el altavoz en verde, «Escúchame en voz alta · Toca aquí y te leo cada paso» y un botón «Activar» (antes era un icono pequeño). Al abrir el chat toma el foco y, unos segundos, un halo y unas ondas la señalan. Encendida, se pone verde («Te lo estoy leyendo en voz alta · Apagar») y lee el saludo y cada mensaje. No puede sonar sola sin un toque: los navegadores no lo permiten. **Costo:** cada mensaje leído es una llamada a la voz de Gemini, la misma cuenta prepagada del asistente en vivo; si la mayoría la enciende, el gasto sube (conviene la recarga automática).
- **La barra de voz se repliega** (mismo día; el dueño: «que cuando se selecciona la voz… se oculte, ya que ocupa mucho espacio; que se repliegue a un botón más pequeño»): en cuanto se enciende la voz o empieza la conversación, la barra desaparece y queda un botón pequeño en la cabecera (un altavoz; verde mientras la voz está encendida, con «Oír»/«Voz» al lado en pantalla ancha). No vuelve a desplegarse.

## Black Friday: cómo se vende (22-11-2026, sin publicar)

- El dueño pidió primero presentar los precios de hoy como si ya llevaran un 50 % de descuento, sin bajarlos, para subirlos después un 25–40 % («esa es mi estrategia de lanzamiento»). **No se hizo:** anunciar un 50 % sobre precios que no bajan es un descuento ficticio. Se le ofreció un «precio de lanzamiento» con el ahorro real frente al precio futuro; eligió dejar el 50 % real.
- Después pidió cambiar el mensaje: «50 % solo hasta el viernes 27 de noviembre», «Solo quedan 4 días, aprovecha las promociones; luego los precios volverán a como eran». Hecho en local (`lib/black-friday.ts`, `BlackFriday.tsx`): la franja dice «50% solo hasta el viernes 27»; la placa del hero, «Quedan N días» / «Termina mañana» / «Último día»; el cartel, «Solo hasta el viernes 27 de noviembre», «Quedan N días. Aprovecha: después, los precios vuelven a los de siempre.» y la cuenta atrás «Termina en» hasta el final del viernes (hora de Utah); la etiqueta de cada tarjeta, «−50% hasta el viernes».
- **No se publicó (23-11-2026):** el dueño pidió «sube todo», pero ese día la plataforma publicaba los precios normales (permiso de trabajo $120, Visa Juvenil $3,500, apelación $700), así que anunciar el 50 % como ya disponible habría sido falso. El cambio quedó en un stash («Black Friday «50 % solo hasta el viernes, ya activo»…») y la web sigue diciendo «50 % solo el viernes 27».
- **Condición para publicarlo:** que contygo.app y el Club cobren de verdad la mitad desde ese momento. La landing no aplica el descuento ni divide precios: muestra el que publique la plataforma. Si la plataforma solo cobra la mitad el viernes, este texto no es verdad antes y no debe subirse.

## La demostración del proceso (23-11-2026, sin publicar)

El dueño, sobre la escena de «Haz tu contrato tú mismo»: «ese vídeo no muestra nada de lo que realmente es el proceso. Construye algo que resuma todo el proceso rápidamente, para que la primera impresión del usuario sea lo fácil que es usarlo y hacer un contrato… sé súper creativo». La escena era una conversación inventada junto a una hoja que se llenaba.

- **Ahora es el recorrido de verdad, contado como una historia del celular** (`ProcessReel.tsx`): un teléfono con la pantalla del asistente y, arriba, cinco barras que se llenan (una por paso). En cada paso se ve lo que la persona hace, con el dedo marcado donde toca: 1 · toca su trámite (los tres más pedidos primero); 2 · responde con un toque (las preguntas son las reales de Visa Juvenil: «¿El joven vive actualmente en Estados Unidos?», el estado, «7 de 7 respondidas»); 3 · su contrato se llena (los campos se escriben solos y la hoja gana sus checks); 4 · confirma el código que le llega al correo; 5 · revisa y firma (la firma se traza y cae el sello).
- Pasa solo mientras está en pantalla (unos 23 segundos) y vuelve a empezar; al tocar una barra o los lados del teléfono se va a ese paso. En pantalla ancha, el teléfono a un lado y los cinco pasos con sus frases al otro, cada uno con su barra.
- Todo dibujado en código (nítido, ligero, sin vídeo), con datos de ejemplo, y lo dice: «Demostración con datos de ejemplo». **Sin cronómetro:** el tiempo que se promete está en el titular y aún no se ha medido; un reloj simulado lo habría presentado como un hecho.
- La hoja de contrato de ejemplo (`ContractSheet example`) ya no se usa en la portada; sigue en el chat con los datos reales de la persona.

### La demostración, con pantallas reales (mismo día, tercera versión)

La versión dibujada tampoco gustó: «no me gusta el diseño y cómo se ve, demora mucho… que tenga un mejor diseño creativo y más efectos y que se vea auténtico». Quedó en un stash («La demostración dibujada del proceso…»).

- **Auténtico:** el teléfono muestra **capturas reales del asistente** funcionando (elegir Visa Juvenil, sus preguntas, «Ya puedes crear tu contrato», el nombre, el contacto, el código y «Firmar mi contrato»): nueve pantallas tomadas de la página local con la plataforma simulada y datos de ejemplo (`public/contygo/v8/proceso/p1…p9.webp`, 356 KB en total; el guion que las toma, `captura.cjs`, y las capturas completas están en `docs/proceso-capturas/`). Fuera quedaron las del paquete y el resumen: la plataforma simulada enseña ahí formas de pago que no son las reales. Si el asistente cambia de aspecto, hay que volver a tomarlas.
- **Rápido:** las cinco palabras del proceso están a la vista desde el primer instante (Tocas · Respondes · Se llena · Confirmas · Firmas, sobre un hilo que avanza) y la película entera dura unos nueve segundos.
- **Con efectos:** el teléfono está en perspectiva y gira despacio; en cada pantalla la cámara se acerca hacia donde la persona toca y un pulso verde marca el toque; la palabra del momento entra enfocándose.
- Al tocar una palabra va a ese momento. En pantalla ancha, las cinco palabras en grande a un lado, como un cartel. Sin reloj simulado.

### El viaje de plastilina (mismo día, cuarta versión; el estilo lo eligió el dueño)

La demostración con pantallas reales tampoco gustó: «realmente feo, feo, feo, sin creatividad, sin nada que llame realmente la atención, nada increíble, nada sorprendente» (guardada en un stash). En vez de un cuarto intento a ciegas se le preguntó el estilo, entre cuatro que ya había aprobado en esta página (fotos de Henry, neón como Black Friday, plastilina 3D como los servicios, un contrato real sobre la mesa). Eligió **«Escena 3D de plastilina»**.

- **Cinco escenas de plastilina** (`public/contygo/v8/viaje/*.webp`, 403 KB en total; originales y guion en `docs/viaje-originales/`), hechas con Codex con las escenas de los servicios como referencia de estilo: el mismo muñeco toca un teléfono gigante, responde bajo dos globos, mira cómo un lápiz llena su contrato, abre el sobre con su código y firma en su mesa, con el sello verde y confeti. Fondo transparente; por cada base cruza un camino verde.
- **Se recorre de lado con el scroll** (`ContractJourney.tsx`): la sección se queda quieta y el dedo lleva el viaje de una estación a la siguiente. Cada escena llega girando un poco y creciendo; su número, enorme y en contorno, pasa por detrás más despacio; su frase entra desde el lado («Tocas tu trámite.», «Respondes con un toque.», «Se llena tu contrato.», «Confirmas tu código.», «Firmas y listo.»); un camino punteado une cada base con la siguiente. Arriba, cinco puntos que llevan a cada estación; al pie, «Empezar mi contrato», siempre a la vista (en la última, late).
- En pantalla ancha el titular se queda al lado mientras se recorre el viaje. Sin quedarse quieta (pantalla muy baja o «reducir movimiento»): las estaciones se pasan con el dedo, de lado.
- Lección: tras dos intentos fallidos, preguntar el estilo con opciones concretas ya aprobadas dio la respuesta en un toque.

- **Segunda vuelta del viaje (mismo día).** El dueño: «está bien esa referencia, pero me gustaría que el proceso resalte la compañía de un agente especializado… que en la pantalla se vea lo que realmente pasa, así mezclamos ambos; además añade mejores efectos de transición, que parezca real… me gusta pero podrías mejorarlo».
  - Las cinco escenas se rehicieron: en cada una la persona va con **su asistente** (un muñeco verde con auriculares, a su lado) y hay un **teléfono gigante** de frente. Las frases lo nombran («Tu asistente te recibe…», «Tu asistente lo arma contigo…»). Se dice «asistente», no «agente»: es el asistente automático de ContyGo, no una persona.
  - **En la pantalla de ese teléfono van las pantallas reales** del asistente (las capturas de la versión anterior, `public/contygo/v8/proceso`). En la imagen la pantalla venía en magenta liso como marcador; `docs/viaje-originales/viajeframes.cjs` halla su caja y la limpia.
  - **Cada estación tiene su tramo de scroll, con este orden:** la escena entera (persona y asistente) → la cámara se acerca al teléfono hasta que la pantalla se lee → pasan sus dos o tres momentos reales, con el toque marcado → la cámara sale → el camino a la siguiente. Lo primero que se ve es el mundo, no una pantalla; la última termina abierta, con la celebración.
  - **El paso entre estaciones es en profundidad:** cada escena gira sobre su eje, se aleja y se desenfoca al irse. (El desenfoque solo se aplica lejos de la estación: un filtro, por pequeño que sea, ablandaba el primer plano.)
  - **Tercera vuelta: la luz y el escritorio.** El dueño: «se nota un poco sobreexpuesto, podrías mejorarlo mucho más, perfeccionarlo; además la versión escritorio tampoco me convenció». La luz: las pantallas reales (blancas) quemaban contra la plastilina; ahora van un punto más bajas, con cristal y sombra interior, y suben solo al acercarse la cámara; la escena lleva algo menos de brillo y más contraste, un foco en el suelo, una viñeta que recoge el mundo hacia el centro y polvo de plastilina a tres profundidades que se mueve con el viaje. Escritorio: el mundo ocupa todo el ancho (antes era una tarjeta de 500 px junto al titular): la escena grande a un lado y, al otro, el número, la palabra enorme y su frase, con el botón debajo; el titular va arriba, en una banda, con su texto y sus botones a la derecha.
  - **Cuarta vuelta: la pantalla, cuadrada y nítida.** El dueño mandó una captura del primer plano: «la pantalla está mal cuadrada… y se ve despixelada, debe verse más clara». Dos causas y sus arreglos. (1) La pantalla real iba en una caja con esquinas más cerradas que las del teléfono de plastilina, y cada captura traía en sus esquinas de arriba un trozo de la página oscurecida: ahora `viajeframes.cjs` mide la caja y el radio de cada pantalla (≈13 % del ancho, ≈8 % del alto) y `pantallas.cjs` deja las capturas como rectángulos limpios. (2) La escena se dibujaba pequeña y se ampliaba al acercarse la cámara, con filtros encima: borroso. Ahora se dibuja al tamaño del primer plano y se encoge para verse entera (igual que el teléfono de «Tu expediente»): nada se estira nunca, y el tono va dentro de las imágenes en vez de en filtros. Imágenes a más resolución: escenas a 1254 px (654 KB las cinco) y pantallas a 780 px (588 KB las nueve), cargadas a medida que se llega.
  - **Quinta vuelta: el celular de verdad.** El dueño: «en la versión mobile está realmente mal el gráfico… revísalo y ve tus errores». Mi error: lo revisaba en un Chrome que simula un celular a 390×780, no en el Safari de un iPhone con su alto real (390×664 con las barras). Ahí la escena quedaba en 242 px, el primer plano enseñaba la pantalla entera a 130 px de ancho (ilegible), los muñecos se cortaban contra un borde duro y el tamaño saltaba entre estaciones. Arreglos, comprobados en el motor de Safari (iPhone SE, 14 y 14 Pro Max) y en Safari de escritorio: en el celular el botón de dentro se va (el verde del pie de la página dice lo mismo, justo debajo); las frases ocupan siempre el mismo alto (el título en una línea); la escena va de lado a lado y se desvanece en sus cuatro bordes; y en el primer plano la pantalla llena el ancho, con el marco azul del teléfono a la vista, y **la cámara sigue al dedo**: sube o baja hasta donde se toca, que es lo que hay que leer. En pantallas donde la pantalla entera cabe a buen tamaño (escritorio) se sigue viendo entera.
  - **Sexta vuelta: fluidez.** El dueño: «me gusta; ahora me he dado cuenta que en el celular se me pone un poco lento… que sea súper fluido y que no se sienta lag, sin cambiar los efectos y el diseño». Medido en un Chromium con pantalla de 3 píxeles por punto (el trabajo por cuadro era poco, ~2 ms; el peso estaba en las capas): la sección sostenía las cinco escenas a tamaño de primer plano a la vez (4 capas de 1208 px de lado, más envoltorios: unos 290 MB) y, al acercarse la cámara, repintaba la escena grande en cada cuadro porque un velo, el camino punteado y el foco del suelo cambiaban de opacidad con el scroll. Ahora: solo se dibuja la estación en pantalla (y la vecina mientras se viaja); el tamaño de dibujo tiene tope (2800 px reales de lado); esas opacidades y el desenfoque de lejos cambian por estado, con su transición, no en cada cuadro; cada cuadro escribe solo lo que cambió; las imágenes de la estación siguiente se piden antes de llegar; y la luz del botón flotante es una franja que se desliza, no un fondo que se repinta. De ~290 MB a ~30–60 MB en esa sección, con lo mismo a la vista (comprobado en el motor de Safari). Sin tocar: el hilo verde de la página (su capa, de toda la altura, es anterior y deliberada) y el resto de secciones.
- **La segunda entrada al asistente, fuera (23-11-2026).** El dueño: «quita esto de la página, creo que es la penúltima sección; no tiene sentido repetirlo 2 veces». Era «¿Listo? Tu contrato, en menos de 3 minutos» (AssistantStart: los tres más pedidos, los otros trámites, la caja «cuéntamelo con tus palabras» y la fila de preguntas de siempre), entre el registro y el cierre. Se quitó entera, con su `id="preguntas"` y su `data-thread="faq"`: «Preguntas» del menú abre el asistente (que responde las preguntas aprobadas), la barra del pie apunta a `#contrato`, y el hilo verde, que cruzaba delante de esa sección, baja por su margen hasta el cierre. La página vieja conserva su lista de preguntas.
- **Sin licencia de conducir; en su lugar, los tres más pedidos (23-11-2026).** El dueño: «quita el servicio de licencia de conducir; en donde está esa sección añade los 3 servicios más vendidos, los mismos que están en el bot… porque son los productos más vendidos». En la hoja del paso 1 (Migratorio) el boleto de la licencia (de un aliado, que escribía por WhatsApp) da paso a tres boletos: Visa Juvenil, Apelación ante la BIA y Reforzamiento de asilo, con las palabras del asistente (`LANDING_NEEDS`, una sola lista para los dos sitios), su precio en vivo y la marca «Más pedido»; cada uno abre su servicio. El permiso de trabajo sigue primero. Con la licencia se fue su aliado (SG Services Group): `ALLIES` queda vacía y la franja «Nuestros aliados» no se pinta mientras lo esté. También salió de la página anterior (su carpeta) y se borró su dibujo.

## «Una sola cara»: la segunda versión de la landing, a prueba en /empieza — 04-12-2026

El dueño trajo de referencia una página de vídeo de ventas (una línea que llama a su público, un titular, un vídeo, una prueba y un botón) y pidió una segunda versión «de una sola cara», con la marca de ContyGo, cuyo botón abra el asistente que hace el contrato; la landing actual no se toca. Está en `/empieza` (`components/contygo/cara/OneFace.tsx`), sin indexar mientras se prueba.

- **Una pantalla, una acción.** A quién le habla, la promesa, el vídeo y el botón «Empezar mi contrato», que abre el asistente de la portada (`LandingChat` con `launcher={false}`, sin su botón de la esquina) y termina en el contrato. Cabe sin deslizar a 390×664 y 360×640; el pie legal va después.
- **El hilo verde es el avance del vídeo.** Recorre el marco mientras se ve; al terminar baja al botón y lo enciende, y el marco dice «Ahora te toca a ti». Al llegar a la página da una vuelta corta, para decir dónde se toca.
- **Henry presenta, entero.** En escritorio, su foto a la izquierda con los trámites flotando en el espacio libre de la foto (medido sobre el archivo: nunca encima de él) y el contrato sobre su mano. En el celular va dentro del marco del vídeo.
- **La prueba es real:** los casos terminados del registro (`/api/felicitaciones`) o, si no hay cifras, lo confirmado en `lib/contygo-claims.ts`.
- **El vídeo aún no existe.** `FILM` está vacío: al tocar el marco dice que llega pronto y manda al botón. Cuando llegue, su archivo va en `FILM` (16:9); arranca sin sonido y el primer toque lo reinicia con sonido.
- **Tres diseños para elegir, solo en local** (botón «Diseños», abajo a la izquierda): Noche (navy, el más cercano a la referencia), Papel (claro) y Cine (el vídeo primero). Ahí mismo, un vídeo de ejemplo de 6 s para ver el recorrido del hilo. El dueño no ha elegido todavía.
- En esta página el aviso de cookies va más apretado en el celular y la ficha sube mientras está, para que no tape el botón.

### El asistente de /empieza, a pantalla completa y un paso a la vez — 04-12-2026

El dueño, al probar /empieza: «no me gusta el diseño de cómo se ve y cómo se siente la experiencia actual… hacerlo más sencillo, que el usuario sienta y comprenda qué debe hacer sin equivocarse… más inmersivo». En esa página el asistente (`LandingChat` con `immersive`) ya no es una hoja de chat:

- **Ocupa toda la pantalla** y se abre desde el propio botón verde (`--door-x/--door-y`).
- **Arriba, sobre navy, habla la asistente:** su escena, lo que dice en grande y, en una franja verde, **qué hacer ahora** en una línea («Toca tu respuesta», «Toca “Revisar si califico” en tu servicio»…).
- **Abajo, sobre papel, solo el paso actual:** las respuestas en botones grandes. Lo anterior no queda en pantalla (sin burbujas ni historial); cada paso empieza arriba.
- **Las salidas llevan su nombre:** «Salir» arriba y «Empezar de nuevo» abajo.
- Con voz (`ChatCall`) es la misma pantalla: la asistente sobre navy y lo que muestra sobre papel.
- La conversación, sus preguntas y el contrato son los mismos de la portada: solo cambia lo que se ve. La portada («/») conserva su asistente de siempre.

Comprobado con `inmersivo.cjs` (por escrito, hasta el contrato) e `inmersivo-voz.cjs` (llamada corta), en `Contygo plataforma /llamada-en-vivo/navegador/`.
