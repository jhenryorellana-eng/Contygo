/* ============================================================
   Conversación del recorrido: preguntas de elegibilidad
   Las preguntas salen de GET /catalog de contygo (eligibilityQuestions),
   no de listas escritas a mano. Aquí solo se redactan los mensajes.
   Excepción: Visa Juvenil empieza con su entrevista original (ver abajo).
   ============================================================ */
import { publicQuestion } from "@/lib/contygo-api/catalog";
import { normalizeAnswer, sanitizeAnswers, text, type QuestionKind } from "@/lib/contygo-api/checkout";
import type { AnswerValue, CatalogQuestion, DisqualifiedReason, EligibilityResult } from "@/lib/contygo-api/types";
import {
  INTAKE_FIELDS, INTAKE_FINISH_VOICE, INTAKE_FOLLOWUPS, INTAKE_GREETING, INTAKE_QUESTIONS, INTAKE_VOICE_SCRIPTS, US_STATES,
  getIntakeGuidance, sanitizeIntakeAnswers, validateIntakeAnswer, type IntakeAnswers, type IntakeField,
} from "./visa-intake";
import { PRIORITY_FIELD, normalizePriorityAnswer, parseWrittenDate } from "./adjustment-intake";

export type ServiceAnswers = Record<string, AnswerValue>;
/**
 * Lo que el navegador necesita de cada pregunta. kind "state": options [{code, label}] (la respuesta es el código de
 * 2 letras). kind "date": dateMode past/birthdate (hasta hoy) o future_event (desde hoy; minNotice es informativo).
 * kind "choice": una de sus options (las propias de Reforzamiento de Asilo y las single_choice de contygo: la respuesta es su code).
 * kind "unknown": no se puede responder; la ficha ofrece WhatsApp.
 */
export interface IntakeQuestion {
  id: string;
  /** "text": a free answer in the person's words (the questions of each service's script, 21-10-2026). */
  kind: QuestionKind | "choice" | "text";
  text: string;
  dateMode?: string;
  minNotice?: Record<string, unknown>;
  options?: { code: string; label: string }[];
  /** Admite «no lo sé» (UNKNOWN): el estado de Visa Juvenil («Aún no tengo un estado definido»), la fecha de prioridad del ajuste
   *  y la fecha de la audiencia o entrevista de asilo («Aún no tengo fecha»). */
  allowUnknown?: boolean;
  /** El texto del botón «no lo sé» de una pregunta de fecha. */
  unknownLabel?: string;
  /** Versión corta para repetir la pregunta cuando no se entendió (la larga no cabe con la ayuda delante). */
  retryText?: string;
}
export interface JourneyGuidance { status: "potential" | "review"; title: string; detail: string; sources: { title: string; url: string }[] }

export const intakeQuestions = (questions: CatalogQuestion[]): IntakeQuestion[] =>
  questions.map(question => {
    const { kind, dateMode, minNotice, options } = publicQuestion(question) as ReturnType<typeof publicQuestion> & { options?: { code: string; label: string }[] };
    return {
      id: question.id,
      kind,
      text: text(question.prompt, "es"),
      ...(dateMode ? { dateMode } : {}),
      ...(minNotice ? { minNotice } : {}),
      ...(options ? { options } : {}),
    };
  });

export const sanitizeServiceAnswers = (questions: CatalogQuestion[], input: unknown): ServiceAnswers => sanitizeAnswers(questions, input);

export const nextServiceQuestion = (questions: IntakeQuestion[], answers: ServiceAnswers) =>
  questions.find(question => answers[question.id] === undefined) ?? null;

export const INTAKE_NO_QUESTIONS_FINISH = "¡Listo! Para este servicio no necesito hacerte preguntas previas. Ya diste el primer paso. Ahora sí, descubre cómo ContyGo te acompaña.";

/** The first words of the conversation (21-10-2026): a hello, like the start of a call, then the first question. */
export function serviceGreeting(serviceName: string, questions: IntakeQuestion[], hasVideo = true) {
  const hello = "¡Hola! Soy tu asistente de ContyGo.";
  if (!questions.length) return `${hello} Para ${serviceName} no necesito hacerte preguntas previas: ya diste el primer paso.`;
  return `${hello} Te haré ${questions.length === 1 ? "una pregunta corta" : "unas preguntas cortas"} sobre ${serviceName}; si tienes dudas, pregúntame cuando quieras. ${questions[0].text}`;
}

/** «Ya conozco mi caso» (25-10-2026): only the questions that decide whether the case qualifies, then the doubts. */
export function quickGreeting(serviceName: string, questions: IntakeQuestion[]) {
  const hello = "¡Hola! Soy tu asistente de ContyGo. Como ya conoces tu caso,";
  if (!questions.length) return `${hello} no necesito hacerte preguntas sobre ${serviceName}.`;
  return `${hello} te haré solo ${questions.length === 1 ? "una pregunta rápida" : "unas preguntas rápidas"} para confirmar que calificas para ${serviceName}, y al final resolvemos tus dudas. ${questions[0].text}`;
}

export const serviceFollowup = (question: IntakeQuestion) => `Gracias. ${question.text}`;
export const SERVICE_FINISH = INTAKE_FINISH_VOICE;

/** Locuciones públicas del servicio (sin datos de la persona): se precargan durante el vídeo. */
export const serviceVoiceScripts = (serviceName: string, questions: IntakeQuestion[], hasVideo = true) =>
  [serviceGreeting(serviceName, questions, hasVideo), ...questions.slice(1).map(serviceFollowup), ...(questions.length ? [SERVICE_FINISH] : [])];

/** Frases neutras por motivo: ninguna dice «no aplica» ni promete que alguien llamará. */
const REASON_DETAIL: Record<string, string> = {
  answer: "Con tus respuestas, este servicio conviene revisarlo con más detalle.",
  deadline_passed: "Por la fecha que nos diste, conviene revisar bien el plazo de este trámite.",
  deadline_too_close: "La fecha que nos diste está muy cerca, así que conviene revisarlo cuanto antes.",
  future_date: "Revisa la fecha que indicaste: parece estar en el futuro.",
  event_too_close: "La fecha del evento está muy próxima, así que conviene revisarlo cuanto antes.",
  age_limit_too_close: "Por la edad y el estado que indicaste, el tiempo disponible es corto: conviene revisarlo cuanto antes.",
  age_limit_passed: "Por la edad y el estado que indicaste, este servicio conviene revisarlo con más detalle.",
};
const REASON_FALLBACK = "Con lo que nos contaste, este servicio conviene revisarlo con más detalle.";

export const reasonDetail = (reason: DisqualifiedReason) => REASON_DETAIL[reason] ?? REASON_FALLBACK;

/** El último mensaje cuando contygo dice que no (13-10-2026): el agente lo dice antes del vídeo, en vez del «¡Listo!» de
 *  siempre, porque después el cierre y la ficha llevan a un asesor por WhatsApp y no al contrato en línea. */
export function ineligibleFinish(result: EligibilityResult) {
  const reasons = Array.from(new Set((result.disqualified ?? []).map(item => item.reason)));
  return ["Gracias por responder.", ...(reasons.length ? reasons.map(reasonDetail) : [REASON_FALLBACK]), "Antes de seguir, un asesor revisa tu caso contigo por WhatsApp.", "En el siguiente vídeo te mostramos cómo te acompañamos."].join(" ");
}

/** Orientación que ve la persona al terminar. Nunca decide por ella ni da asesoría legal. */
export function eligibilityGuidance(result: EligibilityResult | null | undefined, questions: CatalogQuestion[]): JourneyGuidance | undefined {
  if (!result || !questions.length) return undefined;
  const notices = result.notices.map(notice => notice.message?.es).filter((value): value is string => Boolean(value));
  if (result.eligible) return {
    status: "potential",
    title: "Tus respuestas encajan con este servicio",
    detail: ["Con lo que nos contaste, puedes seguir adelante con este trámite en línea.", ...notices, "Esta orientación no es asesoría legal."].join(" "),
    sources: [],
  };
  // Cada motivo una sola vez, en el orden en que contygo los da.
  const reasons = Array.from(new Set((result.disqualified ?? []).map(item => item.reason)));
  return {
    status: "review",
    title: "Revisemos tu caso con más detalle",
    detail: [...(reasons.length ? reasons.map(reasonDetail) : [REASON_FALLBACK]), ...notices, "Puedes escribirnos por WhatsApp para revisarlo, o continuar al siguiente vídeo."].join(" "),
    sources: [],
  };
}

/* ============================================================
   Visa Juvenil: la entrevista original va antes del catálogo
   Vive en EE. UU., fecha de nacimiento, estado, pruebas del abandono y, solo sin pruebas,
   testigos (lib/agent/visa-intake.ts: mismos textos, reglas y voces grabadas). Después
   siguen las preguntas del catálogo de contygo, que el contrato exige.
   Sus claves llevan «visa.» para no chocar con los ids del catálogo. El contrato y el lead
   solo mandan a contygo las del catálogo (sanitizeAnswers), así que estas no salen de la landing.
   ============================================================ */
export const VISA_INTERVIEW_SERVICE = "visa-juvenil";
const VISA_PREFIX = "visa.";
const visaId = (field: IntakeField) => `${VISA_PREFIX}${field}`;
const visaField = (id: string) => {
  const field = id.slice(VISA_PREFIX.length) as IntakeField;
  return id.startsWith(VISA_PREFIX) && INTAKE_FIELDS.includes(field) ? field : null;
};
const VISA_STATE_OPTIONS = US_STATES.map(({ code, name }) => ({ code, label: name }));

/** Las respuestas de la entrevista, sin prefijo, validadas en orden con sus reglas originales. */
export function visaAnswers(input: unknown): IntakeAnswers {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const raw = Object.fromEntries(INTAKE_FIELDS.filter(field => Object.prototype.hasOwnProperty.call(input, visaId(field))).map(field => [field, (input as Record<string, unknown>)[visaId(field)]]));
  return sanitizeIntakeAnswers(raw);
}
export const prefixVisaAnswers = (answers: IntakeAnswers): ServiceAnswers =>
  Object.fromEntries(Object.entries(answers).map(([field, value]) => [visaId(field as IntakeField), value]));

/** Preguntas de la entrevista que siguen en juego: testigos solo aparece si no hay pruebas, y el estado no se pregunta
 *  a quien dijo que el joven no vive en Estados Unidos. */
export const visaQuestions = (answers: IntakeAnswers): IntakeQuestion[] =>
  INTAKE_FIELDS.filter(field => field === "witness" ? answers.evidence === false : field !== "state" || answers.residence !== false).map(field => ({
    id: visaId(field),
    kind: field === "birthDate" ? "date" : field === "state" ? "state" : "yesno",
    text: INTAKE_QUESTIONS[field],
    ...(field === "birthDate" ? { dateMode: "birthdate" } : {}),
    // (Sin «Aún no lo sé», 09-12-2026: la pregunta es solo en qué estado vive.)
    ...(field === "state" ? { options: VISA_STATE_OPTIONS } : {}),
  }));

/** Una respuesta de la entrevista se valida con sus reglas originales; la fecha de prioridad, con las suyas; las del catálogo, con las de contygo. */
export function normalizeIntakeAnswer(question: IntakeQuestion, value: unknown): AnswerValue | null {
  if (question.id === PRIORITY_FIELD) return normalizePriorityAnswer(value);
  const field = visaField(question.id);
  if (field) return validateIntakeAnswer(field, value);
  // Una respuesta libre del guion: lo que la persona contó, con sus palabras (sin vacíos ni textos enormes).
  if (question.kind === "text") return typeof value === "string" && value.trim().length >= 2 && value.length <= 500 ? value.trim().replace(/\s+/g, " ") : null;
  // Las de opciones de contygo (single_choice) y las del guion: el code de una de sus options, tal cual o por su rótulo.
  if (question.kind === "choice") return normalizeAnswer({ kind: "choice", options: question.options }, value);
  // Una fecha escrita o dicha con el mes en palabras («15 de marzo de 2024») vale igual que la del calendario.
  const written = question.kind === "date" && typeof value === "string" && value.length <= 60 && !/^\d{4}-\d{2}-\d{2}$/.test(value) ? parseWrittenDate(value, { dateMode: question.dateMode ?? "past" }) : null;
  return normalizeAnswer({ ...question, kind: question.kind }, written ?? value);
}

/** Las frases de la entrevista son las grabadas (public/contygo/audio/live): suenan al instante. */
export const questionFollowup = (question: IntakeQuestion) => {
  const field = visaField(question.id);
  return field ? INTAKE_FOLLOWUPS[field] : serviceFollowup(question);
};
export const VISA_GREETING = `${INTAKE_GREETING} ${INTAKE_QUESTIONS.residence}`;
export const visaVoiceScripts = (catalog: IntakeQuestion[]) => Array.from(new Set([...INTAKE_VOICE_SCRIPTS, ...catalog.map(serviceFollowup)]));

/** Al terminar: si contygo no dice que no, la orientación original de la entrevista (con las reglas por estado) y sus avisos. */
export function visaGuidance(answers: IntakeAnswers, result: EligibilityResult | null | undefined): JourneyGuidance {
  const { status, title, detail, sources } = getIntakeGuidance(answers);
  const notices = (result?.notices ?? []).map(notice => notice.message?.es).filter((value): value is string => Boolean(value));
  return { status: status === "potential" ? "potential" : "review", title, detail: [detail, ...notices].join(" "), sources };
}
