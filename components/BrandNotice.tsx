/* A whole-screen notice in the brand's colours for the moments when there is no page to show: an address that does not
   exist (app/not-found.tsx) and a failure while loading (app/error.tsx). Inline styles on purpose: it must look right
   even when a stylesheet or a script of the page is what failed. */
import type { ReactNode } from "react";
import { waLink } from "@/lib/config";

const NAVY = "#061B3D", GREEN = "#25D366", INK = "#061B3D";

export default function BrandNotice({ title, detail, children }: { title: string; detail: string; children?: ReactNode }) {
  return <main style={{ minHeight: "100dvh", background: NAVY, color: "#fff", display: "grid", placeItems: "center", padding: "32px 22px", fontFamily: "var(--font-contygo-body), system-ui, -apple-system, Segoe UI, Roboto, sans-serif", textAlign: "center" }}>
    <div style={{ width: "min(100%, 440px)", display: "grid", gap: 18, justifyItems: "center" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/contygo/brand/logo-dark.png" alt="ContyGo" width={150} height={42} style={{ width: 150, height: "auto" }} />
      <h1 style={{ margin: "10px 0 0", fontFamily: "var(--font-contygo-heading), system-ui, sans-serif", fontWeight: 800, fontSize: "clamp(26px, 7vw, 34px)", lineHeight: 1.12, letterSpacing: "-.01em" }}>{title}</h1>
      <p style={{ margin: 0, fontSize: 17, lineHeight: 1.5, color: "rgba(255,255,255,.78)" }}>{detail}</p>
      <div style={{ display: "grid", gap: 12, width: "100%", marginTop: 8 }}>
        {children}
        <a href="/" style={{ display: "block", padding: "15px 20px", borderRadius: 999, background: GREEN, color: INK, fontWeight: 800, fontSize: 17, textDecoration: "none" }}>Ir al inicio</a>
        <a href="/#servicios" style={{ display: "block", padding: "14px 20px", borderRadius: 999, border: "1.5px solid rgba(255,255,255,.34)", color: "#fff", fontWeight: 700, fontSize: 16, textDecoration: "none" }}>Ver todos los servicios</a>
        <a href={waLink("Hola, vengo de la web de ContyGo y necesito ayuda.")} target="_blank" rel="noopener noreferrer" style={{ color: "rgba(255,255,255,.78)", fontSize: 15, textDecoration: "underline", textUnderlineOffset: 3 }}>Escribirnos por WhatsApp</a>
      </div>
    </div>
  </main>;
}
