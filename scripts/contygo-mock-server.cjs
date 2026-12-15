// contygo SIMULADO para probar el recorrido completo sin crear nada real (ni leads, ni clientes, ni contratos).
// Uso: node scripts/contygo-mock-server.cjs  y, en otra terminal, arranca la web con
//   CONTYGO_API_BASE=http://127.0.0.1:3999/api/integrations/v1 npm run dev
// Código de verificación válido: 481920 (cualquier otro da VERIFICATION_INVALID). Registro en %TEMP%/contygo-mock.log.
// Catálogo: copia del real del 29-09-2026 (scripts/fixtures), con el kind de cada pregunta. El resto: ejemplos de la guía y del OpenAPI.
// Para ver las preguntas nuevas del catálogo de producción (us_state y future_event), el servicio visa-juvenil-basico
// recibe dos preguntas más (solo en este simulador). Desactívalo con MOCK_PLAIN_CATALOG=1.
// Formas de pago (GET /catalog → plans[].paymentOptions, campo aditivo; installmentOptions se conserva). El simulador calcula los
// desgloses como lo haría el motor de contygo (la última cuota absorbe el resto de centavos); la landing NO los calcula. Solo aquí:
//   visa-juvenil-basico · Básico $2,500  → 3 opciones: 6 pagos mensuales (por defecto), 8 mensuales con resto de centavos, 11 semanales
//   taxes · Individual $100              → sin opciones activas: UNA opción por defecto (installmentOptionId null → la landing OMITE el id)
//   taxes · Familiar $150 (+$50 por persona adicional) → una opción por defecto con byExtraParties k=1..10
//   llc-florida · Constitución $500      → 2 opciones (3 mensuales por defecto y pago único); «+ Identidad de Marca» $1,000 → sin opciones (una por defecto)
//   visa-juvenil-premium · Premium $3,500 → PRECIO POR ROL (pricingRules + byRoleCount): rol minor escalonado, 1 menor $3,500 · 2 $5,000 · 3 $5,500 ·
//                                          4 o más not_quotable (POST /contracts → 422 PRICE_NOT_QUOTABLE); lead no cuenta y witness cuesta $0. 2 opciones: 6 pagos y pago único
//   i-485 · Estándar $1,500              → 2 opciones: $200 + 13 × $100 mensual (por defecto) y $500 + 5 × $200 mensual
//   reforzar-asilo · Sin abogado $600    → 2 opciones: $300 + 1 × $300 y pago único $600
// Los demás paquetes salen con paymentOptions [] (API antigua: la ficha dice que el plan aparece en el contrato).
// Correos mágicos (cualquier dominio) para recorrer los caminos raros desde la pantalla:
//   nolink@…  → 201 sin signingUrl (la ficha ofrece «Enviarme el enlace»)
//   ratelimit@… → 429 VERIFICATION_RATE_LIMITED (3 códigos por hora)
//   human@…  → 409 CLIENT_NEEDS_HUMAN
//   error@…  → 422 con un código desconocido (ERROR, con «Reintentar»)
//   forbidden@… → 403 FORBIDDEN (no disponible en línea)
//   hasaccount@… → tras el código, 409 CLIENT_NEEDS_HUMAN con details {resolution:'email_has_account', phoneHint:'42'} (la ficha pide corregir el teléfono)
//   hasaccountsame@… → tras el código, 409 email_has_account con phoneHint IGUAL a los 2 últimos dígitos del teléfono tecleado (la landing lo trata como HUMAN)
//   hasaccountnohint@… → tras el código, 409 email_has_account SIN phoneHint (la cuenta no tiene teléfono: HUMAN)
//   existing@… → tras el código, 409 CLIENT_NEEDS_HUMAN con details {resolution:'existing_client'} (la ficha manda a WhatsApp: EXISTING_CLIENT)
//   phoneinuse@… → tras el código, 409 CLIENT_NEEDS_HUMAN con details {resolution:'phone_in_use'}
//   returning@… → tras el código, 201 con clientCreated:false («Te reconocimos»)
//   slow502@… → la 1.ª llamada con ese correo corta la conexión (la ficha reintenta con clave nueva)
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'contygo-catalog-2026-09-29.json'), 'utf8'));
const STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','PR','GU','VI','AS','MP'];
const STATE_NAMES = { TX: 'Texas', FL: 'Florida', CA: 'California', NY: 'Nueva York', PR: 'Puerto Rico', DC: 'Distrito de Columbia' };
// Visa Juvenil Premium (publicado en contygo el 12-10-2026, $3,500). Sus personas, preguntas y pagos reales solo los da
// GET /catalog con la clave: aquí es una copia de Básico con su precio publicado, sus propios ids y la misma pregunta de
// elegibilidad (la ficha reutiliza esa respuesta del chat). Sin MOCK_PLAIN_CATALOG pregunta además la fecha de nacimiento
// del menor, para ver el paso «Preguntas» de la ficha.
const basic = catalog.services.find(service => service.slug === 'visa-juvenil-basico');
if (basic && !catalog.services.some(service => service.slug === 'visa-juvenil-premium')) catalog.services.push({
  id: 'e5a1c0de-0000-4000-8000-000000000001', slug: 'visa-juvenil-premium', name: { es: 'Visa Juvenil Premium', en: 'Premium Juvenile Visa' },
  plans: [{ id: 'e5a1c0de-0000-4000-8000-0000000000a1', name: { es: 'Premium', en: 'Premium' }, priceCents: 350000, installmentOptions: [], extraPartyPriceCents: 0 }],
  eligibilityQuestions: [
    { id: 'e5a1c0de-0000-4000-8000-0000000000b1', kind: 'yes_no', prompt: { ...basic.eligibilityQuestions[0].prompt } },
    ...(process.env.MOCK_PLAIN_CATALOG ? [] : [{ id: 'e5a1c0de-0000-4000-8000-0000000000b2', kind: 'date', dateMode: 'birthdate', prompt: { es: '¿Cuál es la fecha de nacimiento del menor?', en: "What is the minor's date of birth?" } }]),
  ],
  partyRoles: basic.partyRoles.map(role => ({ ...role, label: { ...role.label } })),
});
if (!process.env.MOCK_PLAIN_CATALOG) {
  const visa = catalog.services.find(service => service.slug === 'visa-juvenil-basico');
  if (visa) visa.eligibilityQuestions.push(
    { id: 'aaaaaaaa-0000-4000-8000-000000000001', kind: 'us_state', prompt: { es: '¿En qué estado vive el menor?', en: 'Which state does the minor live in?' }, options: STATES.map(code => ({ code, label: { es: STATE_NAMES[code] ?? code, en: STATE_NAMES[code] ?? code } })) },
    { id: 'aaaaaaaa-0000-4000-8000-000000000002', kind: 'date', dateMode: 'future_event', minNotice: { days: 30 }, prompt: { es: '¿Cuándo es la próxima audiencia en la corte?', en: 'When is the next court hearing?' } },
  );
}
// Permiso de Trabajo (I-765) cuesta $120 en contygo desde octubre de 2026 (la copia del 29-09 dice $100); sigue sin preguntas.
const permit = catalog.services.find(service => service.slug === 'permiso-de-trabajo');
if (permit) permit.plans.forEach(plan => { plan.priceCents = 12000; });
// Preparación de audiencia como en producción (14-10-2026): un paquete por audiencia, la fecha de la próxima audiencia
// (future_event, 7 días naturales de antelación) y «¿En qué audiencia se encuentra?» (single_choice). Esa opción limita el
// paquete (HEARING_PLANS): evaluate publica allowedPlanIds y POST /contracts rechaza otro con 422 PLAN_NOT_ALLOWED.
const HEARING_PLANS = { 'segunda-audiencia': 'a0d1e2c3-0000-4000-8000-0000000000a1', 'tercera-audiencia': 'a0d1e2c3-0000-4000-8000-0000000000a2' };
if (!catalog.services.some(service => service.slug === 'preparacion-de-audiencia')) catalog.services.push({
  id: 'a0d1e2c3-0000-4000-8000-000000000001', slug: 'preparacion-de-audiencia', name: { es: 'Preparación de Audiencia', en: 'Hearing Preparation' },
  plans: [
    { id: HEARING_PLANS['segunda-audiencia'], name: { es: 'Preparación para la segunda audiencia', en: 'Second hearing preparation' }, priceCents: 15000, installmentOptions: [], extraPartyPriceCents: 0 },
    { id: HEARING_PLANS['tercera-audiencia'], name: { es: 'Preparación para la tercera audiencia', en: 'Third hearing preparation' }, priceCents: 35000, installmentOptions: [], extraPartyPriceCents: 0 },
  ],
  eligibilityQuestions: [
    { id: 'a0d1e2c3-0000-4000-8000-0000000000b1', kind: 'date', dateMode: 'future_event', minNotice: { value: 7, unit: 'calendar_days' }, prompt: { es: '¿Cuándo es su próxima audiencia?', en: 'When is your next hearing?' } },
    { id: 'a0d1e2c3-0000-4000-8000-0000000000b2', kind: 'single_choice', prompt: { es: '¿En qué audiencia se encuentra?', en: 'Which hearing are you in?' }, options: [
      { code: 'segunda-audiencia', name: { es: 'Segunda audiencia', en: 'Second hearing' } },
      { code: 'tercera-audiencia', name: { es: 'Tercera audiencia', en: 'Third hearing' } },
    ] },
  ],
  partyRoles: [{ roleKey: 'lead', label: { es: 'Titular', en: 'Applicant' }, cardinality: 'single', isRequired: true }],
});
/** Los paquetes que permiten las respuestas (solo las single_choice con reglas); null = sin restricción. */
const allowedPlans = answers => { const choice = answers.find(a => Object.prototype.hasOwnProperty.call(HEARING_PLANS, a.value ?? a.answer)); return choice ? [HEARING_PLANS[choice.value ?? choice.answer]] : null; };
// Reforzar Asilo como en producción (10-10-2026): la fecha de la próxima audiencia, con 5 días hábiles de antelación.
const asylum = catalog.services.find(service => service.slug === 'reforzar-asilo');
if (asylum && !asylum.eligibilityQuestions.length) asylum.eligibilityQuestions.push(
  { id: 'cd2b9568-77fc-4e9c-886a-2b78bc8e093c', kind: 'date', dateMode: 'future_event', minNotice: { value: 5, unit: 'business_days' }, prompt: { es: '¿Cuál es la fecha de su próxima audiencia en corte?', en: 'What is the date of your next court hearing?' } },
);
// Cambio de corte y Reapertura como en producción (13-10-2026): la fecha de la próxima audiencia (7 días naturales de
// antelación) y, en Reapertura, la fecha de la orden (pasada) y una tercera pregunta sobre el motivo.
const courtChange = catalog.services.find(service => service.slug === 'cambio-de-corte');
if (courtChange && !courtChange.eligibilityQuestions.length) courtChange.eligibilityQuestions.push(
  { id: 'eea0f7fe-27d3-4ffa-8d1c-e85dac2817a1', kind: 'date', dateMode: 'future_event', minNotice: { value: 7, unit: 'calendar_days' }, prompt: { es: '¿Cuál es la fecha de su próxima audiencia en corte?', en: 'What is the date of your next court hearing?' } },
);
const reopening = catalog.services.find(service => service.slug === 'reapertura-in-absentia');
if (reopening) {
  for (const question of reopening.eligibilityQuestions) if (question.kind === 'date') question.dateMode = 'past';
  if (!reopening.eligibilityQuestions.some(question => question.id === 'c366e4d2-c331-44ad-a6b2-61793cd0c84a')) reopening.eligibilityQuestions.push(
    { id: 'c366e4d2-c331-44ad-a6b2-61793cd0c84a', kind: 'yes_no', prompt: { es: '¿El motivo fue que no le llegó la notificación (aunque haya cambiado bien de dirección o de corte), que estaba detenido, o que asistió a la audiencia (en persona o virtual) y el juez no registró su asistencia?', en: 'Was the reason that you never received the notice, that you were detained, or that you attended and the judge did not record it?' } },
  );
}
// future_event como la API real (probado el 10-10-2026): una fecha pasada descalifica («answer»); una que no deja la
// antelación de minNotice, también («event_too_close»). Los días hábiles se cuentan después de hoy, hasta la fecha incluida.
const todayYmd = () => new Date().toISOString().slice(0, 10);
const businessDaysUntil = ymd => { let count = 0; const day = new Date(`${todayYmd()}T00:00:00Z`); while (day.toISOString().slice(0, 10) < ymd) { day.setUTCDate(day.getUTCDate() + 1); if (day.getUTCDay() % 6) count++; } return count; };
// Apelación, como la API real (13-10-2026): hasta 27 días desde la decisión del juez, sí; de 28 a 30, deadline_too_close;
// desde 31, deadline_passed.
const appealReason = (question, value) => {
  if (question?.kind !== 'date' || !/decisi[oó]n del juez/i.test(question.prompt?.es ?? '') || typeof value !== 'string') return null;
  const days = (Date.parse(todayYmd()) - Date.parse(value)) / 86400000;
  return days > 30 ? 'deadline_passed' : days > 27 ? 'deadline_too_close' : null;
};
const dateReason = (question, value) => {
  const appeal = appealReason(question, value);
  if (appeal) return appeal;
  if (question?.kind !== 'date' || question.dateMode !== 'future_event' || typeof value !== 'string') return null;
  if (value < todayYmd()) return 'answer';
  const need = question.minNotice?.value ?? question.minNotice?.days ?? 0;
  const gap = question.minNotice?.unit === 'business_days' ? businessDaysUntil(value) : (Date.parse(value) - Date.parse(todayYmd())) / 86400000;
  return gap < need ? 'event_too_close' : null;
};
// ---- formas de pago simuladas (ver cabecera) ----
const breakdown = (totalCents, installmentCount, downpaymentCents) => {
  if (installmentCount === 1) return { totalCents, downpaymentCents: totalCents, installmentCount, installmentsAfterDownpayment: 0, perInstallmentCents: 0, lastInstallmentCents: 0 };
  const rest = totalCents - downpaymentCents, after = installmentCount - 1, per = Math.floor(rest / after);
  return { totalCents, downpaymentCents, installmentCount, installmentsAfterDownpayment: after, perInstallmentCents: per, lastInstallmentCents: rest - per * (after - 1) };
};
const payOption = (plan, { id, count, down, frequency = 'monthly', isDefault = false, maxRows = 0 }) => {
  const option = { installmentOptionId: id, isDefault, frequency, ...breakdown(plan.priceCents, count, down) };
  if (plan.extraPartyPriceCents > 0 && maxRows > 0) option.byExtraParties = Array.from({ length: maxRows }, (_, index) => ({ extraPartyCount: index + 1, ...breakdown(plan.priceCents + plan.extraPartyPriceCents * (index + 1), count, down) }));
  return option;
};
const addPayments = (slug, planName, specs, extra = 0) => {
  const plan = catalog.services.find(service => service.slug === slug)?.plans.find(item => item.name.es === planName);
  if (!plan) return;
  if (extra) plan.extraPartyPriceCents = extra;
  plan.paymentOptions = specs.map(spec => payOption(plan, spec));
  plan.installmentOptions = specs.filter(spec => spec.id).map(spec => ({ id: spec.id, installmentCount: spec.count, downpaymentCents: spec.down, frequency: spec.frequency ?? 'monthly' }));
};
for (const service of catalog.services) for (const plan of service.plans) plan.paymentOptions = [];
if (!process.env.MOCK_PLAIN_CATALOG) {
  addPayments('visa-juvenil-basico', 'Básico', [
    { id: 'cccccccc-0000-4000-8000-000000000001', count: 6, down: 50000, isDefault: true },
    { id: 'cccccccc-0000-4000-8000-000000000002', count: 8, down: 50000 },
    { id: 'cccccccc-0000-4000-8000-000000000003', count: 11, down: 50000, frequency: 'weekly' },
  ]);
  addPayments('taxes', 'Individual', [{ id: null, count: 2, down: 5000, isDefault: true }]);
  addPayments('taxes', 'Familiar', [{ id: null, count: 3, down: 5000, isDefault: true, maxRows: 10 }], 5000);
  addPayments('llc-florida', 'Constitución', [
    { id: 'cccccccc-0000-4000-8000-000000000004', count: 3, down: 20000, isDefault: true },
    { id: 'cccccccc-0000-4000-8000-000000000005', count: 1, down: 50000 },
  ]);
  addPayments('llc-florida', 'Constitución + Identidad de Marca', [{ id: null, count: 4, down: 30000, isDefault: true }]);
  // Precio por rol (2026-10): la base del paquete + el ajuste del escalón de cada rol. El motor publica una fila por rol y cantidad
  // (los demás roles en 0); la landing nunca combina filas.
  const premium = catalog.services.find(service => service.slug === 'visa-juvenil-premium')?.plans[0];
  if (premium) {
    const MINOR_ADJUSTMENTS = [0, 150000, 200000]; // cantidad 1, 2, 3 (sobre la base)
    premium.pricingRules = [{ roleKey: 'minor', mode: 'tiered', includedCount: 0, unitPriceCents: null, beyondUnitPriceCents: null, tiers: MINOR_ADJUSTMENTS.map((adjustmentCents, index) => ({ roleCount: index + 1, adjustmentCents })) }];
    const specs = [{ id: 'cccccccc-0000-4000-8000-000000000010', count: 6, down: 100000, isDefault: true }, { id: 'cccccccc-0000-4000-8000-000000000011', count: 1, down: 0 }];
    premium.paymentOptions = specs.map(spec => ({
      ...payOption(premium, spec),
      byRoleCount: Array.from({ length: 10 }, (_, index) => index < MINOR_ADJUSTMENTS.length
        ? { roleKey: 'minor', count: index + 1, status: 'quoted', ...breakdown(premium.priceCents + MINOR_ADJUSTMENTS[index], spec.count, spec.count === 1 ? 0 : spec.down) }
        : { roleKey: 'minor', count: index + 1, status: 'not_quotable' }),
    }));
    premium.installmentOptions = specs.map(spec => ({ id: spec.id, installmentCount: spec.count, downpaymentCents: spec.count === 1 ? null : spec.down, frequency: 'monthly' }));
  }
  addPayments('i-485', 'Estándar', [
    { id: 'cccccccc-0000-4000-8000-000000000020', count: 14, down: 20000, isDefault: true },
    { id: 'cccccccc-0000-4000-8000-000000000021', count: 6, down: 50000 },
  ]);
  addPayments('reforzar-asilo', 'Sin abogado', [
    { id: 'cccccccc-0000-4000-8000-000000000030', count: 2, down: 30000, isDefault: true },
    { id: 'cccccccc-0000-4000-8000-000000000031', count: 1, down: 0 },
  ]);
}
const log = path.join(require('node:os').tmpdir(), 'contygo-mock.log');
fs.writeFileSync(log, '');
const note = entry => fs.appendFileSync(log, JSON.stringify({ at: new Date().toISOString(), ...entry }) + '\n');
const VERIFICATION_ID = 'mockVerificationId-000000000000000000';
let signed = false;
const cutOnce = new Set();

http.createServer((req, res) => {
  let raw = '';
  req.on('data', chunk => { raw += chunk; });
  req.on('end', () => {
    const url = req.url.replace(/^\/api\/integrations\/v1/, '');
    const body = raw ? JSON.parse(raw) : null;
    const send = (status, payload, headers = {}) => {
      note({ method: req.method, url, idem: req.headers['idempotency-key'] ?? null, auth: /^Bearer cg_live_/.test(req.headers.authorization ?? ''), body, status, code: payload?.error?.code ?? null });
      res.writeHead(status, { 'content-type': 'application/json', ...headers }); res.end(JSON.stringify(payload));
    };
    if (req.method === 'GET' && url === '/me') return send(200, { principal: { id: 'mock', name: 'Web · simulado', channel: 'web' }, org: { id: 'mock', name: 'UsaLatinoPrime' }, actingAs: { staffUserId: 'mock', displayName: 'Agente' } });
    if (req.method === 'GET' && url === '/catalog') return send(200, catalog, { 'cache-control': 'private, max-age=60' });
    if (req.method === 'POST' && url === '/eligibility/evaluate') {
      // Como la API real (10-10-2026): en las preguntas de deportación descalifica el «sí»; en las demás, el «no».
      // Una pregunta del servicio sin responder va en missingQuestionIds y tampoco califica.
      const questions = catalog.services.find(service => service.id === body.serviceId)?.eligibilityQuestions ?? [];
      const negative = question => /deportaci|removal/i.test(`${question.prompt?.es ?? ''} ${question.prompt?.en ?? ''}`);
      const disqualified = body.answers.map(a => {
        const question = questions.find(q => q.id === a.questionId);
        const reason = dateReason(question, a.value) ?? (question?.kind !== 'single_choice' && a.value === (negative(question ?? {}) ? true : false) ? 'answer' : null);
        return reason ? { questionId: a.questionId, reason } : null;
      }).filter(Boolean);
      const bad = disqualified.map(item => item.questionId);
      const missing = questions.filter(q => !body.answers.some(a => a.questionId === q.id)).map(q => q.id);
      return send(200, { eligible: bad.length === 0 && missing.length === 0, missingQuestionIds: missing, disqualifiedQuestionIds: bad, disqualified, notices: [], anchorYmd: null, anchorWaived: false, allowedPlanIds: allowedPlans(body.answers) });
    }
    // El horario del equipo (landing de ADS, 14-12-2026): de lunes a sábado, de 9:00 a 18:00 de Utah (UTC-7 en invierno).
    if (req.method === 'GET' && url === '/team-availability') {
      const windows = [], now = Date.now(), HOUR = 3600e3, UTAH = 7 * HOUR;
      for (let day = 0; day < 9; day++) {
        const local = new Date(now - UTAH + day * 24 * HOUR), midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) + UTAH;
        if (new Date(midnight - UTAH).getUTCDay() !== 0) windows.push({ startUtc: new Date(midnight + 9 * HOUR).toISOString(), endUtc: new Date(midnight + 18 * HOUR).toISOString() });
      }
      const open = windows.find(w => Date.parse(w.startUtc) <= now && now < Date.parse(w.endUtc)), next = windows.find(w => Date.parse(w.startUtc) > now);
      return send(200, { timezone: 'America/Denver', openNow: Boolean(open), nextOpeningAt: open ? null : next?.startUtc ?? null, windows: windows.filter(w => Date.parse(w.endUtc) > now) });
    }
    // «Necesito una persona»: la tarjeta pasaría a «Atención humana». Aquí solo se anota en la consola.
    if (req.method === 'POST' && url === '/handoffs') { console.log(`[simulado] aviso al puesto · ${body.urgency} · ${body.reason} · ${body.summary}`); return send(200, { ok: true }); }
    if (req.method === 'PUT' && url.startsWith('/leads/')) return send(201, { leadId: '9b0e0000-0000-4000-8000-000000000001', created: true, linked: false, status: 'open', contactedAt: null, warnings: [] });
    if (req.method === 'POST' && url === '/contracts') {
      const email = String(body.client?.email ?? '');
      if (!/^\+1\d{10}$/.test(body.client?.phoneE164 ?? '')) return send(400, { error: { code: 'INVALID_REQUEST', message: 'Invalid', details: { fields: [{ path: 'client.phoneE164', reason: 'unsupported_country' }] } } });
      const allowed = allowedPlans(body.eligibilityAnswers ?? []);
      if (allowed && !allowed.includes(body.servicePlanId)) return send(422, { error: { code: 'PLAN_NOT_ALLOWED', message: 'The answers qualify, but not for this plan', details: { questionIds: [], allowedPlanIds: allowed } } });
      // Precio por rol: 4 menores o más en Visa Juvenil Premium no tienen precio publicado (como el motor, en la primera llamada).
      const premiumPlan = catalog.services.find(service => service.slug === 'visa-juvenil-premium')?.plans[0];
      const minors = (body.parties ?? []).filter(party => party.role === 'minor').length;
      if (premiumPlan?.id === body.servicePlanId && premiumPlan.pricingRules && minors >= 4) return send(422, { error: { code: 'PRICE_NOT_QUOTABLE', message: 'No published price', details: { roleKey: 'minor', count: minors } } });
      if (/^forbidden@/i.test(email)) return send(403, { error: { code: 'FORBIDDEN', message: 'Key cannot create contracts' } });
      if (/^ratelimit@/i.test(email) && !body.verificationId) return send(429, { error: { code: 'VERIFICATION_RATE_LIMITED', message: 'Too many codes' } }, { 'retry-after': '3600' });
      if (/^human@/i.test(email) && !body.verificationId) return send(409, { error: { code: 'CLIENT_NEEDS_HUMAN', message: 'Needs a person' } });
      if (/^error@/i.test(email) && !body.verificationId) return send(422, { error: { code: 'SOMETHING_ELSE', message: 'Unexpected' } });
      if (/^slow502@/i.test(email) && !body.verificationId && !cutOnce.has(email)) { cutOnce.add(email); note({ method: req.method, url, cut: true }); return req.socket.destroy(); }
      if (!body.verificationId) return send(409, { error: { code: 'CLIENT_VERIFICATION_REQUIRED', message: 'Code sent', details: { verificationId: VERIFICATION_ID, maskedEmail: body.client.email.replace(/^(.).*@/, '$1***@'), expiresAt: new Date(Date.now() + 15 * 60_000).toISOString() } } });
      if (body.verificationCode !== '481920') return send(409, { error: { code: 'VERIFICATION_INVALID', message: 'Wrong code', details: { attemptsLeft: 4 } } });
      // Como x-legal: la pista solo llega tras un código válido, y el teléfono 555-0142 es el «de la cuenta» (termina en 42).
      if (/^existing@/i.test(email)) return send(409, { error: { code: 'CLIENT_NEEDS_HUMAN', message: 'Needs a person', details: { resolution: 'existing_client' } } });
      if (/^hasaccount@/i.test(email) && !body.client.phoneE164.endsWith('42')) return send(409, { error: { code: 'CLIENT_NEEDS_HUMAN', message: 'Needs a person', details: { resolution: 'email_has_account', phoneHint: '42' } } });
      if (/^hasaccountsame@/i.test(email)) return send(409, { error: { code: 'CLIENT_NEEDS_HUMAN', message: 'Needs a person', details: { resolution: 'email_has_account', phoneHint: body.client.phoneE164.slice(-2) } } });
      if (/^hasaccountnohint@/i.test(email)) return send(409, { error: { code: 'CLIENT_NEEDS_HUMAN', message: 'Needs a person', details: { resolution: 'email_has_account' } } });
      if (/^phoneinuse@/i.test(email) && !body.client.phoneE164.endsWith('77')) return send(409, { error: { code: 'CLIENT_NEEDS_HUMAN', message: 'Needs a person', details: { resolution: 'phone_in_use' } } });
      if (/^returning@/i.test(email)) return send(201, { clientCreated: false, caseId: '44444444-4444-4444-8444-444444444444', caseNumber: 'U26-000134', contractId: '55555555-5555-4555-8555-555555555555', clientId: '66666666-6666-4666-8666-666666666666', signingUrl: 'https://127.0.0.1:3999/firma/demo-token', warnings: [] });
      if (/^nolink@/i.test(email)) return send(201, { clientCreated: true, caseId: '44444444-4444-4444-8444-444444444444', caseNumber: 'U26-000133', contractId: '55555555-5555-4555-8555-555555555555', clientId: '66666666-6666-4666-8666-666666666666', warnings: [] });
      return send(201, { clientCreated: true, caseId: '44444444-4444-4444-8444-444444444444', caseNumber: 'U26-000133', contractId: '55555555-5555-4555-8555-555555555555', clientId: '66666666-6666-4666-8666-666666666666', signingUrl: 'https://127.0.0.1:3999/firma/demo-token', warnings: [] });
    }
    if (req.method === 'GET' && url.startsWith('/contracts/')) return send(200, { contractId: '55555555-5555-4555-8555-555555555555', caseId: '44444444-4444-4444-8444-444444444444', caseNumber: 'U26-000133', status: signed ? 'signed' : 'sent', sentAt: new Date().toISOString(), signedAt: null, signingExpiresAt: new Date(Date.now() + 14 * 864e5).toISOString(), downpayment: { status: 'pending', amountCents: 50000, paidAt: null }, externalRef: 'web-x' });
    if (req.method === 'POST' && url.endsWith('/link')) return send(200, { contractId: '55555555-5555-4555-8555-555555555555', signingUrl: 'https://127.0.0.1:3999/firma/demo-token-2', expiresAt: new Date(Date.now() + 14 * 864e5).toISOString(), rotated: false });
    send(404, { error: { code: 'NOT_FOUND' } });
  });
}).listen(3999, '127.0.0.1', () => console.log('contygo simulado en http://127.0.0.1:3999'));
