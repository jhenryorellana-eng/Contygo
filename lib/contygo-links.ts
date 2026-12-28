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
import { getRebuildServiceFilm } from "@/lib/contygo-rebuild-media";
import { CHAT_WORD } from "@/lib/contygo-api/messages";
import { closesWithTeam } from "@/lib/contygo-llamadas";
import { chatFilm } from "@/lib/contygo-video3";
import { ECAS_FILM, ECAS_HELP, ECAS_NAME, ECAS_PATH } from "@/lib/cuenta-ecas";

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
  /** A catalogue service has two links since 09-12-2026 (the owner: «que la sección de /links tenga 2 links»): `url` is its
   *  guide — the video and the evaluation — and this one goes straight to its contract, with the assistant that fills it
   *  (landing.contygo.app/contrato/permiso). Absent where there is no contract to make (Preparación de Audiencia). */
  contractUrl?: string;
  /** The line before the contract link in the message for the client. */
  contractSay?: string;
  /** The service's film as a FILE to send inside a chat (14-12-2026: «para que el bot tenga la capacidad de sacar los
   *  videos de ahí»): `url` is its public address (landing.contygo.app/video/permiso.mp4), `path` the same on this site. */
  film?: { url: string; path: string; poster: string; seconds: number; megabytes: number };
  /** The service's OWN PAGE (landing.contygo.app/empieza/permiso, 14-12-2026: «cada servicio debe de tener su link
   *  personal… todo esto debe de estar en la sección de links»): Henry, a short video and the ways on. It is the page of
   *  its ADS: the bot takes the films and the contract links from /links, «mas no los de los ADS» — so it is listed
   *  apart (adPages) and never in what the bot copies, except as the call link of the service the team closes. */
  ownUrl?: string;
  /** The line before the own page's link in the message for the client. */
  ownSay?: string;
  /** Who closes it: `team` = always with a call of the team (Visa Juvenil, the high-ticket one); `self` = the client can
   *  make the contract alone with the assistant, and a call is optional. */
  closes?: "team" | "self";
  /** The line after the guide's link, for a service with a contract link: come back to this chat and write «Listo». */
  back?: string;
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
  /** A guide of the «información gratuita» (23-12-2026): nothing to contract, its film goes inside the chat. */
  free?: true;
  /** What the team does for the client instead, paid, at one fixed price. For the staff: never in «Copiar mensaje». */
  help?: { name: string; dollars: number; note: string };
};
export type LinkSection = { id: string; chip: string; title: string; note: string; items: LinkItem[] };

/* The two links follow one flow, the same with an advisor or with the bot of the social networks (09-12-2026, the owner:
   «de ahí sacará la información tanto el bot como el asesor»):
   1 · the guide's link is sent — its film (when the service has one) and the questions that review the case;
   2 · when the person ends, the page asks them to go back to the chat and write «Listo»;
   3 · then the contract's link is sent: the assistant already has what they answered, on the same phone. */
const GUIDE = "Mira el video y responde las preguntas de tu caso aquí:", GUIDE_NO_FILM = "Conoce el servicio y responde las preguntas de tu caso aquí:";
/** After the guide's link: where to come back, and the word that asks for the contract link. */
export const LINK_BACK = `Cuando termines, vuelve a este chat y escribe *${CHAT_WORD}*.`;
/** The contract's link: the assistant that fills it with the client. «En este mismo teléfono» is what lets it recognise the
 *  evaluation; it promises nothing about that (another browser asks the contract's questions again), and it reads well
 *  too for who already decided and skipped the video. */
const CONTRACT = "Haz tu contrato aquí, en este mismo teléfono. La asistente te acompaña paso a paso hasta la firma:";
/** The own page of a service the client can do alone, and of the one that is closed with a call. */
const OWN_SELF = "Conoce el servicio aquí. Puedes hacer tu contrato tú mismo o agendar una llamada con nuestro equipo:";
const OWN_TEAM = "Agenda tu llamada con nuestro equipo, o pide que te llamemos ahora, aquí:";
/** The two kinds of service, as the card names them on each row. */
export const CLOSES_LABEL = { team: "Con llamada", self: "Lo hace él mismo" } as const;
/** How the links are used, for whoever sends them: an advisor, or the bot (pasted into what it knows). */
export const LINKS_FLOW = [
  "Cómo se usan los links de un servicio (igual con un asesor o con el bot):",
  "1. Se envía el video del servicio dentro del chat (el archivo «Video») o el link «Video y evaluación», que trae ese mismo video y después las preguntas de su caso. Si el video ya se envió en el chat, se envía igual el link «Video y evaluación»: en la página el cliente puede saltar el video y pasar a las preguntas.",
  `2. Al terminar, la página le pide volver a este chat y escribir «${CHAT_WORD}».`,
  `3. Cuando el cliente escribe «${CHAT_WORD}», el siguiente link depende del servicio:`,
  `   - Servicio «${CLOSES_LABEL.self}» (todos menos Visa Juvenil): se le envía el link «Contrato directo» del mismo servicio. Si lo abre en el mismo teléfono y desde este mismo chat, la asistente reconoce su evaluación y pasa directo al contrato; si no, le hace solo las preguntas que el contrato necesita.`,
  `   - Servicio «${CLOSES_LABEL.team}» (Visa Juvenil): se le envía el link «Llamada con el equipo». Ahí agenda su llamada o pide que lo llamen ahora. El link «Contrato» se envía solo después de esa llamada, cuando el asesor ya cerró con el cliente.`,
  `A quien ya decidió y no necesita el video se le puede enviar de una vez el link «Contrato directo», solo en los servicios «${CLOSES_LABEL.self}».`,
  "Las páginas de anuncios (landing.contygo.app/empieza/…) son solo para la publicidad: no se envían en el chat y el bot no las usa. La única que se envía es la de Visa Juvenil, porque es su link «Llamada con el equipo».",
  "Lo que tiene un solo link (por ejemplo, la Preparación de Audiencia, que se reserva con Henry) se envía tal cual.",
  "Las guías gratuitas (por ejemplo, la Cuenta ECAS) no tienen evaluación ni contrato: se envía su video dentro del chat (el archivo «Video») o el link de su página, que trae el video, los pasos escritos y los enlaces oficiales. No hay PDF para descargar. No se le pide al cliente su contraseña, su A-Number, sus códigos ni su código QR.",
].join("\n");
/** Preparación de Audiencia (08-12-2026): no contract — its link opens the two hearings, and from there Henry's calendar. */
const BOOK = "Elige tu audiencia y reserva tu hora con Henry aquí:";
/** The same three the assistant offers first (LANDING_NEEDS): one source for «más pedido». */
const TOP_IDS = new Set(LANDING_NEEDS.filter(need => need.top).map(need => need.ids[0]));

/** [service id, the short path that redirects to its guide (next.config.mjs), its clay picture, the name the team uses, one line]. */
const service = (id: string, path: string, art: string, name: string, about: string): LinkItem => {
  const found = CONTYGO_SERVICES.find(item => item.id === id);
  if (!found) throw new Error(`contygo-links: no service «${id}» in the catalogue`);
  const booked = isBookedWithHenry(id);
  const film = chatFilm(id);
  return { key: id, name, url: `${LINKS_HOST}/${path}`, art, about, slug: found.slug, top: TOP_IDS.has(id), say: booked ? BOOK : getRebuildServiceFilm(id).src ? GUIDE : GUIDE_NO_FILM,
    ...(film ? { film: { url: `${LINKS_HOST}/video/${path}.mp4`, path: `/video/${path}.mp4`, poster: film.poster, seconds: film.seconds, megabytes: film.megabytes } } : {}),
    ...(booked ? {} : { contractUrl: `${LINKS_HOST}/contrato/${path}`, contractSay: CONTRACT, back: LINK_BACK,
      ownUrl: `${LINKS_HOST}/empieza/${path}`, ownSay: closesWithTeam(id) ? OWN_TEAM : OWN_SELF, closes: closesWithTeam(id) ? "team" as const : "self" as const }),
    who: found.audience, includes: found.includes, mind: found.exclusions, requirements: REQUIREMENTS[id] };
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
    service("preparacion-audiencia", "audiencia", "servicio-preparacion-audiencia", "Preparación de Audiencia", "Una sesión con Henry antes de la audiencia: 45 minutos para la segunda, 60 para la final."),
  ] },
  { id: "impuestos", chip: "Impuestos y negocio", title: "Impuestos y negocio", note: "El ITIN, la declaración y la empresa propia.", items: [
    service("itin", "itin", "servicio-itin", "Número ITIN", "La solicitud del número fiscal individual ante el IRS."),
    service("impuestos", "impuestos", "servicio-impuestos", "Declaración de Impuestos", "La declaración de impuestos, individual o de la familia."),
    service("llc", "llc", "servicio-llc", "Creación de LLC", "La LLC en Florida y su número EIN."),
  ] },
  { id: "gratis", chip: "Guías gratis", title: "Información gratuita", note: "Guías que el cliente puede hacer solo, sin costo. El video se envía dentro del chat.", items: [
    { key: "cuenta-ecas", name: `${ECAS_NAME} (guía gratuita)`, url: `${LINKS_HOST}${ECAS_PATH}`, art: "categoria-corte", free: true,
      about: "Cómo crear y activar la cuenta del portal de la Corte de Inmigración (EOIR) para ver su expediente. Video paso a paso y enlaces oficiales.",
      film: { url: `${LINKS_HOST}${ECAS_FILM.chatPath}`, path: ECAS_FILM.chatPath, poster: ECAS_FILM.thumb, seconds: ECAS_FILM.seconds, megabytes: ECAS_FILM.chatMegabytes },
      help: { name: ECAS_HELP.name, dollars: ECAS_HELP.dollars, note: ECAS_HELP.staff },
      who: "Para quien tiene un caso en la Corte de Inmigración, tiene 14 años o más y quiere consultar su expediente en línea.",
      includes: ["El tutorial en video, de 5 minutos, con voz y subtítulos.", "Los mismos pasos, escritos en la página.", "Los enlaces a las páginas oficiales de EOIR."],
      mind: ["La verificación de identidad se hace en persona, en una corte: la hace el cliente.", "No pedimos contraseñas, A-Number, códigos ni el código QR.", "Si tiene abogado o representante acreditado, él presenta los documentos."],
      say: "Mira cómo crear y activar tu cuenta ECAS, paso a paso y gratis:" },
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

/** «3:01»: how long a film is. */
export const filmLength = (seconds: number) => `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;
/** The film as a file, in one line: «Video (archivo para enviar en el chat · 3:01 · 14.5 MB): https://…». */
export const filmLine = (item: LinkItem) => item.film ? `Video (archivo para enviar en el chat · ${filmLength(item.film.seconds)} · ${item.film.megabytes} MB): https://${item.film.url}` : null;
/** The pages for the ADS, one per service, apart from what is sent in a chat (the owner: the bot takes the films and
 *  the contract links, «mas no los de los ADS»). */
export const adPages = () => LINK_SECTIONS.flatMap(section => section.items).filter(item => item.ownUrl).map(item => ({ key: item.key, name: item.name, url: item.ownUrl!, closes: item.closes! }));

/** The links of a catalogue service, in the order they are sent, each with what it is for. `main`: the one that is sent
 *  when the client writes «Listo» — the contract where the client can do it alone, the call where the team closes.
 *  `null`: a product with one link. */
export type LinkDoor = { key: "guide" | "contract" | "own"; title: string; hint: string; url: string; main?: true };
export function linkDoors(item: LinkItem): LinkDoor[] | null {
  if (!item.contractUrl) return null;
  const guide: LinkDoor = { key: "guide", title: "Video y evaluación", hint: `Se envía primero. Al final le pide al cliente volver al chat y escribir «${CHAT_WORD}».`, url: item.url };
  if (item.closes === "team" && item.ownUrl) return [guide,
    { key: "own", title: "Llamada con el equipo", hint: `Se envía cuando escribe «${CHAT_WORD}». Este servicio se cierra siempre con una llamada: ahí el cliente agenda su hora o pide que lo llamen ahora.`, url: item.ownUrl, main: true },
    { key: "contract", title: "Contrato", hint: "Solo después de la llamada, cuando el asesor ya cerró con el cliente. El asistente lo acompaña hasta la firma.", url: item.contractUrl }];
  return [guide,
    { key: "contract", title: "Contrato directo", hint: `Se envía cuando escribe «${CHAT_WORD}». En el mismo teléfono, el asistente ya tiene su evaluación y lo acompaña hasta la firma.`, url: item.contractUrl, main: true }];
}

/** «Copiar mensaje»: what goes to the client — the name and the link (the guide's, the contract's or the own page's, `to`).
 *  Never the price or how it is paid (the owner, 18-12-2026: the costs stay on the page, for the staff only). */
export function linkMessage(item: LinkItem, to: "guide" | "contract" | "own" = "guide") {
  const contract = to === "contract" && item.contractUrl, own = to === "own" && item.ownUrl;
  const tail = contract ? `${item.contractSay}\nhttps://${item.contractUrl}` : own ? `${item.ownSay}\nhttps://${item.ownUrl}` : `${item.say}\nhttps://${item.url}${item.back ? `\n${item.back}` : ""}`;
  return `*${clean(item.name)}*\n${tail}`;
}

/** The paid way of a free guide, for the team and the bot: «Opcional, con un asesor de ContyGo: $25. …». */
export const helpLine = (help: NonNullable<LinkItem["help"]>) => `Opcional, ${lower(help.name)}: ${money(help.dollars)}. ${help.note}`;

/** A service in «Copiar toda la carta» (what the bot is given): how it is closed, its film as a file and its links, each
 *  named as on its row, in the order they are sent. Never the page of its ads. */
export function linkLine(item: LinkItem, plans: LinkPlan[] | null | undefined) {
  const doors = linkDoors(item);
  const film = filmLine(item);
  const links = doors ? `${item.closes ? `Cierre: ${lower(CLOSES_LABEL[item.closes])}\n` : ""}${film ? `${film}\n` : ""}${doors.map(door => `${door.title}: https://${door.url}`).join("\n")}` : `${film ? `${film}\n` : ""}${item.free ? "Página de la guía: " : ""}https://${item.url}`;
  if (item.free) return `${clean(item.name)}: gratis\n${links}${item.help ? `\n${helpLine(item.help)}` : ""}`;
  if (!plans?.length) return `${clean(item.name)}\n${links}`;
  const one = plans.length === 1 ? plans[0] : null;
  const pay = paidAtOnce(plans) ? " (pago único)" : one?.ways?.length ? ` (${one.ways.length > 1 ? "formas de pago" : "en partes"}: ${waysLine(one)})` : "";
  return `${clean(item.name)}: ${one ? amount(one) : each(plans)}${pay}\n${links}`;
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
