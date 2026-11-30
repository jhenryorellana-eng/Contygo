"use client";

/* ============================================================
   LP — Header fijo: vidrio sobre el hero, sólido al hacer scroll
   ============================================================ */
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { waRoute } from "@/lib/wa-route";
import { trackBrowser } from "@/lib/meta/pixel-client";
import { Ico } from "../icons";
import styles from "./LpHeader.module.css";

// The landing's own sections (26-11-2026: three of the old links pointed at sections that no longer exist).
const NAV = [
  { href: "/#servicios", label: "Servicios" },
  { href: "/#recorrido", label: "Cómo funciona" },
  { href: "/#plataforma", label: "La app" },
  { href: "/#casos", label: "Casos" },
];

export default function LpHeader({ cinematic = false }: { cinematic?: boolean }) {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={"lp-header" + (solid ? " is-solid" : "") + (cinematic ? ` ${styles.cinematic}` : "")}>
      <div className="lp-wrap lp-header__in">
        <Link href="/" className="lp-header__logo lp-header__logo--contygo" aria-label="ContyGo · Inicio">
          <Image src="/contygo/brand/logo-dark.png" alt="ContyGo" width={3000} height={849} sizes="132px" priority />
        </Link>
        <nav className="lp-nav" aria-label="Secciones">
          {NAV.map((n) => (
            <a key={n.href} href={n.href}>
              {n.label}
            </a>
          ))}
        </nav>
        {!cinematic && <a
          className="lp-header__wa"
          href={waRoute()}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackBrowser("Contact")}
        >
          {Ico.whatsapp}
          <span className="lp-header__wa-num">Escríbenos</span>
        </a>}
      </div>
    </header>
  );
}
