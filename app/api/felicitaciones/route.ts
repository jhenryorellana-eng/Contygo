/* GET /api/felicitaciones — lo que la landing enseña a quien la visita (24-11-2026): el marcador de casos (creados, en
   proceso y terminados, del contador que lleva el encargado: lib/case-counter.ts) y las felicitaciones que el dueño aprobó
   y cuyo autor dio permiso para mostrarlas en la página (lib/reviews.ts). Solo lectura, sin nada interno: ni quién
   actualizó el contador, ni las pendientes, ni ejemplos. Sin cifras ni historias, responde vacío y la landing no dibuja
   la sección. Se guarda quince segundos en memoria y otros tantos en el CDN: no se lee el almacén en cada visita.
   El dueño, con su sesión, puede verla con datos de EJEMPLO (?ejemplo=1) para enseñar cómo queda: solo él. */
import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { REVIEWS_SAMPLE, SCORE_SAMPLE } from "@/lib/contygo-results";
import { COUNTER_SERVICES, counterEnabled, counterTotals, isPreviewKey, loadCounter } from "@/lib/case-counter";
import { publicReviews, reviewsEnabled } from "@/lib/reviews";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { ok: true; /** Only in the owner's preview: figures and stories of example. */ example?: true; score: { /** The counter holds example figures: the page says so beside them. */ example?: true; totals: { created: number; pending: number; won: number }; rows: { serviceId: string; label: string; created: number; pending: number; won: number }[]; updatedAt: string | null } | null; stories: { id: string; name: string; service_id: string | null; rating: number; comment: string; kind: "review" | "approval"; place: string | null; image_url: string | null }[] };
let cached: { at: number; body: Body } | null = null;
// Short: when the counter is saved the page must show it within the minute (24-11-2026: with a minute here and two more at
// the CDN, the owner loaded his figures and for three minutes the landing still showed the old ones).
const FRESH_MS = 15_000;

async function build(): Promise<Body> {
  let score: Body["score"] = null;
  if (counterEnabled) {
    try {
      const counter = await loadCounter(), totals = counterTotals(counter.rows);
      if (totals.created + totals.pending + totals.won > 0) score = { ...(counter.example ? { example: true as const } : {}), totals, updatedAt: counter.updatedAt,
        rows: COUNTER_SERVICES.map(service => ({ serviceId: service.id, label: service.name, ...counter.rows[service.id] })).filter(row => row.created + row.pending + row.won > 0).sort((a, b) => b.created - a.created) };
    } catch { /* without the counter the page shows the stories alone */ }
  }
  const approved = reviewsEnabled ? await publicReviews().catch(() => null) : null;
  const stories = (approved ?? []).map(review => ({ id: review.id, name: review.name, service_id: review.service_id, rating: review.rating, comment: review.comment, kind: review.kind === "approval" ? "approval" as const : "review" as const, place: review.place ?? null, image_url: review.has_photo ? `/api/felicitaciones/${review.id}/foto` : null }));
  return { ok: true, score, stories };
}

/** The owner's preview (24-11-2026: «añade números de ejemplo solo para presentarlo»). Example figures never go to the
    public: with ?ejemplo=1 AND the owner's session, or with the key of the preview link (lib/case-counter.ts → previewKey),
    the page is answered with the samples, marked as such, and nothing is cached. Anyone else gets the real answer. */
function example(): Body {
  return { ok: true, example: true, score: { totals: SCORE_SAMPLE.totals, rows: SCORE_SAMPLE.rows, updatedAt: new Date().toISOString() },
    stories: REVIEWS_SAMPLE.map((review, n) => ({ id: `ejemplo-${n + 1}`, name: review.name, service_id: review.serviceId ?? null, rating: review.rating, comment: review.comment, kind: review.kind === "approval" ? "approval" as const : "review" as const, place: review.place ?? null, image_url: review.image ?? null })) };
}

/** The real answer, read from the store at most once every FRESH_MS per instance; requests that arrive while it is
    being read wait for that same read instead of starting their own. */
let reading: Promise<Body> | null = null;
async function fresh(): Promise<Body> {
  if (cached && Date.now() - cached.at <= FRESH_MS) return cached.body;
  reading ??= build().then(body => { cached = { at: Date.now(), body }; return body; }).finally(() => { reading = null; });
  return reading;
}

export async function GET(req: NextRequest) {
  const asked = req.nextUrl.searchParams.get("ejemplo");
  if (asked !== null) {
    // The examples: to the owner's session («1»), or to whoever holds the preview link's key. Never cached.
    const allowed = (asked === "1" && isAdminRequest(req)) || isPreviewKey(asked);
    // Anyone else gets the real answer from the same short memory as the plain request: a made-up «?ejemplo=x» must not
    // be a way to make every request read the whole store (26-11-2026). Only the CDN copy is skipped, as the URL differs.
    return NextResponse.json(allowed ? example() : await fresh(), { headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  }
  return NextResponse.json(await fresh(), { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30", "X-Content-Type-Options": "nosniff" } });
}
