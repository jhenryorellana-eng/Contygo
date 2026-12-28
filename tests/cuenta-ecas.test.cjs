// «Cómo crear y activar tu cuenta ECAS» (23-12-2026): la primera guía de la información gratuita. El dueño: «vamos a
// añadir un nuevo servicio… para el flujo de la información gratuita (video con audio)… le daremos la opción de que lo
// haga con el personal de ContyGo y le cobramos 25 $». Lo que estas pruebas cuidan: que la página traiga lo que el
// encargo pide (ver tutorial, ir al portal oficial, el aviso presencial y los 90 días, la fecha de revisión), que nunca
// pida datos privados ni parezca del gobierno, y que el bot y los asesores la encuentren en /links con un video que cabe
// dentro de un chat. Ese mismo día el dueño quitó la descarga: «no dejes el PDF para que lo descarguen». No hay PDF
// en ninguna parte del sitio.
require('./helpers/contygo-harness.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ecas = require('../lib/cuenta-ecas.ts');
const { LINK_SECTIONS, LINKS_FLOW, LINKS_HOST, filmLength, helpLine, linkLine, linkMessage } = require('../lib/contygo-links.ts');
const { CHAT_VIDEO_LIMIT_MB } = require('../lib/contygo-video3.ts');
const { CONTYGO_SERVICES } = require('../lib/contygo-catalog.ts');
const root = path.join(__dirname, '..');
const megabytes = file => fs.statSync(path.join(root, 'public', file)).size / 1e6;
const item = LINK_SECTIONS.flatMap(section => section.items).find(entry => entry.key === 'cuenta-ecas');
const page = () => renderToStaticMarkup(React.createElement(require('../components/contygo/ecas/EcasGuide.tsx').default, { helpHref: 'https://wa.me/1?text=hola' }));
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

test('los archivos existen y pesan lo que la guía dice; el video del chat cabe en WhatsApp', () => {
  for (const file of [ecas.ECAS_FILM.wide, ecas.ECAS_FILM.tall, ecas.ECAS_FILM.posterWide, ecas.ECAS_FILM.posterTall, ecas.ECAS_FILM.thumb, '/contygo/ecas/compartir.jpg'])
    assert.ok(fs.existsSync(path.join(root, 'public', file)), file);
  assert.ok(Math.abs(megabytes(ecas.ECAS_FILM.tall) - ecas.ECAS_FILM.chatMegabytes) < 0.06, `el video pesa ${megabytes(ecas.ECAS_FILM.tall).toFixed(2)} MB`);
  assert.ok(ecas.ECAS_FILM.chatMegabytes < CHAT_VIDEO_LIMIT_MB - 0.5, 'con margen bajo los 16 MB de WhatsApp');
  assert.ok(ecas.ECAS_FILM.seconds >= 300 && ecas.ECAS_FILM.seconds <= 420, 'el encargo pide de 5 a 7 minutos');
  // Las direcciones cortas las sirve next.config.mjs, y /cuenta-ecas no se confunde con un contrato ni con una página de anuncios.
  const config = fs.readFileSync(path.join(root, 'next.config.mjs'), 'utf8');
  assert.ok(config.includes(`{ source: "${ecas.ECAS_FILM.chatPath}", destination: "${ecas.ECAS_FILM.tall}" }`));
  assert.match(config, /notServices = new Set\(\[[^\]]*"cuenta-ecas"/);
  assert.ok(fs.readFileSync(path.join(root, 'app/sitemap.ts'), 'utf8').includes('ECAS_PATH'));
});

test('la página trae lo que el encargo pide: el tutorial, el portal oficial, los avisos y la fecha de revisión', () => {
  const html = page(), words = text(html);
  assert.match(html, /<h1>Cómo crear y activar tu cuenta ECAS<\/h1>/);
  assert.ok(words.includes(ecas.ECAS_ABOUT));
  for (const label of ['Ver tutorial', 'Ir al portal oficial']) assert.ok(words.includes(label), label);
  assert.ok(html.includes(`href="${ecas.ECAS_PORTAL}" target="_blank" rel="noopener noreferrer"`));
  assert.match(html, /<video[^>]* controls=""|<video[^>]*playsInline|<video/i, 'el reproductor');
  // Las tres etapas, en orden, y sus dos plazos.
  const order = ['Registro en internet', 'Verificación presencial', 'Activación e ingreso'].map(title => html.indexOf(`<h3>${title}</h3>`));
  assert.ok(order.every(at => at > 0) && order[0] < order[1] && order[1] < order[2]);
  assert.match(words, /90 días calendario desde tu registro en internet/);
  assert.match(words, /El enlace vale 7 días/);
  assert.match(words, /Tu cuenta aún no está activada/);
  assert.ok(words.includes(ecas.ECAS_WINDOW.en) && words.includes(ecas.ECAS_WINDOW.es), 'la frase para la ventanilla, en los dos idiomas');
  assert.ok(words.includes(ecas.ECAS_REPRESENTED), 'quien tiene abogado remite a él la presentación de documentos');
  assert.ok(words.includes(`Revisada con las fuentes oficiales de EOIR el ${ecas.ECAS_REVIEWED}.`));
  // Todos los enlaces oficiales del encargo, y el soporte de EOIR. Los que salen son del gobierno, y se dice.
  for (const link of ecas.ECAS_OFFICIAL) { assert.ok(html.includes(`href="${link.url}"`), link.url); assert.match(new URL(link.url).host, /(^|\.)justice\.gov$/); }
  assert.equal(ecas.ECAS_OFFICIAL.length, 7);
  assert.ok(words.includes(ecas.ECAS_SUPPORT.email) && words.includes(ecas.ECAS_SUPPORT.phone));
  assert.match(words, /abren páginas del gobierno de Estados Unidos/);
  assert.match(words, /no es el gobierno de Estados Unidos ni está afiliada a él/);
  assert.match(words, /no es asesoría legal ni promete un resultado/);
});

test('la guía no pide datos privados: ni un campo para escribir, y lo dice', () => {
  const html = page(), words = text(html);
  assert.doesNotMatch(html, /<input|<textarea|<select|<form/);
  assert.match(words, /ContyGo no te pedirá tu contraseña, tu A-Number, tus códigos ni tu QR/);
  assert.match(words, /Escribe tus datos solo en las páginas oficiales/);
  // El mensaje de WhatsApp tampoco lleva nada del caso.
  const { whatsappEcasMessage } = require('../lib/contygo-api/messages.ts');
  assert.equal(whatsappEcasMessage(), 'Hola, quiero crear mi cuenta ECAS con un asesor de ContyGo. Vi la guía en la web de ContyGo.');
});

test('con un asesor: 25 dólares, por videollamada, y la visita a la corte la hace el cliente', () => {
  const words = text(page());
  assert.equal(ecas.ECAS_HELP.dollars, 25);
  assert.match(words, /\$25 un solo pago/);
  assert.match(words, /por videollamada/);
  assert.match(words, /La verificación en la corte la haces tú, en persona: nadie puede hacerla por ti/);
  assert.match(words, /El asesor no te pedirá tu contraseña, tus códigos ni tu código QR/);
  assert.doesNotMatch(words, /presencial con (un|tu) asesor|te acompañamos a la corte|vamos contigo/i, 'el acompañamiento es siempre virtual');
  // Todavía no es un servicio del catálogo: no se contrata en línea, y la carta del equipo lo dice.
  assert.ok(!CONTYGO_SERVICES.some(service => /ecas/i.test(service.id + service.slug)), 'cuando exista en la plataforma, el botón pasa al contrato');
  assert.match(ecas.ECAS_HELP.staff, /Todavía no se contrata en línea/);
});

test('en /links: la guía con su video para el chat; el mensaje para el cliente no lleva precio', async () => {
  assert.ok(item && item.free, 'la guía está en la carta');
  assert.equal(item.url, `${LINKS_HOST}/cuenta-ecas`);
  assert.deepEqual([item.film.url, item.film.path, item.film.megabytes, item.film.seconds], [`${LINKS_HOST}/video/ecas.mp4`, '/video/ecas.mp4', ecas.ECAS_FILM.chatMegabytes, ecas.ECAS_FILM.seconds]);
  assert.equal(item.slug, undefined, 'no es un servicio del catálogo: sin precio vivo, sin contrato');
  assert.equal(linkMessage(item), '*Cuenta ECAS (guía gratuita)*\nMira cómo crear y activar tu cuenta ECAS, paso a paso y gratis:\nhttps://landing.contygo.app/cuenta-ecas');
  assert.doesNotMatch(linkMessage(item), /\$|25|precio|pago/i);
  // «Copiar toda la carta» (lo que se le da al bot): gratis, el video, la página y la ayuda pagada como opción.
  assert.equal(linkLine(item, undefined), [
    'Cuenta ECAS (guía gratuita): gratis',
    `Video (archivo para enviar en el chat · ${filmLength(ecas.ECAS_FILM.seconds)} · ${ecas.ECAS_FILM.chatMegabytes} MB): https://landing.contygo.app/video/ecas.mp4`,
    'Página de la guía: https://landing.contygo.app/cuenta-ecas',
    helpLine(item.help),
  ].join('\n'));
  assert.match(helpLine(item.help), /^Opcional, con un asesor de ContyGo: \$25\. /);
  assert.match(LINKS_FLOW, /Las guías gratuitas[^\n]*no tienen evaluación ni contrato[^\n]*No se le pide al cliente su contraseña/);
  // La fila en la página del equipo.
  const html = renderToStaticMarkup(React.createElement(require('../components/contygo/links/LinksMenu.tsx').default));
  const row = html.slice(html.indexOf('id="servicio-cuenta-ecas"'), html.indexOf('id="mas"'));
  for (const piece of ['>Gratis<', '>Video de la guía<', 'href="/video/ecas.mp4" download="ContyGo - Cuenta ECAS (guía gratuita).mp4"', 'Opcional · Con un asesor de ContyGo'])
    assert.ok(row.includes(piece), piece);
  // Lo que lee un programa.
  const feed = await require('../app/api/links/route.ts').GET().json();
  assert.deepEqual(feed.guides.map(guide => guide.id), ['cuenta-ecas']);
  const [guide] = feed.guides;
  assert.deepEqual([guide.free, guide.pageUrl, guide.video.url], [true, 'https://landing.contygo.app/cuenta-ecas', 'https://landing.contygo.app/video/ecas.mp4']);
  assert.ok(guide.video.megabytes < feed.videoLimitMegabytes);
  assert.equal(guide.paidHelp.priceDollars, 25);
  assert.ok(!feed.services.some(service => service.id === 'cuenta-ecas'), 'no se mezcla con los servicios que tienen contrato');
});

test('no hay PDF para descargar: ni en la página, ni en /links, ni en lo que lee el bot, ni como archivo del sitio', async () => {
  const html = page();
  assert.doesNotMatch(html, /\.pdf"|download=|Descargar/i, 'la página no ofrece ninguna descarga');
  assert.equal(ecas.ECAS_PDF, undefined);
  assert.equal(item.pdf, undefined);
  assert.doesNotMatch(linkLine(item, undefined) + linkMessage(item), /pdf/i);
  assert.match(LINKS_FLOW, /No hay PDF para descargar/);
  const links = renderToStaticMarkup(React.createElement(require('../components/contygo/links/LinksMenu.tsx').default));
  assert.doesNotMatch(links.slice(links.indexOf('id="servicio-cuenta-ecas"'), links.indexOf('id="mas"')), /\.pdf|Guía en PDF/i);
  const feed = await require('../app/api/links/route.ts').GET().json();
  assert.doesNotMatch(JSON.stringify(feed.guides), /\.pdf/i);
  assert.ok(!fs.readdirSync(path.join(root, 'public/contygo/ecas')).some(file => /\.pdf$/i.test(file)), 'ningún PDF entre los archivos de la guía');
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'next.config.mjs'), 'utf8'), /cuenta-ecas\.pdf/);
});
