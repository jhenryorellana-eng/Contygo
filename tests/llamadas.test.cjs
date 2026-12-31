const test = require('node:test');
const assert = require('node:assert/strict');
const { mockFetch, contygoDefaults, browser, freshModules } = require('./helpers/contygo-harness.cjs');
const { callSlots, isCallSlot, callSummary, callHandoff, knownTimezone, closesWithTeam, CALL_DAYS } = require('../lib/contygo-llamadas.ts');
const { POST } = require('../app/api/llamadas/route.ts');
const { GET } = require('../app/api/llamadas/horarios/route.ts');

// Landing de ADS (14-12-2026): «Quiero que me llamen ahora» y «Agendar una llamada». El dueño: «no será videollamada,
// debe de ser una llamada nada más, y debe de ser un calendario del equipo y a la vez que llegue al CRM».
const REF = 'web-0f1e2d3c-4b5a-4c6d-8e7f-0a1b2c3d4e5f';
const HOUR = 3600e3;
/** El horario del equipo en el CRM: hoy desde dentro de dos horas (en punto) y mañana, seis horas cada día. */
const teamWindows = () => {
  const start = Math.ceil((Date.now() + 2 * HOUR) / HOUR) * HOUR;
  return [0, 24].map(plus => ({ startUtc: new Date(start + plus * HOUR).toISOString(), endUtc: new Date(start + (plus + 6) * HOUR).toISOString() }));
};
let b, net, windows;
const availability = () => ({ status: 200, body: { timezone: 'America/Denver', openNow: false, nextOpeningAt: windows[0].startUtc, windows } });
const ask = body => POST(b.request('/api/llamadas', { serviceId: 'visa-juvenil', externalRef: REF, displayName: 'Ana Pérez', phone: '(305) 555-0199', ...body }));
const leadPut = () => net.calls.find(call => call.method === 'PUT' && call.path.startsWith('/leads/'));
const handoff = () => net.calls.find(call => call.method === 'POST' && call.path === '/handoffs');
test.beforeEach(() => {
  delete process.env.TURNSTILE_SECRET_KEY; // el CI la define; sin ella, fuera de producción no se pide CAPTCHA
  freshModules(); net = mockFetch(); contygoDefaults(net); b = browser(); b.newIp(); windows = teamWindows();
  net.on('GET', '/team-availability', availability);
  net.on('POST', '/handoffs', { status: 200, body: { ok: true } });
});

test('las horas que se ofrecen salen del horario del equipo: cada media hora, con media hora de aviso y sin repetir', () => {
  const now = new Date('2026-12-14T15:48:00.000Z');
  const day = [{ startUtc: '2026-12-14T16:00:00.000Z', endUtc: '2026-12-15T01:00:00.000Z' }];
  const slots = callSlots(day, now);
  assert.equal(slots[0], '2026-12-14T16:30:00.000Z', 'las 16:00 quedan a 12 minutos: muy pronto para agendar');
  assert.equal(slots.at(-1), '2026-12-15T00:30:00.000Z', 'la última llamada termina con el horario');
  assert.equal(slots.length, 17);
  assert.deepEqual(callSlots([...day, { startUtc: '2026-12-14T20:00:00.000Z', endUtc: '2026-12-14T22:00:00.000Z' }], now), slots, 'dos ventanas que se pisan no repiten horas');
  assert.deepEqual(callSlots([{ startUtc: 'mal', endUtc: 'peor' }, { startUtc: '2026-12-14T20:00:00.000Z', endUtc: '2026-12-14T19:00:00.000Z' }], now), [], 'una ventana rota no ofrece nada');
  const far = [{ startUtc: '2026-12-30T16:00:00.000Z', endUtc: '2026-12-30T20:00:00.000Z' }];
  assert.deepEqual(callSlots(far, now), [], `nada más allá de ${CALL_DAYS} días`);
});

test('una hora solo vale si sigue en el horario del equipo en ese momento', () => {
  const now = new Date('2026-12-14T15:48:00.000Z');
  const day = [{ startUtc: '2026-12-14T16:00:00.000Z', endUtc: '2026-12-15T01:00:00.000Z' }];
  assert.equal(isCallSlot(day, '2026-12-14T18:00:00.000Z', now), true);
  assert.equal(isCallSlot(day, '2026-12-14T18:15:00.000Z', now), false, 'fuera de la media hora');
  assert.equal(isCallSlot(day, '2026-12-14T16:00:00.000Z', now), false, 'ya está encima');
  assert.equal(isCallSlot(day, '2026-12-15T02:00:00.000Z', now), false, 'el equipo ya cerró');
  for (const bad of [null, 5, '', 'mañana a las 3', '2026-12-14 18:00', '2026-12-14T18:00:00-07:00']) assert.equal(isCallSlot(day, bad, now), false);
});

test('lo que lee ventas dice qué pidió y a qué hora, en la hora de la oficina y en la de la persona, sin sus datos', () => {
  const now = callSummary({ serviceName: 'Asilo Político', mode: 'now' });
  assert.match(now, /Asilo Político/); assert.match(now, /LLAMEN AHORA/);
  const later = callSummary({ serviceName: 'Visa Juvenil Premium', mode: 'schedule', startsAt: '2026-12-15T17:00:00.000Z', officeTimezone: 'America/Denver', clientTimezone: 'America/New_York' });
  assert.match(later, /10:00 am \(hora de la oficina, America\/Denver\)/);
  assert.match(later, /America\/New_York\): martes, 15 de diciembre, 12:00 pm/);
  assert.match(later, /Falta confirmársela/, 'es un pedido: el equipo la confirma');
  assert.doesNotMatch(later, /a\.m\.|p\.m\./, 'sin los puntos que dejan «p.m..» al final de una frase');
  const same = callSummary({ serviceName: 'ITIN', mode: 'schedule', startsAt: '2026-12-15T17:00:00.000Z', officeTimezone: 'America/Denver', clientTimezone: 'America/Denver' });
  assert.doesNotMatch(same, /En su hora/, 'misma zona: una sola hora');
  assert.equal(callHandoff({ externalRef: REF, serviceName: 'ITIN', mode: 'now', summary: now }).urgency, 'high');
  assert.equal(callHandoff({ externalRef: REF, serviceName: 'ITIN', mode: 'schedule', summary: later }).urgency, 'normal');
  assert.equal(knownTimezone('America/New_York'), 'America/New_York');
  for (const bad of ['Marte/Olimpo', 'America/New_York; DROP', '', null, 'x'.repeat(80)]) assert.equal(knownTimezone(bad), null);
});

test('Visa Juvenil la cierra el equipo por teléfono; los demás servicios ofrecen «Hazlo tú mismo»', () => {
  assert.equal(closesWithTeam('visa-juvenil'), true);
  for (const id of ['asilo', 'permiso-de-trabajo', 'itin', 'i-360']) assert.equal(closesWithTeam(id), false);
});

test('horarios: las horas del equipo llegan a la página; si el CRM no responde, la página pide el número sin calendario', async () => {
  const open = await (await GET()).json();
  assert.equal(open.calendar, true);
  assert.deepEqual(open.slots, callSlots(windows, new Date()));
  assert.equal(open.openNow, false); assert.equal(open.nextOpeningAt, windows[0].startUtc);
  net.on('GET', '/team-availability', { status: 403, body: { error: { code: 'FORBIDDEN' } } });
  const closed = await (await GET()).json();
  assert.deepEqual({ ok: closed.ok, calendar: closed.calendar, slots: closed.slots }, { ok: true, calendar: false, slots: [] });
});

test('«Quiero que me llamen ahora»: lead en el CRM con el pedido y aviso urgente al puesto', async () => {
  const res = await ask({ mode: 'now', attribution: { sourceUrl: 'https://landing.invalid/empieza/visa-juvenil?fbclid=abc', utm: { utm_source: 'facebook' } } });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, alerted: true });
  const lead = leadPut();
  assert.equal(lead.path, `/leads/${REF}`);
  assert.equal(lead.json.source, 'web'); assert.equal(lead.json.phoneE164, '+13055550199'); assert.equal(lead.json.fullName, 'Ana Pérez');
  assert.match(lead.json.aiSummary, /LLAMEN AHORA/);
  assert.doesNotMatch(lead.json.aiSummary, /Ana|3055550199/, 'el resumen no repite datos de la persona');
  assert.equal(lead.json.attribution.sourceUrl, 'https://landing.invalid/empieza/visa-juvenil');
  assert.equal(handoff().json.leadExternalRef, REF); assert.equal(handoff().json.urgency, 'high');
  assert.equal(net.calls.some(call => call.path === '/team-availability'), false, 'para «ahora» no hace falta leer el calendario');
});

test('«Agendar una llamada»: la hora tiene que ser una del equipo; una que ya no está se rechaza sin tocar el CRM', async () => {
  const slot = callSlots(windows, new Date())[3];
  const ok = await ask({ mode: 'schedule', startsAt: slot, timezone: 'America/New_York' });
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { ok: true, alerted: true, startsAt: slot });
  assert.match(leadPut().json.aiSummary, /PIDIÓ UNA LLAMADA/); assert.match(leadPut().json.aiSummary, /America\/New_York/);
  assert.equal(handoff().json.urgency, 'normal');

  net.calls.length = 0; b.newIp();
  const stale = await ask({ mode: 'schedule', startsAt: new Date(Date.parse(windows[1].endUtc) + 5 * HOUR).toISOString() });
  assert.equal(stale.status, 409);
  assert.equal((await stale.json()).error, 'slot_unavailable');
  assert.equal(leadPut(), undefined); assert.equal(handoff(), undefined);

  net.calls.length = 0; b.newIp();
  net.on('GET', '/team-availability', { status: 403, body: { error: { code: 'FORBIDDEN' } } });
  assert.equal((await ask({ mode: 'schedule', startsAt: slot })).status, 503, 'sin calendario no se promete una hora');
  assert.equal(leadPut(), undefined);
});

test('si la clave de la landing no puede avisar al puesto, el pedido queda igual en el lead', async () => {
  net.on('POST', '/handoffs', { status: 403, body: { error: { code: 'FORBIDDEN' } } });
  const res = await ask({ mode: 'now' });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, alerted: false });
  assert.match(leadPut().json.aiSummary, /LLAMEN AHORA/);
});

test('sin nombre, sin teléfono válido o con un servicio que no existe no se registra nada', async () => {
  const noPhone = await ask({ mode: 'now', phone: '123' });
  assert.equal(noPhone.status, 400); assert.ok((await noPhone.json()).errors.phone);
  const noName = await ask({ mode: 'now', displayName: '12345' });
  assert.equal(noName.status, 400); assert.ok((await noName.json()).errors.displayName);
  assert.equal((await ask({ mode: 'now', serviceId: 'no-existe' })).status, 400);
  assert.equal((await ask({ mode: 'otra-cosa' })).status, 400);
  assert.equal((await ask({ mode: 'now', externalRef: 'x' })).status, 400);
  assert.equal(net.calls.length, 0);
});
