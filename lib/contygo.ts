import type { Tone } from "./types";
import { CONTYGO_SERVICES } from "@/lib/contygo-catalog";
import { isBookedWithHenry } from "@/lib/contygo-citas";

export const CONTYGO_URL = "https://contygo.app/";

/** Landing choice opens the service video before the external contract. */
export function getServicePresentationUrl(serviceId: string): string | null {
  const service = CONTYGO_SERVICES.find(item => item.id === serviceId);
  return service ? `/servicios/${service.slug}` : null;
}

/** Link to send a client: the landing opens straight on this service's guide (video → conversation → contract).
 * Services that had a page on the old funnel keep that same address (legacySlug), so ads and links already sent still work. */
export function getServiceGuideUrl(serviceId: string): string | null {
  const service = CONTYGO_SERVICES.find(item => item.id === serviceId);
  return service ? `/${service.legacySlug ?? service.slug}` : null;
}

/**
 * The service's CONTRACT link (/contrato/<servicio>, 09-12-2026): the owner split each service in two links — its guide
 * (the video and the evaluation) and this one, where the assistant fills the contract with the person, fixed on the
 * service. None for a service hidden from the site, nor for the one that is booked with Henry instead of contracted.
 */
export function getServiceContractUrl(serviceId: string): string | null {
  const service = CONTYGO_SERVICES.find(item => item.id === serviceId);
  return service && !service.hidden && !isBookedWithHenry(service.id) ? `/contrato/${service.legacySlug ?? service.slug}` : null;
}

/**
 * The service's OWN PAGE (/empieza/<servicio>, 14-12-2026): Henry, a short video and the two ways on — the call with the
 * team, and «Hazlo tú mismo» where the service allows it. It is the landing of its ads and the link «con llamada» of
 * /links. None for a hidden service, nor for the one that is booked with Henry.
 */
export function getServiceOwnPageUrl(serviceId: string): string | null {
  const service = CONTYGO_SERVICES.find(item => item.id === serviceId);
  return service && !service.hidden && !isBookedWithHenry(service.id) ? `/empieza/${service.legacySlug ?? service.slug}` : null;
}

/** Public detail page: ContyGo handles account, plan, signature and payment. */
export function getContygoServiceUrl(serviceId: string): string | null {
  const service = CONTYGO_SERVICES.find((item) => item.id === serviceId);
  return service ? `${CONTYGO_URL}servicios/${service.slug}` : null;
}

/** Qualified results can continue independently; review/denied keep assistance. */
export function getSelfServiceUrl(serviceId: string, tone: Tone): string | null {
  if (tone !== "success" && tone !== "urgent") return null;
  return getContygoServiceUrl(serviceId);
}
