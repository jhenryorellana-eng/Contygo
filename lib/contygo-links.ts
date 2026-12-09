/**
 * «Carta de servicios» (/links, 23-11-2026): what the team has at hand to answer a client — every service with its
 * price and its shortest link, laid out like a menu. The owner asked for it on the site instead of a loose HTML file.
 *
 * Prices of the services are never written here: the page reads them live (lib/contygo-api/prices-client.ts), so the
 * card cannot go stale when the platform changes them — and with each price, how it is paid (one payment, or the first
 * payment and the ones that follow), as the platform publishes it (03-12-2026: «coloquemos el costo de cada servicio que
 * se paga por partes o otros directo»). The Club and the session with Henry are other products, with no entry in the
 * catalogue: each says where its price comes from (`priceFrom`).
 *
 * Each service also carries its requirements, ready to be copied for the client (lib/contygo-requisitos.ts).
 */
import { CONTYGO_SERVICES } from "@/lib/contygo-catalog";
import { LANDING_NEEDS } from "@/lib/agent/landing-chat-ui";
import type { PayWay, PeoplePrice } from "@/lib/contygo-api/payment-options";
import { REQUIREMENTS, type Requirements } from "@/lib/contygo-requisitos";
import { isBookedWithHenry } from "@/lib/contygo-citas";

export const LINKS_HOST = "landing.contygo.app";
/** The day the Club's prices were read on club.contygo.app. */
export const CLUB_SEEN_ON = "23 de noviembre de 2026";
/** The session with Henry: $70, dictated by the owner on this day («no es 170, es 70 $»). The bookings site (citas.contygo.app) was set to $70 that same day, at the user's request. */
export const SESSION_SET_ON = "3 de diciembre de 2026";

/** `ways` and `people`: how a live package is paid, and its price with more people of a role (absent on the fixed prices). */
export type LinkPlan = { name: string; dollars: number; per?: string; ways?: PayWay[]; people?: PeoplePrice[] };
export type LinkItem = {
  key: string;
  name: string;
  /** Without protocol, as it is read and typed: landing.contygo.app/permiso. */
  url: string;
  art: string;
  about: string;
  /** A catalogue service: its price comes live, by this slug. */
  slug?: string;
  /** A product outside the catalogue: its own fixed prices. */
  plans?: LinkPlan[];
  /** Where a fixed price comes from, as the small print and the assistant say it. */
  priceFrom?: string;
  /** What the client needs for the contract and what is uploaded, to be copied (a catalogue service). */
  requirements?: Requirements;
  top?: boolean;
  /** The line before the link in the message for the client. */
  say: string;
  /** What the team is asked next, from the catalogue: who it is for, what it includes and what it does not. */
  who?: string;
  includes?: readonly string[];
  mind?: readonly string[];
};
export type LinkSection = { id: string; chip: string; title: string; note: string; items: LinkItem[] };

const CONTRACT = "Míralo y haz tu contrato aquí:";
/** Preparación de Audiencia (08-12-2026): no contract — its link opens the two hearings, and from there Henry's calendar. */
const BOOK = "Elige tu audiencia y reserva tu hora con Henry aquí:";
/** The same three the assistant offers first (LANDING_NEEDS): one source for «más pedido». */
const TOP_IDS = new Set(LANDING_NEEDS.filter(need => need.top).map(need => need.ids[0]));

/** [service id, the short path that redirects to its guide (next.config.mjs), its clay picture, the name the team uses, one line]. */
const service = (id: string, path: string, art: string, name: string, about: string): LinkItem => {
  const found = CONTYGO_SERVICES.find(item => item.id === id);
  if (!found) throw new Error(`contygo-links: no service «${id}» in the catalogue`);
  return { key: id, name, url: `${LINKS_HOST}/${path}`, art, about, slug: found.slug, top: TOP_IDS.has(id), say: isBookedWithHenry(id) ? BOOK : CONTRACT, who: found.audience, includes: found.includes, mind: found.exclusions, requirements: REQUIREMENTS[id] };
};

export const LINK_SECTIONS: readonly LinkSection[] = [
  { id: "jovenes", chip: "Niños y jóvenes", title: "Niños y jóvenes", note: "Visa juvenil (SIJS): custodia, petición y residencia del menor.", items: [
    service("visa-juvenil", "visa-juvenil", "servicio-visa-juvenil", "Visa Juvenil Premium", "Custodia en corte estatal, I-360 y ajuste I-485 del menor, en un solo proceso."),
    service("i-360", "i360", "servicio-i-360", "I-360 · Inmigrante Juvenil Especial (SIJS)", "La petición SIJS ante USCIS, con la orden del juez estatal."),
    service("i-485", "i485", "servicio-i-485", "Ajuste de Estatus I-485 (SIJ)", "La residencia del menor, con la I-360 ya aprobada."),
  ] },
  { id: "asilo", chip: "Asilo y trabajo", title: "Asilo y permiso de trabajo", note: "Para quien va a pedir asilo o ya lo pidió.", items: [
    service("permiso-de-trabajo", "permiso", "servicio-permiso-de-trabajo", "Permiso de Trabajo (I-765)", "La solicitud I-765 por asilo pendiente, categoría (c)(8)."),
    service("asilo", "asilo", "servicio-asilo", "Asilo Político", "La solicitud I-589, la declaración y las evidencias de su historia."),
    service("reforzar-asilo", "reforzar-asilo", "servicio-reforzar-asilo", "Reforzar Asilo", "Para quien ya presentó su I-589: se revisa y se refuerza el respaldo del caso."),
    service("evaluacion-asilo", "evaluacion-asilo", "servicio-evaluacion-asilo", "Evaluación de Asilo", "Un informe en PDF, hecho con IA, a partir de sus documentos."),
  ] },
  { id: "corte", chip: "Corte", title: "Corte de inmigración", note: "Audiencias, cambios de corte y decisiones en contra.", items: [
    service("apelacion", "apelacion", "servicio-apelacion", "Apelación (BIA)", "El paquete para apelar ante la BIA cuando el juez decidió en contra."),
    service("reapertura", "reapertura", "servicio-reapertura", "Re-apertura (in absentia)", "La moción para reabrir una orden dada por no ir a la audiencia."),
    service("cambio-corte", "cambio-corte", "servicio-cambio-corte", "Cambio de Corte", "La moción para pasar el caso a otra corte después de una mudanza."),
    service("preparacion-audiencia", "audiencia", "servicio-preparacion-audiencia", "Preparación de Audiencia", "Una sesión de 45 minutos con Henry antes de la audiencia."),
  ] },
  { id: "impuestos", chip: "Impuestos y negocio", title: "Impuestos y negocio", note: "El ITIN, la declaración y la empresa propia.", items: [
    service("itin", "itin", "servicio-itin", "Número ITIN", "La solicitud del número fiscal individual ante el IRS."),
    service("impuestos", "impuestos", "servicio-impuestos", "Declaración de Impuestos", "La declaración de impuestos, individual o de la familia."),
    service("llc", "llc", "servicio-llc", "Creación de LLC", "La LLC en Florida y su número EIN."),
  ] },
  { id: "mas", chip: "Comunidad y más", title: "También en ContyGo", note: "La comunidad, la cita con Henry y el ingreso de los clientes.", items: [
    { key: "club", name: "Comunidad ContyGo Club", url: "club.contygo.app", art: "producto-club", about: "La comunidad de pago, con sesiones en vivo. Precio de los primeros 100 miembros.",
      plans: [{ name: "Mensual", dollars: 25, per: " al mes" }, { name: "Anual", dollars: 250, per: " al año" }], priceFrom: `visto en su página el ${CLUB_SEEN_ON}`, say: "Conoce la comunidad y únete aquí:" },
    { key: "cita", name: "Asesoría personalizada con Henry", url: "citas.contygo.app", art: "producto-henry", about: "60 minutos por Zoom, a solas con Henry. Un solo pago.",
      plans: [{ name: "Cita", dollars: 70 }], priceFrom: `indicado por Henry el ${SESSION_SET_ON}`, say: "Elige el día y reserva tu cita aquí:" },
    { key: "entrar", name: "Ingresar al sistema", url: "contygo.app/entrar", art: "producto-servicios", about: "La entrada de los clientes que ya tienen cuenta.", say: "Entra a tu cuenta de ContyGo aquí:" },
    { key: "portada", name: "Portada de la página", url: LINKS_HOST, art: "categoria-todos", about: "Para quien todavía no sabe qué trámite necesita: ahí lo ayuda el asistente.", say: "Conoce ContyGo y haz tu contrato tú mismo aquí:" },
  ] },
];

/* ---------- What is copied: the message for the client, the line of the whole card and how a service is paid ---------- */
export const money = (dollars: number) => "$" + dollars.toLocaleString("en-US");
export const amount = (plan: LinkPlan) => money(plan.dollars) + (plan.per ?? "");
const each = (plans: LinkPlan[]) => plans.map(plan => `${plan.name} ${amount(plan)}`).join(", ");
const clean = (name: string) => name.replace(" · ", " - ");
export const lower = (line: string) => line.charAt(0).toLowerCase() + line.slice(1);
/** «cuota inicial $500, luego 12 pagos mensuales de $250; o pago único de $600»: every published way of a package. */
export const waysLine = (plan: LinkPlan) => (plan.ways ?? []).map(way => lower(way.line)).join("; o ");
/** Every package is paid at once, and the platform says so (no published way = not known, not «one payment»). */
export const paidAtOnce = (plans: LinkPlan[] | null | undefined) => Boolean(plans?.length && plans.every(plan => plan.ways?.length && plan.ways.every(way => way.single)));

/** «Copiar mensaje»: the name, the price with how it is paid, and the link. */
export function linkMessage(item: LinkItem, plans: LinkPlan[] | null | undefined) {
  const head = `*${clean(item.name)}*\n`, tail = `${item.say}\nhttps://${item.url}`;
  if (!plans?.length) return head + tail;
  if (plans.length > 1) return `${head}Precio: desde ${amount(plans[0])} (${each(plans)})${paidAtOnce(plans) ? ". Pago único" : ""}\n${tail}`;
  const [plan] = plans, ways = plan.ways ?? [];
  const pay = !ways.length ? "" : paidAtOnce(plans) ? " (pago único)" : ways.length === 1 ? `\nSe puede pagar en partes: ${waysLine(plan)}` : `\nFormas de pago: ${waysLine(plan)}`;
  return `${head}Precio: ${amount(plan)}${pay}\n${tail}`;
}

/** A service in «Copiar toda la carta». */
export function linkLine(item: LinkItem, plans: LinkPlan[] | null | undefined) {
  if (!plans?.length) return `${clean(item.name)}\nhttps://${item.url}`;
  const one = plans.length === 1 ? plans[0] : null;
  const pay = paidAtOnce(plans) ? " (pago único)" : one?.ways?.length ? ` (${one.ways.length > 1 ? "formas de pago" : "en partes"}: ${waysLine(one)})` : "";
  return `${clean(item.name)}: ${one ? amount(one) : each(plans)}${pay}\nhttps://${item.url}`;
}

/**
 * The payment as the last line of «Documentos para el contrato»: «Pago único de $700» or «Pago de $3,500: cuota inicial
 * $500, luego 12 pagos mensuales de $250». "" while the live price is not known: an old one is never written.
 */
export function payLine(plans: LinkPlan[] | null | undefined, note?: string) {
  if (!plans?.length) return "";
  const tail = note ? `, ${note}` : "";
  if (plans.length > 1) return `${paidAtOnce(plans) ? "Pago único" : "Pago"}: ${plans.map(plan => `${plan.name} ${amount(plan)}`).join(" o ")}${tail}`;
  const [plan] = plans, ways = plan.ways ?? [];
  if (!ways.length) return `Pago: ${amount(plan)}${tail}`;
  if (ways.length === 1 && ways[0].single) return ways[0].line + tail;
  return `Pago de ${amount(plan)}: ${waysLine(plan)}${tail}`;
}
