import type { NextRequest } from "next/server";
import { loadHearingBooking } from "@/lib/contygo-citas-server";
import { checkLimits, clientIp, json } from "@/lib/contygo-api/server";

// La Preparación de Audiencia se reserva en Citas con Henry (lib/contygo-citas.ts, 08-12-2026). Esta ruta da lo que la
// landing enseña antes de mandar allá: los dos enlaces de reserva y, si Citas los dio, el precio de cada audiencia, los
// minutos y el próximo horario libre (lib/contygo-citas-server.ts). Siempre responde 200: sin datos de Citas van solo
// los enlaces. No depende de la petición, así que el CDN la guarda un minuto (15 s cuando no hubo datos).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const limited = checkLimits([{ key: `citas:ip:${clientIp(req)}`, windowSeconds: 600, max: 120 }]);
  if (limited) return limited;
  const { ok, body } = await loadHearingBooking();
  return json({ ok: true, ...body }, 200, { "Cache-Control": ok ? "public, s-maxage=60, stale-while-revalidate=120" : "public, s-maxage=15" });
}
