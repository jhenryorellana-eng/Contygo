import { contygoApi } from "@/lib/contygo-api/client";
import { guarded, json } from "@/lib/contygo-api/server";
import { callSlots } from "@/lib/contygo-llamadas";

// Las horas en que el equipo puede llamar, para la landing de ADS (/empieza/<servicio>). Salen del horario real del
// equipo en el CRM (GET /team-availability). Solo lee. Si el CRM no responde, la página pide el número sin calendario.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return guarded(async () => {
    const closed = { ok: true, calendar: false, openNow: null, nextOpeningAt: null, timezone: null, slots: [] as string[] };
    let reply;
    try { reply = await contygoApi.teamAvailability({ deadline: Date.now() + 8000 }); } catch { return json(closed, 200, { "Cache-Control": "no-store" }); }
    if (reply.status !== 200 || !reply.data || !Array.isArray(reply.data.windows)) return json(closed, 200, { "Cache-Control": "no-store" });
    const slots = callSlots(reply.data.windows, new Date());
    return json({ ok: true, calendar: slots.length > 0, openNow: reply.data.openNow === true, nextOpeningAt: reply.data.nextOpeningAt ?? null, timezone: reply.data.timezone ?? null, slots },
      200, { "Cache-Control": "no-store" });
  });
}
