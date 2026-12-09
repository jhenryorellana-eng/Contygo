/* El link de CONTRATO de cada servicio (/contrato/visa-juvenil, /contrato/apelacion-bia…, 09-12-2026). El dueño separó
   cada servicio en dos links: el de siempre (/visa-juvenil), que es el vídeo y la evaluación, y este, que lleva directo
   al contrato. Aquí no hay portada ni vídeo de Henry: la página ES el asistente que acompaña («el bot lo acompaña en la
   creación de su servicio»), y ya sabe a qué servicio viene la persona —no pregunta cuál ni ofrece otros—.
   Preparación de Audiencia no tiene contrato aquí (se reserva con Henry): su link de contrato lleva a sus dos audiencias.
   Los alias cortos (/contrato/permiso, /contrato/i360…) redirigen aquí desde next.config.mjs. Fuera de los buscadores:
   la página que se busca es la del servicio. */
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ContractFace from "@/components/contygo/cara/ContractFace";
import { VISIBLE_SERVICES } from "@/lib/contygo-catalog";
import { getServiceGuideUrl } from "@/lib/contygo";
import { isBookedWithHenry } from "@/lib/contygo-citas";
import { spokenName } from "@/components/contygo/v7/chat-flow";

// Solo existen los links del catálogo visible; el resto → 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return VISIBLE_SERVICES.map(service => ({ slug: getServiceGuideUrl(service.id)!.slice(1) }));
}

const findService = (slug: string) => VISIBLE_SERVICES.find(service => getServiceGuideUrl(service.id) === `/${slug}`);

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const service = findService(params.slug);
  if (!service || isBookedWithHenry(service.id)) return {};
  const title = `Tu contrato de ${spokenName(service)} · ContyGo`;
  const description = `Haz tú mismo tu contrato de ${service.name}: el asistente de ContyGo te acompaña paso a paso, hablando o por escrito, hasta la firma.`;
  const url = `/contrato/${params.slug}`;
  const image = { url: `/contygo/compartir/${service.id}.jpg`, width: 1200, height: 630, alt: service.name };
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: false, follow: true },
    openGraph: { title, description, url, type: "website", locale: "es_US", siteName: "ContyGo", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default function ContractPage({ params }: { params: { slug: string } }) {
  const service = findService(params.slug);
  if (!service) notFound();
  // No contract to make: its link opens its two hearings, to book with Henry.
  if (isBookedWithHenry(service.id)) redirect(getServiceGuideUrl(service.id)!);
  return <ContractFace serviceId={service.id} name={spokenName(service)} />;
}
