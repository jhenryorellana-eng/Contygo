/* El link de cada servicio (/visa-juvenil, /apelacion-bia, /llc-florida…): para los anuncios y para mandárselo
   a un cliente. Abre la landing con la guía del servicio ya en pantalla —vídeo → conversación → «vuelve a tu chat y escribe Listo»—;
   el contrato es otro link (/contrato/<servicio>, 09-12-2026).
   /preparacion-de-audiencia (y /audiencia) abre las dos audiencias, para reservar con Henry (lib/contygo-citas.ts).
   Los servicios que tenían página en el embudo antiguo conservan su dirección (legacySlug); los alias de
   next.config.mjs, incluido el slug de contygo.app, redirigen aquí. Su og:image es la vista previa que muestra
   WhatsApp (scripts/build-share-previews.mjs). */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ContygoLanding from "@/components/contygo/v7/ContygoLanding";
import { CONTYGO_SERVICES } from "@/lib/contygo-catalog";
import { getServiceGuideUrl } from "@/lib/contygo";
import { getRebuildServiceFilm } from "@/lib/contygo-rebuild-media";
import { isBookedWithHenry } from "@/lib/contygo-citas";

// Solo existen los links del catálogo; el resto → 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return CONTYGO_SERVICES.map(service => ({ slug: getServiceGuideUrl(service.id)!.slice(1) }));
}

const findService = (slug: string) => CONTYGO_SERVICES.find(service => getServiceGuideUrl(service.id) === `/${slug}`);

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const service = findService(params.slug);
  if (!service) return {};
  const title = `${service.name} · ContyGo`;
  // Only a service whose guide has a film promises a video; the rest open on the questions. Preparación de Audiencia has
  // no guide (08-12-2026): its link opens the two hearings, to book the session with Henry.
  const description = isBookedWithHenry(service.id)
    ? `Elige tu próxima audiencia, la segunda o la audiencia final, y reserva tu sesión con Henry Orellana: tú escoges el día y la hora.`
    : getRebuildServiceFilm(service.id).src
    ? `Mira la guía en vídeo de ${service.name}, conoce su proceso paso a paso y responde las preguntas de tu caso.`
    : `Conoce ${service.name}, su proceso paso a paso, y responde las preguntas de tu caso.`;
  const url = `/${params.slug}`;
  const image = { url: `/contygo/compartir/${service.id}.jpg`, width: 1200, height: 630, alt: service.name };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", locale: "es_US", siteName: "ContyGo", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default function ServicePage({ params }: { params: { slug: string } }) {
  const service = findService(params.slug);
  if (!service) notFound();
  return <ContygoLanding initialServiceId={service.id} />;
}
