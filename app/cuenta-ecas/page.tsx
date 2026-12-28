/* ============================================================
   /cuenta-ecas — «Cómo crear y activar tu cuenta ECAS» (23-12-2026): la primera guía de la información gratuita.
   El tutorial en video (16:9 y su versión para celular), los pasos escritos y los enlaces oficiales de EOIR; y, para quien
   prefiera no hacerlo solo, un asesor de ContyGo por videollamada. El contenido vive en lib/cuenta-ecas.ts.
   ============================================================ */
import type { Metadata } from "next";
import { crmWaLink } from "@/lib/config";
import { whatsappEcasMessage } from "@/lib/contygo-api/messages";
import { ECAS_ABOUT, ECAS_FILM, ECAS_PATH, ECAS_TITLE } from "@/lib/cuenta-ecas";
import EcasGuide from "@/components/contygo/ecas/EcasGuide";

const title = `${ECAS_TITLE}: tutorial gratis en español · ContyGo`;
const description = `${ECAS_ABOUT} Video paso a paso, en español, y los enlaces oficiales de EOIR.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: ECAS_PATH },
  robots: { index: true, follow: true },
  openGraph: { title, description, url: ECAS_PATH, type: "article", locale: "es_US", siteName: "ContyGo", images: [{ url: "/contygo/ecas/compartir.jpg", width: 1200, height: 630, alt: ECAS_TITLE }], videos: [{ url: ECAS_FILM.wide, width: 1280, height: 720, type: "video/mp4" }] },
  twitter: { card: "summary_large_image", title, description, images: ["/contygo/ecas/compartir.jpg"] },
};

export default function EcasGuidePage() {
  return <EcasGuide helpHref={crmWaLink(whatsappEcasMessage())} />;
}
