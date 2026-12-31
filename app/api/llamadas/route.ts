import type { NextRequest } from "next/server";
import { contractService } from "@/lib/contygo-catalog";
import { isExternalRef, normalizePhone } from "@/lib/contygo-api/checkout";
import { contygoApi } from "@/lib/contygo-api/client";
import { originTokenOf, sanitizeAttribution, syncLead } from "@/lib/contygo-api/lead";
import { LEAD_CAPTCHA_ACTION, checkLimits, clientIp, fail, guarded, json, readBrowserJson, verifyCaptcha } from "@/lib/contygo-api/server";
import { callHandoff, callSummary, isCallSlot, knownTimezone, type CallMode } from "@/lib/contygo-llamadas";

// Landing de ADS (14-12-2026): «Quiero que me llamen ahora» y «Agendar una llamada». La persona deja nombre y teléfono
// (y, al agendar, una de las horas del equipo). Llega al CRM como lead (PUT /leads/{externalRef}) con lo que pidió en su
// resumen y, si la clave lo permite, como «Atención humana» (POST /handoffs), que avisa al puesto.
// Escribe en el CRM real: en producción exige el mismo Turnstile invisible de los leads.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cleanName = (value: unknown) => typeof value === "string"
  ? value.replace(new RegExp("[^\\p{L}\\p{M} '.-]", "gu"), "").replace(/\s+/g, " ").trim().slice(0, 120) : "";

export async function POST(req: NextRequest) {
  return guarded(async () => {
    const parsed = await readBrowserJson(req);
    if ("response" in parsed) return parsed.response;
    const { body } = parsed;
    const local = contractService(body.serviceId);
    if (!local) return fail("invalid_service", 400);
    if (!isExternalRef(body.externalRef)) return fail("invalid_reference", 400);
    const mode: CallMode | null = body.mode === "now" || body.mode === "schedule" ? body.mode : null;
    if (!mode) return fail("invalid", 400);
    const fullName = cleanName(body.displayName);
    const phoneE164 = normalizePhone(body.phone);
    if (!fullName) return fail("invalid", 400, { errors: { displayName: "Escribe tu nombre." } });
    if (!phoneE164) return fail("invalid", 400, { errors: { phone: "Escribe un teléfono válido, con código de país si no es de EE. UU." } });
    const ip = clientIp(req);
    const limited = checkLimits([{ key: `call:ip:${ip}`, windowSeconds: 3600, max: 20 }]);
    if (limited) return limited;
    const captcha = await verifyCaptcha(body.captchaToken, ip, LEAD_CAPTCHA_ACTION);
    if (!captcha.ok) return fail(captcha.code, captcha.code === "captcha_not_configured" || captcha.code === "captcha_unavailable" ? 503 : 403);

    // Una hora pedida tiene que seguir en el horario del equipo en este momento: nunca vale la que diga el navegador.
    let startsAt: string | undefined, officeTimezone: string | null = null;
    if (mode === "schedule") {
      const availability = await contygoApi.teamAvailability({ deadline: Date.now() + 8000 });
      if (availability.status !== 200 || !availability.data) return fail("calendar_unavailable", 503);
      if (!isCallSlot(availability.data.windows, body.startsAt, new Date())) return fail("slot_unavailable", 409, { errors: { startsAt: "Esa hora ya no está disponible. Elige otra." } });
      startsAt = new Date(body.startsAt).toISOString(); officeTimezone = availability.data.timezone ?? null;
    }

    const summary = callSummary({ serviceName: local.name, mode, startsAt, officeTimezone, clientTimezone: knownTimezone(body.timezone) });
    const attribution = sanitizeAttribution(body.attribution);
    const originToken = originTokenOf(body.attribution);
    const lead = await syncLead(body.externalRef, { fullName, phoneE164, source: "web", ...(attribution ? { attribution } : {}), ...(originToken ? { originToken } : {}), aiSummary: summary });
    if (!lead.ok) return fail("lead_not_registered", 502, { code: lead.code });
    // El aviso al puesto. Si la clave de la landing no tiene ese permiso (403) o el CRM tarda, el lead ya quedó con su pedido.
    let alerted = false;
    try { alerted = (await contygoApi.requestHandoff(callHandoff({ externalRef: body.externalRef, serviceName: local.name, mode, summary }), { deadline: Date.now() + 8000 })).status === 200; } catch { /* Queda en el lead. */ }
    if (!alerted) console.warn("[contygo] pedido de llamada sin aviso al puesto: quedó solo en el lead");
    return json({ ok: true, alerted, ...(startsAt ? { startsAt } : {}) });
  });
}
