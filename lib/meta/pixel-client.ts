/* ============================================================
   Meta Pixel — helpers de NAVEGADOR (client-side)
   Disparo de eventos del Pixel + envío al endpoint CAPI same-origin.
   No lleva 'use client' (es un módulo de funciones); lo importan los
   Client Components que sí lo llevan.
   ============================================================ */
import {
  CONSENT_STORAGE_KEY,
  CONTENT_CATEGORY,
  REQUIRE_CONSENT,
  isStandardEvent,
  type MetaEventName,
} from "./events";

type CustomData = Record<string, unknown>;

/** Lee una cookie del navegador (o undefined si no existe / SSR). */
function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const row = document.cookie
    .split("; ")
    .find((r) => r.startsWith(`${name}=`));
  if (!row) return undefined;
  return row.slice(name.length + 1) || undefined;
}

/** Genera un id de evento único (para deduplicar Pixel ↔ CAPI). */
export function newEventId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback para contextos sin crypto.randomUUID (http no-localhost, etc.).
  return `e-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/** Cookie `_fbp` que escribe el propio Pixel (no se hashea). */
export function getFbp(): string | undefined {
  return readCookie("_fbp");
}

/**
 * `_fbc`: cookie del Pixel; si aún no existe pero la URL trae `fbclid`
 * (clic de anuncio), se construye el formato esperado por Meta. Como esta
 * landing es una SPA de una URL, el `fbclid` persiste toda la sesión.
 */
export function getFbc(): string | undefined {
  const cookie = readCookie("_fbc");
  if (cookie) return cookie;
  if (typeof window === "undefined") return undefined;
  const fbclid = new URLSearchParams(window.location.search).get("fbclid");
  if (!fbclid) return undefined;
  return `fb.1.${Date.now()}.${fbclid}`;
}

const VISITOR_COOKIE = "ulp_vid";

/**
 * Id de visitante de primera parte (no PII). Es la única identidad estable
 * sin email/teléfono; mejora el matching y la dedup entre eventos del mismo
 * usuario. Se persiste en cookie legible por el servidor (same-origin).
 */
export function getOrCreateExternalId(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const existing = readCookie(VISITOR_COOKIE);
  if (existing) return existing;
  const id = newEventId();
  document.cookie = `${VISITOR_COOKIE}=${id}; path=/; max-age=15552000; SameSite=Lax`;
  return id;
}

/** ¿Está concedido el seguimiento? Por defecto exige que la persona haya aceptado el banner. */
export function shouldTrack(): boolean {
  if (!REQUIRE_CONSENT) return true;
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(CONSENT_STORAGE_KEY) === "granted";
  } catch {
    return false; // sin almacenamiento no hay prueba de consentimiento
  }
}

/**
 * Dispara un evento del Pixel (navegador). Si se pasa `eventId`, lo adjunta
 * como `eventID` para deduplicar con el evento server-side del CAPI.
 */
export function trackBrowser(
  name: MetaEventName,
  customData?: CustomData,
  eventId?: string,
): void {
  if (!shouldTrack()) return;
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  // Eventos estándar → 'track'; custom (VideoCompleted, etc.) → 'trackCustom'.
  const method = isStandardEvent(name) ? "track" : "trackCustom";
  if (eventId) {
    window.fbq(method, name, customData ?? {}, { eventID: eventId });
  } else {
    window.fbq(method, name, customData ?? {});
  }
}

/**
 * Como trackBrowser, para un evento que ocurre al llegar a la página: MetaPixel inyecta el snippet
 * después de hidratar y solo con consentimiento, así que en el primer efecto `fbq` todavía no existe.
 * Reintenta cada 250 ms hasta que haya consentimiento y Pixel (también si se acepta el banner en
 * ese plazo); pasado `timeoutMs` el evento se descarta. Un solo disparo como mucho.
 */
export function trackBrowserWhenReady(name: MetaEventName, customData?: CustomData, timeoutMs = 30_000): void {
  if (typeof window === "undefined") return;
  const deadline = Date.now() + timeoutMs;
  const attempt = () => {
    if (shouldTrack() && typeof window.fbq === "function") trackBrowser(name, customData);
    else if (Date.now() < deadline) window.setTimeout(attempt, 250);
  };
  attempt();
}

interface CapiPayload {
  eventName: MetaEventName;
  eventId: string;
  eventSourceUrl?: string;
  customData?: CustomData;
}

/**
 * Envía el evento al endpoint CAPI same-origin de forma resiliente a un
 * eventual `unload`: `navigator.sendBeacon` con fallback a `fetch keepalive`.
 * Nunca un `fetch` normal (se cancelaría al descargarse la página).
 * Las cookies (_fbp, _fbc, ulp_vid) viajan solas por ser same-origin; se
 * incluyen además en el body como fallback (sobre todo el `fbc` derivado).
 */
export function sendToCapi(payload: CapiPayload): void {
  if (!shouldTrack()) return;
  if (typeof window === "undefined") return;
  const body = JSON.stringify({
    ...payload,
    fbp: getFbp() ?? null,
    fbc: getFbc() ?? null,
    externalId: getOrCreateExternalId() ?? null,
  });
  try {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function"
    ) {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/meta", blob)) return;
    }
    void fetch("/api/meta", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body,
    });
  } catch {
    // best-effort: nunca romper la navegación del usuario.
  }
}

/**
 * Conversión clave: dispara `Lead` por Pixel + CAPI con el MISMO `eventId`
 * (deduplicación). Usar un único eventId estable por vista de resultado.
 */
export function trackLeadDeduped(eventId: string, customData?: CustomData): void {
  const cd: CustomData = { ...customData, content_category: CONTENT_CATEGORY };
  trackBrowser("Lead", cd, eventId);
  sendToCapi({
    eventName: "Lead",
    eventId,
    eventSourceUrl:
      typeof window !== "undefined" ? window.location.href : undefined,
    customData: cd,
  });
}

/** Once per journey and event, however many times the step is repeated (a second «Enviar mi código», a reload). */
function firstTime(key: string): boolean {
  try {
    const name = `contygo.meta.${key}`;
    if (window.sessionStorage.getItem(name)) return false;
    window.sessionStorage.setItem(name, "1");
  } catch { /* No storage: the event id still lets Meta drop a repeat. */ }
  return true;
}

/**
 * The two conversions of the contract path (26-11-2026: since the guide replaced the old funnel the page sent none, so
 * the campaigns had nothing to optimise on). Both go by Pixel and Conversions API with one id, built from the journey's
 * own reference, so Meta counts each once. No personal data travels: only the service.
 *  · «Lead»: the person left name and phone (the guide's contact step, or the code was sent from the contract form).
 *  · «CompleteRegistration»: the code was confirmed and the contract exists, ready to sign.
 * Never throws: tracking must not touch the contract.
 */
export function trackJourney(step: "lead" | "contract", reference: string, service: { id: string; name: string }): void {
  try {
    if (typeof window === "undefined" || !reference || !shouldTrack() || !firstTime(`${step}.${reference}`)) return;
    const name: MetaEventName = step === "lead" ? "Lead" : "CompleteRegistration";
    const eventId = `${step}-${reference}`;
    const data: CustomData = { content_ids: [service.id], content_name: service.name, content_category: CONTENT_CATEGORY };
    trackBrowser(name, data, eventId);
    sendToCapi({ eventName: name, eventId, eventSourceUrl: window.location.origin + window.location.pathname, customData: data });
  } catch { /* best-effort */ }
}
