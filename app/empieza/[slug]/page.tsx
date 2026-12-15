/* La LANDING DE ADS de cada servicio (/empieza/visa-juvenil, /empieza/asilo…, 14-12-2026). El dueño, en su cuadro «Flujo
   de ventas»: publicidad en redes → el cliente presiona «Agendar» → «landing page con un vídeo corto» → Visa Juvenil:
   «Agendar» y «Quiero que me llamen ahora» (el equipo cierra); los demás: «Agendar» y «Hazlo tú mismo» (el contrato se
   crea en la misma landing). Es la cara única de /empieza (Henry, su vídeo, el hilo verde), ya en un servicio.
   Preparación de Audiencia no tiene contrato ni llamada de ventas: se reserva con Henry, y su link lleva ahí.
   Fuera de los buscadores: a esta página se llega desde un anuncio. */
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import OneFace from "@/components/contygo/cara/OneFace";
import { spokenName } from "@/components/contygo/v7/chat-flow";
import { getServiceGuideUrl } from "@/lib/contygo";
import { VISIBLE_SERVICES, contractService } from "@/lib/contygo-catalog";
import { isBookedWithHenry } from "@/lib/contygo-citas";
import { adName, closesWithTeam } from "@/lib/contygo-llamadas";

// Solo existen las de los servicios visibles; el resto → 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return VISIBLE_SERVICES.map(service => ({ slug: getServiceGuideUrl(service.id)!.slice(1) }));
}

const findService = (slug: string) => VISIBLE_SERVICES.find(service => getServiceGuideUrl(service.id) === `/${slug}`);

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const service = findService(params.slug);
  if (!service) return {};
  const name = spokenName(service);
  return {
    title: `${name} · ContyGo`,
    description: service.description,
    alternates: { canonical: getServiceGuideUrl(service.id)! },
    robots: { index: false, follow: false },
    openGraph: { title: `${name} · ContyGo`, description: service.description, url: `/empieza/${params.slug}`, type: "website", locale: "es_US", siteName: "ContyGo", images: [{ url: `/contygo/compartir/${service.id}.jpg`, width: 1200, height: 630, alt: service.name }] },
  };
}

export default function AdPage({ params }: { params: { slug: string } }) {
  const service = findService(params.slug);
  if (!service) notFound();
  if (isBookedWithHenry(service.id) || !contractService(service.id)) redirect(getServiceGuideUrl(service.id)!);
  // `name`: the short one of the headline. The call window and the CRM keep the service's own name.
  return <OneFace service={{ id: service.id, name: adName(service), description: service.description, team: closesWithTeam(service.id) }} />;
}
