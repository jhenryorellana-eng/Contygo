/* ============================================================
   Meta Pixel + CAPI — constantes compartidas (cliente y servidor)
   Única fuente de verdad de los nombres de evento: si un nombre difiere
   entre el Pixel (navegador) y el CAPI (servidor), la deduplicación se rompe.
   ============================================================ */

/**
 * Pixel ID. Fallback hardcodeado para que funcione aunque falte la env var
 * (el Pixel ID no es secreto). Imita el patrón del número de WhatsApp en
 * lib/config.ts. Las vars NEXT_PUBLIC_* las inyecta Next en build.
 */
export const PIXEL_ID =
  process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID || "1489091455876816";

/**
 * Consentimiento OBLIGATORIO por defecto (decisión del dueño, 02-10-2026): el Pixel y la Conversions API
 * solo cargan después de que la persona acepta el banner. Solo NEXT_PUBLIC_META_REQUIRE_CONSENT === "0"
 * lo desactiva (por ejemplo, en una prueba local). Sin variable, o con cualquier otro valor, se pide.
 */
export const REQUIRE_CONSENT =
  process.env.NEXT_PUBLIC_META_REQUIRE_CONSENT !== "0";

/** Dónde se guarda la elección ('granted' | 'denied'): localStorage y cookie del mismo nombre (la lee /api/meta). */
export const CONSENT_STORAGE_KEY = "meta_consent";
/** Evento de window que el banner lanza al aceptar, para que MetaPixel cargue el Pixel en ese momento. */
export const CONSENT_EVENT = "meta-consent-granted";

/** Eventos estándar de Meta + customs del embudo de esta landing. */
export type MetaEventName =
  | "PageView"
  | "ViewContent"
  | "Lead"
  | "Contact"
  | "CompleteRegistration"
  | "VideoCompleted"
  | "EvaluationCompleted"
  | "AgentChat"
  | "AgentCall";

/** Eventos estándar de Meta (van por `track`). Los demás son custom (`trackCustom`). */
const STANDARD_EVENTS: ReadonlySet<MetaEventName> = new Set<MetaEventName>([
  "PageView",
  "ViewContent",
  "Lead",
  "Contact",
  "CompleteRegistration",
]);

/** Every name this site sends. /api/meta forwards only these to the Conversions API: a made-up «Purchase» from outside
    would corrupt the figures the campaigns optimise on (26-11-2026). */
export const META_EVENT_NAMES: ReadonlySet<string> = new Set<MetaEventName>([
  "PageView", "ViewContent", "Lead", "Contact", "CompleteRegistration", "VideoCompleted", "EvaluationCompleted", "AgentChat", "AgentCall",
]);

/** true si es un evento estándar de Meta; false si es custom. */
export function isStandardEvent(name: MetaEventName): boolean {
  return STANDARD_EVENTS.has(name);
}

/** Categoría de contenido común para los servicios migratorios. */
export const CONTENT_CATEGORY = "immigration_service";

/** The team's own pages (the panel, the services card, the case counter): no advertising pixel there, and so no consent
    to ask — its banner would only cover the tools (24-11-2026: it sat on top of the counter's «Guardar»). */
export const isInternalPath = (pathname: string | null | undefined) => /^\/(admin|equipo|links|contador)(\/|$)/.test(pathname ?? "");
