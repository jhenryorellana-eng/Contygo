// /links, la «carta de servicios» del equipo (23-11-2026): cada servicio con su precio vivo y su link. El precio de
// un servicio nunca se escribe en la carta (se lee de la plataforma); y ningún servicio visible puede faltar en ella.
require('./helpers/contygo-harness.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { VISIBLE_SERVICES } = require('../lib/contygo-catalog.ts');
const { LANDING_NEEDS } = require('../lib/agent/landing-chat-ui.ts');
const { LINK_SECTIONS, LINKS_HOST, linkLine, linkMessage, payLine } = require('../lib/contygo-links.ts');
const { REQUIREMENTS, ZELLE_LINE, requirementsText } = require('../lib/contygo-requisitos.ts');
const { planPayments } = require('../lib/contygo-api/payment-options.ts');
const { CONTYGO_DELIVERABLES } = require('../lib/contygo-deliverables.ts');
const root = path.join(__dirname, '..');
const items = LINK_SECTIONS.flatMap(section => section.items);

test('la carta lleva todos los servicios visibles, una vez, con su link corto y su figura', () => {
  const slugs = items.filter(item => item.slug).map(item => item.slug);
  assert.deepEqual([...slugs].sort(), VISIBLE_SERVICES.map(service => service.slug).sort());
  assert.equal(new Set(items.map(item => item.key)).size, items.length);
  for (const item of items) {
    assert.ok(!/^https?:/.test(item.url) && !item.url.endsWith('/'), item.url);
    assert.ok(fs.existsSync(path.join(root, 'public/contygo/v8', `${item.art}.webp`)), item.art);
    assert.ok(item.about.length > 20 && item.say.endsWith(':'), item.name);
  }
  for (const url of ['club.contygo.app', 'citas.contygo.app', 'contygo.app/entrar', LINKS_HOST]) assert.ok(items.some(item => item.url === url), url);
});

test('el precio de un servicio no está escrito en la carta; «más pedido» son los tres del asistente', () => {
  for (const item of items.filter(item => item.slug)) assert.equal(item.plans, undefined, item.name);
  assert.deepEqual(items.filter(item => item.top).map(item => item.key).sort(), LANDING_NEEDS.filter(need => need.top).map(need => need.ids[0]).sort());
});

test('la página se dibuja sin precios inventados y no es para los buscadores', () => {
  const LinksMenu = require('../components/contygo/links/LinksMenu.tsx').default;
  const html = renderToStaticMarkup(React.createElement(LinksMenu));
  assert.match(html, /Carta de servicios/);
  // Un botón por link (más la línea del pie que lo explica), y el mismo mensaje directo a WhatsApp. Desde el 09-12-2026
  // cada servicio que se contrata tiene dos links: su guía (vídeo y evaluación) y su contrato.
  const doors = items.length + items.filter(item => item.contractUrl).length;
  assert.equal((html.match(/>Copiar mensaje</g) || []).length, doors);
  assert.equal((html.match(/href="https:\/\/wa\.me\/\?text=/g) || []).length, doors);
  // Cada uno se nombra una vez más en la nota de arriba, que dice cómo se usan (09-12-2026, los dos flujos del dueño).
  assert.equal((html.match(/>Video y evaluación</g) || []).length, items.filter(item => item.contractUrl).length + 1);
  assert.equal((html.match(/>Contrato directo</g) || []).length, items.filter(item => item.contractUrl).length + 1);
  assert.match(html, /Así se usan los dos links[\s\S]*con un asesor o con el bot[\s\S]*vuelve al chat y escribe <strong>«Listo»<\/strong>/);
  // Lo que el cliente pregunta después sale del catálogo, bajo «Qué incluye».
  assert.equal((html.match(/>Qué incluye</g) || []).length, items.filter(item => item.slug).length);
  assert.equal((html.match(/Más pedido/g) || []).length, 3);
  // Sin los precios vivos solo se ven los del Club y la asesoría, que son productos aparte.
  // La asesoría con Henry: $70, la cifra que dictó el dueño el 03-12-2026.
  assert.deepEqual([...new Set(html.match(/\$[\d,]+/g))].sort(), ['$25', '$250', '$70']);
  // Los requisitos: un botón por servicio del catálogo; la lista no se dibuja hasta abrirla, y sin precio vivo no hay «Pago único».
  assert.equal((html.match(/>Copiar requisitos</g) || []).length, items.filter(item => item.slug).length);
  assert.doesNotMatch(html, /Zelle|>Pago único</);
  // El asistente del equipo: anunciado arriba, a un toque en la esquina y con su caja en la fila de cada servicio
  // (ahí la pregunta es sobre ese servicio). Su panel no se dibuja hasta abrirlo.
  assert.match(html, />Pregunta al asistente</);
  assert.match(html, /¿Tu cliente tiene una duda\?/);
  assert.equal((html.match(/placeholder="Pregunta sobre este servicio"/g) || []).length, items.filter(item => item.slug).length);
  assert.doesNotMatch(html, /role="dialog"/);
  assert.match(fs.readFileSync(path.join(root, 'app/links/page.tsx'), 'utf8'), /robots: \{ index: false, follow: false \}/);
  assert.match(fs.readFileSync(path.join(root, 'app/robots.ts'), 'utf8'), /"\/links"/);
});

// ---------------- 03-12-2026 · cómo se paga cada servicio y sus requisitos, listos para copiar ----------------
const way = (single, line) => ({ single, line, totalCents: 0, downCents: 0, after: 0, eachCents: 0, lastCents: 0, frequency: 'monthly' });
const ONCE = [{ name: 'Sin abogado', dollars: 700, ways: [way(true, 'Pago único de $700')] }];
const PARTS = [{ name: 'Premium', dollars: 3500, ways: [way(false, 'Cuota inicial $500, luego 12 pagos mensuales de $250')] }];
const TWO = [{ name: 'Sin abogado', dollars: 600, ways: [way(false, 'Cuota inicial $300, luego 1 pago mensual de $300'), way(true, 'Pago único de $600')] }];
const PACKS = [{ name: 'Individual', dollars: 100, ways: [way(true, 'Pago único de $100')] }, { name: 'Familiar', dollars: 150, ways: [way(true, 'Pago único de $150')] }];

test('las formas de pago salen de las filas de la plataforma: las del paquete y las de cada cantidad de menores con otro total', () => {
  const row = (totalCents, installmentCount, downpaymentCents, perInstallmentCents, lastInstallmentCents = perInstallmentCents) => ({ totalCents, downpaymentCents, installmentCount, installmentsAfterDownpayment: installmentCount - 1, perInstallmentCents, lastInstallmentCents });
  const plan = {
    id: 'p', name: { es: 'Premium', en: null }, priceCents: 350000, extraPartyPriceCents: 0, installmentOptions: [],
    pricingRules: [{ roleKey: 'minor', mode: 'tiered', includedCount: 0, unitPriceCents: null, beyondUnitPriceCents: null, tiers: [] }],
    paymentOptions: [{ installmentOptionId: null, isDefault: true, frequency: 'monthly', ...row(350000, 13, 50000, 25000), byRoleCount: [
      { roleKey: 'minor', count: 1, status: 'quoted', ...row(350000, 13, 50000, 25000) },
      { roleKey: 'minor', count: 2, status: 'quoted', ...row(500000, 13, 50000, 37500) },
      { roleKey: 'minor', count: 3, status: 'quoted', ...row(550000, 13, 50000, 41666, 41674) },
      { roleKey: 'minor', count: 4, status: 'not_quotable' },
    ] }],
  };
  const { ways, people } = planPayments(plan, key => (key === 'minor' ? 'Menor' : ''));
  assert.deepEqual(ways.map(item => [item.single, item.line, item.downCents, item.after, item.eachCents]), [[false, 'Cuota inicial $500, luego 12 pagos mensuales de $250', 50000, 12, 25000]]);
  // Un menor cuesta lo mismo que la base: no se repite. Cuatro no tiene precio publicado: no se inventa.
  assert.deepEqual(people.map(group => [group.count, group.role, group.ways[0].totalCents, group.ways[0].line]), [
    [2, 'Menor', 500000, 'Cuota inicial $500, luego 12 pagos mensuales de $375'],
    [3, 'Menor', 550000, 'Cuota inicial $500, luego 12 pagos mensuales de $416.66, el último de $416.74'],
  ]);
  assert.deepEqual(planPayments({ ...plan, paymentOptions: [], pricingRules: [] }, () => ''), { ways: [], people: [] });
});

test('el mensaje y la carta dicen cómo se paga: pago único, en partes o las formas publicadas', () => {
  const item = items.find(entry => entry.key === 'apelacion');
  // El primer link termina pidiendo volver al chat a escribir «Listo» (09-12-2026): ahí se envía el segundo.
  assert.equal(linkMessage(item, ONCE), '*Apelación (BIA)*\nPrecio: $700 (pago único)\nMira el video y responde las preguntas de tu caso aquí:\nhttps://landing.contygo.app/apelacion\nCuando termines, vuelve a este chat y escribe *Listo*.');
  // El segundo link (09-12-2026): el mismo mensaje, pero directo al contrato de ese servicio, en el mismo teléfono.
  assert.equal(linkMessage(item, ONCE, 'contract'), '*Apelación (BIA)*\nPrecio: $700 (pago único)\nHaz tu contrato aquí, en este mismo teléfono. La asistente te acompaña paso a paso hasta la firma:\nhttps://landing.contygo.app/contrato/apelacion');
  assert.match(linkMessage(item, PARTS), /Precio: \$3,500\nSe puede pagar en partes: cuota inicial \$500, luego 12 pagos mensuales de \$250\n/);
  assert.match(linkMessage(item, TWO), /Precio: \$600\nFormas de pago: cuota inicial \$300, luego 1 pago mensual de \$300; o pago único de \$600\n/);
  assert.match(linkMessage(item, PACKS), /Precio: desde \$100 \(Individual \$100, Familiar \$150\)\. Pago único\n/);
  // Sin formas publicadas (una API antigua) no se afirma nada del pago; sin precio, tampoco hay precio.
  assert.match(linkMessage(item, [{ name: 'Estándar', dollars: 150 }]), /Precio: \$150\nMira el video/);
  assert.doesNotMatch(linkMessage(item, null), /Precio|\$/);
  assert.match(linkLine(item, PARTS), /^Apelación \(BIA\): \$3,500 \(en partes: cuota inicial \$500, luego 12 pagos mensuales de \$250\)\n/);
  assert.match(linkLine(item, PACKS), /: Individual \$100, Familiar \$150 \(pago único\)\n/);
  assert.equal(payLine(ONCE, 'incluidos los costos de envío por USPS'), 'Pago único de $700, incluidos los costos de envío por USPS');
  assert.equal(payLine(PARTS), 'Pago de $3,500: cuota inicial $500, luego 12 pagos mensuales de $250');
  assert.equal(payLine(PACKS), 'Pago único: Individual $100 o Familiar $150');
  assert.equal(payLine(null), '');
});

test('los requisitos: cada servicio de la carta tiene los suyos; los de la apelación son los que dictó el dueño', () => {
  for (const item of items) assert.equal(Boolean(item.requirements), Boolean(item.slug), item.name);
  assert.deepEqual(Object.keys(REQUIREMENTS).sort(), items.filter(item => item.slug).map(item => item.key).sort());
  // Solo lo dictado por el dueño va como confirmado; lo demás es borrador y la carta lo dice.
  assert.deepEqual(Object.entries(REQUIREMENTS).filter(([, value]) => value.confirmed).map(([key]) => key), ['apelacion']);
  assert.equal(requirementsText(REQUIREMENTS.apelacion, payLine(ONCE, REQUIREMENTS.apelacion.payNote)), [
    '*A. Documentos para el contrato de apelación ante la BIA*',
    '1. Pasaporte o ID (integrantes del asilo)',
    '2. Dirección exacta',
    '3. Correo electrónico',
    '4. Zelle: 801-941-3479 - Jimy Henry Orellana',
    '5. Pago único de $700, incluidos los costos de envío por USPS',
    '',
    '*B. Documentos para subir en la plataforma*',
    '1. NTA (documentos de ingreso)',
    '2. Asilo: I-589',
    '3. Pago del arancel: $1,060 (al tercer día del contrato)',
  ].join('\n'));
  // El precio de la lista es el de hoy: sin precio vivo no se escribe ninguno, y sin documentos aprobados no hay parte B.
  assert.doesNotMatch(requirementsText(REQUIREMENTS.apelacion, payLine(null)).split('*B.')[0], /\$/);
  const bare = requirementsText(REQUIREMENTS['preparacion-audiencia'], payLine(PACKS));
  assert.match(bare, /^\*Documentos para el contrato de preparación de audiencia\*\n1\. Pasaporte o ID\n/);
  assert.ok(bare.includes(ZELLE_LINE) && bare.endsWith('5. Pago único: Individual $100 o Familiar $150'));
  // Un borrador lleva, tal cual, los documentos que el sitio ya muestra del servicio (o los de su respuesta aprobada).
  assert.deepEqual(REQUIREMENTS['visa-juvenil'].upload, CONTYGO_DELIVERABLES['visa-juvenil'].documents.map(entry => entry.replace(/\.$/, '')));
  assert.match(requirementsText(REQUIREMENTS['visa-juvenil'], payLine(PARTS)), /5\. Pago de \$3,500: cuota inicial \$500, luego 12 pagos mensuales de \$250\n\n\*B\. Documentos para subir en la plataforma\*\n1\. Identificación del tutor\n/);
  assert.ok(REQUIREMENTS.impuestos.upload.length && REQUIREMENTS.llc.upload.length && REQUIREMENTS.itin.upload.length);
  // Ninguna lista escribe un precio de ContyGo: solo la tasa del gobierno que dictó el dueño.
  for (const [key, value] of Object.entries(REQUIREMENTS)) assert.deepEqual([...value.bring, ...value.upload].filter(entry => /\$/.test(entry)), key === 'apelacion' ? ['Pago del arancel: $1,060 (al tercer día del contrato)'] : [], key);
});

// 09-12-2026, el dueño: los links los envía un asesor en su chat o el bot de las redes sociales, y el cliente vuelve a ese
// chat al terminar («de ahí sacará la información tanto el bot como el asesor»). La carta lo dice igual en sus tres sitios.
test('la carta dice cómo se usan los dos links, con la misma palabra que pide el final del vídeo', () => {
  const { LINKS_FLOW, LINK_BACK } = require('../lib/contygo-links.ts');
  const { CHAT_WORD, whatsappEvaluationDoneMessage } = require('../lib/contygo-api/messages.ts');
  const closing = require('../components/contygo/juvenil/closingSpeech.ts');
  assert.equal(CHAT_WORD, 'Listo');
  assert.equal(closing.CHAT_WORD, CHAT_WORD, 'la palabra del cierre y la de la carta son la misma');
  assert.equal(LINK_BACK, 'Cuando termines, vuelve a este chat y escribe *Listo*.');
  assert.match(LINKS_FLOW, /^Cómo se usan los dos links de un servicio \(igual con un asesor o con el bot\):\n1\. Se envía el link «Video y evaluación»/);
  assert.match(LINKS_FLOW, /\n2\. Al terminar, la página le pide volver a este chat y escribir «Listo»\.\n3\. Cuando el cliente escribe «Listo», se le envía el link «Contrato directo»/);
  // Quien llegó sin chat escribe al equipo con la misma palabra por delante: un bot de WhatsApp la reconoce igual.
  assert.equal(whatsappEvaluationDoneMessage('Visa Juvenil', 'Ana', 'WEB-ABC123'), 'Listo. Ya vi el video y terminé mi evaluación de Visa Juvenil en la web de ContyGo. Me llamo Ana. ¿Cuál es mi siguiente paso? (ref. WEB-ABC123)');
  assert.equal(whatsappEvaluationDoneMessage('Asilo'), 'Listo. Ya vi el video y terminé mi evaluación de Asilo en la web de ContyGo. ¿Cuál es mi siguiente paso?');
  // «Copiar toda la carta» empieza por esa explicación (es lo que se le da al bot), y el asistente del equipo la conoce.
  const menu = fs.readFileSync(path.join(root, 'components/contygo/links/LinksMenu.tsx'), 'utf8');
  assert.match(menu, /"ContyGo - Carta de servicios\\n\\n" \+ LINKS_FLOW \+ "\\n\\n" \+ LINK_SECTIONS/);
  const { teamKnowledge } = require('../lib/agent/team-chat.ts');
  assert.match(teamKnowledge([]), /volver al chat donde recibió el link y escribir «Listo»/);
});

// 09-12-2026, el dueño: «que la sección de /links tenga 2 links»: el de siempre (vídeo y evaluación) y otro «donde ya los
// lleve directamente a la sección del contrato según el servicio», con el asistente que ya sabe a qué servicio vienen.
test('cada servicio que se contrata tiene dos links: su guía y su contrato, con el mismo nombre corto', () => {
  const { getServiceContractUrl, getServiceGuideUrl } = require('../lib/contygo.ts');
  const { CONTYGO_SERVICES } = require('../lib/contygo-catalog.ts');
  const nextConfig = fs.readFileSync(path.join(root, 'next.config.mjs'), 'utf8');
  for (const item of items.filter(entry => entry.slug)) {
    if (item.key === 'preparacion-audiencia') {
      // Se reserva con Henry: no hay contrato que hacer, y por tanto un solo link.
      assert.equal(item.contractUrl, undefined);
      assert.equal(getServiceContractUrl(item.key), null);
      continue;
    }
    assert.equal(item.contractUrl, item.url.replace(`${LINKS_HOST}/`, `${LINKS_HOST}/contrato/`), item.key);
    assert.ok(item.contractSay.endsWith(':'), item.key);
    // El link corto del contrato llega a una página que existe: es el slug de la guía, o un alias que next.config redirige.
    const short = item.contractUrl.split('/contrato/')[1], canonical = getServiceGuideUrl(item.key).slice(1);
    assert.equal(getServiceContractUrl(item.key), `/contrato/${canonical}`);
    if (short !== canonical) assert.match(nextConfig, new RegExp(`"?${canonical.replace(/-/g, '\\-')}"?: \\[[^\\]]*"${short}"`, 's'), `${short} → ${canonical}`);
    // La carta entera nombra los dos.
    assert.match(linkLine(item, null), new RegExp(`Video y evaluación: https://${item.url}\nContrato directo: https://${item.contractUrl}$`));
    // El mensaje del primer link pide volver al chat; el del segundo no promete nada de la evaluación.
    assert.match(linkMessage(item, null), /\nCuando termines, vuelve a este chat y escribe \*Listo\*\.$/, item.key);
    assert.doesNotMatch(linkMessage(item, null), /contrato/i, item.key);
    assert.doesNotMatch(linkMessage(item, null, 'contract'), /Listo|vuelve/, item.key);
  }
  // Un servicio oculto no tiene link de contrato.
  for (const service of CONTYGO_SERVICES.filter(entry => entry.hidden)) assert.equal(getServiceContractUrl(service.id), null);
  assert.match(nextConfig, /source: `\/contrato\/\$\{alias\}`, destination: `\/contrato\/\$\{canonical\}`/);
});
