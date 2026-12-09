import { NextRequest, NextResponse } from "next/server";
import { agentEnabled, clientIp, getGenAI, rateLimit } from "@/lib/agent/server";
import { isSameOriginIntakeRequest } from "@/lib/agent/visa-intake";
import { liveSpeechStream } from "@/lib/agent/visa-live-audio";
import { VISA_LIVE_MODEL, VISA_LIVE_VOICE } from "@/lib/agent/visa-live-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Voice-Model": VISA_LIVE_MODEL, "X-Voice-Name": process.env.GEMINI_CALL_VOICE || VISA_LIVE_VOICE };
const error = (code: string, status: number) => NextResponse.json({ ok:false, error:code }, { status, headers });

export async function POST(req: NextRequest) {
  if (!isSameOriginIntakeRequest(req)) return error("forbidden_origin",403);
  if (req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return error("json_required",415);
  if (!rateLimit(`visa-live:${clientIp(req)}`,60,10*60*1000)) return error("rate_limited",429);
  if (Number(req.headers.get("content-length")) > 12*1024) return error("too_large",413);
  let body: unknown;
  const reader = req.body?.getReader();
  if (!reader) return error("bad_json",400);
  try {
    const chunks: Uint8Array[] = []; let size=0;
    while (true) {
      const {done,value}=await reader.read(); if(done)break;
      size+=value.byteLength;
      if(size>12*1024){await reader.cancel();return error("too_large",413);}
      chunks.push(value);
    }
    body=JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {return error("bad_json",400);} finally {reader.releaseLock();}
  if(!body||typeof body!=="object"||Array.isArray(body)||!("text" in body)||typeof body.text!=="string"||!body.text.trim()||body.text.length>2000||/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(body.text))return error("invalid_text",400);
  const text=body.text.trim();
  if(!agentEnabled)return error("not_configured",503);
  return new Response(liveSpeechStream(getGenAI(),text,req.signal),{
    headers:{...headers,"Content-Type":"application/x-ndjson","X-Accel-Buffering":"no"},
  });
}
