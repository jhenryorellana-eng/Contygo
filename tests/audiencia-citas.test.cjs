// La Preparación de Audiencia se reserva en Citas con Henry (08-12-2026): «que vaya directo a separar en calendario una
// cita con Henry… solo las 2 etapas… y que vaya al pago con Zelle». La landing ya no hace vídeo, preguntas ni contrato
// para este servicio: enseña las dos audiencias y manda a citas.contygo.app. Aquí se comprueba lo que no depende de
// Citas: los enlaces, lo que se acepta de su respuesta (nunca un precio ni un horario que no dio), la ruta que lo sirve
// y que todas las entradas del servicio llevan al selector. Nada sale a la red: fetch queda sustituido.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { root, mockFetch, browser, freshModules } = require('./helpers/contygo-harness.cjs');
const citas = require('../lib/contygo-citas.ts');
const citasServer = require('../lib/contygo-citas-server.ts');
const route = require('../app/api/citas/audiencia/route.ts');

const PROD = 'https://citas.contygo.app';
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const exists = file => fs.existsSync(path.join(root, file));
const soon = () => new Date(Date.now() + 2 * 86_400_000).toISOString();
const answer = (extra = {}) => ({ open: true, minutes: 45, zelle: true, nextSlot: soon(), services: [{ code: 'segunda', priceCents: 15000 }, { code: 'tercera', priceCents: 35000 }], at: new Date().toISOString(), ...extra });

let b, net;
test.beforeEach(() => { freshModules(); citasServer.resetHearingBookingCache(); delete process.env.CITAS_URL; net = mockFetch(); b = browser(); b.newIp(); });
const get = () => route.GET(b.request('/api/citas/audiencia', undefined, { method: 'GET' }));

test('los enlaces: Citas abre su calendario con la audiencia ya elegida, marcada con el lugar de la landing', () => {
  assert.equal(citas.HEARING_SERVICE_ID, 'preparacion-audiencia');
  assert.ok(citas.isBookedWithHenry('preparacion-audiencia') && !citas.isBookedWithHenry('visa-juvenil') && !citas.isBookedWithHenry(null));
  assert.deepEqual(citas.HEARING_STAGES.map(stage => stage.code), ['segunda', 'tercera'], 'en su orden: primero la preliminar');
  assert.equal(citas.hearingBookingUrl('segunda'), `${PROD}/reservar?servicio=segunda&utm_source=landing&utm_medium=audiencia`);
  assert.equal(citas.hearingBookingUrl('tercera', 'http://localhost:3200', 'asistente-web'), 'http://localhost:3200/reservar?servicio=tercera&utm_source=landing&utm_medium=asistente-web');
});

test('la dirección de Citas: la publicada por defecto; otra solo si es https, o http en esta misma máquina fuera de producción', () => {
  assert.equal(citas.citasBase(undefined, true), PROD, 'sin configurar nada en Vercel');
  assert.equal(citas.citasBase('', false), PROD);
  assert.equal(citas.citasBase('https://citas-prueba.vercel.app/', true), 'https://citas-prueba.vercel.app');
  assert.equal(citas.citasBase('http://localhost:3200', false), 'http://localhost:3200');
  assert.equal(citas.citasBase('http://127.0.0.1:3210/reservar', false), 'http://127.0.0.1:3210');
  for (const bad of ['http://localhost:3200', 'http://citas.contygo.app']) assert.equal(citas.citasBase(bad, true), PROD, `${bad} en producción`);
  for (const bad of ['http://otro.sitio', 'javascript:alert(1)', 'citas.contygo.app', 'https://usuario:clave@otro.sitio', 'ftp://x']) assert.equal(citas.citasBase(bad, false), PROD, bad);
});

test('lo que se acepta de Citas: precios en centavos enteros, los dos códigos, minutos y un horario que aún no pasó', () => {
  const slot = soon();
  const good = citas.readHearingBooking(answer({ nextSlot: slot }));
  assert.deepEqual(good, { open: true, minutes: 45, zelle: true, nextSlot: slot, services: [
    { code: 'segunda', url: citas.hearingBookingUrl('segunda'), priceCents: 15000 }, { code: 'tercera', url: citas.hearingBookingUrl('tercera'), priceCents: 35000 }] });
  // Un producto de Citas que esta página no conoce no es suyo: se ignora, y lo demás vale.
  assert.deepEqual(citas.readHearingBooking(answer({ services: [...answer().services, { code: 'asesoria', priceCents: 7000 }] })).services.map(item => item.priceCents), [15000, 35000]);
  // Solo una de las dos con precio: la otra va sin precio, nunca con uno inventado.
  assert.deepEqual(citas.readHearingBooking(answer({ services: [{ code: 'tercera', priceCents: 35000 }] })).services, [{ code: 'segunda', url: citas.hearingBookingUrl('segunda') }, { code: 'tercera', url: citas.hearingBookingUrl('tercera'), priceCents: 35000 }]);
  // Minutos o Zelle que no cuadran: no se dicen. Un horario pasado, sin zona o que no es una fecha: no se enseña.
  assert.equal(citas.readHearingBooking(answer({ minutes: '45' })).minutes, null);
  assert.equal(citas.readHearingBooking(answer({ minutes: 0 })).minutes, null);
  assert.equal(citas.readHearingBooking(answer({ zelle: 'si' })).zelle, null);
  for (const bad of ['2020-01-01T00:00:00.000Z', '2031-01-01 10:00', '2031-01-01T10:00:00', 'mañana', 1767225600000, null]) assert.equal(citas.readHearingBooking(answer({ nextSlot: bad })).nextSlot, null, String(bad));
});

test('una respuesta que no cuadra es «sin datos»: quedan los dos enlaces, sin precio ni horario', () => {
  const none = citas.hearingLinks();
  assert.deepEqual(none, { open: false, minutes: null, zelle: null, nextSlot: null, services: [{ code: 'segunda', url: citas.hearingBookingUrl('segunda') }, { code: 'tercera', url: citas.hearingBookingUrl('tercera') }] });
  const bad = [null, 'ok', [], {}, { open: false, reason: 'closed' }, { open: false, reason: 'unavailable' }, answer({ open: 'true' }), answer({ services: null }), answer({ services: [] }),
    answer({ services: [{ code: 'asesoria', priceCents: 7000 }] }),
    // Un precio que no es un precio (texto, decimales, cero, negativo, desmesurado) o la misma audiencia dos veces: no se confía en nada.
    ...['150', 150.5, 0, -100, 99, 1_000_001, null].map(priceCents => answer({ services: [{ code: 'segunda', priceCents }, { code: 'tercera', priceCents: 35000 }] })),
    answer({ services: [{ code: 'segunda', priceCents: 15000 }, { code: 'segunda', priceCents: 20000 }] })];
  for (const raw of bad) assert.deepEqual(citas.readHearingBooking(raw), none, JSON.stringify(raw));
  assert.doesNotMatch(JSON.stringify(none), /priceCents/);
});

test('el precio y el horario, como se leen: «$150» y «jueves 10 de diciembre, 5:00 p. m.» en la zona de la persona', () => {
  assert.deepEqual([15000, 35000, 14950, 100].map(citas.hearingPrice), ['$150', '$350', '$149.50', '$1']);
  const label = citas.hearingSlotLabel('2026-12-11T00:00:00.000Z', 'America/Denver');
  assert.match(label, /^jueves 10 de diciembre, 5:00\sp\.\s?m\.$/);
  assert.match(citas.hearingSlotLabel('2026-12-11T00:00:00.000Z', 'America/New_York'), /^jueves 10 de diciembre, 7:00\sp\.\s?m\.$/);
  assert.equal(citas.hearingSlotLabel('no es una fecha'), null);
});

test('la ruta: con datos de Citas, los precios y los enlaces; el CDN la guarda un minuto', async () => {
  const slot = soon();
  net.on('GET', `${PROD}/api/audiencia`, { status: 200, body: answer({ nextSlot: slot }) });
  const response = await get();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'public, s-maxage=60, stale-while-revalidate=120');
  assert.deepEqual(await response.json(), { ok: true, open: true, minutes: 45, zelle: true, nextSlot: slot, services: [
    { code: 'segunda', url: `${PROD}/reservar?servicio=segunda&utm_source=landing&utm_medium=audiencia`, priceCents: 15000 },
    { code: 'tercera', url: `${PROD}/reservar?servicio=tercera&utm_source=landing&utm_medium=audiencia`, priceCents: 35000 }] });
  // Una sola consulta a Citas por minuto: la segunda visita no vuelve a preguntar. Y a Citas no le llega nada de nadie.
  await get(); await get();
  assert.equal(net.calls.length, 1);
  assert.deepEqual([net.calls[0].method, net.calls[0].body, Object.keys(net.calls[0].headers)], ['GET', null, ['Accept']]);
});

test('la ruta, con CITAS_URL: pregunta y enlaza a esa dirección (la reserva local de pruebas)', async () => {
  process.env.CITAS_URL = 'http://localhost:3200';
  net.on('GET', 'http://localhost:3200/api/audiencia', { status: 200, body: answer() });
  const data = await (await get()).json();
  assert.deepEqual(data.services.map(item => item.url), ['http://localhost:3200/reservar?servicio=segunda&utm_source=landing&utm_medium=audiencia', 'http://localhost:3200/reservar?servicio=tercera&utm_source=landing&utm_medium=audiencia']);
  assert.deepEqual(data.services.map(item => item.priceCents), [15000, 35000]);
});

test('la ruta, sin datos de Citas (404, caída, lenta, otra cosa): 200 con los enlaces, sin cifras, y se reintenta pronto', async () => {
  const cases = [
    { status: 404, body: { error: 'not_found' } },            // Citas aún sin publicar /api/audiencia
    { status: 500, body: {} },
    { status: 200, body: { open: false, reason: 'closed' } },  // la agenda cerrada: respuesta de verdad, sin precios
    { status: 200, body: answer({ services: [{ code: 'segunda', priceCents: '150' }] }) },
    () => new Error('timeout'),
  ];
  for (const reply of cases) {
    citasServer.resetHearingBookingCache(); net.reset();
    net.on('GET', `${PROD}/api/audiencia`, reply);
    const response = await get(), data = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(data, { ok: true, open: false, minutes: null, zelle: null, nextSlot: null, services: [{ code: 'segunda', url: citas.hearingBookingUrl('segunda') }, { code: 'tercera', url: citas.hearingBookingUrl('tercera') }] });
    const answered = typeof reply !== 'function' && reply.status === 200;
    assert.equal(response.headers.get('cache-control'), answered ? 'public, s-maxage=60, stale-while-revalidate=120' : 'public, s-maxage=15', JSON.stringify(reply));
  }
  // Tras un fallo se vuelve a preguntar a los 15 s (no al minuto); una respuesta buena vale el minuto entero.
  citasServer.resetHearingBookingCache(); net.reset();
  let fail = true;
  net.on('GET', `${PROD}/api/audiencia`, () => fail ? { status: 503, body: {} } : { status: 200, body: answer() });
  const t0 = Date.now();
  assert.equal((await citasServer.loadHearingBooking(t0)).ok, false);
  await citasServer.loadHearingBooking(t0 + 14_000);
  assert.equal(net.calls.length, 1, 'antes de 15 s no se insiste');
  fail = false;
  assert.equal((await citasServer.loadHearingBooking(t0 + 15_000)).body.services[0].priceCents, 15000);
  await citasServer.loadHearingBooking(t0 + 15_000 + 59_000);
  assert.equal(net.calls.length, 2, 'la buena vale un minuto');
  await citasServer.loadHearingBooking(t0 + 15_000 + 60_000);
  assert.equal(net.calls.length, 3);
});

test('lo primero es un solo cuadro, «Audiencia de mérito»: plegado, las dos audiencias no se ven ni reciben el foco', () => {
  const Chooser = require('../components/contygo/audiencia/HearingChooser.tsx').default;
  const markup = renderToStaticMarkup(React.createElement(Chooser, { medium: 'audiencia' }));
  // El cuadro es un botón que dice si está abierto y qué despliega.
  const box = /<button [^>]*aria-expanded="false"[^>]*aria-controls="([^"]+)"[^>]*data-hearing-group=""[^>]*>(.*?)<\/button>/s.exec(markup);
  assert.ok(box, 'el cuadro');
  assert.ok(box[2].includes(`<strong>${citas.HEARING_GROUP}</strong>`) && box[2].includes(citas.HEARING_GROUP_HINT));
  assert.equal(citas.HEARING_GROUP, 'Audiencia de mérito');
  assert.ok(!markup.includes('data-open'), 'empieza plegado');
  // Lo que despliega: las dos audiencias, fuera de la vista y del teclado hasta que se toca.
  const fold = new RegExp(`<div id="${box[1]}"[^>]*aria-hidden="true"`).exec(markup);
  assert.ok(fold && fold.index > box.index, 'las opciones van debajo del cuadro');
  const stages = [...markup.matchAll(/<a [^>]*data-stage="[^"]+"[^>]*>/g)].map(match => match[0]);
  assert.equal(stages.length, 2);
  for (const link of stages) assert.match(link, /tabindex="-1"/);
  assert.ok(stages.every(link => markup.indexOf(link) > fold.index));
  const source = read('components/contygo/audiencia/HearingChooser.tsx'), css = read('components/contygo/audiencia/HearingChooser.module.css');
  assert.match(source, /aria-expanded=\{open\} aria-controls=\{fold\}[^>]*onClick=\{\(\) => setOpen\(value => !value\)\}/);
  assert.match(source, /tabIndex=\{open \? undefined : -1\}/);
  assert.match(css, /\.fold\{display:grid;grid-template-rows:0fr;visibility:hidden/);
  assert.match(css, /\.chooser\[data-open\] \.fold\{grid-template-rows:1fr;visibility:visible/);
});

test('el selector, sin datos: las dos audiencias en su orden, cada tarjeta entera es el enlace, y ninguna cifra', () => {
  const Chooser = require('../components/contygo/audiencia/HearingChooser.tsx').default;
  const markup = renderToStaticMarkup(React.createElement(Chooser, { medium: 'audiencia' }));
  const links = [...markup.matchAll(/<a [^>]*href="([^"]+)"[^>]*data-stage="([^"]+)"/g)].map(match => [match[2], match[1].replace(/&amp;/g, '&')]);
  assert.deepEqual(links, [['segunda', citas.hearingBookingUrl('segunda')], ['tercera', citas.hearingBookingUrl('tercera')]]);
  assert.ok(!/target=/.test(markup), 'en la misma pestaña');
  assert.ok(!/Tercera audiencia|la de mérito/.test(markup), 'el nombre de antes ya no sale');
  for (const text of ['Segunda audiencia', 'la preliminar', 'Audiencia final', 'Audiencia Individual o de Méritos', 'Repasas con Henry qué pasa ese día, ordenas tus preguntas y practicas con calma.',
    'Recorres tu historia de principio a fin y practicas las preguntas más difíciles.', 'Elegir día y hora', 'Después eliges tu día y tu hora en la agenda de Henry y pagas por Zelle.', citas.HEARING_HELP, citas.HEARING_LEGAL]) assert.ok(markup.includes(text), text);
  // Sin el dato de Citas no hay precio, ni minutos, ni horario.
  assert.doesNotMatch(markup, /\$\s?\d|\d+ minutos|Próximo horario/);
  assert.ok(markup.includes('Una sesión con Henry por Zoom'));
  // Dentro del asistente va más apretado y marcado con su lugar.
  const inChat = renderToStaticMarkup(React.createElement(Chooser, { compact: true, medium: 'asistente-web' }));
  assert.ok(inChat.includes('data-compact="true"') && inChat.includes('utm_medium=asistente-web'));
});

test('lo que llega de la ruta al navegador se vuelve a leer: sin forma, sin datos; con forma, sus precios', () => {
  const { readRouteBooking } = require('../components/contygo/audiencia/useHearingBooking.ts');
  const links = citas.hearingLinks().services;
  assert.equal(readRouteBooking(null), null);
  assert.equal(readRouteBooking({ ok: false }), null);
  assert.equal(readRouteBooking({ ok: true, services: [links[0]] }), null, 'faltó una audiencia');
  assert.equal(readRouteBooking({ ok: true, services: [{ ...links[0], url: 'javascript:alert(1)' }, links[1]] }), null);
  const slot = soon();
  assert.deepEqual(readRouteBooking({ ok: true, open: true, minutes: 45, zelle: true, nextSlot: slot, services: [{ ...links[0], priceCents: 15000 }, { ...links[1], priceCents: 'x' }] }),
    { open: true, minutes: 45, zelle: true, nextSlot: slot, services: [{ ...links[0], priceCents: 15000 }, links[1]] });
});

test('los textos: el criterio del dueño (preliminar = segunda; individual o de méritos = audiencia final) y el aviso legal de la guía, tal cual', () => {
  const hearing = require('../lib/agent/hearing-intake.ts');
  assert.equal(citas.HEARING_LEGAL, hearing.HEARING_LEGAL);
  assert.equal(citas.HEARING_ASK, '¿Cuál es tu próxima audiencia?');
  assert.match(citas.HEARING_HELP, /^Si tu próxima audiencia es preliminar, es la segunda\. Si es tu audiencia individual o de méritos, donde se presenta tu caso completo, es la audiencia final\.$/);
  // El nombre que pidió el dueño (08-12-2026): «audiencia final (Audiencia Individual o de Méritos)». El código del enlace no cambia.
  assert.deepEqual(citas.HEARING_STAGES.map(stage => `${stage.code}: ${stage.name}, ${stage.nick}`), ['segunda: Segunda audiencia, la preliminar', 'tercera: Audiencia final, Audiencia Individual o de Méritos']);
  assert.deepEqual(citas.HEARING_STAGES.map(stage => stage.ordinal), ['2.ª', null], 'la final no lleva número');
  for (const line of [citas.HEARING_HELP, citas.HEARING_VOICE_LINE, ...citas.HEARING_STAGES.flatMap(stage => [stage.name, stage.nick])]) assert.doesNotMatch(line, /tercera/i, line);
  // Ni una cifra, ni una promesa, ni si alguien «califica».
  for (const line of [citas.HEARING_ASK, citas.HEARING_GROUP, citas.HEARING_GROUP_HINT, citas.HEARING_GROUP_OPEN, citas.HEARING_HELP, citas.HEARING_LEGAL, citas.HEARING_VOICE_LINE, citas.HEARING_CHAT_LINE, ...citas.HEARING_STAGES.map(stage => stage.work)]) assert.doesNotMatch(line, /\$|\d{2,}|garantiz|califica|ganar/i, line);
});

test('todas las entradas del servicio en la página llevan al selector, no a la guía (vídeo, preguntas, contrato)', () => {
  const landing = read('components/contygo/v7/ContygoLanding.tsx');
  // El punto único por donde se abre un servicio: la tarjeta, el cierre, el link directo y el asistente pasan por aquí.
  assert.match(landing, /service && \(isBookedWithHenry\(service\.id\) \? <HearingDialog origin=\{origin\} onClose=\{closeService\} \/> : <ServiceCinemaDialog service=\{service\} origin=\{origin\} onClose=\{closeService\} \/>\)/);
  assert.match(landing, /<Finale onOpen=\{open\} \/>/);
  assert.match(landing, /<LandingChat [^>]*onService=\{open\}/);
  // Los demás servicios no cambian: su guía se abre igual.
  assert.match(landing, /const ServiceCinemaDialog = dynamic\(loadCinema/);
  // El link directo abre la landing con ese servicio, y su vista previa ya no promete vídeo ni contrato.
  const page = require('../app/[slug]/page.tsx');
  const metadata = page.generateMetadata({ params: { slug: 'preparacion-de-audiencia' } });
  assert.match(metadata.description, /^Elige tu próxima audiencia, la segunda o la audiencia final, y reserva tu sesión con Henry Orellana/);
  assert.doesNotMatch(metadata.description, /vídeo|contrato/);
  assert.match(read('next.config.mjs'), /"preparacion-de-audiencia": \["preparacion-audiencia", "preparacion-audiencias", "audiencia"\]/, 'los atajos siguen llevando a su link');
  // El cierre de la página conserva su tarjeta, con calendario en vez de «Guía en vídeo».
  const finale = read('components/contygo/v7/Finale.tsx');
  assert.match(finale, /filter\(guide => isBookedWithHenry\(guide\.id\) \|\| Boolean\(getRebuildServiceFilm\(guide\.id\)\.src\)\)/);
  assert.match(finale, /booked \? <span className=\{f\.tag\} data-book=""><Calendar \/>Reserva con Henry<\/span>/);
  assert.match(read('components/contygo/v7/ServiceShowcase.tsx'), /isBookedWithHenry\(star\.id\) \? <><Calendar \/>Reservar con Henry<\/>/);
  // La ventana: una pregunta, el selector y cómo cerrarla.
  const dialog = read('components/contygo/audiencia/HearingDialog.tsx');
  assert.match(dialog, /<h2 id="audiencia-titulo">\{HEARING_ASK\}<\/h2>/);
  assert.match(dialog, /<HearingChooser medium="audiencia" \/>/);
  assert.match(dialog, /aria-label="Cerrar"/);
});

test('el asistente escrito: para este servicio no pregunta ni abre contrato; enseña las dos audiencias', () => {
  const chat = read('components/contygo/v7/LandingChat.tsx');
  assert.match(chat, /\| \{ id: number; kind: "hearing" \}/);
  // Elegirlo (por su necesidad, afinando, por lo que pidió la página o tras el vídeo) nunca empieza sus preguntas.
  assert.match(chat, /if \(isBookedWithHenry\(serviceId\)\) \{ add\(\{ kind: "user", text: `Reservar mi \$\{service\.name\}` \}, \.\.\.hearingTurn\(\)\); return; \}\n\s+const fresh: Flow/);
  assert.equal((chat.match(/if \(onlyHearing\((need|step)\.ids\)\)/g) ?? []).length, 2);
  assert.match(chat, /onlyHearing\(ids\) \? \[\{ kind: "hearing" as const \}\]/);
  assert.match(chat, /if \(item\.kind === "hearing"\) return <div key=\{item\.id\} className=\{s\.hearing\}[^\n]*<HearingChooser compact medium="asistente-web" \/>/);
  // En su tarjeta: «Elegir mi audiencia», sin «Revisar si califico» ni vídeo.
  assert.match(chat, /\{isBookedWithHenry\(id\) \? "Elegir mi audiencia" : "Revisar si califico"\}/);
  assert.match(chat, /\{!isBookedWithHenry\(id\) && filmsOf\(id\)\.length > 0 &&/);
  // Sin la IA, quien nombra la audiencia recibe la invitación a reservar, sin «revisar si calificas» ni precio del catálogo.
  const landingChat = require('../lib/agent/landing-chat.ts');
  const reply = landingChat.localLandingReply('quiero preparar mi audiencia', { 'preparacion-de-audiencia': { fromCents: 15000 } });
  assert.deepEqual(reply.serviceIds, ['preparacion-audiencia']);
  assert.match(reply.reply, /Aquí mismo eliges tu audiencia y reservas tu día y tu hora con Henry\.$/);
  assert.doesNotMatch(reply.reply, /califica|\$|contrato/);
  assert.match(landingChat.LANDING_CHAT_RULES, /La Preparación de Audiencia es la excepción: no tiene preguntas ni contrato aquí/);
  const knowledge = landingChat.landingKnowledge({ 'preparacion-de-audiencia': { fromCents: 15000 }, apelacion: { fromCents: 70000 } });
  const line = knowledge.split('\n').find(item => item.includes('(id: preparacion-audiencia)'));
  assert.doesNotMatch(line, /Honorarios desde/, 'su precio lo da Citas, no el catálogo');
  assert.match(knowledge, /reserva su día y su hora directo en la agenda de Henry, en Citas con Henry \(citas\.contygo\.app\)/);
});

test('la carta del equipo: su mensaje invita a reservar con Henry, no a «hacer el contrato»', () => {
  const { LINK_SECTIONS } = require('../lib/contygo-links.ts');
  const items = LINK_SECTIONS.flatMap(section => section.items);
  const hearing = items.find(item => item.key === 'preparacion-audiencia');
  assert.equal(hearing.say, 'Elige tu audiencia y reserva tu hora con Henry aquí:');
  assert.equal(hearing.url, 'landing.contygo.app/audiencia');
  // Los demás tienen dos links desde el 09-12-2026: su guía (vídeo y evaluación) y su contrato. Este, uno solo.
  assert.equal(items.find(item => item.key === 'apelacion').say, 'Mira el video y responde las preguntas de tu caso aquí:', 'los demás: su guía');
  // …y solo ellos piden volver al chat a escribir «Listo» (09-12-2026): aquí no hay link de contrato que esperar.
  assert.equal(hearing.back, undefined);
  assert.match(items.find(item => item.key === 'apelacion').back, /vuelve a este chat y escribe \*Listo\*/);
  assert.equal(items.find(item => item.key === 'apelacion').contractUrl, 'landing.contygo.app/contrato/apelacion', 'y su contrato');
  assert.equal(hearing.contractUrl, undefined, 'no hay contrato que hacer: se reserva');
});

// La llamada de voz del asistente (03-12-2026) todavía no está en todas las ramas: donde está, se comprueba.
test('la voz: presenta este servicio con una sola frase y el selector en pantalla; ni preguntas, ni datos, ni precio', { skip: !exists('components/contygo/v7/ChatCall.tsx') }, () => {
  const config = require('../lib/agent/live-call-config.ts');
  const reply = config.liveChatBooking('Preparación de Audiencia', citas.HEARING_VOICE_LINE);
  assert.deepEqual([reply.estado, reply.literal, reply.di, reply.pregunta_en_curso], ['reserva', true, citas.HEARING_VOICE_LINE, null]);
  assert.match(reply.despues, /no tiene preguntas ni contrato aquí.*No le hagas preguntas de este servicio, no pidas sus datos y no digas ningún precio/);
  // La frase pasa el vigilante: ni veredicto, ni promesa, ni dinero.
  assert.equal(config.liveSlip(citas.HEARING_VOICE_LINE), null);
  assert.equal(config.liveSlip('La segunda cuesta 150 dólares.', [citas.HEARING_VOICE_LINE]), 'dinero', 'un precio dicho de memoria se corta');
  const call = read('components/contygo/v7/ChatCall.tsx');
  // Presentarlo o elegirlo (de voz o tocando su tarjeta) lleva a la reserva; nunca a /api/agent/service-intake.
  assert.equal((call.match(/if \(isBookedWithHenry\(service\.id\)\) return book\(service\.name\);/g) ?? []).length, 2, 'en presentar y en elegir');
  assert.match(call, /function book\(name: string\): LiveReply \{\n\s+setShown\(\[\]\); setPresented\(null\); put\(null\); setStage\("need"\); setBooking\(true\);\n\s+return liveChatBooking\(name, HEARING_VOICE_LINE\);/);
  assert.match(call, /stage === "need" && booking && <div className=\{c\.booking\}>\n\s+<HearingChooser compact medium="asistente-voz"/);
  const { liveChatInstruction, LIVE_CHAT_TOOLS } = require('../lib/agent/live-call.ts');
  const instruction = liveChatInstruction({ catalogue: '- preparacion-audiencia: Preparación de Audiencia.', today: '2026-12-08' });
  assert.match(instruction, /La Preparación de Audiencia es distinta: no tiene preguntas ni contrato aquí, se reserva directo en la agenda de Henry\..*su resultado tiene estado «reserva» y la frase que debes decir tal cual.*No llames a elegir_servicio para ella, no le pidas datos y no digas su precio\./);
  assert.equal(LIVE_CHAT_TOOLS.length, 10, 'las mismas herramientas: no hizo falta ninguna nueva');
});
