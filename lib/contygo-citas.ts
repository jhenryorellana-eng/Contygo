/* ============================================================
   Citas con Henry (citas.contygo.app) · la reserva de la Preparación de Audiencia (08-12-2026)
   El dueño: «que vaya directo a separar en calendario una cita con Henry… más sencillo, sin que pase el flujo de los
   videos y eso, solo las 2 etapas… que separe la agenda con Henry y que vaya al pago con Zelle». Eligió que se reserve
   en Citas con Henry, que tiene su agenda, cobra y confirma.
   Para este servicio la landing ya no hace vídeo, preguntas ni contrato: enseña las dos audiencias y manda a Citas.
   Aquí viven sus enlaces, lo que la landing lee de Citas (precio, minutos, próximo horario) y sus textos.
   El precio y el horario son de Citas: sin su dato no se muestra ninguno, nunca el del catálogo de ContyGo.
   Este archivo va al navegador y al servidor; CITAS_URL solo existe en el servidor.
   ============================================================ */

/** The service that is booked with Henry instead of contracted here. */
export const HEARING_SERVICE_ID = "preparacion-audiencia";
export const isBookedWithHenry = (serviceId: string | null | undefined) => serviceId === HEARING_SERVICE_ID;

export const CITAS_PRODUCTION = "https://citas.contygo.app";

/** The two hearings (lib/agent/hearing-intake.ts, links.usalatinoprime.com/asesoria): a preliminary one is the second;
 *  the last one, where the whole case is presented, is the final hearing. The owner's names (08-12-2026): «en vez de
 *  tercera audiencia cámbialo a: audiencia final (Audiencia Individual o de Méritos)». `code` is what Citas reads in
 *  `?servicio=` and does not change with the name. `ordinal` is the tile beside the name (the final one has a flag).
 *  `stake` and `work` are what each card says (09-12-2026). The owner dictated the content, «más profesional, con el
 *  contexto real de cada audiencia… que no sea tan largo»: the second, «una audiencia individual con 50 minutos, un
 *  error en una respuesta puede malograr tu caso de asilo»; the final, «3 horas con el juez, más de 40 preguntas sobre
 *  su miedo… es una entrevista… esta es la decisión final». `stake` is what is at risk that day; `work`, what the
 *  hearing is like and what is done with Henry. The 50 minutes, the 3 hours and the 40 questions are the owner's
 *  figures about the court's hearing; how long the session with Henry lasts is never written here (Citas says it).
 *  Citas shows the same two sentences (its src/lib/services.ts, HEARING_CARD): a change here is a change there. */
export const HEARING_STAGES = [
  { code: "segunda", ordinal: "2.ª", name: "Segunda audiencia", nick: "la preliminar",
    stake: "Un error en una respuesta puede perjudicar tu caso de asilo.",
    work: "Respondes de forma individual ante el juez, durante unos 50 minutos. Con Henry practicas qué te van a preguntar y cómo responder." },
  { code: "tercera", ordinal: null, name: "Audiencia final", nick: "Audiencia Individual o de Méritos",
    stake: "Es la audiencia donde el juez decide tu caso.",
    work: "Una entrevista de hasta 3 horas, con más de 40 preguntas sobre tu historia y tu miedo de regresar a tu país. Henry te prepara para responderlas." },
] as const;
export type HearingStage = typeof HEARING_STAGES[number]["code"];
const isStage = (value: unknown): value is HearingStage => HEARING_STAGES.some(stage => stage.code === value);

export const HEARING_ASK = "¿Cuál es tu próxima audiencia?";
/** The heading over the two hearings, which are in view from the start. The owner (09-12-2026): «ahora mismo el sistema
 *  está para que el cliente dé click y despliegue el servicio, eso no debería de ser, quiero que ya esté desplegado…
 *  en vez que diga "audiencia de mérito" que diga: "Escoge tu preparación"». (Before, 08-12-2026, it was a box to tap.) */
export const HEARING_HEADING = "Escoge tu preparación";
/** So nobody books the wrong one: the owner's own criterion (links.usalatinoprime.com/asesoria), nothing added. */
export const HEARING_HELP = "Si tu próxima audiencia es preliminar, es la segunda. Si es tu audiencia individual o de méritos, donde se presenta tu caso completo, es la audiencia final.";
/** The same sentence as the service's own guide (lib/agent/hearing-intake.ts; a test keeps them equal). */
export const HEARING_LEGAL = "Henry es consultor de inmigración registrado en Utah, no abogado: la sesión es orientación personal y no incluye representación legal.";
/** What the voice says when this is the person's service: one sentence, and the screen does the rest. */
export const HEARING_VOICE_LINE = "La preparación de audiencia la reservas directo con Henry. Elige en la pantalla cuál es tu próxima audiencia, la segunda o la final, y escoges tu día y tu hora.";
/** What the written assistant says in its place. */
export const HEARING_CHAT_LINE = "Esa preparación la reservas directo con Henry, en su agenda.";

/**
 * The bookings site's address. On the server CITAS_URL can point somewhere else (the local stack, a preview); in the
 * browser, and with anything that is not a safe address, it is the published site. Only https — or http on this same
 * machine, never in production.
 */
export function citasBase(raw: string | undefined = process.env.CITAS_URL, production = process.env.NODE_ENV === "production"): string {
  try {
    const url = new URL((raw ?? "").trim());
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (!url.username && !url.password && (url.protocol === "https:" || (url.protocol === "http:" && local && !production))) return url.origin;
  } catch { /* Not an address: the published site. */ }
  return CITAS_PRODUCTION;
}

/** Where a hearing is booked: Citas opens on its calendar with that preparation already chosen. `medium` says where on
 *  the landing the person tapped (as the hero's and the menu's links to Citas do). */
export function hearingBookingUrl(stage: HearingStage, base: string = CITAS_PRODUCTION, medium = "audiencia"): string {
  return `${base}/reservar?servicio=${stage}&utm_source=landing&utm_medium=${encodeURIComponent(medium)}`;
}

/** One hearing as Citas offers it. `minutes`: how long its session with Henry lasts. Each preparation has its own since
 *  09-12-2026 (the owner: «en la segunda audiencia son 45 minutos pero en la tercera son 60 minutos con Henry»). */
export type HearingOffer = { code: HearingStage; url: string; priceCents?: number; minutes?: number };
/** What the landing shows of Citas. Without its data: the two links and nothing else (no price, no time). `minutes` is
 *  the length the two share, when Citas gives one for both (as it did until 09-12-2026); each offer's own comes first. */
export type HearingBooking = { open: boolean; minutes: number | null; zelle: boolean | null; nextSlot: string | null; services: HearingOffer[] };

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const wholeBetween = (value: unknown, min: number, max: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/;

/** Nothing known of Citas: the links still work. */
export function hearingLinks(base: string = CITAS_PRODUCTION, medium?: string): HearingBooking {
  return { open: false, minutes: null, zelle: null, nextSlot: null, services: HEARING_STAGES.map(stage => ({ code: stage.code, url: hearingBookingUrl(stage.code, base, medium) })) };
}

/**
 * GET {citas}/api/audiencia, checked before anything of it reaches the screen: whole positive numbers, the two codes
 * this page knows, a time that is a real moment still to come. Whatever does not fit is left out — a price that is not
 * a price is no price — and a closed or unreadable answer is «no data».
 */
export function readHearingBooking(raw: unknown, base: string = CITAS_PRODUCTION, now: number = Date.now()): HearingBooking {
  const none = hearingLinks(base);
  if (!isRecord(raw) || raw.open !== true || !Array.isArray(raw.services)) return none;
  const prices = new Map<HearingStage, number>(), lengths = new Map<HearingStage, number>();
  for (const item of raw.services) {
    // (A code this page does not know is another product of Citas: not ours to show.)
    if (!isRecord(item) || !isStage(item.code)) continue;
    // The same hearing twice, or a price that is not whole cents between $1 and $10,000: the answer is not to be trusted.
    if (prices.has(item.code) || !wholeBetween(item.priceCents, 100, 1_000_000)) return none;
    prices.set(item.code, item.priceCents);
    // (Its minutes are optional: a number that is not a length is no length, and the price still stands.)
    if (wholeBetween(item.minutes, 5, 240)) lengths.set(item.code, item.minutes);
  }
  if (!prices.size) return none;
  const slot = typeof raw.nextSlot === "string" && ISO.test(raw.nextSlot) && Date.parse(raw.nextSlot) > now ? new Date(Date.parse(raw.nextSlot)).toISOString() : null;
  return {
    open: true,
    minutes: wholeBetween(raw.minutes, 5, 240) ? raw.minutes : null,
    zelle: typeof raw.zelle === "boolean" ? raw.zelle : null,
    nextSlot: slot,
    services: none.services.map(offer => prices.has(offer.code) ? { ...offer, priceCents: prices.get(offer.code)!, ...(lengths.has(offer.code) ? { minutes: lengths.get(offer.code)! } : {}) } : offer),
  };
}

/** How long a hearing's session with Henry lasts: its own minutes, else the length Citas gave for both, else unknown. */
export function hearingMinutes(booking: HearingBooking, stage: HearingStage): number | null {
  return booking.services.find(offer => offer.code === stage)?.minutes ?? booking.minutes;
}

/** «$150»; with cents only when there are any («$149.50»). */
export function hearingPrice(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(cents / 100);
}

/** «jueves 10 de diciembre, 5:00 p. m.», in the zone given (the browser's own when none is). */
export function hearingSlotLabel(iso: string, timeZone?: string): string | null {
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return null;
  try {
    const parts = new Intl.DateTimeFormat("es-US", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true, ...(timeZone ? { timeZone } : {}) }).formatToParts(at);
    const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value ?? "";
    const period = pick("dayPeriod").replace(/\s+/g, " ").trim();
    return `${pick("weekday")} ${pick("day")} de ${pick("month")}, ${pick("hour")}:${pick("minute")}${period ? ` ${period}` : ""}`;
  } catch { return null; }
}
