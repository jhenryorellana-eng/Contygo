/* ============================================================
   POST /api/meta — recibe el evento del navegador y lo reenvía a la
   Conversions API (server-side). Responde 204 siempre; espera a Meta como mucho 3 s
   (la función podría congelarse al responder y el evento se perdería).
   Solo desde esta misma página, solo los nombres de evento del sitio, con tope por IP
   y de tamaño: nadie de fuera puede inyectar conversiones con el token del servidor.
   ============================================================ */
import type { NextRequest } from "next/server";
import { META_EVENT_NAMES, REQUIRE_CONSENT, type MetaEventName } from "@/lib/meta/events";
import { sendCapiEvent } from "@/lib/meta/capi";
import { checkLimits, clientIp } from "@/lib/contygo-api/server";

// node:crypto (hashing del external_id) → runtime Node.
export const runtime = "nodejs";

interface MetaRequestBody {
  eventName?: MetaEventName;
  eventId?: string;
  eventSourceUrl?: string;
  customData?: Record<string, unknown>;
  fbp?: string | null;
  fbc?: string | null;
  externalId?: string | null;
}

const noContent = () => new Response(null, { status: 204 });

const MAX_BODY = 4_000;
const short = (value: unknown, max: number) => typeof value === "string" && value.length <= max ? value : null;

/** Only flat, small custom data: strings, numbers and booleans. */
function cleanCustom(input: unknown): Record<string, unknown> | undefined {
  if (!input || typeof input !== "object" || Array.isArray(input)) return undefined;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input).slice(0, 12)) {
    if (key.length > 40) continue;
    if (typeof value === "string" ? value.length <= 200 : typeof value === "number" ? Number.isFinite(value) : typeof value === "boolean") out[key] = value;
  }
  return Object.keys(out).length ? out : undefined;
}

export async function POST(req: NextRequest): Promise<Response> {
  // Same page only: a browser always sends Origin on this POST (fetch and sendBeacon alike).
  const origin = req.headers.get("origin"), host = req.headers.get("host");
  let sameOrigin = false;
  try { sameOrigin = Boolean(origin && host && new URL(origin).host === host); } catch { sameOrigin = false; }
  if (!sameOrigin) return noContent();
  if (checkLimits([{ key: `meta:ip:${clientIp(req)}`, windowSeconds: 600, max: 120 }])) return noContent();

  let body: MetaRequestBody;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return noContent();
    body = JSON.parse(text) as MetaRequestBody;
  } catch {
    return noContent();
  }

  if (!body || typeof body !== "object" || typeof body.eventName !== "string" || !META_EVENT_NAMES.has(body.eventName)) return noContent();
  if (!short(body.eventId, 80)) return noContent();

  // Cookies de la request (same-origin). El servidor las lee él mismo en vez
  // de confiar ciegamente en el cliente; el body es solo fallback.
  const cookieHeader = req.headers.get("cookie") ?? "";
  const getCookie = (name: string): string | null => {
    const m = cookieHeader.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    return m ? decodeURIComponent(m[1]) : null;
  };

  // Variante B: exigir consentimiento por cookie antes de enviar.
  if (REQUIRE_CONSENT && getCookie("meta_consent") !== "granted") {
    return noContent();
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    null;
  const ua = req.headers.get("user-agent");

  // Espera corta: sin ella la función puede congelarse al responder y el evento no sale.
  await Promise.race([
    sendCapiEvent({
      eventName: body.eventName,
      eventId: body.eventId!,
      eventSourceUrl: short(body.eventSourceUrl, 600) ?? undefined,
      customData: cleanCustom(body.customData),
      fbp: getCookie("_fbp") ?? short(body.fbp, 120),
      fbc: getCookie("_fbc") ?? short(body.fbc, 300),
      externalId: getCookie("ulp_vid") ?? short(body.externalId, 80),
      clientIpAddress: ip,
      clientUserAgent: ua,
    }),
    new Promise(resolve => setTimeout(resolve, 3_000)),
  ]);

  return noContent();
}
