"use client";

/* El vídeo de la Preparación de Audiencia, dentro de su ventana (14-12-2026). Este servicio no tiene guía ni
   evaluación: la persona elige su audiencia y reserva con Henry (HearingChooser). Su vídeo explica las dos
   preparaciones y termina en «elige tu audiencia y reserva tu hora», así que va encima de ellas, como una franja que
   no estorba: las dos audiencias siguen a la vista, y quien quiere verlo lo abre ahí mismo. No arranca solo. */
import { useRef, useState } from "react";
import { getRebuildServiceFilm } from "@/lib/contygo-rebuild-media";
import { formatVideoDuration } from "@/lib/contygo-presentation";
import s from "./HearingFilm.module.css";

export default function HearingFilm() {
  const film = getRebuildServiceFilm("preparacion-audiencia");
  const video = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);
  if (!film.src) return null;
  function play() {
    setOpen(true);
    // Started inside the tap itself: an iPhone only plays a film with sound that close to it.
    void video.current?.play().catch(() => {});
  }
  return <div className={s.film} data-open={open || undefined} data-hearing-film="">
    {!open && <button type="button" className={s.strip} onClick={play}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <span className={s.thumb}><img src={film.poster} alt="" width={1280} height={720} draggable={false} /><i aria-hidden="true"><svg viewBox="0 0 20 20" fill="currentColor"><path d="M6.8 4.7a.7.7 0 0 1 1.1-.6l8 5.3a.7.7 0 0 1 0 1.2l-8 5.3a.7.7 0 0 1-1.1-.6Z" /></svg></i></span>
      <span className={s.text}><strong>Mira cómo es la preparación</strong><span>Vídeo de {formatVideoDuration(film.duration)}, con subtítulos</span></span>
    </button>}
    <video ref={video} className={s.player} hidden={!open} src={film.src} poster={film.poster} preload="none" controls playsInline controlsList="nodownload noremoteplayback" disablePictureInPicture
      aria-label="Cómo es la Preparación de Audiencia con Henry Orellana">
      {film.captions && <track kind="captions" src={film.captions} srcLang="es" label="Español" default />}
    </video>
  </div>;
}
