/* ============================================================
   POST /api/agent/live-call — la ficha de la llamada en vivo (03-12-2026)
   Cuatro pedidos: { serviceId } → la llamada de la guía de ese servicio; { portada: true } → la del asistente de la página
   principal, que empieza sin servicio y lo primero que hace es encontrarlo; { contrato: serviceId } → la del link de
   contrato de un servicio (/contrato/<servicio>, 09-12-2026): el mismo asistente, con ese servicio ya elegido y sin
   presentar otros; { conocimiento: serviceId } → lo que la asistente puede responder de un servicio recién elegido (sin
   ficha: es solo texto, el mismo de la guía).
   El navegador abre la Live API de Gemini con una ficha de un solo uso que caduca en minutos. La clave real
   nunca sale del servidor, y la ficha lleva dentro el modelo, la voz, las reglas y las herramientas
   (lib/agent/live-call.ts): con ella no se puede abrir otra conversación que la llamada de este servicio.
   ============================================================ */
import { NextRequest, NextResponse } from "next/server";
import { agentEnabled, clientIp, getGenAI, rateLimit } from "@/lib/agent/server";
import { isSameOriginIntakeRequest } from "@/lib/agent/visa-intake";
import { liveCallConfig, liveChatConfig, liveContractConfig } from "@/lib/agent/live-call";
import { isBookedWithHenry } from "@/lib/contygo-citas";
import { LIVE_CALL_MAX_S, LIVE_CALL_MODEL, LIVE_CALL_VOICE, isLiveCallVoice } from "@/lib/agent/live-call-config";
import { serviceKnowledge } from "@/lib/agent/service-knowledge";
import { LOTTERY_COST_REPLY, LOTTERY_SERVICE } from "@/lib/agent/lottery-intake";
import { VISA_INTERVIEW_SERVICE } from "@/lib/agent/service-intake";
import { CONTYGO_SERVICES, VISIBLE_SERVICES } from "@/lib/contygo-catalog";
import { loadCatalog } from "@/lib/contygo-api/catalog";
import type { CatalogService } from "@/lib/contygo-api/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });

/** The call's voice: the owner's choice (GEMINI_CALL_VOICE) or the default. Off production, the page may try another of the list. */
function callVoice(asked: unknown) {
  if (process.env.NODE_ENV !== "production" && isLiveCallVoice(asked)) return asked;
  return process.env.GEMINI_CALL_VOICE || LIVE_CALL_VOICE;
}

export async function POST(req: NextRequest) {
  // LIVE_CALL=0 turns the live call off without touching the page: every call goes on in turns, as before 03-12-2026.
  if (process.env.LIVE_CALL === "0") return json({ ok: false, error: "disabled" }, 404);
  if (!isSameOriginIntakeRequest(req)) return json({ ok: false, error: "forbidden_origin" }, 403);
  if (req.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return json({ ok: false, error: "json_required" }, 415);
  if (!agentEnabled) return json({ ok: false, error: "not_configured" }, 503);
  // Each ficha is a call of minutes on the model's credit: few per address, like the voice it replaces.
  if (Number(req.headers.get("content-length")) > 2048) return json({ ok: false, error: "too_large" }, 413);
  let body: unknown;
  try { body = await req.json(); } catch { return json({ ok: false, error: "bad_json" }, 400); }
  const input = body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
  // What the assistant knows of a service; without contygo's catalog it still knows the service's own sheet.
  const catalog = async () => { try { return await loadCatalog(); } catch { return [] as CatalogService[]; /* the questions' route says if the service cannot be contracted */ } };

  // (Without the lines on how the contract is opened in the service's guide — «al final de la guía se toca «Revisar mi
  // contrato»…»: in the assistant the contract is made in the call itself, and the assistant sent a person to a button
  // that is not there.)
  const chatKnowledge = async (id: string) => serviceKnowledge(id, await catalog()).split("\n").filter(line => !/al final de la guía|Revisar mi contrato|Por uno mismo, el contrato pide/.test(line)).join("\n");
  // The knowledge of a service the main page's assistant has just chosen: text only, no ficha, its own ceiling.
  if (typeof input.conocimiento === "string") {
    if (!rateLimit(`live-know:${clientIp(req)}`, 40, 10 * 60 * 1000)) return json({ ok: false, error: "rate_limited" }, 429);
    const chosen = VISIBLE_SERVICES.find(service => service.id === input.conocimiento);
    if (!chosen) return json({ ok: false, error: "invalid_service" }, 400);
    return json({ ok: true, knowledge: await chatKnowledge(chosen.id) });
  }

  // Each ficha is a call of minutes on the model's credit: few per address, like the voice it replaces.
  if (!rateLimit(`live-call:${clientIp(req)}`, 12, 10 * 60 * 1000)) return json({ ok: false, error: "rate_limited" }, 429);
  const voice = callVoice(input.voice);
  let config;
  if (typeof input.contrato === "string") {
    // A service's contract page: the same assistant, with that service chosen. (Preparación de Audiencia has no contract here.)
    const own = VISIBLE_SERVICES.find(service => service.id === input.contrato);
    if (!own || isBookedWithHenry(own.id)) return json({ ok: false, error: "invalid_service" }, 400);
    config = liveContractConfig({ voice, serviceName: own.id === VISA_INTERVIEW_SERVICE ? "Visa Juvenil" : own.name, knowledge: await chatKnowledge(own.id) });
  } else if (input.portada === true) {
    // The main page's assistant: it knows every visible service by its id, its name, what it is and who it is for (no prices).
    config = liveChatConfig({ voice, catalogue: VISIBLE_SERVICES.map(service => `- ${service.id}: ${service.name}. ${service.description} Para: ${service.audience}`).join("\n") });
  } else {
    const local = CONTYGO_SERVICES.find(service => service.id === input.serviceId);
    if (!local) return json({ ok: false, error: "invalid_service" }, 400);
    config = liveCallConfig({
      serviceName: local.id === VISA_INTERVIEW_SERVICE ? "Visa Juvenil" : local.name,
      knowledge: serviceKnowledge(local.id, await catalog()),
      voice,
      ...(local.id === LOTTERY_SERVICE ? { costReply: LOTTERY_COST_REPLY } : {}),
    });
  }
  try {
    const expireTime = new Date(Date.now() + (LIVE_CALL_MAX_S + 60) * 1000).toISOString();
    const newSessionExpireTime = new Date(Date.now() + 90 * 1000).toISOString();
    // No lockAdditionalFields: every field of the connection is locked to what goes here.
    const token = await getGenAI("v1beta").authTokens.create({ config: { uses: 1, expireTime, newSessionExpireTime, liveConnectConstraints: { model: LIVE_CALL_MODEL, config } } });
    if (!token.name) return json({ ok: false, error: "no_token" }, 502);
    return json({ ok: true, token: token.name, model: LIVE_CALL_MODEL, voice, expiresAt: expireTime });
  } catch {
    return json({ ok: false, error: "upstream" }, 502);
  }
}
