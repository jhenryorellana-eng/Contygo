"use client";

/* The tutorial's player. Two films of the same timeline: 16:9 for a wide screen and 9:16 for a phone («adaptar a móvil
   sin recortar campos», the brief). Which one is decided when the person presses play, so nothing is downloaded before.
   Subtitles are part of the picture in both. */
import { useRef, useState } from "react";
import { ECAS_FILM, ECAS_TITLE } from "@/lib/cuenta-ecas";
import s from "./EcasGuide.module.css";

const PHONE = "(max-width: 719px)";

export default function EcasPlayer() {
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [shape, setShape] = useState<"tall" | "wide" | null>(null);

  const start = () => {
    const node = video.current;
    if (!node) return;
    const tall = window.matchMedia(PHONE).matches;
    node.src = tall ? ECAS_FILM.tall : ECAS_FILM.wide;
    setShape(tall ? "tall" : "wide");
    void node.play().catch(() => { /* the controls are there: the person can press play again */ });
    // The phone film is taller than its cover: bring the whole of it into view once the box has grown.
    if (tall) requestAnimationFrame(() => box.current?.scrollIntoView({ block: "center", behavior: "smooth" }));
  };

  return (
    <div className={s.player} id="tutorial" ref={box} data-shape={shape ?? undefined}>
      <video ref={video} controls={shape !== null} playsInline preload="none" aria-label={`Tutorial: ${ECAS_TITLE}`} />
      {shape === null && (
        <button type="button" className={s.cover} onClick={start}>
          <picture>
            <source media={PHONE} srcSet={ECAS_FILM.posterTall} />
            <img src={ECAS_FILM.posterWide} alt="" width={1280} height={720} />
          </picture>
          <span className={s.play}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.6-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6Z" fill="currentColor" /></svg>
            <span>Ver tutorial<small>5 minutos, con voz y subtítulos</small></span>
          </span>
        </button>
      )}
      <noscript><a className={s.noscript} href={ECAS_FILM.wide}>Ver el tutorial en video</a></noscript>
    </div>
  );
}
