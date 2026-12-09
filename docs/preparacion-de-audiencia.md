# Preparación de Audiencia con Henry Orellana

> **Desde el 08-12-2026 este servicio se reserva en Citas con Henry**, no en la landing: ni vídeos, ni preguntas, ni contrato de ContyGo. Lo vigente está en «Reserva directa con Henry (08-12-2026)», al final. Lo demás de este documento describe el flujo anterior, que sigue en el código pero ya no se alcanza desde la página.

Servicio añadido el 12 de octubre de 2026 como quinto destacado de la página principal. La información sale de [links.usalatinoprime.com](https://links.usalatinoprime.com): es una sesión individual de 45 minutos con Henry Orellana, en español, con dos precios según la audiencia:

| Paquete | Audiencia | Precio | Qué se trabaja |
|---|---|---|---|
| Segunda audiencia | Preliminar | $150 | Repasar qué pasa ese día y en qué orden, ordenar tus preguntas y practicar cómo responder con calma |
| Tercera audiencia | De mérito | $350 | Recorrer tu historia de principio a fin, practicar las preguntas más difíciles y llegar con un plan claro |

Henry es consultor migratorio certificado en Utah, no abogado: la sesión es orientación personal y no incluye representación legal. La landing lo dice en la orientación final y en el alcance del servicio.

## El servicio en contygo (desde el 14-10-2026)

El contrato se hace por la API de contygo, como los demás servicios. El servicio **ya existe** en producción (lo montó el dueño desde el admin de contygo, guía `docs/guides/preparacion-de-audiencia-desde-el-admin.md` de x-legal):

- **Slug:** `preparacion-de-audiencia` (la landing lo une por slug: `lib/contygo-catalog.ts`).
- **Dos paquetes de pago único:** «Preparación para la segunda audiencia» ($150) y «Preparación para la tercera audiencia» ($350). `lib/contygo-catalog.ts` usa esos mismos nombres, porque la página busca el precio vivo de cada paquete por su nombre (con «Segunda audiencia» no se veía).
- **Dos preguntas de elegibilidad propias de contygo:**
  - «¿Cuándo es su próxima audiencia?»: `date` + `future_event`, con **7 días naturales** de antelación. Una audiencia más cercana la descalifica (`event_too_close`).
  - «¿En qué audiencia se encuentra?»: `single_choice` con `segunda-audiencia` y `tercera-audiencia`. Limita el paquete: Segunda → $150, Tercera → $350. `/eligibility/evaluate` devuelve `allowedPlanIds` y `POST /contracts` rechaza otro paquete con `422 PLAN_NOT_ALLOWED`.

**El chat no repite esas dos preguntas:** las responde con las suyas (`hearingRemoteAnswers` en `lib/agent/hearing-intake.ts`, que las encuentra por `kind` y por sus opciones, nunca por posición ni id). La fecha va tal cual; «¿Es la de mérito?» sí → `tercera-audiencia`, no → `segunda-audiencia`.

- **«No la tengo a mano»:** la fecha queda sin responder. No es un «no»: la ficha del contrato la pide en su paso «Preguntas» y contygo vuelve a evaluar antes de enviar el código.
- **Audiencia en menos de 7 días:** el chat lo dice («Henry necesita al menos 7 días…»), el cierre dice «Tu audiencia es en pocos días: Henry te ayuda a prepararla por WhatsApp» con el botón «Hablar con Henry», y la ficha manda a WhatsApp. Con otro reparo de contygo, el cierre es «Antes de reservar, Henry revisa tu caso contigo».
- **La ficha solo ofrece el paquete de su audiencia.** El servidor de la landing también comprueba `allowedPlanIds` antes de enviar el código, y un `PLAN_NOT_ALLOWED` de contygo devuelve a la persona al paso del paquete.

Que el servicio exista no basta: hasta el 15-10-2026 la ficha lo mandaba a WhatsApp porque la landing no conocía el `kind` `single_choice` (lo trataba como «desconocido»). Desde entonces lo responde, para este y cualquier otro servicio.

## La evaluación

Las tres preguntas que aprobó el dueño (`lib/agent/hearing-intake.ts`):

1. ¿Tienes una audiencia programada en la corte de inmigración? Sin audiencia, el chat termina y Henry orienta por WhatsApp: el cierre dice «Hablar con Henry» y la ficha no abre el contrato.
2. ¿Cuándo es tu próxima audiencia? Vale «No la tengo a mano». Si faltan 3 días o menos, el agente avisa que reserve cuanto antes.
3. ¿Esa audiencia es la de mérito, donde se presenta tu caso completo? Sí: preparación para la tercera audiencia. No: para la segunda.

El criterio es el de [la página de la asesoría](https://links.usalatinoprime.com/asesoria): «La de tu próxima cita en la corte. Si es una audiencia preliminar, la segunda; si es tu audiencia de mérito, la tercera.» Al llegar al contrato, la ficha solo ofrece el paquete de esa audiencia. Las respuestas de la landing llevan claves `audiencia.*` y no salen hacia contygo: salen las de contygo que se derivan de ellas (sección anterior).

## Los vídeos

**Vídeo 1 (12-10-2026).** La entrega del dueño, `ContyGo-Preparacion-Audiencia-1-Corregido-Web-720p.mp4` (26.27 MB), comprimida como los demás (`docs/contygo-video-web.md`): `public/contygo/films/preparacion-audiencia-v1-720p.mp4`, 1:20 (79.583 s, 1910 fotogramas), 11.31 MB. `PREPARACION_AUDIENCIA_VIDEO`, en `lib/contygo-presentation.ts`, centraliza el archivo, la portada y la duración. Con él, la vitrina dice «Ver la guía · 1:20» y el servicio aparece en el cierre de la página («Guía en vídeo»), con el fotograma del segundo 7 (`public/contygo/v7/cierre-preparacion-audiencia.webp`). La vista previa de WhatsApp usa ese mismo fotograma.

**Vídeo 2 (12-10-2026).** La entrega `ContyGo-Preparacion-Audiencia-2-Web-720p.mp4` (49.51 MB), comprimida igual: `public/contygo/films/preparacion-audiencia-video2-v1-720p.mp4`, 2:29 (149.083 s, 3578 fotogramas), 21.54 MB. `PREPARACION_AUDIENCIA_VIDEO_2` sustituye al clip provisional. El vídeo presenta las dos sesiones con Henry y sus precios ($150 y $350, 45 minutos), el pago con tarjeta o Zelle y el cambio de horario por WhatsApp. El botón del cierre es «Revisar mi contrato» (o «Hablar con Henry» sin audiencia).

**Ilustración provisional.** La vitrina usa la escultura de papel de «Corte» (`public/contygo/v8/servicio-preparacion-audiencia.webp`, copia de `categoria-corte.webp`) hasta que haya una propia del sistema V8.

## Simulador

`scripts/contygo-mock-server.cjs` reproduce el servicio como está en producción: los dos paquetes, las dos preguntas, la regla de 7 días, `allowedPlanIds` y el `422 PLAN_NOT_ALLOWED`. El código de prueba es `481920`. Enlace directo: `/preparacion-de-audiencia` (también `/preparacion-audiencia` y `/audiencia`).

## Reserva directa con Henry (08-12-2026)

El dueño: «quiero cambiar el flujo de la preparación de audiencia, que vaya directo a separar en calendario una cita con Henry… más sencillo, sin que pase el flujo de los videos y eso, solo las 2 etapas, un flujo rápido de elegir cuál de las 2 etapas y que separe la agenda con Henry y que vaya al pago con Zelle». Eligió que la reserva se haga en **Citas con Henry** (citas.contygo.app, otro proyecto), que ya tiene la agenda de Henry, cobra por Zelle y confirma por correo. Para este servicio queda sin efecto la regla «todo flujo termina en el contrato».

**Qué ve la persona.** Una sola pregunta, «¿Cuál es tu próxima audiencia?», el título «Escoge tu preparación» y, a la vista desde el principio, dos tarjetas en su orden, unidas por el hilo verde: «Segunda audiencia, la preliminar» y «Audiencia final, Audiencia Individual o de Méritos». (El nombre de la última lo pidió el dueño el 08-12-2026: «en vez de tercera audiencia cámbialo a: audiencia final (Audiencia Individual o de Méritos)»; el código del enlace, `?servicio=tercera`, no cambia. Ese mismo día pidió que primero saliera un cuadro, «Audiencia de mérito», que al tocarlo desplegaba las dos; el 09-12-2026 lo quitó: «ahora mismo el sistema está para que el cliente dé click y despliegue el servicio, eso no debería de ser, quiero que ya esté desplegado… en vez que diga "audiencia de mérito" que diga: "Escoge tu preparación"».) Cada tarjeta dice primero qué se juega ese día y después cómo es la audiencia y qué se hace con Henry (09-12-2026; el contenido lo dictó el dueño y se redactó «más profesional, con el contexto real de cada audiencia»: la segunda, «Un error en una respuesta puede perjudicar tu caso de asilo» y unos 50 minutos ante el juez; la final, «Es la audiencia donde el juez decide tu caso», una entrevista de hasta 3 horas y más de 40 preguntas. Esas cifras son del dueño y hablan de la audiencia en la corte; Citas enseña las mismas frases). Cada una lleva además su precio y los minutos de la sesión, y toda la tarjeta se toca («Elegir día y hora»). Debajo: «Después eliges tu día y tu hora en la agenda de Henry y pagas por Zelle», el próximo horario libre (en la hora de la persona), el criterio para no equivocarse (preliminar = segunda; de mérito = tercera, el de `hearing-intake.ts`) y el aviso legal de siempre. Al tocar una, el navegador va, en la misma pestaña, a `citas.contygo.app/reservar?servicio=segunda` o `…=tercera`.

**De dónde salen el precio y el horario.** De Citas, nunca del catálogo de ContyGo: lo que se cobra lo decide Citas.

- `lib/contygo-citas.ts`: los enlaces (`hearingBookingUrl`, con `utm_source=landing` y el lugar de la página en `utm_medium`), los textos y `readHearingBooking`, que revisa la respuesta de Citas antes de que nada llegue a la pantalla (centavos enteros, los dos códigos, un horario que aún no pasó). Lo que no cuadra es «sin datos».
- `lib/contygo-citas-server.ts` y `GET /api/citas/audiencia`: le piden a Citas `GET {CITAS_URL}/api/audiencia` con 4 s de plazo. Una consulta por minuto y por instancia (15 s tras un fallo); el CDN guarda la respuesta ese mismo tiempo. Siempre responde 200.
- **Sin datos** (Citas caída, lenta, sin esa ruta o con otra forma) las tarjetas van **sin precio, sin minutos y sin horario**, y los enlaces siguen funcionando. No se enseña ninguna cifra que Citas no haya dado.
- `CITAS_URL` (solo servidor) es opcional: sin ella vale `https://citas.contygo.app`. Solo se acepta `https`, o `http` en `localhost`/`127.0.0.1` fuera de producción (para probar contra la reserva local, `CITAS_URL=http://localhost:3200`).

**Dónde aparece.** `components/contygo/audiencia/`: `HearingChooser` (las dos tarjetas), `HearingDialog` (la ventana de la página; en el celular, una hoja que sube) y `useHearingBooking` (una sola petición por página).

| Entrada | Qué pasa ahora |
|---|---|
| Tarjeta del servicio en la página, su fila en los tramos y la tarjeta del cierre | Abren la ventana del selector. `ContygoLanding` es el punto único: para este servicio monta `HearingDialog` en vez de la guía (`ServiceCinemaDialog`). En el cierre, la tarjeta dice «Reserva con Henry» y lleva un calendario en vez de «Guía en vídeo» |
| `/preparacion-de-audiencia`, `/preparacion-audiencia`, `/audiencia` y `/?servicio=preparacion-audiencia` | Abren la landing con el selector encima. La vista previa del link ya no promete vídeo ni contrato |
| Asistente escrito (`LandingChat`), también a pantalla completa en `/empieza` | «Tengo audiencia en corte», o cualquier camino que lleve a este servicio, enseña el selector dentro de la conversación. En su tarjeta el botón es «Elegir mi audiencia»; no hay «Revisar si califico», ni vídeo, ni contrato |
| Asistente de voz (`ChatCall`) | Al presentar o elegir este servicio, la pantalla enseña el selector y la asistente dice una sola frase, tal cual («La preparación de audiencia la reservas directo con Henry…»). No hace sus preguntas, no pide datos y no dice precios (`liveChatBooking`, estado «reserva»). Al tocar una audiencia la llamada se cierra |
| Carta del equipo (`/links`) | El mensaje para el cliente dice «Elige tu audiencia y reserva tu hora con Henry aquí:» con el mismo link, `landing.contygo.app/audiencia` |

Lo que sabe el asistente (`service-faq.ts`, `landing-chat.ts`) dice que se reserva directo en la agenda de Henry; ya no dice «desde $…» del catálogo para este servicio ni la regla de los 7 días, que era de la plataforma.

**Lo que quedó fuera de uso** (sigue en el código y en sus pruebas, pero la página ya no llega a ello para este servicio): las tres preguntas (`lib/agent/hearing-intake.ts` y su parte de `/api/agent/service-intake`), la pregunta del guion sobre el I-589 (`service-scripts.ts`), los dos vídeos (`PREPARACION_AUDIENCIA_VIDEO` y `…_VIDEO_2`, los archivos siguen en `public/contygo/films`), el cierre «Hablar con Henry» y el paquete por audiencia en la ficha del contrato. El servicio sigue existiendo en la plataforma contygo: quien llame a su API todavía puede crear ese contrato; apagarlo allá es decisión del dueño.

**Pendiente o a la vista.**

- El «desde» que muestran las tarjetas del catálogo y del cierre para este servicio todavía sale del catálogo de ContyGo (hoy coincide con Citas: $150). Si Henry cambia el precio en Citas, hay que cambiarlo también en la plataforma o quitar ese «desde».
- La lista «Copiar requisitos» de `/links` para este servicio sigue siendo el borrador «Documentos para el contrato…»: ya no hay contrato; falta que Henry diga qué se le pide a quien reserva.
- No se mide el toque en una audiencia con un evento propio de Meta: al abrir el selector sale el `ViewContent` de siempre.

Pruebas: `tests/audiencia-citas.test.cjs`.
