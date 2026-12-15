"use client";

/* La ventana de la Preparación de Audiencia en la página principal (08-12-2026). Ocupa el lugar de la guía del servicio
   (ServiceCinemaDialog) solo para este: ni preguntas, ni contrato. Su vídeo, para quien quiera verlo (HearingFilm,
   14-12-2026), una pregunta, las dos audiencias y, al
   tocar una, la agenda de Henry en Citas (HearingChooser). Se abre desde la tarjeta que se tocó, como las guías; en el
   celular es una hoja que sube desde abajo. Llega aquí la tarjeta del servicio, el cierre de la página, su link
   directo (/preparacion-de-audiencia, /audiencia) y «Ver el servicio completo» del asistente. */
import { useEffect, useRef } from "react";
import { HEARING_ASK } from "@/lib/contygo-citas";
import HearingChooser from "./HearingChooser";
import HearingFilm from "./HearingFilm";
import s from "./HearingDialog.module.css";

type Rect = { x: number; y: number; width: number; height: number };

export default function HearingDialog({ origin, onClose }: { origin?: Rect | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const from = useRef(origin ?? null), done = useRef(onClose);
  done.current = onClose;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    // The page behind stays where it was (a phone would scroll it under the sheet).
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const body = document.body, scrollX = window.scrollX, scrollY = window.scrollY;
    const original = { overflow: body.style.overflow, position: body.style.position, top: body.style.top, left: body.style.left, width: body.style.width, paddingRight: body.style.paddingRight };
    const scrollbar = window.innerWidth - document.documentElement.clientWidth, padding = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;
    Object.assign(body.style, { overflow: "hidden", position: "fixed", top: `-${scrollY}px`, left: `-${scrollX}px`, width: "100%" });
    if (scrollbar > 0) body.style.paddingRight = `${padding + scrollbar}px`;
    element.showModal();
    // The window itself takes the focus, not a button inside it: nothing looks chosen before the person chooses.
    element.focus({ preventScroll: true });

    let opening: Animation | null = null;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && typeof element.animate === "function") {
      const rect = element.getBoundingClientRect(), start = from.current;
      const sheet = window.matchMedia("(max-width: 760px)").matches;
      const transform = sheet || !start || start.width <= 0 || start.height <= 0 ? (sheet ? "translateY(100%)" : "translateY(20px) scale(.97)")
        : `translate(${start.x + start.width / 2 - rect.x - rect.width / 2}px, ${start.y + start.height / 2 - rect.y - rect.height / 2}px) scale(${start.width / rect.width}, ${start.height / rect.height})`;
      opening = element.animate([{ transform, opacity: sheet ? 1 : .15 }, { transform: "translate(0, 0) scale(1)", opacity: 1 }], { duration: sheet ? 420 : 480, easing: "cubic-bezier(.2,.9,.25,1)" });
    }
    return () => {
      opening?.cancel();
      if (element.open) element.close();
      Object.assign(body.style, original);
      window.scrollTo({ left: scrollX, top: scrollY, behavior: "instant" });
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  return <dialog ref={dialog} className={s.dialog} tabIndex={-1} aria-labelledby="audiencia-titulo" data-hearing-dialog=""
    onCancel={event => { event.preventDefault(); done.current(); }}
    // A tap on the dimmed page around the window closes it (the dialog's own box is the click's target only there).
    onClick={event => { if (event.target === event.currentTarget) done.current(); }}>
    <div className={s.sheet}>
      <header className={s.head}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.art} src="/contygo/v8/servicio-preparacion-audiencia.webp" alt="" width={512} height={512} draggable={false} />
        <div className={s.title}>
          <p>Preparación de Audiencia <span>con Henry Orellana</span></p>
          <h2 id="audiencia-titulo">{HEARING_ASK}</h2>
        </div>
        <button type="button" className={s.close} onClick={() => done.current()} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </button>
      </header>
      <div className={s.body}><HearingFilm /><HearingChooser medium="audiencia" /></div>
    </div>
  </dialog>;
}
