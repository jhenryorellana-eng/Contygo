// La evaluación se recuerda en el aparato (09-12-2026). El dueño, al separar el link del vídeo (con su evaluación) del
// link del contrato: «que pueda guardar la información del cliente, para cuando se le envíe el link de contrato el bot
// tenga toda esa información y solo pase al proceso del contrato; así no está teniendo que llenar 2 informaciones», y
// «que el cliente sienta que está hablando con la misma persona».
// Aquí se comprueba lo que no depende del modelo ni del navegador: la memoria (por servicio, treinta días, se borra), que
// el servidor vuelve a comprobar las respuestas guardadas, lo que dice la asistente a quien regresa y que cada pieza
// está cableada (la guía guarda, el link de contrato lee, la llamada no repite).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { ids, mockFetch, contygoDefaults, browser, freshModules } = require('./helpers/contygo-harness.cjs');
const memory = require('../lib/contygo-api/browser.ts');
const config = require('../lib/agent/live-call-config.ts');

const realServer = require('../lib/agent/server.ts');
const server = { ...realServer, agentEnabled: true, getGenAI: () => ({ models: { generateContent: async () => { throw new Error('offline'); } } }) };
const load = Module._load;
Module._load = function (request, ...args) { return request === '@/lib/agent/server' ? server : load.call(this, request, ...args); };
delete require.cache[require.resolve('../app/api/agent/service-intake/route.ts')];
const { POST } = require('../app/api/agent/service-intake/route.ts');
Module._load = load;

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const ymd = days => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);

/** Un aparato: su localStorage de verdad (un Map) y un sessionStorage que esta memoria no debe tocar. */
function device({ broken = false } = {}) {
  const local = new Map(), touched = [];
  global.window = {
    localStorage: {
      getItem: key => { if (broken) throw new Error('bloqueado'); return local.has(key) ? local.get(key) : null; },
      setItem: (key, value) => { if (broken) throw new Error('bloqueado'); local.set(key, String(value)); },
      removeItem: key => { if (broken) throw new Error('bloqueado'); local.delete(key); },
    },
    sessionStorage: new Proxy({}, { get: (_, key) => { touched.push(key); return () => null; } }),
  };
  return { local, touched };
}
const session = (answers, more = {}) => ({ watched: true, externalRef: 'web-00000000-0000-4000-8000-000000000001', answers, messages: [], complete: true, field: null, eligible: true, ...more });

let b, net;
const say = async body => (await POST(b.request('/api/agent/service-intake', body))).json();
test.beforeEach(() => { freshModules(); net = mockFetch(); contygoDefaults(net); b = browser(); b.newIp(); });
test.afterEach(() => { delete global.window; });

test('la memoria del aparato: una evaluación por servicio, en localStorage, y se borra', () => {
  const { local, touched } = device();
  assert.equal(memory.readEvaluation('apelacion'), null, 'un aparato nuevo no recuerda nada');
  memory.rememberEvaluation('apelacion', session({ [ids.apelQ]: ymd(5) }, { displayName: 'Ana Prueba', phone: '+13855550123' }));
  memory.rememberEvaluation('visa-juvenil', session({ a: true }, { complete: false }));
  assert.equal(memory.readEvaluation('apelacion').session.displayName, 'Ana Prueba');
  assert.equal(memory.readEvaluation('visa-juvenil').session.complete, false, 'la de otro servicio, aparte');
  assert.equal(memory.readEvaluation('asilo'), null, 'la de un servicio no sirve para otro');
  assert.deepEqual([...local.keys()], ['contygo.evaluacion'], 'una sola clave');
  assert.deepEqual(touched, [], 'la pestaña (sessionStorage) no se toca: ahí sigue viviendo la ficha');
  // Responder otra vez en la guía la reemplaza.
  memory.rememberEvaluation('apelacion', session({ [ids.apelQ]: ymd(2) }, { displayName: 'Luis' }));
  assert.equal(memory.readEvaluation('apelacion').session.displayName, 'Luis');
  // «Empezar de nuevo» y la firma la borran; las demás se quedan.
  memory.forgetEvaluation('apelacion');
  assert.equal(memory.readEvaluation('apelacion'), null);
  assert.ok(memory.readEvaluation('visa-juvenil'));
  memory.forgetEvaluation();
  assert.equal(local.size, 0, 'sin nada que recordar, la clave desaparece');
});

test('la memoria caduca a los treinta días y nunca rompe la página', () => {
  const { local } = device();
  const day = 86_400_000;
  local.set('contygo.evaluacion', JSON.stringify({ v: 1, services: {
    apelacion: { at: Date.now() - 29 * day, session: session({ [ids.apelQ]: ymd(40) }) },
    asilo: { at: Date.now() - 31 * day, session: session({ a: true }) },
    rota: { at: 'ayer', session: session({ a: true }) },
    vacia: { at: Date.now(), session: null },
  } }));
  assert.ok(memory.readEvaluation('apelacion'), '29 días: sigue');
  assert.equal(memory.readEvaluation('asilo'), null, '31 días: ya no');
  assert.equal(memory.readEvaluation('rota'), null);
  assert.equal(memory.readEvaluation('vacia'), null);
  // Al guardar, lo caducado y lo roto se van.
  memory.rememberEvaluation('itin', session({ a: true }));
  assert.deepEqual(Object.keys(JSON.parse(local.get('contygo.evaluacion')).services).sort(), ['apelacion', 'itin']);
  // Lo que no es de esta versión, o no es JSON, es como no tener nada.
  local.set('contygo.evaluacion', '{"v":2,"services":{"apelacion":{"at":1,"session":{}}}}');
  assert.equal(memory.readEvaluation('apelacion'), null);
  local.set('contygo.evaluacion', 'no es json');
  assert.equal(memory.readEvaluation('apelacion'), null);
  // Modo privado o almacenamiento bloqueado: no recuerda, y no lanza.
  device({ broken: true });
  assert.doesNotThrow(() => { memory.rememberEvaluation('apelacion', session({ a: true })); memory.forgetEvaluation('apelacion'); memory.forgetEvaluation(); });
  assert.equal(memory.readEvaluation('apelacion'), null);
  delete global.window;
  assert.doesNotThrow(() => memory.rememberEvaluation('apelacion', session({ a: true })), 'en el servidor no hay aparato');
  assert.equal(memory.readEvaluation('apelacion'), null);
});

test('las respuestas guardadas se comprueban otra vez con el servidor: completas, a medias o ya fuera de plazo', async () => {
  // Completas: sin preguntar nada, el servidor dice que la evaluación está hecha y contygo la evalúa hoy.
  const done = await say({ serviceId: 'apelacion', answers: { [ids.apelQ]: ymd(5) }, quick: true });
  assert.equal(done.complete, true);
  assert.equal(done.question, null);
  assert.equal(done.eligible, true);
  assert.ok(net.calls.some(call => call.path === '/eligibility/evaluate'), 'la plataforma la evalúa de nuevo, con la fecha de hoy');
  // Las de conversación del guion no cuentan para el contrato: con ellas sin responder, sigue completa.
  const whole = await say({ serviceId: 'apelacion', answers: { [ids.apelQ]: ymd(5) } });
  assert.equal(whole.complete, false, 'la guía completa sí tiene más que preguntar (su guion)');
  // Lo que el aparato trae de más (el guion, una pregunta que ya no existe) no estorba.
  const extra = await say({ serviceId: 'apelacion', answers: { [ids.apelQ]: ymd(5), 'apelacion.inventada': 'x', 'otra-cosa': true }, quick: true });
  assert.equal(extra.complete, true);
  // Fuera de plazo: lo que valía el día de la evaluación puede no valer hoy. La plataforma decide con la fecha de hoy, y
  // su «no» llega tal cual: el final es el de siempre (una persona), no el contrato.
  net.on('POST', '/eligibility/evaluate', { status: 200, body: { eligible: false, missingQuestionIds: [], disqualifiedQuestionIds: [ids.apelQ], disqualified: [{ questionId: ids.apelQ, reason: 'deadline_passed' }], notices: [], allowedPlanIds: null } });
  const late = await say({ serviceId: 'apelacion', answers: { [ids.apelQ]: ymd(90) }, quick: true });
  assert.equal(late.complete, true);
  assert.equal(late.eligible, false, 'el plazo pasó: lo que diga la plataforma hoy, no lo que se guardó');
  contygoDefaults(net);
  // A medias: solo se pregunta lo que falta.
  const first = await say({ serviceId: 'visa-juvenil', answers: {}, quick: true });
  const second = await say({ serviceId: 'visa-juvenil', answers: first.answers, quick: true, field: first.field, answer: first.question.kind === 'yesno' ? 'sí' : first.question.options?.[0]?.code ?? 'sí' });
  assert.equal(second.complete, false);
  const back = await say({ serviceId: 'visa-juvenil', answers: second.answers, quick: true });
  assert.equal(back.complete, false);
  assert.equal(back.field, second.field, 'vuelve a la pregunta donde se quedó, no a la primera');
  assert.equal(back.answered, second.answered);
  assert.ok(back.answered >= 1 && back.total > back.answered);
});

test('lo que dice la asistente a quien regresa: saluda de nuevo y no repite la evaluación', () => {
  const hello = config.liveContractAgain('Visa Juvenil', 'Ana');
  assert.match(hello, /^¡Hola de nuevo, Ana! Soy la asistente virtual de ContyGo\./, 'se presenta como la asistente virtual, igual que en la guía');
  assert.match(hello, /no te las vuelvo a preguntar/);
  assert.match(hello, /vamos directo a tu contrato de Visa Juvenil\.$/);
  assert.match(config.liveContractAgain('Asilo'), /^¡Hola de nuevo! /, 'sin nombre, sin coma colgando');
  assert.equal(config.liveSlip(hello, []), null, 'no promete nada ni da un veredicto');
  // A medias: solo lo que falta.
  assert.match(config.liveContractAgainQuestions('Visa Juvenil', 3, '¿El joven vive en EE. UU.?', 'Luis'), /^¡Hola de nuevo, Luis! .*solo me faltan 3 preguntas\. ¿El joven vive en EE\. UU\.\?$/);
  assert.match(config.liveContractAgainQuestions('Asilo', 1, '¿Cuándo llegaste?'), /solo me falta una pregunta\. ¿Cuándo llegaste\?$/);
  // Los datos: lo que ya se sabe no se pide otra vez.
  assert.equal(config.liveContractMissing(['tu teléfono', 'tu correo'], '¿Y tus apellidos?'), 'También tengo tu teléfono y tu correo. ¿Y tus apellidos?');
  assert.equal(config.liveContractMissing(['tu nombre'], '¿Me das tu número de teléfono, el de Estados Unidos?'), 'También tengo tu nombre. ¿Me das tu número de teléfono, el de Estados Unidos?');
  assert.equal(config.liveContractMissing([], ''), config.LIVE_CONTACT_INTRO, 'sin nada sabido, se piden como siempre');
  // Lo que la guía sabía de la persona entra con las reglas de siempre: un teléfono de fuera de EE. UU. no pasa al contrato.
  const known = config.readCallContact({ nombre: 'Ana', telefono: '+13855550123', correo: 'ana@example.com', correo_confirmado: true });
  assert.deepEqual(known.contact, { firstName: 'Ana', phone: '+13855550123', email: 'ana@example.com' });
  assert.equal(known.confirm, null, 'un correo que la persona ya escribió no se confirma otra vez');
  assert.equal(known.next, '¿Y tus apellidos?', 'lo primero que falta');
  assert.equal(config.readCallContact({ nombre: 'Ana', telefono: '+51987654321', correo: '' }).contact.phone, undefined);
});

test('una voz, un modelo: la evaluadora de la guía y la asistente del contrato son la misma', () => {
  const live = require('../lib/agent/visa-live-config.ts');
  assert.equal(live.VISA_LIVE_VOICE, config.LIVE_CALL_VOICE, 'la voz de la guía es la de la llamada');
  const call = read('lib/agent/live-call.ts');
  assert.equal((call.match(/section\("CÓMO HABLAS", "LAS PREGUNTAS"\)/g) ?? []).length, 2, 'las dos asistentes del chat hablan con las reglas de la llamada de la guía');
  const route = read('app/api/agent/live-call/route.ts');
  assert.match(route, /LIVE_CALL_MODEL/);
  assert.equal((route.match(/voice(?:Name)?:/g) ?? []).length >= 1, true);
});

test('cada pieza está cableada: la guía guarda, el link de contrato lee y comprueba, la llamada no repite', () => {
  const guide = read('components/contygo/rebuild/ServiceCinemaDialog.tsx');
  assert.match(guide, /rememberEvaluation<VisaIntakeSession>\(service\.id, \{ \.\.\.visaSession, messages: \[\], question: null \}\)/, 'la guía deja las respuestas en el aparato, sin la conversación');
  assert.match(guide, /function startOver\(\) \{\n    clearJourney\(\); forgetEvaluation\(service\.id\);/, '«Empezar de nuevo» en la guía también la borra');
  const chat = read('components/contygo/v7/LandingChat.tsx');
  assert.match(chat, /const tab = readJourney<VisaIntakeSession>\(own\.id\)\?\.session, kept = readEvaluation<VisaIntakeSession>\(own\.id\)\?\.session;/, 'la pestaña primero, después el aparato');
  assert.match(chat, /intakeTurn\(serviceId, \{ answers: session\.answers, quick: true \}\)/, 'lo guardado se comprueba con el servidor, solo con las preguntas que evalúan');
  assert.match(chat, /intakeTurn\(serviceId, own \? \{ \.\.\.body, quick: true \} : body\)/, 'en el link de contrato no se hacen las preguntas de conversación del guion');
  assert.match(chat, /if \(outcome && needsPerson\(outcome\)\) \{\n        setWritten\(true\);\n        add\(\{ kind: "close", serviceId, ok: false/, 'si hoy ya no se puede en línea, el mismo final con una persona');
  assert.match(chat, /if \(own\) \{ clearJourney\(\); forgetEvaluation\(own\.id\); setKnown\(null\); \}/, '«Empezar de nuevo» olvida');
  assert.match(chat, /function forgetPerson\(\)/, '«¿No eres…?»: otra persona con el mismo teléfono');
  assert.match(chat, /if \(made\) forgetEvaluation\(made\);/, 'firmado: no queda nada que recordar');
  assert.match(chat, /again=\{known && callFrom === known\.flow \?/, 'la llamada recibe a quien regresa');
  const call = read('components/contygo/v7/ChatCall.tsx');
  assert.match(call, /const back = Boolean\(initial && !initial\.question && again\?\.outcome\);/);
  assert.match(call, /No le repitas las preguntas de la evaluación ni le presentes otros servicios\./);
  assert.match(call, /only \? \{ \.\.\.body, quick: true \} : body/);
  assert.match(call, /if \(!opened\.current\) \{ finish\("write", reason\); return; \}/, 'sin micrófono, quien regresa sigue por escrito en su contrato');
  // La ficha de contratación no cambió de sitio: sigue en la pestaña.
  const state = read('lib/contygo-api/browser.ts');
  assert.match(state, /function storage\(\): Storage \| null \{\n  try \{ return typeof window === "undefined" \? null : window\.sessionStorage; \}/);
});
