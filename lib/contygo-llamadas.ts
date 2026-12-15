/* ============================================================
   ContyGo · llamadas con el equipo (landing de ADS, 14-12-2026)
   El dueño, sobre su cuadro «Flujo de ventas» (anuncio → landing con
   vídeo corto → «Agendar» o «Quiero que me llamen ahora»): «no será
   videollamada, debe de ser una llamada nada más, y debe de ser un
   calendario del equipo y a la vez que llegue al CRM».
   Las horas salen del horario REAL del equipo en el CRM
   (GET /team-availability: ventanas en UTC, sin nombres). El pedido
   llega al CRM como lead (PUT /leads) y, si la clave lo permite,
   como «Atención humana» (POST /handoffs).
   Hoy es un PEDIDO de llamada: el CRM aún no deja reservar un hueco
   de su calendario desde fuera, así que un asesor lo confirma. Por
   eso ningún texto dice «agendada» ni «confirmada».
   Sin datos de la persona en los resúmenes: solo servicio y hora.
   ============================================================ */

/** Lo que se cierra SIEMPRE con una llamada del equipo. El dueño (14-12-2026): «hay servicios en los que él debe de poder
 *  hacerlo él mismo, pero debe de haber servicios en los que sí o sí debe de agendar una llamada, como visa juvenil… los
 *  servicios sencillos sí puede hacerlo él mismo», y precisó: «solo visa juvenil debe de ser en llamada, dado que es un
 *  servicio de ticket alto». Su página propia ofrece las dos llamadas y no «Hazlo tú mismo»; la de los demás, el contrato
 *  con el asistente. /links (lib/contygo-links.ts) lo dice en cada servicio: de ahí lo toman el asesor y el bot. */
const TEAM_CLOSES: ReadonlySet<string> = new Set(["visa-juvenil"]);
export const closesWithTeam = (serviceId: string) => TEAM_CLOSES.has(serviceId);

/** El nombre del servicio en el titular de su landing de ADS: corto, para que la página quepa en una pantalla de
 *  celular. Los que no están aquí usan su nombre del catálogo. */
const AD_NAMES: Record<string, string> = {
  "visa-juvenil": "Visa Juvenil", "i-360": "Petición I-360", "i-485": "Ajuste de estatus I-485", "permiso-de-trabajo": "Permiso de Trabajo",
  apelacion: "Apelación ante la BIA", reapertura: "Re-apertura de tu caso",
};
export const adName = (service: { id: string; name: string }) => AD_NAMES[service.id] ?? service.name;

export type CallWindow = { startUtc: string; endUtc: string };
export type CallMode = "now" | "schedule";

/** Cada cuánto empieza una llamada dentro del horario del equipo. */
export const CALL_STEP_MINUTES = 30;
/** Lo más pronto que se puede pedir una hora: antes de eso es «llámenme ahora». */
export const CALL_NOTICE_MINUTES = 30;
/** Hasta cuántos días adelante se ofrecen horas. */
export const CALL_DAYS = 7;

const MINUTE = 60_000;

/** Las horas de inicio que se pueden pedir, en orden: cada media hora en punto dentro de las ventanas del equipo. */
export function callSlots(windows: readonly CallWindow[], now: Date): string[] {
  const step = CALL_STEP_MINUTES * MINUTE;
  const earliest = now.getTime() + CALL_NOTICE_MINUTES * MINUTE, latest = now.getTime() + CALL_DAYS * 24 * 60 * MINUTE;
  const starts = new Set<number>();
  for (const window of windows) {
    const from = Date.parse(window.startUtc), to = Date.parse(window.endUtc);
    if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) continue;
    // :00 y :30 caen igual en UTC que en cualquier zona de EE. UU.
    for (let at = Math.ceil(Math.max(from, earliest) / step) * step; at + step <= to && at <= latest; at += step) starts.add(at);
  }
  return Array.from(starts).sort((a, b) => a - b).map(at => new Date(at).toISOString());
}

/** ¿Esa hora sigue siendo una de las que se ofrecen? El servidor lo comprueba con el horario del momento. */
export function isCallSlot(windows: readonly CallWindow[], startsAt: unknown, now: Date): startsAt is string {
  if (typeof startsAt !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(startsAt)) return false;
  const at = Date.parse(startsAt);
  return Number.isFinite(at) && callSlots(windows, now).includes(new Date(at).toISOString());
}

/** Una zona horaria que este servidor conoce (la del teléfono de la persona); si no, null. */
export function knownTimezone(value: unknown): string | null {
  if (typeof value !== "string" || !/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){1,2}$/.test(value) || value.length > 64) return null;
  try { new Intl.DateTimeFormat("es-US", { timeZone: value }); return value; } catch { return null; }
}

/** «martes, 15 de diciembre, 3:00 pm» en esa zona. */
export function callMoment(startsAt: string, timeZone: string): string {
  const date = new Date(startsAt);
  const day = new Intl.DateTimeFormat("es-US", { timeZone, weekday: "long", day: "numeric", month: "long" }).format(date);
  const hour = new Intl.DateTimeFormat("es-US", { timeZone, hour: "numeric", minute: "2-digit", hour12: true }).format(date).replace(/\s*([ap])\.\s?m\.?/i, (_, half: string) => ` ${half.toLowerCase()}m`);
  return `${day}, ${hour}`;
}

/** Lo que ve ventas en la tarjeta del lead. Solo el servicio y lo que pidió; nada de la persona. */
export function callSummary(input: { serviceName: string; mode: CallMode; startsAt?: string; officeTimezone?: string | null; clientTimezone?: string | null }): string {
  const head = `Web (anuncio) · ${input.serviceName}.`;
  if (input.mode === "now" || !input.startsAt) return `${head} PIDE QUE LO LLAMEN AHORA.`;
  const office = input.officeTimezone ?? "America/Denver";
  const own = input.clientTimezone && input.clientTimezone !== office ? ` En su hora (${input.clientTimezone}): ${callMoment(input.startsAt, input.clientTimezone)}.` : "";
  return `${head} PIDIÓ UNA LLAMADA para el ${callMoment(input.startsAt, office)} (hora de la oficina, ${office}).${own} Falta confirmársela.`.slice(0, 2000);
}

/** El escalado que acompaña al lead: ahora mismo es urgente; a una hora pedida, normal. */
export function callHandoff(input: { externalRef: string; serviceName: string; mode: CallMode; summary: string }) {
  return {
    leadExternalRef: input.externalRef,
    reason: input.mode === "now" ? `Pide que lo llamen ahora (${input.serviceName}).` : `Pidió una llamada a una hora (${input.serviceName}).`,
    urgency: input.mode === "now" ? "high" as const : "normal" as const,
    summary: input.summary.slice(0, 1000),
  };
}
