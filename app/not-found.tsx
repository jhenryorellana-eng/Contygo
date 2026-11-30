import type { Metadata } from "next";
import BrandNotice from "@/components/BrandNotice";

export const metadata: Metadata = { title: "Página no encontrada · ContyGo", robots: { index: false, follow: false } };

/** An address that does not exist: the brand's own page, in Spanish, with a way back (before: Next's «404 | This page could not be found»). */
export default function NotFound() {
  return <BrandNotice title="Esta página no existe." detail="Puede que el enlace esté mal escrito o que la página haya cambiado de lugar. Tu trámite sigue aquí:" />;
}
