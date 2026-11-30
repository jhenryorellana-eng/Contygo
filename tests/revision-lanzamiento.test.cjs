/* La revisión antes del lanzamiento (26-11-2026): lo que se corrigió entonces y no debe volver. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('./helpers/contygo-harness.cjs'); // carga TypeScript
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('la portada se indexa y el sitemap no lista las páginas antiguas de /servicios', () => {
  const home = read('app/page.tsx');
  assert.ok(!/index:\s*false/.test(home) && home.includes('canonical: "/"'), 'la portada no lleva noindex y tiene su canonical');
  assert.ok(!read('app/sitemap.ts').includes('/servicios/'), 'el sitemap no ofrece /servicios/<slug>');
  assert.ok(read('next.config.mjs').includes('{ source: "/servicios/:slug", destination: "/:slug", permanent: false }'), '/servicios/<slug> lleva a la guía del servicio');
  // Cada slug de contygo.app responde en la raíz (su guía o un alias hacia ella): la redirección no cae en 404.
  const { VISIBLE_SERVICES } = require('../lib/contygo-catalog.ts');
  const { getServiceGuideUrl } = require('../lib/contygo.ts');
  const config = read('next.config.mjs');
  for (const service of VISIBLE_SERVICES.filter(item => !item.free)) {
    const guide = getServiceGuideUrl(service.id);
    assert.ok(guide === `/${service.slug}` || config.includes(`"${service.slug}"`), `${service.slug} tiene guía o alias`);
  }
});

test('la marca antigua no llega al público: icono, páginas legales, chat «Prime» y página de error', () => {
  const layout = read('app/layout.tsx');
  assert.ok(layout.includes('/icon-contygo-64.png') && layout.includes('/apple-icon-contygo-180.png') && !layout.includes('"/icon-64.png"'));
  for (const file of ['public/icon-contygo-64.png', 'public/apple-icon-contygo-180.png', 'app/not-found.tsx', 'app/error.tsx', 'app/global-error.tsx']) assert.ok(fs.existsSync(path.join(root, file)), file);
  assert.ok(layout.includes('process.env.AGENT_PREVIEW === "1" && <AgentWidget'), 'el chat antiguo solo en una vista previa');
  for (const route of ['app/api/agent/chat/route.ts', 'app/api/agent/voice-token/route.ts']) assert.ok(read(route).includes('if (process.env.AGENT_PREVIEW !== "1") return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });'), route);
  for (const file of ['components/home/LpHeader.tsx', 'components/home/SiteFooter.tsx']) { const text = read(file); assert.ok(!text.includes('/logo.png') && !/USA Latino Prime\b(?! LLC)/.test(text.replace(/USA LATINO PRIME LLC/g, '')), file); }
  for (const id of ['recorrido', 'plataforma', 'casos']) assert.ok(read('components/home/LpHeader.tsx').includes(`/#${id}`));
  assert.ok(!read('components/contygo/v7/CongratsShow.tsx').includes('Aprobados,'), 'los casos no se anuncian como aprobados');
  for (const file of ['lib/contygo-catalog.ts', 'lib/agent/service-faq.ts', 'lib/agent/hearing-intake.ts', 'lib/agent/service-scripts.ts']) assert.ok(!/consultor migratorio certificado/.test(read(file)), `${file}: «registrado», no «certificado»`);
});

test('/api/meta solo reenvía los eventos del sitio, desde el sitio', async () => {
  const sent = [];
  const original = global.fetch;
  global.fetch = async (url, init) => { sent.push({ url: String(url), body: init?.body ? JSON.parse(init.body) : null }); return new Response('{}', { status: 200 }); };
  process.env.FACEBOOK_CONVERSION_API_TOKEN = 'token-de-prueba';
  for (const key of Object.keys(require.cache)) if (/lib\/meta\/capi|api\/meta\/route/.test(key)) delete require.cache[key];
  const { POST } = require('../app/api/meta/route.ts');
  const { NextRequest } = require('next/server');
  const call = (body, headers = {}) => POST(new NextRequest('https://landing.invalid/api/meta', { method: 'POST', body: JSON.stringify(body), headers: { host: 'landing.invalid', origin: 'https://landing.invalid', cookie: 'meta_consent=granted', 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.7', ...headers } }));
  try {
    assert.equal((await call({ eventName: 'Lead', eventId: 'lead-web-1', customData: { content_ids: ['asilo'], value: 999999, nested: { a: 1 } } })).status, 204);
    assert.equal(sent.length, 1, 'un Lead del sitio sí se reenvía');
    assert.equal(sent[0].body.data[0].event_name, 'Lead');
    assert.deepEqual(Object.keys(sent[0].body.data[0].custom_data), ['value'], 'solo datos planos');
    await call({ eventName: 'Purchase', eventId: 'x-1', customData: { value: 999999, currency: 'USD' } });
    await call({ eventName: 'Lead', eventId: 'x-2' }, { origin: 'https://evil.example' });
    await call({ eventName: 'Lead', eventId: 'x-3' }, { origin: '' });
    await call({ eventName: 'Lead', eventId: 'x-4' }, { cookie: '' });
    await call({ eventName: 'Lead', eventId: 'x'.repeat(200) });
    assert.equal(sent.length, 1, 'ni un nombre inventado, ni otro origen, ni sin consentimiento');
    assert.ok(require('../lib/meta/events.ts').META_EVENT_NAMES.has('CompleteRegistration'));
  } finally { global.fetch = original; delete process.env.FACEBOOK_CONVERSION_API_TOKEN; }
});

test('el contrato no envía un código que la persona no podrá escribir, y el lead no gasta el plazo', () => {
  const flow = read('lib/contygo-api/flow.ts');
  assert.ok(flow.includes('{ deadline: Math.min(deadline, Date.now() + LEAD_SYNC_MS) }'), 'el lead tiene su propio plazo corto');
  assert.ok(flow.indexOf('FIRST_CALL_MIN_MS, (options.budgetMs ?? REQUEST_BUDGET_MS) / 4') < flow.indexOf('contygoApi.createContract(body, idempotencyKey, { phase: "first", deadline })'), 'con poco plazo no se llama a /contracts');
});
