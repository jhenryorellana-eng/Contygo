"use client";

/* What Citas says of the hearing preparations (GET /api/citas/audiencia), asked once per page and shared by every
   place that shows the chooser. Until it arrives, and when it does not, there are only the two links to the published
   bookings site: no price and no time is ever shown that Citas did not give. */
import { useEffect, useState } from "react";
import { HEARING_STAGES, hearingLinks, type HearingBooking, type HearingOffer, type HearingStage } from "@/lib/contygo-citas";

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const safeUrl = (value: unknown): value is string => typeof value === "string" && /^https?:\/\/[^\s"'<>]+$/.test(value);

/** The route's answer, read again on this side: only what has the right shape gets to the screen. */
export function readRouteBooking(data: unknown): HearingBooking | null {
  if (!isRecord(data) || data.ok !== true || !Array.isArray(data.services)) return null;
  const offers: HearingOffer[] = [];
  for (const stage of HEARING_STAGES) {
    const found = data.services.find(item => isRecord(item) && item.code === stage.code);
    if (!isRecord(found) || !safeUrl(found.url)) return null;
    const price = found.priceCents, minutes = found.minutes;
    offers.push({ code: stage.code as HearingStage, url: found.url, ...(typeof price === "number" && Number.isInteger(price) && price > 0 ? { priceCents: price } : {}),
      ...(typeof minutes === "number" && Number.isInteger(minutes) && minutes > 0 ? { minutes } : {}) });
  }
  return {
    open: data.open === true,
    minutes: typeof data.minutes === "number" && Number.isInteger(data.minutes) && data.minutes > 0 ? data.minutes : null,
    zelle: typeof data.zelle === "boolean" ? data.zelle : null,
    nextSlot: typeof data.nextSlot === "string" && !Number.isNaN(Date.parse(data.nextSlot)) ? data.nextSlot : null,
    services: offers,
  };
}

let cached: HearingBooking | null = null, inflight: Promise<HearingBooking | null> | null = null, failedAt = 0;
const RETRY_AFTER_MS = 30_000;

export function loadHearingBooking(): Promise<HearingBooking | null> {
  if (cached) return Promise.resolve(cached);
  if (inflight) return inflight;
  if (failedAt && Date.now() - failedAt < RETRY_AFTER_MS) return Promise.resolve(null);
  inflight = fetch("/api/citas/audiencia")
    .then(async response => {
      const booking = response.ok ? readRouteBooking(await response.json().catch(() => null)) : null;
      if (!booking) throw new Error("no_booking");
      cached = booking; failedAt = 0;
      return booking;
    })
    .catch(() => { failedAt = Date.now(); return null; })
    .finally(() => { inflight = null; });
  return inflight;
}

/** `settled`: the answer came (or it failed): what is shown now is what there is. */
export function useHearingBooking(): { booking: HearingBooking; settled: boolean } {
  const [state, setState] = useState<{ booking: HearingBooking; settled: boolean }>(() => ({ booking: cached ?? hearingLinks(), settled: Boolean(cached) }));
  useEffect(() => {
    let alive = true;
    void loadHearingBooking().then(next => { if (alive) setState(current => ({ booking: next ?? current.booking, settled: true })); });
    return () => { alive = false; };
  }, []);
  return state;
}
