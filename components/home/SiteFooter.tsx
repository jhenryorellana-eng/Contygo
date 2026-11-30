/* ============================================================
   LP — Footer
   ============================================================ */
import Image from "next/image";
import Link from "next/link";
import { VISIBLE_SERVICES } from "@/lib/contygo-catalog";
import { getServiceGuideUrl } from "@/lib/contygo";
import { Ico } from "../icons";
import WhatsAppLink from "../WhatsAppLink";

export default function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="lp-footer">
      <div className="lp-wrap lp-footer__in">
        <div className="lp-footer__brand">
          <span className="lp-footer__logo lp-footer__logo--contygo">
            <Image src="/contygo/brand/logo-dark.png" alt="ContyGo" width={3000} height={849} sizes="132px" />
          </span>
          <p>
            Preparamos tus documentos contigo y te acompañamos paso a paso desde una sola plataforma.
            ContyGo no es un despacho de abogados y no ofrece asesoría legal.
          </p>
        </div>
        <nav className="lp-footer__col" aria-label="Servicios">
          <h4>Servicios</h4>
          {VISIBLE_SERVICES.filter((s) => !s.free).slice(0, 5).map((s) => (
            <Link key={s.id} href={getServiceGuideUrl(s.id) ?? "/#servicios"}>
              {s.name}
            </Link>
          ))}
          <Link href="/#servicios">Ver todos los servicios</Link>
        </nav>
        <div className="lp-footer__col">
          <h4>Contacto</h4>
          <WhatsAppLink
            className="lp-footer__wa"
            message="Hola, quiero información sobre sus servicios migratorios."
          >
            {Ico.whatsapp} Escríbenos por WhatsApp
          </WhatsAppLink>
          <Link href="/califica">Cuéntanos cómo te fue</Link>
        </div>
      </div>
      <div className="lp-footer__bottom">
        <span>© {year} ContyGo, una marca de USA LATINO PRIME LLC. Todos los derechos reservados.</span>
        <span className="lp-footer__legal">
          <Link href="/terminos">Términos y Condiciones</Link>
          <Link href="/privacidad">Política de Privacidad</Link>
        </span>
      </div>
    </footer>
  );
}
