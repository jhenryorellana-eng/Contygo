/* ============================================================
   La llamada en vivo con el asistente (03-12-2026)
   «No quiero que esté pregrabado»: la persona habla y el asistente responde al momento, con Gemini 4 Live
   (voz a voz, se deja interrumpir). El modelo es la voz y el oído; el cerebro sigue siendo el servidor:
   · Las preguntas las da /api/agent/service-intake, una por una, y valida cada respuesta como siempre.
   · El modelo entrega la respuesta ya interpretada (una fecha, un código de estado) con la herramienta
     guardar_respuesta; lo que no valida se repite. Nunca decide elegibilidad.
   · Al final toma los datos del contrato (anotar_datos) para que la ficha se abra ya llena.
   Este archivo es lo que comparten el navegador y el servidor; nada de aquí es secreto.
   ============================================================ */
import { US_STATE_CODES, normalizeContractPhone, normalizeEmail } from "@/lib/contygo-api/checkout";
import type { IntakeQuestion } from "./service-intake";

export { LIVE_CALL_MODEL, LIVE_CALL_VOICE, LIVE_CALL_VOICES, isLiveCallVoice } from "./live-voice";

export const TOOL_ANSWER = "guardar_respuesta", TOOL_CONTACT = "anotar_datos", TOOL_CONTINUE = "seguir";
/** Only on the main page's assistant: there the call begins without a service, and finding it is its first job. */
export const TOOL_SERVICE = "elegir_servicio", TOOL_OPTIONS = "mostrar_servicios";
/** Also there: it presents a service on the screen while it talks about it (it sells, 03-12-2026), and it goes on through
 *  the contract itself — the people of the file, the plan, the code — to the signature. */
export const TOOL_PRESENT = "presentar_servicio", TOOL_PERSON = "anotar_persona", TOOL_PLAN = "elegir_plan", TOOL_CODE = "confirmar_codigo";
/** The carousel of services (04-12-2026: «que la AI pueda moverlo y mostrarle todo el carrusel de productos»): it follows
 *  the assistant's voice by itself — the card of the service it names comes to the middle — and this tool is the whole tour. */
export const TOOL_TOUR = "recorrer_servicios";

/** The call hangs up by itself after this long (a forgotten tab must not keep the line open). */
export const LIVE_CALL_MAX_S = 13 * 60; // (8 min until 03-12-2026: the call now goes on through the contract; the model's own limit is 15)
/** With nobody talking for this long the line closes; the screen keeps the question and «Hablar» opens it again. */
export const LIVE_CALL_SILENCE_S = 60;

/* ---------- The watch over what the assistant says (03-12-2026) ----------
   The voice goes straight from the model to the person: nothing can be checked before it sounds. What can be done is
   to read its words as they arrive (the call's own transcription) and cut it within a moment if it says what it must
   never say: whether the person qualifies, a promised result, or an amount of money the system did not give it.
   A sentence that only says what it cannot do («no puedo decirte si calificas») is not a slip; nor are the words the
   server itself gave it to say (`allowed`). */
export type LiveSlip = "resultado" | "garantia" | "dinero";
/** «sí» (the affirmation) keeps its own mark: without its accent it would read as the «si» of a condition. */
const YES = new RegExp("(^|[^\\p{L}])sí(?!\\p{L})", "giu");
const flat = (text: string) => text.replace(YES, "$1siafirma").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const REFUSES = /\b(no (te |le |lo |la |se )?(puedo|podria|podemos|puede|me corresponde|soy quien)|nadie (te |le )?puede|ni yo ni nadie|no (hay|existe|damos|doy|ofrecemos) garantias?)\b/;
const VERDICT = /\b(califica[sn]?|(eres|es|son) elegibles?|tu caso (siafirma )?(aplica|procede))\b/;
const PROMISE = /\b(garantiz\w*|te (lo )?aseguro|asegurad[oa]s?|vas a ganar|(te )?(lo |la )?van a aprobar|te (lo |la )?aprueban|seguro que (te |lo |la )?(aprueban|ganas|sale))\b/;
/** An amount in figures («$3,500», «150 dólares») and one in words («ciento cincuenta dólares»). */
const FIGURES = /\$\s?(\d[\d.,]*)|\b(\d[\d.,]*)\s*(?:dolares|usd)\b/g;
const WORDS = /\b(mil|cien|ciento|doscientos|trescientos|cuatrocientos|quinientos|seiscientos|setecientos|ochocientos|novecientos|veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa)\b[^.?!]{0,24}\bdolares\b/;
/** «$3,500», «3500 dólares» and «3.500,00» are the same amount: its whole dollars. */
const dollars = (figure: string) => figure.replace(/[.,]\d{2}$/, "").replace(/\D/g, "");
const amountsIn = (text: string) => Array.from(text.matchAll(FIGURES), match => dollars(match[1] ?? match[2] ?? "")).filter(Boolean);

export function liveSlip(said: string, allowed: readonly string[] = []): LiveSlip | null {
  const known = allowed.map(flat).join(" | ");
  for (const raw of said.split(/(?<=[.?!…])\s+/)) {
    const sentence = flat(raw).trim();
    if (!sentence || known.includes(sentence)) continue;
    // Money: only the amounts the server gave. In figures they are compared one by one; said in words they cannot be
    // read back, so they pass only when the server did give amounts to say (a price being presented).
    const allowedAmounts = new Set(amountsIn(known));
    if (amountsIn(sentence).some(amount => !allowedAmounts.has(amount)) || (WORDS.test(sentence) && !allowedAmounts.size)) return "dinero";
    const refuses = REFUSES.test(sentence);
    const verdict = VERDICT.exec(sentence);
    // «si calificas…», «saber si calificas»: a condition or a question, not a verdict.
    if (verdict && !refuses && !/\bsi\s+(tu\s+|usted\s+)?$/.test(sentence.slice(0, verdict.index))) return "resultado";
    const promise = PROMISE.exec(sentence);
    if (promise && !refuses && !/\b(no|nadie|ni|sin|nunca)\b[^.?!]*$/.test(sentence.slice(0, promise.index))) return "garantia";
  }
  return null;
}
/** What the assistant is told when it is cut: it corrects itself in one sentence and goes back to the question. */
export const LIVE_SLIP_FIX: Record<LiveSlip, string> = {
  resultado: "(Aviso del sistema: acabas de decirle a la persona si califica o no, y eso no puedes decirlo. Corrígete ahora, en una sola frase: di que tú no puedes decir si califica, que eso lo dice la evaluación de ContyGo. Después vuelve a lo que estabas preguntando.)",
  garantia: "(Aviso del sistema: acabas de prometer o asegurar un resultado, y eso no puedes decirlo. Corrígete ahora, en una sola frase: di que nadie puede garantizar el resultado de un trámite. Después vuelve a lo que estabas preguntando.)",
  dinero: "(Aviso del sistema: acabas de decir una cifra de dinero, y eso no puedes decirlo. Corrígete ahora: di exactamente tu respuesta fija sobre costos. Después vuelve a lo que estabas preguntando.)",
};

/* ---------- The question in course, as the model is told ---------- */
export type LiveQuestion = { pregunta: string; tipo: "si_no" | "fecha" | "estado" | "opcion" | "texto"; valor: string; opciones?: { code: string; label: string }[] };

export function liveQuestion(question: IntakeQuestion): LiveQuestion {
  const unknown = question.allowUnknown ? " Si dice que no la sabe, no la tiene a mano o aún no la tiene, valor es «UNKNOWN»." : "";
  if (question.kind === "yesno") return { pregunta: question.text, tipo: "si_no", valor: "«si» o «no»." };
  if (question.kind === "date") return { pregunta: question.text, tipo: "fecha", valor: `AAAA-MM-DD. ${question.dateMode === "future_event" ? "Es la fecha de algo que va a ocurrir: no puede ser anterior a hoy." : question.dateMode === "birthdate" ? "Es una fecha de nacimiento: el año es obligatorio." : "No puede ser posterior a hoy."}${unknown}` };
  if (question.kind === "state") return { pregunta: question.text, tipo: "estado", valor: `El código de 2 letras del estado o territorio de EE. UU. que nombró (Texas es «TX»).${question.allowUnknown ? " Si aún no tiene un estado definido, valor es «UNKNOWN»." : ""}` };
  if (question.kind === "choice") return { pregunta: question.text, tipo: "opcion", valor: "El code de la opción que eligió, tal cual.", opciones: question.options ?? [] };
  return { pregunta: question.text, tipo: "texto", valor: "Lo que respondió, resumido en una frase clara y sin inventar nada." };
}

/* ---------- What a tool answers to the model ---------- */
export type LiveReply = {
  estado: "guardada" | "repetir" | "fin" | "datos" | "anotado" | "confirmar_correo" | "despedida" | "servicio" | "opciones" | "presentado" | "recorrido" | "reserva" | "personas" | "plan" | "contrato" | "codigo" | "error";
  /** What the assistant says next. */
  di?: string;
  /** `di` is said word for word. */
  literal?: boolean;
  pregunta_en_curso?: LiveQuestion | null;
  [extra: string]: unknown;
};

/** Said when the questions and the doubts are over and the contract can be made online. */
export const LIVE_CONTACT_INTRO = "Para dejar tu contrato casi listo, te pido unos datos; así al final solo lo revisas y lo firmas. ¿Cuál es tu nombre completo?";
/** «(385) 555-0123», as the sheet shows a US phone. */
export const prettyPhone = (e164?: string) => { const digits = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(e164 ?? ""); return digits ? `(${digits[1]}) ${digits[2]}-${digits[3]}` : e164 ?? ""; };
export const LIVE_FAREWELL = "¡Listo! Sigamos con el siguiente paso.";
/* ---------- The main page's assistant, by voice (03-12-2026): one thread — the service, its questions, the data, the contract ---------- */
/** The hello names the most asked services: as each is named, the carousel on the screen moves to it. */
export const liveChatHello = (top: readonly string[]) => `¡Hola! Soy la asistente virtual de ContyGo. ${top.length ? `Mira en la pantalla nuestros trámites más pedidos: ${top.length > 1 ? `${top.slice(0, -1).join(", ")} y ${top[top.length - 1]}` : top[0]}. Y tengo más. ` : ""}Cuéntame, ¿qué necesitas?`;
/** Which card of the carousel the assistant is talking about: the one whose words came last in what it has said so far.
 *  `after`: only a mention later than this place counts (the carousel does not go back to something said before). */
export function spokenCard(said: string, cards: readonly (readonly string[])[], after = -1): { card: number; at: number } | null {
  const text = said.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  let card = -1, at = after;
  cards.forEach((words, index) => { for (const word of words) { const found = text.lastIndexOf(word); if (found > at) { at = found; card = index; } } });
  return card < 0 ? null : { card, at };
}
/** Preparación de Audiencia (08-12-2026) is not contracted in the call: it is booked in Henry's calendar (lib/contygo-citas.ts).
 *  Its two hearings go on the screen and the assistant says one sentence, word for word — no questions, no data, no price. */
export function liveChatBooking(name: string, line: string): LiveReply {
  return { estado: "reserva", servicio: name, di: line, literal: true, pregunta_en_curso: null,
    despues: `Este trámite no tiene preguntas ni contrato aquí: la persona toca su audiencia en la pantalla y reserva su hora en la agenda de Henry. No le hagas preguntas de este servicio, no pidas sus datos y no digas ningún precio (está en la pantalla). Si te pregunta cuál es la suya: la preliminar es la segunda; la de mérito, donde se presenta su caso completo, es la tercera. Si quiere otro trámite, llama a ${TOOL_PRESENT}.` };
}
export const liveChatService = (name: string, total: number, first: string) => `Tu trámite es ${name}. Para revisar tu caso te hago ${total === 1 ? "una pregunta rápida" : `${total} preguntas rápidas`}. ${first}`;
/* A service's contract page (/contrato/<servicio>, 09-12-2026): the person comes for that service — the assistant says so
   in its hello and goes straight to its first question. It does not present services. */
export const liveContractHello = (name: string) => `¡Hola! Soy la asistente virtual de ContyGo. Vienes por tu contrato de ${name}: yo te acompaño hasta la firma.`;
export const liveContractQuestions = (total: number, first: string) => `Para revisar tu caso te hago ${total === 1 ? "una pregunta rápida" : `${total} preguntas rápidas`}. ${first}`;
export const LIVE_CONTRACT_NO_QUESTIONS = "Ya podemos preparar tu contrato. ¿Tienes alguna duda antes de seguir?";
/* The person comes back (09-12-2026): the evaluation was done in the service's guide and this device remembers it. The
   owner: «para cuando se le envíe el link de contrato el bot tenga toda esa información y solo pase al proceso del
   contrato», and «que el cliente sienta que está hablando con la misma persona». Nothing answered is asked again. */
export const liveContractAgain = (name: string, firstName?: string) => `¡Hola de nuevo${firstName ? `, ${firstName}` : ""}! Soy la asistente virtual de ContyGo. Ya tengo las respuestas de tu evaluación, así que no te las vuelvo a preguntar: vamos directo a tu contrato de ${name}.`;
/** The questions were left half done: only the ones still missing are asked. */
export const liveContractAgainQuestions = (name: string, left: number, first: string, firstName?: string) => `¡Hola de nuevo${firstName ? `, ${firstName}` : ""}! Soy la asistente virtual de ContyGo. Ya tengo lo que me respondiste de ${name}: ${left === 1 ? "solo me falta una pregunta" : `solo me faltan ${left} preguntas`}. ${first}`;
/** `have`: what is already known of the person («tu nombre», «tu teléfono»…); `ask`: how the first missing thing is asked for. */
export const liveContractMissing = (have: readonly string[], ask: string) => have.length
  ? `También tengo ${have.length > 1 ? `${have.slice(0, -1).join(", ")} y ${have[have.length - 1]}` : have[0]}. ${ask}`
  : LIVE_CONTACT_INTRO;
export const LIVE_CHAT_QUESTIONS_DONE = "¡Listo, gracias por responder! Ya podemos preparar tu contrato. ¿Tienes alguna duda antes de seguir?";
export const LIVE_CHAT_PERSON = "Gracias por responder. Con lo que me cuentas, lo mejor es que una persona del equipo revise tu caso contigo. En la pantalla tienes el botón para escribirle por WhatsApp.";
export const liveChatContract = (firstName?: string) => `Gracias${firstName ? `, ${firstName}` : ""}. Ya tengo tus datos. Te abro tu contrato para que lo revises y lo firmes.`;
export const LIVE_CHAT_CONTRACT_LATER = "De acuerdo. Te abro tu contrato y los escribes ahí.";
/* The contract, inside the same conversation: what the assistant says at each of its last steps. */
export const LIVE_CONTRACT_REVIEW = "Tu contrato ya está en la pantalla. Revisa que tus datos estén bien y marca la casilla para aceptar.";
export const LIVE_CONTRACT_SENDING = "¡Perfecto! Te envío tu código al correo.";
export const LIVE_CONTRACT_CODE = "Te envié un código de seis números a tu correo. Yo te espero: ábrelo y dime el código, o escríbelo aquí.";
export const LIVE_CONTRACT_WRONG = "Ese código no coincide. Míralo otra vez en tu correo y dímelo despacio.";
export const LIVE_CONTRACT_DONE = "¡Listo! Tu contrato está preparado. Toca el botón verde para firmarlo.";
export const LIVE_CONTRACT_DONE_LINK = "¡Listo! Tu contrato está preparado. Toca «Enviarme el enlace» y te llega a tu correo para firmarlo.";
/** While the person goes to their e-mail for the code, the line waits this long before it closes. */
export const LIVE_CALL_CODE_WAIT_S = 180;

/* ---------- The people of the file, said aloud ---------- */
export type CallPerson = { role: string; firstName: string; middleName?: string; lastName: string; dateOfBirth?: string };
export type CallRole = { roleKey: string; label: string; required: boolean; many: boolean };
/** «del menor», «de tu cónyuge»: how a role is named when its person is asked for. A role this page does not know keeps contygo's own label. */
export const rolePhrase = (role: CallRole) => ({ minor: "del menor", spouse: "de tu cónyuge", companion: "de la persona que va contigo en el caso", beneficiary: "de la persona beneficiaria", member: "de la persona socia", witness: "del testigo", parent: "del padre o la madre ausente" } as Record<string, string>)[role.roleKey] ?? `de la persona que va como «${role.label}»`;
export const askAnotherPerson = (role: CallRole) => role.roleKey === "minor" ? "¿Hay otro menor en el caso?" : `¿Hay otra persona que vaya como «${role.label}»?`;
export const askCallPerson = (role: CallRole, another = false) => `¿Cuál es el nombre completo ${another ? rolePhrase(role).replace(/^del /, "del otro ").replace(/^de la /, "de la otra ") : rolePhrase(role)}, como aparece en sus documentos?`;
/** One person as the assistant heard it, with the contract form's own rules (a name of letters; a real date, not in the future). */
export function readCallPerson(args: unknown, roles: readonly CallRole[], today = new Date().toISOString().slice(0, 10)): { person: CallPerson } | { rejected: string } {
  const input = args && typeof args === "object" && !Array.isArray(args) ? args as Record<string, unknown> : {};
  const role = roles.find(item => item.roleKey === input.rol) ?? (roles.length === 1 ? roles[0] : undefined);
  if (!role) return { rejected: "falta decir de quién es: el rol" };
  const first = name(80)(input.nombre), last = name(120)(input.apellidos), middle = input.segundo_nombre ? name(80)(input.segundo_nombre) : "";
  if (!first || !last) return { rejected: "hacen falta el nombre y los apellidos, solo con letras" };
  const born = typeof input.fecha_nacimiento === "string" ? input.fecha_nacimiento.trim() : "";
  const date = /^(19|20)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(born) && born <= today && !Number.isNaN(Date.parse(born)) ? born : "";
  return { person: { role: role.roleKey, firstName: first, ...(middle ? { middleName: middle } : {}), lastName: last, ...(date ? { dateOfBirth: date } : {}) } };
}
/* The video link's evaluator (09-12-2026, links separados): it asks for the same data, without naming the contract — this
   link ends at the evaluation, and the contract is another link, which already brings what was said here. */
export const LIVE_EVALUATION_CONTACT_INTRO = "Para guardar tu evaluación a tu nombre, te pido unos datos; así no tendrás que repetirlos después. ¿Cuál es tu nombre completo?";
export const LIVE_EVALUATION_CONTACT_MORE = "Para guardar tu evaluación a tu nombre, me faltan unos datos.";
export const liveEvaluationContactDone = (firstName?: string) => `Gracias${firstName ? `, ${firstName}` : ""}. Ya guardé tus datos: no tendrás que repetirlos. Sigamos con el siguiente paso.`;
export const liveContactDone = (firstName?: string) => `Gracias${firstName ? `, ${firstName}` : ""}. Ya anoté tus datos: los verás en tu contrato y podrás corregirlos antes de firmar. Sigamos con el siguiente paso.`;

/** The server's turn, as the tool's answer: what to say and the next question in course. */
export function liveTurnReply(turn: { complete: boolean; repeated: boolean; message: string; question: IntakeQuestion | null }, closing?: string): LiveReply {
  if (turn.complete) return { estado: "fin", di: closing ?? turn.message, literal: true, pregunta_en_curso: null };
  return {
    estado: turn.repeated ? "repetir" : "guardada",
    di: turn.message,
    pregunta_en_curso: turn.question && turn.question.kind !== "unknown" ? liveQuestion(turn.question) : null,
  };
}

/* ---------- The contract's data, taken during the call ---------- */
export type CallContact = { firstName?: string; middleName?: string; lastName?: string; phone?: string; email?: string; line1?: string; apartment?: string; city?: string; state?: string; zip?: string };

const NAME = new RegExp("^[\\p{L}\\p{M}][\\p{L}\\p{M} '.-]*$", "u");
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";
type ContactRule = { key: keyof CallContact; arg: string; label: string; /** How it is asked for, in plain words. */ ask: string; required: boolean; read: (raw: unknown) => string | null; why: string };
const name = (max: number) => (raw: unknown) => { const value = clean(raw, max + 1); return value && value.length <= max && NAME.test(value) ? value : null; };
const plain = (max: number) => (raw: unknown) => { const value = clean(raw, max + 1); return value && value.length <= max ? value : null; };

/** The order is the order it is asked in. Same rules as the contract form (validateContractForm). */
export const CALL_CONTACT_RULES: ContactRule[] = [
  { key: "firstName", arg: "nombre", label: "el nombre", ask: "¿Cuál es tu nombre completo?", required: true, read: name(80), why: "solo letras" },
  { key: "middleName", arg: "segundo_nombre", label: "el segundo nombre", ask: "¿Tienes segundo nombre?", required: false, read: name(80), why: "solo letras" },
  { key: "lastName", arg: "apellidos", label: "los apellidos", ask: "¿Y tus apellidos?", required: true, read: name(120), why: "solo letras" },
  { key: "phone", arg: "telefono", label: "el teléfono", ask: "¿Me das tu número de teléfono, el de Estados Unidos?", required: true, read: raw => normalizeContractPhone(typeof raw === "string" || typeof raw === "number" ? String(raw) : ""), why: "tiene que ser un teléfono de Estados Unidos, con sus 10 dígitos" },
  { key: "email", arg: "correo", label: "el correo electrónico", ask: "¿Cuál es tu correo electrónico?", required: true, read: raw => normalizeEmail(typeof raw === "string" ? raw.replace(/\s+/g, "") : ""), why: "no parece un correo válido" },
  { key: "line1", arg: "direccion", label: "la dirección (calle y número)", ask: "¿Cuál es tu dirección? Dime la calle y el número, la ciudad, el estado y el código postal.", required: true, read: plain(200), why: "falta la calle y el número" },
  { key: "apartment", arg: "apartamento", label: "el apartamento", ask: "¿Vives en un apartamento? ¿Qué número?", required: false, read: plain(200), why: "demasiado largo" },
  { key: "city", arg: "ciudad", label: "la ciudad", ask: "¿En qué ciudad vives?", required: true, read: plain(120), why: "falta la ciudad" },
  { key: "state", arg: "estado", label: "el estado", ask: "¿En qué estado?", required: true, read: raw => { const code = clean(raw, 3).toUpperCase(); return US_STATE_CODES.has(code) ? code : null; }, why: "tiene que ser el código de 2 letras de un estado de EE. UU." },
  { key: "zip", arg: "codigo_postal", label: "el código postal", ask: "¿Cuál es tu código postal?", required: true, read: raw => { const zip = clean(typeof raw === "number" ? String(raw) : raw, 12).replace(/-\d{4}$/, ""); return /^\d{5}$/.test(zip) ? zip : null; }, why: "tiene 5 dígitos" },
];

/** The data a tool call brought, checked field by field: what was kept, what must be said again, what is still missing. */
export function readCallContact(args: unknown, current: CallContact = {}) {
  const input = args && typeof args === "object" && !Array.isArray(args) ? args as Record<string, unknown> : {};
  const contact: CallContact = { ...current };
  const saved: string[] = [], rejected: { dato: string; motivo: string; pregunta: string }[] = [];
  for (const rule of CALL_CONTACT_RULES) {
    const raw = input[rule.arg];
    if (raw === undefined || raw === null || raw === "") continue;
    const value = rule.read(raw);
    if (value === null) rejected.push({ dato: rule.label, motivo: rule.why, pregunta: rule.ask });
    else { contact[rule.key] = value; saved.push(rule.label); }
  }
  const pending = CALL_CONTACT_RULES.filter(rule => rule.required && !contact[rule.key]);
  /** `confirm`: an e-mail that has just been heard. The code to sign goes there, so the person confirms it BY SIGHT, large
      on the screen, before the call goes on (03-12-2026); `correo_confirmado` says they already did. */
  const heard = typeof input.correo === "string" && input.correo.trim() ? contact.email ?? null : null;
  /** `next`: how to ask for the first thing still missing. */
  return { contact, saved, rejected, missing: pending.map(rule => rule.label), next: pending[0]?.ask ?? "", confirm: heard && input.correo_confirmado !== true && !rejected.some(item => item.dato === "el correo electrónico") ? heard : null };
}

/** The person's data as the call screen shows it: four things, each with what is known of it so far. */
export const CALL_CONTACT_GROUPS = [
  { id: "name", own: "Tu nombre", short: "Nombre", keys: ["firstName", "lastName"], value: (contact: CallContact) => [contact.firstName, contact.middleName, contact.lastName].filter(Boolean).join(" ") },
  { id: "phone", own: "Tu teléfono", short: "Teléfono", keys: ["phone"], value: (contact: CallContact) => prettyPhone(contact.phone) },
  { id: "email", own: "Tu correo", short: "Correo", keys: ["email"], value: (contact: CallContact) => contact.email ?? "" },
  { id: "address", own: "Tu dirección", short: "Dirección", keys: ["line1", "city", "state", "zip"], value: (contact: CallContact) => [[contact.line1, contact.apartment].filter(Boolean).join(", "), contact.city, [contact.state, contact.zip].filter(Boolean).join(" ")].filter(Boolean).join(", ") },
] as const satisfies readonly { id: string; own: string; short: string; keys: readonly (keyof CallContact)[]; value: (contact: CallContact) => string }[];
export type CallContactGroup = { id: typeof CALL_CONTACT_GROUPS[number]["id"]; own: string; short: string; value: string; done: boolean };
/** `unsure`: an e-mail still waiting for the person's «sí, está bien». */
export const contactGroups = (contact: CallContact = {}, unsure?: string | null): CallContactGroup[] => CALL_CONTACT_GROUPS.map(group => ({
  id: group.id, own: group.own, short: group.short, value: group.value(contact),
  done: group.keys.every(key => Boolean(contact[key])) && !(group.id === "email" && unsure),
}));

/** What the assistant is saying right now: its last sentence, so the screen shows one thing at a time, large. A long
 *  sentence — a list said in one breath, like the tour of the services — shows its last clause: what is being said now. */
export function lastSentence(text: string, max = 96) {
  const parts = text.trim().match(/[^.?!…]+[.?!…]+["»”)]*|[^.?!…]+$/g);
  const last = parts?.at(-1)?.trim() ?? text.trim();
  if (last.length <= max) return last;
  const clauses = last.split(/(?<=[,;:])\s+/);
  let tail = "";
  for (let index = clauses.length - 1; index >= 0; index--) {
    const longer = tail ? `${clauses[index]} ${tail}` : clauses[index];
    if (tail && longer.length > max) break;
    tail = longer;
  }
  return tail.length > max ? `…${tail.slice(-max).replace(/^\S*\s/, "")}` : tail;
}

/** «Juan Carlos Pérez» as the reveal screen and the lead show it. */
export const contactDisplayName = (contact: CallContact) => [contact.firstName, contact.lastName].filter(Boolean).join(" ").slice(0, 32);
