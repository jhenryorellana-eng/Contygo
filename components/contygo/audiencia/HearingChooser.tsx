"use client";

/* La Preparación de Audiencia, sin vídeos, preguntas ni contrato (08-12-2026). El dueño: «que vaya directo a separar en
   calendario una cita con Henry… solo las 2 etapas, un flujo rápido de elegir cuál de las 2 etapas y que separe la
   agenda con Henry y que vaya al pago con Zelle». La persona toca su audiencia y sigue en Citas con Henry
   (citas.contygo.app), que abre su calendario con esa preparación ya elegida, cobra y confirma.
   Las dos audiencias van en su orden, unidas por el hilo verde de la página: primero la preliminar, después la de
   mérito. El precio, los minutos y el próximo horario libre son los que da Citas en ese momento; sin su dato no se
   escribe ninguno (lib/contygo-citas.ts). Toda la tarjeta se toca.
   Se usa en la ventana de la página (HearingDialog) y, más apretado, dentro del asistente escrito y del de voz.
   Las dos audiencias se ven desde el principio, bajo el título «Escoge tu preparación» (el dueño, 09-12-2026: «ahora
   mismo el sistema está para que el cliente dé click y despliegue el servicio, eso no debería de ser, quiero que ya
   esté desplegado»). Cada tarjeta dice primero qué se juega ese día y después cómo es la audiencia y qué se hace con
   Henry (lib/contygo-citas.ts). Antes (08-12-2026) había que tocar un cuadro, «Audiencia de mérito», para verlas. */
import type { CSSProperties } from "react";
import { via } from "@/lib/config";
import { HEARING_HEADING, HEARING_HELP, HEARING_LEGAL, HEARING_STAGES, hearingBookingUrl, hearingMinutes, hearingPrice, hearingSlotLabel, type HearingStage } from "@/lib/contygo-citas";
import { useHearingBooking } from "./useHearingBooking";
import s from "./HearingChooser.module.css";

const Calendar = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3.2" /><path d="M8 3v4M16 3v4M3.5 10h17M8.2 14.6l2.4 2.4 5-5" /></svg>;
/** The court's scales, beside the heading over the two hearings. */
const Scales = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v16M7 20h10M5 7h14M5 7l-2.6 6a2.9 2.9 0 0 0 5.2 0L5 7ZM19 7l-2.6 6a2.9 2.9 0 0 0 5.2 0L19 7Z" /></svg>;
/** The last hearing has no number: a flag at the end of the road. */
const Flag = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 21V4M6 5h10.5l-2 3.5 2 3.5H6" /></svg>;
const Clock = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>;

/** The link to Citas, marked with the place on the landing it was tapped from; an address that cannot be read goes to the published site. */
function tagged(url: string | undefined, stage: HearingStage, medium: string): string {
  try { return via(url ?? hearingBookingUrl(stage), medium); } catch { return hearingBookingUrl(stage, undefined, medium); }
}

type Props = {
  /** Where on the landing this chooser is (utm_medium of the link to Citas): the page's window, the chat, the voice. */
  medium?: string;
  /** Inside the assistant: tighter, without the thread at its side. */
  compact?: boolean;
  /** Told just before the browser leaves for Citas. */
  onGo?: (stage: HearingStage) => void;
};

export default function HearingChooser({ medium = "audiencia", compact = false, onGo }: Props) {
  const { booking, settled } = useHearingBooking();
  const slot = booking.nextSlot ? hearingSlotLabel(booking.nextSlot) : null;
  return <div className={s.chooser} data-compact={compact || undefined} data-settled={settled || undefined}>
    <h3 className={s.heading} data-hearing-heading=""><span className={s.headingArt} aria-hidden="true"><Scales /></span>{HEARING_HEADING}</h3>
    {/* An ordered list: the second hearing comes before the final one. */}
    <ol className={s.stages}>{HEARING_STAGES.map((stage, index) => {
      const offer = booking.services.find(item => item.code === stage.code);
      const price = offer?.priceCents ? hearingPrice(offer.priceCents) : null;
      const url = tagged(offer?.url, stage.code, medium);
      // Each preparation lasts its own minutes (45 the second, 60 the final): what Citas says of this one.
      const minutes = hearingMinutes(booking, stage.code);
      const session = minutes ? `${minutes} minutos con Henry por Zoom` : "Una sesión con Henry por Zoom";
      return <li key={stage.code} style={{ "--n": index } as CSSProperties}>
        <a className={s.stage} href={url} data-stage={stage.code} onClick={() => onGo?.(stage.code)}
          aria-label={`${stage.name}, ${stage.nick}${price ? `, ${price}` : ""}. ${session}. Elegir día y hora con Henry`}>
          <span className={s.top}>
            <b className={s.ordinal} aria-hidden="true">{stage.ordinal ?? <Flag />}</b>
            <span className={s.name}><strong>{stage.name}</strong><em>{stage.nick}</em></span>
            {price ? <span className={s.price}>{price}</span> : !settled && <span className={s.pricePending} aria-hidden="true" />}
          </span>
          <strong className={s.stake}>{stage.stake}</strong>
          <span className={s.work}>{stage.work}</span>
          <span className={s.length}><Clock />{session}</span>
          <span className={s.go}><Calendar />Elegir día y hora</span>
        </a>
      </li>;
    })}</ol>
    <p className={s.help}>{HEARING_HELP}</p>
    <div className={s.after}>
      <p className={s.next}>Después eliges tu día y tu hora en la agenda de Henry{booking.zelle === false ? " y pagas ahí mismo." : " y pagas por Zelle."}</p>
      {slot && <p className={s.slot}>Próximo horario libre: <b>{slot}</b> <span>(en tu hora)</span></p>}
    </div>
    <p className={s.legal}>{HEARING_LEGAL}</p>
  </div>;
}
