# Visa Juvenil: vídeo → entrevista → ContyGo

Implementación local del 17 de septiembre de 2026. Dirección actual: vídeo inmersivo sin controles, pausa de marca y transformación hacia un asistente claro con voz y texto. Identidad original de `06_Branding`: marino #061B3D, verde #25D366, verde profundo #087F46 y blanco frío #F6F8F7; Nunito y Nunito Sans. Los PNG originales se conservan en `public/contygo/brand`. Solo afecta a Visa Juvenil en V5 y al modal de conversión de la landing principal.

## Recorrido

1. Vídeo introductorio existente, a velocidad original, sin controles de pausa, avance ni ampliación. Pantalla completa del modal en móvil; el encuadre conserva su proporción. Cierre siempre disponible. Un botón permite comenzar si el navegador bloquea el autoplay o continuar si el sistema interrumpe la reproducción.
2. El vídeo se desvanece hacia el logo original sin cápsula. La pausa de marca dura unos dos segundos; el logo sube y la interfaz se reconstruye con una máscara de arriba abajo, seguida del texto y los controles. La transición dura aproximadamente cuatro segundos y tiene alternativa para movimiento reducido.
3. Residencia del joven, fecha completa de nacimiento, estado, pruebas del abandono y, solo si faltan pruebas, posibilidad de conseguir testigos.
4. Gemini interpreta respuestas libres o audio grabado bajo acción expresa. Los botones, fechas exactas y estados se validan directamente en servidor, sin esperar interpretación del modelo. La voz usa Gemini 3.8 Live con Laomedeia; el texto avanza según el reloj de reproducción y la nube de luz inferior reacciona al volumen real (RMS), con ataque y caída suavizados. La locución final termina antes de transformar el chat en el botón.
5. Completar todas las respuestas comprime y desvanece el chat desde el compositor hasta el símbolo de marca y el CTA; aparece «Ya diste el primer paso». Cinco cohetes escalonados, con estela, halo y partículas verdes y blancas, repiten ciclos de 6,2 s hasta pulsar «Conocer la propuesta». El botón se contrae en el símbolo, asciende y se abre hasta el encuadre 16:9; revela el primer fotograma del segundo vídeo antes de iniciar su reproducción, con las mismas zonas de luz superior e inferior. La celebración reconoce completar preguntas, no una elegibilidad. La orientación y sus fuentes permanecen en un desplegable cerrado. Las respuestas negativas también desbloquean el avance.
6. El segundo vídeo se transforma en una hoja y muestra una invitación al contrato. El CTA «Revisar mi contrato» conserva el enlace real a ContyGo. Se eliminó la sección local de precios, planes y pago de este recorrido. La ilustración documental no es un contrato firmado; el documento real se revisa dentro de ContyGo.

Vídeo 2 final (8 oct 2026): `/contygo/films/visa-juvenil-video2-v1-720p.mp4`, 15:21, definido como `VISA_JUVENIL_VIDEO_2` en `lib/contygo-presentation.ts`. Origen `ContyGo-Visa-Juvenil-2-Final.mp4` (378 MB) recomprimido a 720p H.264 (x264 veryslow, CRF 28, maxrate 1200k, AAC 96k, faststart). El clip temporal anterior (`/contygo/hero-video-v2/01-elige-desktop.mp4`) sigue como `PROVISIONAL_PLATFORM_FILM` para los demás servicios y la prueba rápida.

Ambos vídeos conservan 16:9 sin tarjeta, borde ni sombra; en móvil vertical ocupan todo el ancho. Dos zonas de luz difusa se sitúan arriba y abajo, sobre azul marino. La vista local `/contygo-motion/visa-transicion` permite probar el recorrido con un clip de seis segundos o abrir el vídeo completo de 125 segundos con subtítulos; devuelve 404 en producción.

### Material líquido — corrección del 17 de septiembre

**Revisión vigente: reacción dentro del chat.** El historial permanece nítido. Al enviar, una luz verde/blanca recorre el cristal del compositor y aparece «Preparando tu siguiente paso…» junto al campo. La respuesta se presenta al llegar de Gemini, sin sumar una espera visual de salida. La entrada del mensaje dura 280 ms; las palabras conservan la sincronización con la voz. `ThinkingOverlay.tsx` mantiene su API reutilizable, pero el chat ya no usa el overlay completo. `LiquidGlow` conserva las zonas difuminadas del vídeo y la respuesta RMS a la voz. No se afirma reproducción a 60 fps medida en dispositivos físicos.

`VisaStatePicker` reemplaza el panel blanco por una hoja azul translúcida, con desenfoque de 24 px, buscador de vidrio y filas abiertas. Conserva las 51 ubicaciones, búsqueda sin acentos, navegación con teclado, Escape y retorno del foco. `VisaJourneyReveal` contiene la escena de finalización y su celebración, con alternativa de movimiento reducido.

El campo de respuesta se elevó para dejar aire por debajo. El vídeo termina comprimiéndose en una franja luminosa; la luz revela el logo, que se desplaza al encabezado mientras se despliega el chat. El fondo de voz reutiliza `LiquidGlow` con RMS real. Se conservan los subtítulos externos y la velocidad del MP4.

Demo local independiente: «Probar efecto de respuesta» en `/contygo-motion/visa-transicion`; espera simulada de 1,2 s, mensajes de muestra y sin petición a Gemini. Componentes `ThinkingOverlayDemo.tsx/.module.css`. «Ver transición del chat al botón» muestra primero el chat de ejemplo durante 2,4 s y luego reproduce su transformación, celebración y acceso al vídeo 2. También se abre con `?demo=final`; utiliza respuestas ficticias sólo en desarrollo. El recorrido «Probar vídeo y chat» sí utiliza la integración real.

Las notas siguientes conservan la procedencia de las iteraciones anteriores; la revisión vigente descrita arriba prevalece.

- Corrección basada en las cuatro capturas del usuario: conversación abierta, sin tarjeta exterior, encabezados promocionales ni cápsula del logo. Cristal únicamente en el campo de escritura. Se retiró el texto inferior solicitado.
- `placement="basin"`: nube focal difuminada anclada en la parte inferior, sin líneas, horizonte ni olas. La voz real modula luz y expansión sin desplazar el centro. `placement="halo"`: nube para los espacios encima y debajo del vídeo, sin dibujar un marco. Tres masas gaussianas rotan y se deforman suavemente; mantienen pausa al ocultar y alternativa estática para movimiento reducido.
- Paleta de `BrandLiquidSurface`: sólo #061B3D, #25D366, #087F46 y #F6F8F7; las transparencias y mezclas son del material. Se eliminaron las luces celestes y turquesas de la primera prueba.
- `LiquidGlassPlate` desplaza el fondo mediante un mapa de refracción en SVG dentro de Chromium; mantiene una alternativa con desenfoque CSS. Texto e iconos son capas HTML independientes, sin distorsión. La integración es una adaptación web, no el material nativo de Apple. Safari/iPhone no tienen verificada la refracción SVG y reciben la alternativa CSS.
- Referencias observadas: [Pinterest / azul](https://www.pinterest.com/pin/844493676125232/), [Pinterest / cristal](https://www.pinterest.com/pin/246994360809226530/), [Pinterest / composición centrada](https://www.pinterest.com/pin/248472104438799573/), [Fluid Gradient](https://codepen.io/sabosugi/full/gbMzzLp) y [Fluid Glass](https://chiuhans111.github.io/fluidglass/). Se reutilizaron como inspiración, sin copiar su código ni sus medios.
- Los cuatro MP4 aportados se inspeccionaron mediante muestras temporizadas en `output/contygo-liquid/references`: logo estable sobre masas cambiantes, iluminación de borde, ambiente azul/verde y refracción de cápsula. El texto y logo conservan su forma.

## Voz Live y respuesta de botones — revisión anterior

> Sustituida el 03-12-2026 por «La llamada en vivo» (al final): el modelo, la voz y las locuciones grabadas de esta sección ya no existen. Lo que dice de la validación de las respuestas sigue vigente.

`lib/agent/visa-live-config.ts` fija `gemini-3.8-live` y la voz `Laomedeia`, en reemplazo de Aoede. La dirección vigente pide una anfitriona expresiva, carismática y enérgica, con presencia a volumen conversacional, contrastes de entonación y humor cómplice. El saludo incluye «Esto no es un examen; vamos paso a paso»; las preguntas sobre abandono mantienen sensibilidad y respeto. La lectura sigue siendo literal. `/api/agent/visa-live-speech` transmite todos los fragmentos PCM16 mono de 24 kHz mediante NDJSON; la clave permanece en el servidor. El reproductor agenda fragmentos consecutivos con el reloj de Web Audio, sin esperar el archivo completo. El SDK se excluye del empaquetado de servidor de Next 14 para evitar el error real `bufferUtil.mask is not a function`.

El relay de una sola locución finaliza al recibir `generationComplete` (o `turnComplete`), después de procesar las últimas partes del mensaje. Se corrigió un fallo observado: Gemini ya había generado el saludo, pero difería `turnComplete` mientras esperaba su reproducción supuesta y se activaba un timeout de inactividad. La reproducción real continúa en Web Audio hasta terminar; no depende de mantener el socket abierto. El endpoint TTS antiguo conserva una coincidencia literal con su saludo original para no devolver ese WAV al solicitar el nuevo texto.

Las siete locuciones públicas (saludo, cinco preguntas y cierre) se generaron con ese mismo modelo y voz en `public/contygo/audio/live/`. `scripts/prepare-visa-live-voice.cjs` verifica cada una mediante una transcripción independiente antes de guardarla. El nombre depende del hash de modelo, voz, instrucciones de interpretación y texto, mediante `visaLiveSpeechIdentity`: cambiar el tono o el guion selecciona una grabación nueva, conservando los originales. Una conversación ya abierta conserva sus audios en memoria hasta cerrar el modal. Ninguna respuesta personal se guarda en estos archivos. Se precargan con dos solicitudes concurrentes durante el vídeo; hasta ocho audios decodificados permanecen sólo en memoria y se eliminan al cerrar.

Las preguntas de botones ya no pasan por una consulta de texto antes de hablar. Las respuestas libres conservan la interpretación de Gemini y sus validaciones; su locución usa Live. Al responder, se detienen todas las fuentes anteriores; los resultados cancelados no pueden volver a sonar. La lectura tolera paquetes divididos y rechaza audio incompleto. Silenciar detiene la voz; reactivarla reproduce la frase actual. Si el navegador bloquea audio, se conserva el botón para activarlo. Los WAV y endpoint TTS anteriores se conservan como recursos previos, pero este recorrido utiliza el endpoint Live.

Mediciones locales de esta revisión: validación canónica caliente 16–23 ms; carga de la locución preparada 13–14 ms antes de la precarga. Una locución Live nueva empezó en 2,8 s y terminó de recibirse en 6,3 s. No son garantías de latencia para otros dispositivos o redes. El texto de los WAV sigue su duración exacta; las respuestas Live usan una estimación monótona hasta recibir su duración completa, no alineación fonética palabra por palabra.

Referencia de implementación: [Live API de Gemini](https://ai.google.dev/gemini-api/docs/live-api/capabilities) y [dependencias externas en Next 14](https://nextjs.org/docs/14/app/api-reference/next-config-js/serverComponentsExternalPackages).

## Subtítulos externos del vídeo 1

`public/contygo/films/visa-juvenil-v1.es.vtt` contiene 38 bloques de una o dos líneas. Proceden de la alineación por palabra del audio original, con +4,000 s por la intro. La correlación de cuatro tramos con el MP4 servido confirmó el mismo desplazamiento sin cambio de velocidad; evidencia y generador en `output/contygo-video1-captions`.

`ExternalVideoCaptions` usa los eventos `cuechange` del track nativo en modo `hidden`: el reloj del vídeo decide el texto, que se presenta en HTML debajo de la imagen. El usuario puede ocultarlo o mostrarlo sin alterar reproducción. No se modificó el MP4 ni se añadieron subtítulos sobre su imagen. La comprobación móvil de 390 × 844 confirmó ancho completo y 16:9; la de escritorio 1280 × 720 confirmó que el texto y su control caben en pantalla. No hay comprobación en un iPhone físico.

## Referencias de movimiento

- [Codrops Fullscreen Clip Effect](https://tympanus.net/Development/FullscreenClipEffect/): contracción de imagen a cápsula y conservación de continuidad espacial.
- [Logo load screen, Vitaly Pavlenko](https://codepen.io/vital-pavlenko/pen/EbBBRV): barrido de relleno observado en escritorio y preview móvil. La duración de dos segundos es una adaptación propia.
- [Codrops Morphing Buttons, Video Player](https://tympanus.net/Development/ButtonComponentMorph/index6.html): transformación del botón a panel de vídeo observada en escritorio.

La composición, despliegue vertical, fondos y adaptación responsive pertenecen a esta implementación. Las nuevas capturas del usuario prevalecen sobre las propuestas anteriores de tarjetas.

## Límites y continuidad

- Selector: 50 estados y Washington D. C. Desde el 09-12-2026 la pregunta es solo «¿En qué estado de Estados Unidos vive el joven?», sin «Por confirmar» ni «Aún no lo sé»; a quien respondió que el joven no vive en Estados Unidos no se le pregunta el estado.
- Fecha real, cumpleaños exacto y límite federal se calculan; no se inventa una fecha a partir de una edad.
- Reglas documentadas para CA, NY, MD, MA, CO, WA, NJ y NC. Otros estados requieren revisión individual. Las fuentes y condiciones están en `lib/agent/visa-state-rules.ts`. No constituye un dictamen ni un estudio completo de las 51 jurisdicciones.
- Respuestas solo en memoria del modal, sin guardarlas en CRM, almacenamiento del navegador ni registros. Se envían a Gemini para la conversación.
- Si Gemini falla, se usa el guion guiado de respaldo; los botones permiten continuar. Si falla la voz, se muestra el texto y un botón para reintentar.
- Micrófono opcional: grabaciones de hasta 25 segundos. Se cancela al repetir/cerrar; no se escucha continuamente.

## Experiencia compartida por servicio · septiembre 2026

Los 12 servicios del catálogo utilizan el mismo reproductor inmersivo, transición de marca, chat con voz y texto, celebración y acceso a la propuesta. `VisaJuvenilExperience` recibe el identificador y nombre del servicio; conserva la entrevista específica de Visa Juvenil. `lib/agent/service-intake.ts` reutiliza literalmente los ocho cuestionarios restantes de `lib/services.ts`, incluidos opciones y documentos de Impuestos. Evaluación de asilo, Reapertura y LLC no tenían cuestionario allí: tienen dos preguntas de orientación propias, identificadas como complementarias en el código.

`/api/agent/service-intake` valida botones sin consultar al modelo; Gemini interpreta únicamente texto libre o audio para la pregunta actual. No usa las antiguas reglas de elegibilidad ni emite conclusiones jurídicas o fiscales. Todas las respuestas válidas, también negativas o listas vacías confirmadas, permiten completar el recorrido. Respuestas y conversación permanecen en memoria del modal. Se precargan las locuciones públicas del servicio durante el vídeo.

Cada servicio conserva su vídeo asignado. Donde no existe presentación se muestra una entrada de marca con «Comenzar»; un fallo de vídeo ofrece reintentar o continuar a las preguntas. Los segundos vídeos comerciales de los demás servicios siguen pendientes: la etapa de propuesta reutiliza la vista existente de plataforma y contenido del servicio, seguida de su acceso al contrato o evaluación. No se asigna el vídeo juvenil indiscriminadamente.

`tests/service-intake.test.cjs` cubre procedencia de preguntas, los 12 servicios, orden, respuestas negativas, checklist, aislamiento de campos, interpretación y fallo de Gemini, y validación del endpoint. Las pruebas previas de Visa Juvenil y reproducción de voz se conservan.

Comprobación local de esta extensión: TypeScript y 51 pruebas aprobadas. En navegador se verificó reproducción real sin controles de Impuestos, selección y envío de ID/W-2 ficticios, acceso a su propuesta y enlace de contrato `/servicios/taxes`; también entrada de LLC sin vídeo y avance con dos respuestas negativas. Se corrigieron el contraste de los pies de la vista previa y el desbordamiento horizontal causado por el resplandor en móvil.

## Configuración

Reutiliza el cliente y la clave Gemini del proyecto. Variables opcionales: `GEMINI_VISA_INTAKE_MODEL`, `GEMINI_TTS_MODEL`, `GEMINI_TTS_VOICE`. La clave permanece en servidor. En desarrollo, Next necesita acceso de red a Gemini; con la red del sandbox bloqueada se obtiene `EACCES` y modo guiado.

## Comprobación

- TypeScript y pruebas en `tests/visa-intake.test.cjs`, `tests/contygo-flow.test.cjs`, `tests/visa-voice.test.cjs` y `tests/visa-live-stream.test.cjs`: incluyen reproducción antes del fin del stream, interrupción de varias fuentes, silencio, desmontaje, paquetes divididos, aborto durante lectura pendiente y acceso a los audios públicos preparados.
- Navegador: autoplay inicial, transición, texto durante voz real, respuestas por botones y fecha escrita, búsqueda de estado, pregunta condicional de testigos, bloqueo y posterior desbloqueo, vídeo 2 reproduciéndose, conservación al volver.
- HTTP real: Gemini interpreta texto libre y audio sintético, TTS devuelve WAV y un recorrido con respuestas negativas finaliza correctamente.
- Revisión visual en móvil y escritorio. Sin prueba de grabación con el micrófono físico del usuario; su ciclo de permisos y cancelación se comprobó con simulaciones del navegador.

## La llamada en vivo — 03-12-2026 (vigente)

El dueño pidió una conversación de verdad, sin nada pregrabado, con una voz de mujer cálida y de habla latina, y que el asistente llene el contrato mientras entrevista.

**Qué cambió para la persona.** Habla y el asistente responde al momento; puede interrumpirlo. Al terminar las preguntas y las dudas, el asistente le pide sus datos (nombre, teléfono, correo y dirección) y la hoja «Tu contrato» se llena en pantalla. La pantalla siguiente y la ficha del contrato se abren con esos datos; la ficha va directa a lo que falte.

**Cómo está hecho.**

- El modelo `gemini-4-live` (Live API de Gemini, voz a voz) es la voz y el oído. El navegador se conecta con una ficha de un solo uso (`POST /api/agent/live-call`) que lleva dentro el modelo, la voz, las reglas y las herramientas (`lib/agent/live-call.ts`); la clave nunca sale del servidor y el navegador no puede cambiar nada de eso.
- El cerebro sigue siendo el servidor. Las preguntas, su orden y la elegibilidad son las de `/api/agent/service-intake`. El modelo entrega cada respuesta ya interpretada (una fecha `AAAA-MM-DD`, un código de estado) con la herramienta `guardar_respuesta`; el navegador la manda con `live: true` y el servidor la valida con las reglas de siempre, sin consultar a otro modelo. Lo que no valida se pide otra vez.
- Las dudas las responde el modelo con el mismo conocimiento y las mismas reglas que antes (`lib/agent/doubts.ts`): no habla de dinero, no da asesoría legal y no dice si la persona califica. Los cierres y los avisos del servidor los dice palabra por palabra.
- Los datos del contrato llegan con `anotar_datos` y se validan con las reglas de la ficha (`lib/agent/live-call-config.ts`). Se quedan en el navegador, como el nombre y el teléfono de antes. **Desde el 09-12-2026 esto vale solo para la asistente del contrato** (`/contrato/<servicio>` y la portada): la llamada de la guía termina en las dudas y no pide datos (`liveCallInstruction` sin `data`, `LIVE_GUIDE_TOOLS` sin `anotar_datos`). El dueño lo vio como un fallo: «hay un momento donde se cruza con la sección del contrato… antes de pedir el nombre y el correo». En la guía solo queda la pantalla del resultado, con nombre, correo y teléfono opcionales.
- En pantalla: `components/contygo/juvenil/useLiveCall.ts` (micrófono en PCM de 16 kHz, voz en 24 kHz, interrupciones) y `VisaJuvenilExperience.tsx`. Las respuestas que se tocan en pantalla siguen funcionando durante la llamada.

**Sin nada pregrabado.** Se borraron las 34 locuciones de `public/contygo/audio/live/`, las muletillas («A ver…») y el precalentado de frases durante el vídeo. Las frases fijas que quedan fuera de la llamada (la guía por voz de la ficha del contrato) se dicen en el momento, con el mismo modelo y la misma voz (`lib/agent/visa-live-config.ts`).

**La voz.** `lib/agent/live-voice.ts` lista cuatro voces del catálogo del modelo (mujer, español latinoamericano nativo). La primera es la de la casa; `GEMINI_CALL_VOICE` la cambia sin tocar el código. En la página local, un selector «Voz (solo en local)» deja probarlas hablando.

**Si la línea no abre o se corta** (sin micrófono, sin crédito, red caída, `LIVE_CALL=0`), la conversación sigue como antes, por turnos o por escrito, desde la misma pregunta.

**Comprobado el 03-12-2026.** En Chromium, con un micrófono de prueba que dice las respuestas en voz alta: la llamada entera de Permiso de Trabajo (preguntas, una duda sobre el precio, los datos y la pantalla siguiente llena). El asistente empieza a hablar entre 1 y 2 segundos después de que la persona termina. `tests/llamada-en-vivo.test.cjs` cubre la ficha, la validación sin modelo y los datos.

**Sin comprobar.** Un teléfono real (Safari en iPhone, Chrome en Android): el eco del altavoz, el volumen con el micrófono abierto y el aviso de permiso. Cómo suena cada voz: nadie la ha escuchado todavía.

### Para personas adultas — 03-12-2026 (misma tarde)

El dueño aprobó los cambios pensando en quien llama («teniendo en cuenta que son personas adultas»):

- **Dice que es una asistente virtual** en sus primeras palabras (el saludo del servidor, con «virtual» puesto en la página: `startLive`), y lo confirma si le preguntan.
- **Habla despacio y espera más.** La regla está en las instrucciones; la pausa que da por terminada una respuesta pasó de 700 a 1100 ms.
- **Silencio.** Con nadie hablando durante `LIVE_CALL_SILENCE_S` (60 s) la línea se cierra sola; un micrófono puesto en pausa a propósito no cuenta. La pantalla conserva la pregunta, dice «Pausé la llamada porque no te escuché» y «Hablar» abre la línea otra vez en el mismo punto.
- **El vigilante.** La voz va del modelo a la persona sin pasar por el servidor, así que no se puede revisar antes de que suene. La página lee su transcripción según llega (`liveSlip`, `lib/agent/live-call-config.ts`) y, si dice si la persona califica, promete un resultado o da una cifra de dinero que el servidor no le dio, la corta al momento (`cut` en `useLiveCall`): se calla, lo cortado no queda escrito y se le ordena corregirse en una frase. Tres cortes en una llamada y la conversación sigue por escrito. Una frase que solo dice lo que no puede hacer («no puedo decirte si calificas») no es un desliz.

Comprobado con llamadas de prueba (`vigilante.cjs`, en «Contygo plataforma /llamada-en-vivo»): el saludo, el corte (forzado con `window.__contygoCorte`, solo en local), el cierre a los 60 s y la reapertura. Falta, antes de publicar: pasarle una batería de preguntas tramposas reales.

**Muestra de diseño (solo en local, no se sube):** `/prueba/contrato-voz` enseña tres diseños del contrato que se llena hablando («La hoja», «La asistente», «Una pregunta»), con una conversación de ejemplo. El dueño elige; lo elegido se conecta a la llamada y a la ficha de siempre sin reescribir su lógica, y la muestra se borra (`app/prueba`, `components/contygo/prueba`, `public/contygo/prueba-voz`).

### El diseño 2 y la voz elegida — 03-12-2026 (noche)

El dueño probó la muestra y eligió: «me gusta la 2» («La asistente») y, de seis voces oídas con el ánimo nuevo, «la mexicana animada» (`es-419-training-8`, la primera de `LIVE_CALL_VOICES`). La primera voz («Cálida (Perú)», grave y suave, con la regla «calidez antes que energía») le sonó «muy seca, muerta»: las reglas piden ahora una voz alegre, con ánimo, que sonría al hablar e inspire confianza (`liveCallInstruction`, y la del narrador en `visa-live-config.ts`). La opción `enableAffectiveDialog` de la API no la acepta `gemini-4-live` (cierra con 1007): no se usa.

En la pantalla de la llamada (`VisaJuvenilExperience`), en vivo o por turnos:
- **La asistente tiene cara.** Las escenas de plastilina de «Haz tu contrato tú mismo» (`public/contygo/v8/viaje`) están donde estaba el anillo: llama (`tocas`), pregunta (`respondes`), anota (`llena`); la luz de detrás se mueve con quien habla.
- **Una frase a la vez**, en grande (`lastSentence`); la conversación entera sigue en «Ver conversación».
- **Los datos:** una tarjeta con el dato en curso —lo que se va oyendo y luego el dato escrito, con su check, que se queda un momento— y una línea de cuatro puntos (`contactGroups`). Sustituye a la hoja durante la llamada.
- **El correo se confirma mirándolo.** `anotar_datos` lo trae, la pantalla lo enseña en grande («¿Está bien tu correo?») y la llamada sigue cuando la persona dice que sí (la asistente llama otra vez con `correo_confirmado`) o toca «Sí, está bien»; «Corregir» lo borra y lo pide de nuevo. (Solo en la asistente del contrato desde el 09-12-2026; en la guía ya no se pide.)
- **«Repetir»** en lugar de «Silenciar» durante la llamada: repite lo último, más despacio.
- Lo que una herramienta devuelve en `di` es siempre una frase para decir: con «Pregunta: …» la asistente leía la palabra «pregunta».

Comprobado con dos llamadas de prueba enteras (`llamada.cjs`; el correo confirmado de voz y con el toque) y sin micrófono (`sinmicro.cjs`). Falta de este diseño: los tres últimos toques (aceptar, código, firmar) en la ficha del contrato, y «Hablar» en el chat de la esquina.

### La voz en el asistente de la página principal — 03-12-2026 (madrugada del 04)

El dueño probó la llamada de la guía y dijo: «hay muchos errores en la voz, demora en responder, no me gusta al primer tacto; se escucha un ruido como si absorbiera aire… yo quería que este sistema esté en nuestro bot de la pantalla principal, donde se hace el contrato», y «que el rediseño tenga la coherencia de entender el servicio que quiera el cliente y llevarlo al contrato».

**La voz, corregida** (`useLiveCall`, `lib/agent/live-call.ts`):
- *El ruido de aire.* La misma voz, grabada sin micrófono, no lo tiene (medido). Venía del micrófono abierto con cancelación de eco: una Mac o un iPhone ponen entonces todo su sonido en «modo llamada». El micrófono se pide ahora sin cancelación de eco.
- *Los errores.* Con parlantes, la asistente se oía a sí misma y se cortaba. Ahora habla una a la vez: mientras ella suena viaja silencio; el instante siguiente se guarda por si la persona ya empezó a responder (un «sí» dicho al momento no se pierde). Para callarla está «Interrumpir». Comprobado con el eco del parlante devuelto al micrófono (`eco.cjs`).
- *La demora.* La pausa que da el turno vuelve de 1100 a 600 ms, el modelo piensa en su nivel más ligero (`thinkingLevel: MINIMAL`; `thinkingBudget` no lo acepta) y ya no se le pide hablar despacio. Medido: ~1 s para encontrar el trámite o responder una duda, ~1,7–1,9 s cuando guarda una respuesta (antes 2,2–2,6 s).

**En el asistente de la portada** (`components/contygo/v7/ChatCall.tsx`, dentro de `LandingChat`): la barra bajo la cabecera dice «Cuéntame tu caso con tu voz · Hablar» (y el micrófono de la caja de texto hace lo mismo). Un solo hilo, que los tres pasos de arriba van marcando:
1. *Tu trámite.* La persona cuenta su caso; la asistente lo busca en el catálogo (`{ portada: true }` en `/api/agent/live-call`: una ficha con todos los servicios visibles, sin precios) y llama a `elegir_servicio`, o enseña dos o tres con `mostrar_servicios`.
2. *Tus preguntas.* Las mismas de siempre (`/api/agent/service-intake`, con `live`), dichas o tocadas.
3. *Tu contrato.* Dudas, los datos (el correo confirmado mirándolo) y el contrato abierto ahí mismo, en «Revisa y confirma», con los tres últimos toques. Si las respuestas mandan el caso a una persona, termina como el chat escrito.
«Seguir por escrito» (o un micrófono negado, o la línea caída) deja la conversación escrita en la misma pregunta. De dinero la voz no habla: los precios están en las tarjetas y en el contrato.

Comprobado con conversaciones de prueba enteras (`asistente.cjs`). Sin comprobar: un celular real y el oído del dueño sobre la voz ya corregida.

### El asistente de la portada vende y cierra el contrato en la misma conversación — 04-12-2026

El dueño, tras probar la primera versión: «apenas se abre debe de aparecer 2 opciones, hacerlo por escrito o acompañado con un asistente»; «debe ser capaz de mostrar los servicios en imágenes… a la misma vez que está hablando»; «este bot necesita aprender a vender el producto: presentarlo, venderlo y luego buscar el contrato»; «que el contrato también tenga a Live 4… actualmente llega a ese punto y se traba» (la llamada se cortaba al abrirse la ficha, el panel cambiaba y la ficha se quedaba en «Personas», que nadie había preguntado); «que el bot termine con todo el proceso en esa misma interacción».

- **Al abrir** (`LandingChat`): «¿Cómo quieres hacerlo?» — *Con la asistente* (hablar) o *Por escrito* (el chat de siempre). Lo que la página pide al abrirlo (un trámite, una pregunta) va por escrito.
- **Vende** (`ChatCall`, `liveChatInstruction`): al empezar se ven los trámites más pedidos con su imagen; cuando sabe cuál es el de la persona llama a `presentar_servicio` y la pantalla lo muestra —imagen, qué incluye, **precio de hoy y cómo se paga**— mientras ella lo presenta en dos o tres frases y pregunta si revisan el caso. De dinero dice solo la cifra que trae un resultado (el vigilante compara las cifras; `liveSlip`).
- **El contrato, dentro de la llamada**: después de los datos pide **las personas del expediente** (`anotar_persona`: los roles obligatorios del servicio, «¿hay otro menor?») y, si hay más de una forma de tomarlo, **el plan** (`elegir_plan`, con sus cifras). La ficha de siempre (`ContractCheckout`, prop `call`) se abre AHÍ MISMO, ya llena, en «Revisa y confirma»; la asistente sigue: la persona marca la casilla (eso no lo hace ella), el código se envía solo, la persona lo dice en voz alta (`confirmar_codigo`) y queda en «Firmar». Lo que cambia en la ficha es quién habla y quién aprieta: sus comprobaciones, sus claves, su código y su firma son los mismos. Los contratos hechos así viajan con `utm_via=asistente-voz`.
- **Pensado para un celular (390 × 664)**: con algo que mirar, la asistente queda pequeña al lado de su frase; el botón de la tarjeta del servicio y los de la ficha quedan siempre a la vista; mientras la persona va por su código la línea espera 3 minutos; la llamada dura hasta 13.

Comprobado con conversaciones de prueba enteras (`asistente.cjs permiso` y `visa`: de «Hola» a «contrato listo» en 3–4 minutos, con el eco del parlante), el camino escrito (`escrito.cjs`), 392 pruebas y la compilación. Sin comprobar: el oído del dueño, un celular real y el enlace de firma real (el simulador no lo devuelve).

### El carrusel sigue la voz — 04-12-2026

El dueño: «que apenas entre al tema del asistente y muestre los servicios, la AI pueda moverlo y mostrarle todo el carrusel de productos, así de interactivo». Los trámites (`LANDING_NEEDS`, con su imagen) van en un carrusel y **lo mueve la asistente al hablar**: la página lee lo que va diciendo y la tarjeta del trámite que acaba de nombrar pasa al centro y se enciende (`spokenCard`; las palabras de cada tarjeta, `CARD_WORDS` en `ChatCall`). El saludo nombra los tres más pedidos (`liveChatHello`) y el carrusel los va mostrando; si la persona pregunta qué servicios hay, `recorrer_servicios` los recorre todos, uno por uno, y durante ese recorrido el carrusel solo avanza. Mientras dice una lista larga, en pantalla queda solo su último tramo (`lastSentence`), para que el carrusel no se vaya de la vista. La persona también puede deslizarlo y tocar una tarjeta. Comprobado con `carrusel.cjs`.
