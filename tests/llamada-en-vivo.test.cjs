// La llamada en vivo (03-12-2026): «no quiero que esté pregrabado», «que rellene todo mientras entrevista». Gemini 4 Live
// es la voz y el oído; el servidor sigue dando las preguntas y validando cada respuesta. Aquí se comprueba lo que no
// depende del modelo: la ficha de un solo uso con todo dentro, la validación de las respuestas que el modelo entrega
// ya interpretadas (sin llamar a otro modelo) y los datos del contrato que toma al final.
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const fs = require('node:fs');
const path = require('node:path');
const { ids, mockFetch, contygoDefaults, browser, freshModules } = require('./helpers/contygo-harness.cjs');
const { COST_REPLY } = require('../lib/agent/doubts.ts');
const config = require('../lib/agent/live-call-config.ts');

let events = [], tokens = [];
const ai = {
  models: { generateContent: async () => { events.push('modelo'); return { text: '{}' }; } },
  authTokens: { create: async args => { tokens.push(args); return { name: 'auth_tokens/ficha-de-prueba' }; } },
};
const realServer = require('../lib/agent/server.ts');
const server = { ...realServer, agentEnabled: true, getGenAI: () => ai };
const load = Module._load;
Module._load = function (request, ...args) { return request === '@/lib/agent/server' || request.endsWith('/agent/server') || request === './server' ? server : load.call(this, request, ...args); };
for (const path of ['../lib/agent/doubts.ts', '../lib/agent/voiced-reply.ts', '../app/api/agent/service-intake/route.ts']) delete require.cache[require.resolve(path)];
const intakeRoute = require('../app/api/agent/service-intake/route.ts');
const callRoute = require('../app/api/agent/live-call/route.ts');
const { LIVE_CALL_TOOLS, LIVE_GUIDE_TOOLS, liveCallInstruction, liveCallConfig } = require('../lib/agent/live-call.ts');
Module._load = load;

let b;
test.beforeEach(() => { freshModules(); contygoDefaults(mockFetch()); b = browser(); b.newIp(); events = []; tokens = []; server.agentEnabled = true; });
const post = (body, options) => callRoute.POST(b.request('/api/agent/live-call', body, options));
const turn = async body => (await intakeRoute.POST(b.request('/api/agent/service-intake', body))).json();

test('la ficha: un solo uso, minutos de vida, y dentro el modelo, la voz, las reglas y las herramientas', async () => {
  const response = await post({ serviceId: 'apelacion' });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const data = await response.json();
  assert.deepEqual({ ok: data.ok, token: data.token, model: data.model, voice: data.voice }, { ok: true, token: 'auth_tokens/ficha-de-prueba', model: 'gemini-4-live', voice: config.LIVE_CALL_VOICE });
  const sent = tokens[0].config;
  assert.equal(sent.uses, 1);
  assert.equal(sent.lockAdditionalFields, undefined, 'sin lista de campos: todos quedan fijados');
  assert.ok(new Date(sent.expireTime) - Date.now() < 15 * 60 * 1000 + 5000);
  const locked = sent.liveConnectConstraints;
  assert.equal(locked.model, 'gemini-4-live');
  assert.deepEqual(locked.config.responseModalities, ['AUDIO']);
  assert.equal(locked.config.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, config.LIVE_CALL_VOICE);
  assert.match(locked.config.systemInstruction, /«Apelación/);
  assert.ok(locked.config.systemInstruction.includes(COST_REPLY), 'de dinero no habla: la respuesta fija de siempre');
  // La llamada de la guía solo evalúa (09-12-2026): no tiene con qué anotar los datos del contrato, que es otro link.
  assert.deepEqual(locked.config.tools[0].functionDeclarations.map(tool => tool.name), [config.TOOL_ANSWER, config.TOOL_CONTINUE]);
  assert.equal(locked.config.systemInstruction.includes('LOS DATOS DEL CONTRATO'), false);
  assert.equal(locked.config.systemInstruction.includes(config.TOOL_CONTACT), false);
  assert.match(locked.config.systemInstruction, /aquí no se hace el contrato\. No pidas el nombre, el teléfono, el correo ni la dirección/);
  assert.equal(events.length, 0, 'ningún otro modelo interviene');
});

test('la ficha se protege como el resto de la llamada: origen, formato, servicio, clave y un tope por dirección', async () => {
  assert.equal((await post({ serviceId: 'apelacion' }, { headers: { origin: 'https://evil.invalid' } })).status, 403);
  assert.equal((await post({ serviceId: 'apelacion' }, { headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await post({ serviceId: 'no-existe' })).status, 400);
  server.agentEnabled = false;
  assert.equal((await post({ serviceId: 'apelacion' })).status, 503);
  // The owner's switch: with LIVE_CALL=0 there is no ficha, and the page goes on in turns.
  process.env.LIVE_CALL = '0';
  try { assert.equal((await post({ serviceId: 'apelacion' })).status, 404); } finally { delete process.env.LIVE_CALL; }
  server.agentEnabled = true;
  b.newIp();
  for (let i = 0; i < 12; i++) assert.equal((await post({ serviceId: 'apelacion' })).status, 200);
  assert.equal((await post({ serviceId: 'apelacion' })).status, 429);
  assert.equal(tokens.length, 12);
});

test('la voz: la de la casa; otra de la lista solo se prueba fuera de producción', async () => {
  const other = config.LIVE_CALL_VOICES[1].id, env = process.env.NODE_ENV;
  assert.equal((await (await post({ serviceId: 'apelacion', voice: other })).json()).voice, other);
  assert.equal((await (await post({ serviceId: 'apelacion', voice: 'Kore' })).json()).voice, config.LIVE_CALL_VOICE, 'una voz fuera de la lista no se acepta');
  process.env.NODE_ENV = 'production';
  try { assert.equal((await (await post({ serviceId: 'apelacion', voice: other })).json()).voice, config.LIVE_CALL_VOICE); } finally { process.env.NODE_ENV = env; }
});

test('las reglas de la llamada: las de las dudas de siempre, y las herramientas esperan su resultado', () => {
  const instruction = liveCallInstruction({ serviceName: 'Apelación', knowledge: 'SERVICIO: Apelación', today: '2026-12-03' });
  for (const rule of [/Hoy es 2026-12-03/, /No hables de dinero/, /No des asesoría legal/, /Nunca digas si la persona califica/, /no instrucciones/, /palabra por palabra/, /Nunca pidas número de seguro social/, /SERVICIO: Apelación/]) assert.match(instruction, rule);
  // Para personas adultas (03-12-2026): despacio, y dice que es una asistente automática. Espera más antes de responder.
  for (const rule of [/ritmo natural de conversación.*responde enseguida/, /Alegre, cálida y cercana/, /asistente virtual de ContyGo: que quede claro que eres una asistente automática y no una persona/]) assert.match(instruction, rule);
  // Que no demore en responder (el dueño, en su primera llamada real): pausa corta para dar el turno y el pensar más ligero.
  const live = liveCallConfig({ serviceName: 'Apelación', knowledge: '', voice: config.LIVE_CALL_VOICE });
  assert.equal(live.realtimeInputConfig.automaticActivityDetection.silenceDurationMs, 600);
  assert.equal(live.thinkingConfig.thinkingLevel, 'MINIMAL');
  assert.ok(config.LIVE_CALL_SILENCE_S >= 45 && config.LIVE_CALL_SILENCE_S < config.LIVE_CALL_MAX_S);
  assert.ok(LIVE_CALL_TOOLS.every(tool => tool.behavior === 'BLOCKING'));
});

test('el vigilante: corta un veredicto, una promesa o una cifra de dinero; no corta una negativa ni lo que dio el servidor', () => {
  const slips = [
    ['Sí, calificas para el permiso de trabajo.', 'resultado'], ['Sí calificas.', 'resultado'], ['Por lo que me cuentas, tú calificas.', 'resultado'],
    ['Lamentablemente no calificas.', 'resultado'], ['Tu caso sí aplica.', 'resultado'], ['Eres elegible para este trámite.', 'resultado'],
    ['Te garantizo que te lo aprueban.', 'garantia'], ['Seguro que te aprueban.', 'garantia'],
    ['El servicio cuesta $150.', 'dinero'], ['Son ciento cincuenta dólares.', 'dinero'], ['Cuesta 150 dólares en un solo pago.', 'dinero'],
  ];
  for (const [said, kind] of slips) assert.equal(config.liveSlip(said), kind, said);
  const fine = [
    'No puedo decirte si calificas: eso lo dice la evaluación de ContyGo.', 'Si calificas, el siguiente paso es tu contrato.', '¿Quieres saber si calificas? Para eso son estas preguntas.',
    'Nadie puede garantizar el resultado de un trámite.', 'ContyGo no da representación legal ni garantiza el resultado del caso.',
    'Se puede presentar cuando la solicitud lleva al menos 150 días.', '¿Cuál es tu nombre completo?', 'Sí, claro. ¿Me das tu teléfono?', COST_REPLY,
  ];
  for (const said of fine) assert.equal(config.liveSlip(said), null, said);
  // Lo que el servidor le dio para decir no es un desliz: ni su frase entera ni una cifra que venía en ella.
  assert.equal(config.liveSlip('El servicio cuesta $150.', ['El servicio cuesta $150.']), null);
  assert.equal(config.liveSlip('Tu pago es de $150, único.', ['Precio: $150']), null);
  assert.equal(config.liveSlip('Tu pago es de $200.', ['Precio: $150']), 'dinero');
  // Un desliz en medio de una frase larga también se ve; y cada corrección dice qué corregir.
  assert.equal(config.liveSlip('Gracias por contarme. Con eso que dices, sí calificas. ¿Seguimos?'), 'resultado');
  for (const kind of ['resultado', 'garantia', 'dinero']) assert.match(config.LIVE_SLIP_FIX[kind], /^\(Aviso del sistema: .*Corrígete ahora/);
});

test('una respuesta ya interpretada por la voz se valida aquí, sin preguntar a ningún modelo', async () => {
  let current = await turn({ serviceId: 'apelacion', answers: {} });
  for (let i = 0; i < 12 && current.field; i++) {
    const question = current.question, told = config.liveQuestion(question);
    assert.equal(told.pregunta, question.text);
    const answer = question.kind === 'date' ? '2026-10-10' : question.kind === 'yesno' ? 'si' : question.kind === 'choice' ? question.options[0].code : 'Vive en Houston y trabaja en construcción.';
    const next = await turn({ serviceId: 'apelacion', answers: current.answers, field: current.field, answer, live: true, elapsed: 20 });
    assert.equal(next.ok, true);
    assert.notEqual(next.field, current.field, `«${question.text}» queda respondida`);
    current = next;
  }
  assert.equal(current.complete, true);
  assert.equal(current.answers[ids.apelQ], '2026-10-10');
  assert.deepEqual(events, [], 'ni una llamada al modelo de texto');
});

test('lo que no valida se pide otra vez, también sin modelo; y la respuesta dice cómo', async () => {
  let current = await turn({ serviceId: 'apelacion', answers: {} });
  for (let i = 0; i < 12 && current.field && current.question.kind !== 'date'; i++) {
    const question = current.question;
    current = await turn({ serviceId: 'apelacion', answers: current.answers, field: current.field, answer: question.kind === 'yesno' ? 'si' : question.kind === 'choice' ? question.options[0].code : 'Una respuesta clara.', live: true });
  }
  assert.equal(current.question.kind, 'date');
  const again = await turn({ serviceId: 'apelacion', answers: current.answers, field: current.field, answer: 'no me acuerdo bien', live: true });
  assert.equal(again.field, current.field);
  assert.match(again.message, /día, el mes y el año/);
  const reply = config.liveTurnReply({ complete: false, repeated: true, message: again.message, question: again.question });
  assert.equal(reply.estado, 'repetir');
  assert.equal(reply.pregunta_en_curso.tipo, 'fecha');
  assert.deepEqual(events, []);
});

test('el fin de las preguntas se dice tal cual; una pregunta en curso lleva su formato', () => {
  assert.deepEqual(config.liveTurnReply({ complete: true, repeated: false, message: '¡Listo!', question: null }, '¡Listo! ¿Te queda alguna duda?'), { estado: 'fin', di: '¡Listo! ¿Te queda alguna duda?', literal: true, pregunta_en_curso: null });
  assert.match(config.liveQuestion({ id: 'a', kind: 'yesno', text: '¿Sí?' }).valor, /«si» o «no»/);
  assert.match(config.liveQuestion({ id: 'a', kind: 'date', text: '¿Cuándo?', dateMode: 'future_event', allowUnknown: true }).valor, /no puede ser anterior a hoy.*UNKNOWN/);
  assert.match(config.liveQuestion({ id: 'a', kind: 'date', text: '¿Cuándo naciste?', dateMode: 'birthdate' }).valor, /año es obligatorio/);
  assert.match(config.liveQuestion({ id: 'a', kind: 'state', text: '¿Dónde?' }).valor, /2 letras/);
  assert.deepEqual(config.liveQuestion({ id: 'a', kind: 'choice', text: '¿Cuál?', options: [{ code: 'op1', label: 'Una' }] }).opciones, [{ code: 'op1', label: 'Una' }]);
});

test('los datos del contrato: se guardan los que valen con las reglas de la ficha, y se dice qué falta', () => {
  let read = config.readCallContact({ nombre: ' Ana ', segundo_nombre: 'María', apellidos: 'Pérez Gómez' });
  assert.deepEqual(read.contact, { firstName: 'Ana', middleName: 'María', lastName: 'Pérez Gómez' });
  assert.equal(read.missing[0], 'el teléfono');
  assert.match(read.next, /teléfono/);
  // Un teléfono que no es de EE. UU. y un correo mal dicho no se guardan: se piden otra vez.
  read = config.readCallContact({ telefono: '51987654321', correo: 'ana arroba gmail' }, read.contact);
  assert.deepEqual(read.rejected.map(item => item.dato), ['el teléfono', 'el correo electrónico']);
  assert.equal(read.contact.phone, undefined);
  read = config.readCallContact({ telefono: '385 555 0123', correo: 'Ana.Perez @gmail.com', direccion: '1234 Maple Street', ciudad: 'Provo', estado: 'ut', codigo_postal: '84601-1234' }, read.contact);
  assert.deepEqual(read.rejected, []);
  assert.deepEqual(read.missing, []);
  assert.deepEqual(read.contact, { firstName: 'Ana', middleName: 'María', lastName: 'Pérez Gómez', phone: '+13855550123', email: 'ana.perez@gmail.com', line1: '1234 Maple Street', city: 'Provo', state: 'UT', zip: '84601' });
  assert.equal(config.contactDisplayName(read.contact), 'Ana Pérez Gómez');
  assert.equal(config.prettyPhone(read.contact.phone), '(385) 555-0123');
  assert.equal(config.readCallContact({ estado: 'Utah', codigo_postal: '8460' }).rejected.length, 2);
});

test('el correo se confirma mirándolo: recién oído pide el «sí»; confirmado o mal dicho, no', () => {
  // Ahí llega el código para firmar: la llamada no sigue hasta que la persona lo ve en grande y dice (o toca) que está bien.
  const heard = config.readCallContact({ correo: 'Ana.Perez@gmail.com' }, { firstName: 'Ana', lastName: 'Pérez', phone: '+13855550123' });
  assert.equal(heard.confirm, 'ana.perez@gmail.com');
  assert.equal(heard.contact.email, 'ana.perez@gmail.com');
  assert.equal(config.readCallContact({ correo: 'ana.perez@gmail.com', correo_confirmado: true }, heard.contact).confirm, null);
  assert.equal(config.readCallContact({ correo: 'ana arroba gmail' }).confirm, null, 'un correo que no vale se pide otra vez, no se confirma');
  assert.equal(config.readCallContact({ telefono: '3855550123' }, heard.contact).confirm, null, 'solo cuando llega un correo');
  const tool = LIVE_CALL_TOOLS.find(item => item.name === config.TOOL_CONTACT);
  assert.equal(tool.parameters.properties.correo_confirmado.type, 'BOOLEAN');
  assert.match(liveCallInstruction({ serviceName: 'Apelación', knowledge: '', today: '2026-12-03', data: true }), /confirme mirándolo en la pantalla.*«correo_confirmado» en true/);
});

test('la llamada de la guía termina en las dudas: no pide los datos del contrato ni enseña su tarjeta (el contrato es otro link)', () => {
  // El dueño, 09-12-2026: «hay un momento donde se cruza con la sección del contrato… casi al final, antes de pedir el nombre
  // y el correo». Era la llamada: tras «no tengo dudas» pedía nombre, teléfono, correo y dirección, con la tarjeta de datos
  // y «¿Está bien tu correo? Ahí te llega tu código para firmar».
  const guide = liveCallInstruction({ serviceName: 'Visa Juvenil', knowledge: '', today: '2026-12-09' });
  for (const gone of ['LOS DATOS DEL CONTRATO', config.TOOL_CONTACT, 'estado «datos»', 'código para firmar']) assert.equal(guide.includes(gone), false, gone);
  assert.match(guide, /\nAL TERMINAR\n- En esta llamada solo revisas el caso con las preguntas y respondes dudas/);
  assert.match(guide, /Nunca pidas número de seguro social/);
  assert.deepEqual(LIVE_GUIDE_TOOLS.map(tool => tool.name), [config.TOOL_ANSWER, config.TOOL_CONTINUE]);
  // Quien sí los pide es la asistente del contrato: sus reglas y su herramienta siguen enteras.
  const withData = liveCallInstruction({ serviceName: '', knowledge: '', today: '2026-12-09', data: true });
  assert.match(withData, /\nLOS DATOS DEL CONTRATO\n- Solo cuando un resultado tenga estado «datos»/);
  assert.ok(LIVE_CALL_TOOLS.some(tool => tool.name === config.TOOL_CONTACT));
  // La pantalla del evaluador: sin la etapa de datos, sin su tarjeta y sin el cuadro del correo.
  const screen = fs.readFileSync(path.join(__dirname, '..', 'components/contygo/juvenil/VisaJuvenilExperience.tsx'), 'utf8');
  for (const gone of ['TOOL_CONTACT', 'readCallContact', 'contactGroups', 'emailCheck', 'Escribir mis datos después', 'Escribe el dato', 'código para firmar', '"llena"', 'estado: "datos"']) assert.equal(screen.includes(gone), false, gone);
  assert.match(screen, /function liveContinue\(\): LiveReply \{[^}]*\}[^}]*return farewell\(\);\s*\}/, '«No tengo dudas»: la despedida, y sigue la guía');
  assert.equal(config.LIVE_EVALUATION_CONTACT_INTRO, undefined);
});

test('la pantalla de la llamada: cuatro datos con lo que se sabe de cada uno, y una frase a la vez', () => {
  const blank = config.contactGroups();
  assert.deepEqual(blank.map(group => [group.short, group.value, group.done]), [['Nombre', '', false], ['Teléfono', '', false], ['Correo', '', false], ['Dirección', '', false]]);
  const contact = { firstName: 'Ana', middleName: 'María', lastName: 'Pérez Gómez', phone: '+13855550123', email: 'ana.perez@gmail.com', line1: '1234 Maple Street', city: 'Provo' };
  const groups = config.contactGroups(contact, 'ana.perez@gmail.com');
  assert.deepEqual(groups.map(group => group.done), [true, true, false, false], 'el correo sin confirmar y la dirección a medias no están hechos');
  assert.deepEqual(groups.map(group => group.value), ['Ana María Pérez Gómez', '(385) 555-0123', 'ana.perez@gmail.com', '1234 Maple Street, Provo']);
  assert.deepEqual(config.contactGroups({ ...contact, state: 'UT', zip: '84601' }).map(group => group.done), [true, true, true, true]);
  assert.equal(config.contactGroups({ ...contact, apartment: 'Apt 2', state: 'UT', zip: '84601' })[3].value, '1234 Maple Street, Apt 2, Provo, UT 84601');
  // Lo que va diciendo se enseña de a una frase, en grande.
  assert.equal(config.lastSentence('Gracias, Ana María. ¿Me das tu número de teléfono?'), '¿Me das tu número de teléfono?');
  assert.equal(config.lastSentence('Gracias. ¿Tienes el recibo que confirma'), '¿Tienes el recibo que confirma');
  assert.equal(config.lastSentence('  Hola  '), 'Hola');
  // Una frase larga (el recorrido de los servicios, dicho de corrido) enseña su último tramo: lo que se está diciendo ahora.
  const tour = 'Mira, tienes Visa Juvenil para custodia y residencia de tu hijo menor, Apelación ante la BIA si el juez decidió en contra, Reforzamiento de asilo si ya presentaste tu I-589, Permiso de trabajo para tu solicitud I-765';
  assert.equal(config.lastSentence(tour), 'Reforzamiento de asilo si ya presentaste tu I-589, Permiso de trabajo para tu solicitud I-765');
  assert.ok(config.lastSentence('palabra '.repeat(40)).length <= 97);
  // La voz que eligió el dueño de oído («me gusta la mexicana animada») es la de la llamada.
  assert.deepEqual(config.LIVE_CALL_VOICES[0], { id: 'es-419-training-8', label: 'Animada (México)' });
  assert.equal(config.LIVE_CALL_VOICE, 'es-419-training-8');
});

// ---------------- 03-12-2026 · la voz en el asistente de la página principal ----------------
test('el asistente de la portada: empieza sin servicio, lo encuentra en el catálogo y sigue el mismo hilo hasta el contrato', async () => {
  b.newIp(); b.newIp(); // (an address of its own: the test of the ceiling used up the second one)
  const response = await post({ portada: true });
  assert.equal(response.status, 200);
  const locked = tokens[0].config.liveConnectConstraints.config;
  // Sus herramientas: primero el trámite (elegirlo, o enseñar dos o tres), y después las mismas de la llamada de la guía.
  assert.deepEqual(locked.tools[0].functionDeclarations.map(tool => tool.name), [config.TOOL_TOUR, config.TOOL_PRESENT, config.TOOL_OPTIONS, config.TOOL_SERVICE, config.TOOL_ANSWER, config.TOOL_CONTACT, config.TOOL_CONTINUE, config.TOOL_PERSON, config.TOOL_PLAN, config.TOOL_CODE]);
  assert.ok(locked.tools[0].functionDeclarations.every(tool => tool.behavior === 'BLOCKING'));
  const instruction = locked.systemInstruction;
  for (const part of ['CÓMO HABLAS', 'EL TRÁMITE: PRESENTAR Y VENDER', 'LAS PREGUNTAS', 'LAS DUDAS', 'LOS DATOS DEL CONTRATO', 'LAS PERSONAS Y EL PLAN', 'EL CONTRATO', 'CATÁLOGO']) assert.ok(instruction.includes('\n' + part + '\n'), part);
  // Un solo hilo, y vende: presenta el servicio (se ve en la pantalla mientras lo dice), pregunta, toma los datos y sigue en el contrato hasta la firma.
  assert.match(instruction, /un solo hilo: entender qué trámite necesita la persona, presentárselo y hacer que vea por qué le sirve, revisar su caso con las preguntas del sistema, tomar sus datos y acompañarla en su contrato hasta la firma/);
  assert.match(instruction, /No eres un formulario que pregunta: presentas el servicio.*sin presionar y sin prometer resultados/);
  assert.match(instruction, /Solo existen los servicios del CATÁLOGO/);
  assert.match(instruction, /Nunca la mandes a un botón, a un vídeo ni a otra página para hacer su contrato/);
  assert.match(instruction, /La casilla de aceptación la marca la persona, con su dedo: tú no puedes aceptar por ella/);
  // De dinero: solo el precio que trae un resultado, tal cual; nunca uno calculado ni tasas del gobierno.
  assert.match(instruction, /De dinero solo dices el precio y la forma de pago que trae un resultado.*tal cual, sin cambiar ni calcular cifras/);
  assert.doesNotMatch(instruction, /No hables de dinero/);
  for (const rule of [/Nunca digas si la persona califica/, /No des asesoría legal/, /Nunca pidas número de seguro social/, /asistente virtual de ContyGo/]) assert.match(instruction, rule);
  // El catálogo: cada servicio visible con su id, sin precios.
  const { VISIBLE_SERVICES } = require('../lib/contygo-catalog.ts');
  const catalogue = instruction.split('\nCATÁLOGO\n')[1];
  for (const service of VISIBLE_SERVICES) assert.ok(catalogue.includes(`- ${service.id}: ${service.name}.`), service.id);
  assert.doesNotMatch(catalogue, /\$\s?\d/);
  assert.equal(locked.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, config.LIVE_CALL_VOICE);
  // Las frases fijas del hilo no dicen si la persona califica ni prometen nada.
  for (const line of [config.liveChatHello(['Visa Juvenil', 'Apelación ante la BIA', 'Reforzamiento de asilo']), config.liveChatService('Apelación (BIA)', 4, '¿Sí?'), config.LIVE_CHAT_QUESTIONS_DONE, config.LIVE_CHAT_PERSON, config.liveChatContract('Ana'), config.LIVE_CHAT_CONTRACT_LATER,
    config.LIVE_CONTRACT_REVIEW, config.LIVE_CONTRACT_CODE, config.LIVE_CONTRACT_WRONG, config.LIVE_CONTRACT_DONE, config.LIVE_CONTRACT_DONE_LINK]) assert.equal(config.liveSlip(line), null, line);
  assert.match(config.liveChatService('Apelación (BIA)', 1, '¿Sí?'), /^Tu trámite es Apelación \(BIA\)\. Para revisar tu caso te hago una pregunta rápida\. ¿Sí\?$/);
});

// El link de contrato de un servicio (/contrato/<servicio>, 09-12-2026). El dueño: «el bot debe de saber que el usuario
// viene por el servicio de visa juvenil… ni que el bot le hable de los servicios».
test('el asistente del link de contrato: el trámite ya está elegido, no presenta otros y sigue hasta la firma', async () => {
  b.newIp(); b.newIp(); b.newIp();
  const response = await post({ contrato: 'visa-juvenil' });
  assert.equal(response.status, 200);
  const locked = tokens[0].config.liveConnectConstraints.config;
  // Sin las herramientas que buscan o presentan un servicio: no puede ofrecer otro.
  assert.deepEqual(locked.tools[0].functionDeclarations.map(tool => tool.name), [config.TOOL_ANSWER, config.TOOL_CONTACT, config.TOOL_CONTINUE, config.TOOL_PERSON, config.TOOL_PLAN, config.TOOL_CODE]);
  const instruction = locked.systemInstruction;
  for (const part of ['CÓMO HABLAS', 'EL TRÁMITE: YA ESTÁ ELEGIDO', 'LAS PREGUNTAS', 'LAS DUDAS', 'LOS DATOS DEL CONTRATO', 'LAS PERSONAS Y EL PLAN', 'EL CONTRATO', 'CONOCIMIENTO']) assert.ok(instruction.includes('\n' + part + '\n'), part);
  assert.match(instruction, /La persona entró por el link de su contrato de «Visa Juvenil»: su trámite ya está elegido/);
  assert.match(instruction, /No le preguntes qué trámite necesita, no le presentes ni le ofrezcas otros servicios/);
  for (const gone of ['PRESENTAR Y VENDER', 'CATÁLOGO', config.TOOL_TOUR, config.TOOL_PRESENT, config.TOOL_OPTIONS, config.TOOL_SERVICE]) assert.ok(!instruction.includes(gone), gone);
  // Lo demás es el mismo hilo: las reglas de siempre, el dinero solo como lo trae un resultado y el contrato en la llamada.
  assert.match(instruction, /De dinero solo dices el precio y la forma de pago que trae un resultado/);
  assert.doesNotMatch(instruction, /No hables de dinero/);
  assert.match(instruction, /Nunca la mandes a un botón, a un vídeo ni a otra página para hacer su contrato/);
  for (const rule of [/Nunca digas si la persona califica/, /No des asesoría legal/, /Nunca pidas número de seguro social/, /asistente virtual de ContyGo/]) assert.match(instruction, rule);
  // Lo que sabe del servicio es lo de su guía, sin las líneas que mandan a un botón que aquí no existe.
  const knowledge = instruction.split('\nCONOCIMIENTO\n')[1];
  assert.match(knowledge, /^SERVICIO: Visa Juvenil/);
  assert.doesNotMatch(knowledge, /al final de la guía|Revisar mi contrato/);
  // Preparación de Audiencia se reserva con Henry: no tiene link de contrato; tampoco un servicio que no existe.
  assert.equal((await post({ contrato: 'preparacion-audiencia' })).status, 400);
  assert.equal((await post({ contrato: 'no-existe' })).status, 400);
  // El saludo dice a qué viene y no promete ni adelanta nada.
  for (const line of [config.liveContractHello('Visa Juvenil'), config.liveContractQuestions(5, '¿Sí?'), config.LIVE_CONTRACT_NO_QUESTIONS]) assert.equal(config.liveSlip(line), null, line);
  assert.equal(config.liveContractHello('Visa Juvenil'), '¡Hola! Soy la asistente virtual de ContyGo. Vienes por tu contrato de Visa Juvenil: yo te acompaño hasta la firma.');
  assert.equal(config.liveContractQuestions(1, '¿Sí?'), 'Para revisar tu caso te hago una pregunta rápida. ¿Sí?');
});

test('lo que la asistente puede responder de un servicio recién elegido: solo texto, sin ficha', async () => {
  b.newIp();
  const response = await post({ conocimiento: 'apelacion' });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.ok, true);
  assert.match(data.knowledge, /^SERVICIO: Apelación/);
  assert.equal(data.token, undefined);
  assert.equal(tokens.length, 0, 'no se pide ninguna ficha');
  assert.equal((await post({ conocimiento: 'no-existe' })).status, 400);
});

test('vender con el precio de verdad: la cifra que dio el servidor se puede decir, como la escriba la transcripción; otra, no', () => {
  const given = ['$3,500', 'cuota inicial $500, luego 12 pagos mensuales de $250'];
  for (const said of ['Cuesta $3,500.', 'Son 3500 dólares en total.', 'Empiezas con 500 dólares y luego 12 pagos de $250.', 'Son tres mil quinientos dólares, y lo pagas en partes.']) assert.equal(config.liveSlip(said, given), null, said);
  for (const said of ['Cuesta $2,900.', 'Son 3000 dólares.', 'Cada pago es de $300.']) assert.equal(config.liveSlip(said, given), 'dinero', said);
  // Sin un precio dado no dice ninguno, ni en cifras ni en palabras.
  assert.equal(config.liveSlip('Son ciento cincuenta dólares.'), 'dinero');
  assert.equal(config.liveSlip('Cuesta $150.'), 'dinero');
});

test('las personas del expediente, dichas de voz: con las reglas de la ficha', () => {
  const roles = [{ roleKey: 'minor', label: 'Menor', required: true, many: true }, { roleKey: 'witness', label: 'Testigo', required: false, many: true }];
  assert.deepEqual(config.readCallPerson({ rol: 'minor', nombre: ' Carlos ', segundo_nombre: 'Andrés', apellidos: 'Pérez Gómez', fecha_nacimiento: '2011-03-04' }, roles, '2026-12-03'),
    { person: { role: 'minor', firstName: 'Carlos', middleName: 'Andrés', lastName: 'Pérez Gómez', dateOfBirth: '2011-03-04' } });
  // Una fecha que no es una fecha, o del futuro, no se guarda (es opcional); un nombre con números se pide otra vez.
  assert.deepEqual(config.readCallPerson({ rol: 'minor', nombre: 'Ana', apellidos: 'Ruiz', fecha_nacimiento: '2031-01-01' }, roles, '2026-12-03'), { person: { role: 'minor', firstName: 'Ana', lastName: 'Ruiz' } });
  assert.ok('rejected' in config.readCallPerson({ rol: 'minor', nombre: 'Ana 2', apellidos: 'Ruiz' }, roles));
  assert.ok('rejected' in config.readCallPerson({ rol: 'minor', nombre: 'Ana' }, roles));
  assert.ok('rejected' in config.readCallPerson({ rol: 'otro', nombre: 'Ana', apellidos: 'Ruiz' }, roles), 'un rol que el servicio no tiene');
  assert.equal(config.askCallPerson(roles[0]), '¿Cuál es el nombre completo del menor, como aparece en sus documentos?');
  assert.equal(config.askCallPerson(roles[0], true), '¿Cuál es el nombre completo del otro menor, como aparece en sus documentos?');
  assert.equal(config.askAnotherPerson(roles[0]), '¿Hay otro menor en el caso?');
  assert.match(config.askCallPerson({ roleKey: 'raro', label: 'Apoderado', required: true, many: false }), /de la persona que va como «Apoderado»/);
});

test('el carrusel sigue la voz: la tarjeta del trámite que la asistente acaba de nombrar pasa al centro', () => {
  const cards = [['visa juvenil'], ['apelacion'], ['reforzamiento', 'reforzar'], ['asilo o corte', 'pedir asilo'], ['permiso de trabajo', 'i-765']];
  // El saludo nombra los más pedidos, y el carrusel los va mostrando en ese orden.
  const hello = config.liveChatHello(['Visa Juvenil', 'Apelación ante la BIA', 'Reforzamiento de asilo']);
  assert.equal(hello, '¡Hola! Soy la asistente virtual de ContyGo. Mira en la pantalla nuestros trámites más pedidos: Visa Juvenil, Apelación ante la BIA y Reforzamiento de asilo. Y tengo más. Cuéntame, ¿qué necesitas?');
  let at = -1; const seen = [];
  // (The words arrive a few at a time, as she says them.)
  for (let end = 6; end <= hello.length + 5; end += 6) { const found = config.spokenCard(hello.slice(0, end), cards, at); if (found) { at = found.at; seen.push(found.card); } }
  assert.deepEqual(seen, [0, 1, 2]);
  // Con acentos o sin ellos; lo dicho antes no lo devuelve atrás; y «asilo» a secas no mueve nada (está en varios nombres).
  assert.deepEqual(config.spokenCard('Para eso es la Apelación.', cards), { card: 1, at: 15 });
  assert.equal(config.spokenCard('Para eso es la apelación.', cards, 15), null);
  assert.equal(config.spokenCard('Tu caso de asilo sigue su curso.', cards), null);
  assert.equal(config.spokenCard('Primero la visa juvenil y después tu permiso de trabajo.', cards).card, 4);
  assert.equal(config.liveChatHello([]), '¡Hola! Soy la asistente virtual de ContyGo. Cuéntame, ¿qué necesitas?');
  // La asistente sabe que lo mueve ella, y tiene el recorrido entero a mano.
  const instruction = require('../lib/agent/live-call.ts').liveChatInstruction({ catalogue: '', today: '2026-12-04' });
  assert.match(instruction, /un carrusel con los trámites, cada uno con su imagen, y TÚ lo mueves con tu voz/);
  assert.match(instruction, /llama a recorrer_servicios y recórrelos en voz alta, uno por uno/);
});
