/**
 * Los requisitos de cada servicio, listos para enviar al cliente (/links, 03-12-2026). El dueño pidió: «agregar los
 * requisitos de los servicios, de cada uno, que haya un botón para que cuando nuestro personal quiera presione, se copie
 * y lo pueda enviar a su cliente», y dictó los de la apelación ante la BIA en dos partes: lo que hace falta para el
 * contrato y lo que se sube a la plataforma.
 *
 * - `confirmed: true` — lo dictó el dueño (solo se ordenó la numeración y la ortografía).
 * - `confirmed: false` — borrador en su mismo formato: la parte del contrato es la de la apelación sin lo propio de ella,
 *   y los documentos son, tal cual, los que el sitio ya muestra de cada servicio («Documentos que se suelen pedir»,
 *   lib/contygo-deliverables.ts, sacados de las guías de la plataforma) o, donde esa lista está vacía, los de la respuesta
 *   aprobada «¿Qué documentos necesito?» (lib/agent/service-scripts.ts). La carta lo dice («Borrador») hasta que el dueño
 *   lo confirme. Donde no hay ninguna de las dos no hay lista de documentos: no se inventa.
 *
 * El pago no se escribe aquí: sale del precio y las formas de pago vivas de la plataforma (payLine, lib/contygo-links.ts).
 */

import { CONTYGO_DELIVERABLES } from "./contygo-deliverables";

/** A dónde se paga, como lo dictó el dueño el 03-12-2026. */
export const ZELLE_LINE = "Zelle: 801-941-3479 - Jimy Henry Orellana";
export const UPLOAD_TITLE = "Documentos para subir en la plataforma";

export type Requirements = {
  confirmed: boolean;
  /** El título de la primera parte: «Documentos para el contrato de …». */
  contract: string;
  /** Lo que hace falta para el contrato, antes del Zelle y del pago. */
  bring: readonly string[];
  /** Lo que sigue al pago vivo: «incluidos los costos de envío por USPS». */
  payNote?: string;
  /** Lo que se sube a la plataforma. Vacío: aún no hay una lista aprobada. */
  upload: readonly string[];
};

const BASIC = ["Pasaporte o ID", "Dirección exacta", "Correo electrónico"] as const;
/** `approved`: the documents of the approved answer, for a service whose list on the site is empty. */
const draft = (id: string, contract: string, approved: readonly string[] = []): Requirements => {
  const shown = (CONTYGO_DELIVERABLES[id]?.documents ?? []).map(entry => entry.replace(/\.$/, ""));
  return { confirmed: false, contract: `Documentos para el contrato ${contract}`, bring: BASIC, upload: shown.length ? shown : approved };
};

/** Por id de servicio (lib/contygo-catalog.ts). */
export const REQUIREMENTS: Readonly<Record<string, Requirements>> = {
  // Dictado por el dueño (03-12-2026). El «$700» de su lista es el precio vivo; el arancel es su cifra.
  apelacion: {
    confirmed: true,
    contract: "Documentos para el contrato de apelación ante la BIA",
    bring: ["Pasaporte o ID (integrantes del asilo)", "Dirección exacta", "Correo electrónico"],
    payNote: "incluidos los costos de envío por USPS",
    upload: ["NTA (documentos de ingreso)", "Asilo: I-589", "Pago del arancel: $1,060 (al tercer día del contrato)"],
  },
  "visa-juvenil": draft("visa-juvenil", "de Visa Juvenil"),
  "i-360": draft("i-360", "de la petición I-360"),
  "i-485": draft("i-485", "del ajuste de estatus I-485"),
  "permiso-de-trabajo": draft("permiso-de-trabajo", "del permiso de trabajo"),
  asilo: draft("asilo", "de asilo"),
  "reforzar-asilo": draft("reforzar-asilo", "para reforzar tu asilo"),
  "evaluacion-asilo": draft("evaluacion-asilo", "de la evaluación de asilo", ["Los documentos de tu caso (la herramienta te indica cuáles compartir)"]),
  reapertura: draft("reapertura", "de reapertura"),
  "cambio-corte": draft("cambio-corte", "de cambio de corte"),
  "preparacion-audiencia": draft("preparacion-audiencia", "de preparación de audiencia"),
  itin: draft("itin", "del número ITIN", ["Documentos de identidad y de respaldo para la solicitud W-7"]),
  impuestos: draft("impuestos", "de la declaración de impuestos", ["Tu identificación", "Formularios W-2 o 1099", "Seguro Social o ITIN de cada persona", "Formulario 1095-A, si tuviste seguro del Mercado"]),
  llc: draft("llc", "de la LLC", ["Tres nombres para tu empresa", "Pasaporte vigente de cada persona", "Comprobante de domicilio de quien será el gerente"]),
};

/** Las partes de la lista, como se ven y como se copian. `pay`: la línea del pago de hoy ("" si el precio aún no cargó). */
export function requirementSections(requirements: Requirements, pay: string) {
  const sections = [
    { title: requirements.contract, items: [...requirements.bring, ZELLE_LINE, ...(pay ? [pay] : [])] },
    ...(requirements.upload.length ? [{ title: UPLOAD_TITLE, items: [...requirements.upload] }] : []),
  ];
  return sections.map((section, index) => ({ ...section, title: sections.length > 1 ? `${"AB"[index]}. ${section.title}` : section.title }));
}

/** El mensaje para el chat del cliente: los títulos en negrita de WhatsApp y cada parte numerada. */
export const requirementsText = (requirements: Requirements, pay: string) =>
  requirementSections(requirements, pay).map(section => `*${section.title}*\n${section.items.map((entry, index) => `${index + 1}. ${entry}`).join("\n")}`).join("\n\n");
