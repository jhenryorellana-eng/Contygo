/* ============================================================
   Citas con Henry · lo que la landing le pregunta (SOLO servidor)
   GET {CITAS_URL}/api/audiencia: el precio de cada preparación de audiencia, los minutos y el próximo horario libre.
   Público y sin nada de nadie (solo fechas y precios). Una consulta por minuto y por instancia; tras un fallo, a los
   15 s se intenta otra vez. Si Citas no contesta en 4 s, contesta otra cosa o la forma no cuadra, quedan los dos
   enlaces de reserva sin precio ni horario: la pantalla nunca enseña una cifra que Citas no dio.
   ============================================================ */
import { citasBase, hearingLinks, readHearingBooking, type HearingBooking } from "./contygo-citas";

const FRESH_MS = 60_000, RETRY_MS = 15_000, TIMEOUT_MS = 4_000;
export type HearingAnswer = { ok: boolean; body: HearingBooking };
let kept: (HearingAnswer & { base: string; at: number }) | null = null;
let inflight: Promise<HearingAnswer> | null = null;

async function ask(base: string): Promise<HearingAnswer> {
  try {
    const response = await fetch(`${base}/api/audiencia`, { headers: { Accept: "application/json" }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`citas_${response.status}`);
    // «Cerrada» (la agenda sin ajustes, por ejemplo) es una respuesta de verdad: vale el minuto entero.
    return { ok: true, body: readHearingBooking(await response.json(), base) };
  } catch {
    console.warn("[citas] audiencia: sin datos de Citas");
    return { ok: false, body: hearingLinks(base) };
  }
}

/** `ok`: Citas answered (even «closed»). Without it the body carries only the links. */
export async function loadHearingBooking(now: number = Date.now()): Promise<HearingAnswer> {
  const base = citasBase();
  if (kept && kept.base === base && now - kept.at < (kept.ok ? FRESH_MS : RETRY_MS)) return kept;
  inflight ??= ask(base).finally(() => { inflight = null; });
  const next = await inflight;
  kept = { ...next, base, at: now };
  return kept;
}

/** For the tests: forget what was kept. */
export function resetHearingBookingCache() { kept = null; inflight = null; }
