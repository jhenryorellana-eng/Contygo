"use client";

/* «Una sola cara» (04-12-2026): la segunda versión de la landing, en /empieza, a prueba junto a la actual. El dueño trajo
   de referencia una página de vídeo de ventas (una línea que llama a su público, un titular, UN vídeo, una prueba y UN
   botón) y pidió: «pensado en nuestro branding… después del video, cuando den click en el botón de acción, se abra
   nuestro modelo de bot, o sea, el agente que ayuda a crear el contrato… no borres el modelo actual… el video aún no lo
   tengo pero quiero que vayas creando el UI/UX».
   Lo que es de ContyGo y no de la referencia:
   · El hilo verde («verde = el siguiente paso») es el avance del vídeo: recorre el marco mientras se ve y, al terminar,
     baja hasta el botón y lo enciende. Al llegar a la página da una vuelta corta, para decir dónde se toca.
   · El botón abre el asistente de la portada (LandingChat, sin su botón de la esquina): escrito o con la asistente, y
     termina en el contrato. Es la única acción de la página.
   · Henry presenta: en escritorio, su foto entera a la izquierda con los trámites flotando en el espacio libre (nunca
     encima de él) y el contrato sobre su mano. En el celular está dentro del marco del vídeo, entero, señalando el «play».
   · La prueba es una cifra real: los casos terminados del registro si la página ya los tiene; si no, lo que el dueño
     confirmó (lib/contygo-claims.ts). Nunca una cifra inventada.
   El vídeo todavía no existe: FILM está vacío y el marco lo dice al tocarlo. Cuando llegue, su archivo va en FILM.
   En local hay un selector (abajo a la izquierda) con tres diseños y un vídeo de ejemplo de 6 s para sentir el recorrido.

   LANDING DE ADS (/empieza/<servicio>, 14-12-2026). El dueño trajo su cuadro «Flujo de ventas»: anuncio → «landing page
   con un vídeo corto» → dos botones según el servicio, y dijo cuál es: «la landing de ads que es la que está como landing
   única con la imagen y vídeo de Henry y luego el bot que les vende». Con `service`, esta misma cara es de UN servicio:
   · Visa Juvenil: «Quiero que me llamen ahora» y «Agendar una llamada». La cierra el equipo, por teléfono.
   · Los demás: «Hazlo tú mismo» (el asistente se abre aquí mismo, ya en ese servicio, hasta el contrato) y «Agendar una
     llamada».
   La llamada es telefónica («no será videollamada, debe de ser una llamada nada más») y sus horas son las del equipo en
   el CRM (CallSheet.tsx). El vídeo corto lo graba Henry: mientras no exista, el marco muestra su foto. */

import Image from "next/image";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import themeStyles from "../v6/ExperienceTheme.module.css";
import { openAssistant, readResume } from "../v7/assistantBus";
import type { ContygoService } from "@/lib/contygo-catalog";
import { CONTRACT_TIME } from "@/lib/agent/landing-chat-ui";
import type { CallMode } from "@/lib/contygo-llamadas";
import { CONTYGO_CLAIMS, UTAH_REGISTRY, isPublic } from "@/lib/contygo-claims";
import { getServiceGuideUrl } from "@/lib/contygo";
import s from "./OneFace.module.css";

// The assistant's code arrives after the page: the face paints first.
const LandingChat = dynamic(() => import("../v7/LandingChat"), { ssr: false });
// The call with the team: only the ADS landing of a service has it, and only when the person asks for it.
const CallSheet = dynamic(() => import("./CallSheet"), { ssr: false });

/** The ADS landing of one service. `team`: the team closes it by phone, so the page does not offer «Hazlo tú mismo». */
export type AdService = { id: string; name: string; description: string; team: boolean };

type Film = { src: string; poster?: string };
/** The owner's video. Not recorded yet (04-12-2026): when it is, its file goes in /public and its address here (16:9). */
const FILM: Film | null = null;
/** Local review only: six seconds of the platform's film stand in, to feel how the thread and the ending behave. */
const SAMPLE: Film = { src: "/contygo/hero-video-v2/01-elige-desktop.mp4", poster: "/contygo/hero-video-v2/01-elige-desktop.jpg" };
const DEV = process.env.NODE_ENV === "development";

const LOOKS = [{ key: "noche", label: "1 · Noche" }, { key: "papel", label: "2 · Papel" }, { key: "cine", label: "3 · Cine" }] as const;
type Look = typeof LOOKS[number]["key"];
const LOOK_KEY = "contygo.cara-diseno", SAMPLE_KEY = "contygo.cara-video";

/* The services float in the free space of Henry's photo, measured on the file (casos/henry-presenta.webp: he ends at 72 %
   of its width, his open hand at 60–70 % of its height). Places and sizes are fractions of the photo, so at any size
   nothing lands on him. `hand`: what he offers on his palm. */
const PIECES: { art: string; label: string; x: number; y: number; w: number; tilt: number; hand?: true }[] = [
  { art: "servicio-visa-juvenil", label: "Visa Juvenil", x: 50, y: 5, w: 19, tilt: -6 },
  { art: "categoria-asilo", label: "Asilo", x: 77, y: 19, w: 17, tilt: 6 },
  { art: "flujo-contrato", label: "Tu contrato", x: 58, y: 38, w: 21, tilt: -3, hand: true },
  { art: "servicio-permiso-de-trabajo", label: "Permiso de trabajo", x: 81, y: 60, w: 16, tilt: 7 },
  { art: "categoria-impuestos", label: "Impuestos o ITIN", x: 64, y: 79, w: 16, tilt: -5 },
];

/** The thread's way round the film (16:9, corners of 5 % of its width): it leaves from the middle of the bottom edge and
 *  comes back to it, where it drops to the button. */
const LOOP = "M80 90H8A8 8 0 0 1 0 82V8A8 8 0 0 1 8 0H152A8 8 0 0 1 160 8V82A8 8 0 0 1 152 90H80";

type Phase = "rest" | "silent" | "playing" | "paused" | "ended" | "soon";

const Play = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.2v13.6L19.5 12Z" fill="currentColor" /></svg>;
const Speaker = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 10v4h3l5 4V6l-5 4H4Z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />{on ? <path d="M16 9a4 4 0 0 1 0 6m2.5-9a8 8 0 0 1 0 12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /> : <path d="m16 9.5 5 5m0-5-5 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />}</svg>;
const Calendar = () => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="15" rx="3.5" stroke="currentColor" strokeWidth="1.9" /><path d="M3.5 10.5h17M8 3.5v4M16 3.5v4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /><path d="m9 15.2 2.1 2.1 4-4.3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Again = () => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

const claim = isPublic(CONTYGO_CLAIMS.clientsServed) ? CONTYGO_CLAIMS.clientsServed.text : null;

export default function OneFace({ service: ad }: { service?: AdService } = {}) {
  // One service: only its own piece, on Henry's hand.
  const pieces = ad ? [{ art: `servicio-${ad.id}`, label: ad.name, x: 58, y: 38, w: 21, tilt: -3, hand: true as const }] : PIECES;
  const [calling, setCalling] = useState<CallMode | null>(null);
  const [look, setLook] = useState<Look>("noche"), [sample, setSample] = useState(false), [panel, setPanel] = useState(false);
  const film = FILM ?? (DEV && sample ? SAMPLE : null);
  const video = useRef<HTMLVideoElement>(null), screen = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null), door = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<Phase>("rest"), [quiet, setQuiet] = useState(false);
  const [resume, setResume] = useState(false), [won, setWon] = useState<number | null>(null);
  const progress = (value: number) => screen.current?.style.setProperty("--p", String(value));

  // Local review: the design and the stand-in film chosen last time.
  useEffect(() => {
    if (!DEV) return;
    try {
      const saved = localStorage.getItem(LOOK_KEY);
      if (LOOKS.some(item => item.key === saved)) setLook(saved as Look);
      setSample(localStorage.getItem(SAMPLE_KEY) === "1");
    } catch { /* Private mode: the first design. */ }
  }, []);
  const choose = (next: Look) => { setLook(next); try { localStorage.setItem(LOOK_KEY, next); } catch { /* Not kept. */ } };
  const standIn = (on: boolean) => { setSample(on); try { localStorage.setItem(SAMPLE_KEY, on ? "1" : "0"); } catch { /* Not kept. */ } };

  // A contract left halfway on this phone: the button says so (the assistant offers to continue it).
  useEffect(() => { const saved = readResume(); setResume(Boolean(saved) && (!ad || saved?.serviceId === ad.id)); }, [ad?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // The proof: the cases finished, from the page's own register, when it has real figures (never the examples).
  useEffect(() => {
    let alive = true;
    fetch("/api/felicitaciones").then(reply => reply.ok ? reply.json() : null).then((body: { score?: { example?: boolean; totals?: { won?: number } } | null } | null) => {
      const total = body?.score && !body.score.example ? body.score.totals?.won : null;
      if (alive && typeof total === "number" && total > 0) setWon(total);
    }).catch(() => { /* The confirmed claim stays. */ });
    return () => { alive = false; };
  }, []);

  // A film arrives (or the local stand-in changes): it starts without sound where the browser allows it and the person
  // has not asked for less motion or less data. The first tap starts it again, with sound.
  useEffect(() => {
    setPhase("rest"); setQuiet(false); progress(0);
    const node = video.current;
    if (!film || !node) return;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saving || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    node.muted = true; node.loop = true;
    node.play().then(() => setPhase(current => current === "rest" ? "silent" : current)).catch(() => { /* It waits for the tap. */ });
  }, [film?.src]);
  // While the film is heard, the thread goes round its frame with it.
  useEffect(() => {
    if (phase !== "playing") return;
    let frame = 0;
    const tick = () => { const node = video.current; if (node?.duration) progress(Math.min(1, node.currentTime / node.duration)); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  function tap() {
    const node = video.current;
    // No film yet: the frame says so and sends the person to the button.
    if (!film || !node) { setPhase(current => current === "soon" ? "rest" : "soon"); return; }
    if (phase === "playing") { node.pause(); setPhase("paused"); return; }
    if (phase === "paused") { void node.play(); setPhase("playing"); return; }
    node.loop = false; node.muted = false; node.currentTime = 0; setQuiet(false); progress(0);
    void node.play(); setPhase("playing");
  }
  const mute = () => { const node = video.current; if (!node) return; node.muted = !node.muted; setQuiet(node.muted); };
  const ended = () => { if (phase !== "playing") return; progress(1); setPhase("ended"); };
  /** The page's one action: the assistant opens here. The film stops, so its sound never runs under her voice. */
  const hush = () => {
    const node = video.current;
    if (node && !node.paused) { node.pause(); setPhase(current => current === "playing" ? "paused" : current === "silent" ? "rest" : current); }
  };
  function start() {
    hush();
    // The assistant's screen opens out of the button itself.
    const box = door.current?.getBoundingClientRect();
    if (box) { host.current?.style.setProperty("--door-x", `${Math.round(box.left + box.width / 2)}px`); host.current?.style.setProperty("--door-y", `${Math.round(box.top + box.height / 2)}px`); }
    // On a service's page she already knows what the person came for.
    openAssistant(ad ? { serviceId: ad.id } : {});
  }
  /** The other way on: a phone call with the team, now or at an hour the person picks. */
  const call = (mode: CallMode) => { hush(); setCalling(mode); };
  const toService = (item: ContygoService) => { const url = getServiceGuideUrl(item.id); if (url) window.location.assign(url); };

  const done = phase === "ended" || phase === "soon";
  const tapLabel = !film ? "Ver el video de Henry" : phase === "playing" ? "Pausar el video" : phase === "paused" ? "Seguir viendo el video" : phase === "ended" ? "Ver el video otra vez" : "Ver el video con sonido";
  const dark = look !== "papel";

  return <div className={s.face} data-look={look} data-phase={phase} data-done={done || undefined} data-ad={ad ? (ad.team ? "team" : "self") : undefined}>
    <div className={s.first}>
      <p className={s.bar}><i aria-hidden="true" /><span><b>¿Eres inmigrante en Estados Unidos?</b> Esto es para ti</span><i aria-hidden="true" /></p>
      <main className={s.main}>
        {/* Desktop: Henry, whole, presents; the services float in the free space of his photo. */}
        <div className={s.scene}>
          <div className={s.figure}>
            <Image src="/contygo/casos/henry-presenta.webp" alt="Henry Orellana, consultor de inmigración registrado en Utah" width={1024} height={1280} sizes="(max-width:1099px) 1px, 52vw" />
            <ul>{pieces.map((piece, index) => <li key={piece.art} data-hand={piece.hand} style={{ "--x": `${piece.x}%`, "--y": `${piece.y}%`, "--w": `${piece.w}%`, "--tilt": `${piece.tilt}deg`, "--wait": `${index * -1.3}s` } as CSSProperties}>
              <Image src={`/contygo/v8/${piece.art}.webp`} alt="" width={512} height={512} sizes="(max-width:1099px) 1px, 180px" />
              <span>{piece.label}</span>
            </li>)}</ul>
          </div>
        </div>

        <section className={s.card} aria-labelledby="cara-titulo">
          <Image className={s.logo} src={`/contygo/brand/logo-${dark ? "dark" : "light"}.png`} alt="ContyGo" width={3000} height={849} sizes="120px" priority />
          <p className={s.kicker}>Mira este video antes de empezar</p>
          <h1 id="cara-titulo">{!ad ? <>Empieza tu trámite hoy: haz tu contrato tú mismo <em>en {CONTRACT_TIME}</em></>
            : ad.team ? <>{ad.name}: empieza hoy <em>con una llamada</em></>
            : <>{ad.name}: hazlo tú mismo <em>en {CONTRACT_TIME}</em></>}</h1>
          <p className={s.sub}>{ad ? ad.description : "Permiso de trabajo, asilo, visa juvenil y más. En español, desde tu celular."}</p>
          {!ad && <ul className={s.shelf} aria-hidden="true">{PIECES.filter(piece => !piece.hand).map(piece => <li key={piece.art}><Image src={`/contygo/v8/${piece.art}.webp`} alt="" width={512} height={512} sizes="54px" /></li>)}</ul>}

          <div className={s.screen} ref={screen}>
            <div className={s.film}>
              {film
                ? <video ref={video} key={film.src} src={film.src} poster={film.poster} playsInline preload="metadata" onEnded={ended} />
                : <div className={s.poster}>
                  <Image className={s.onPhone} src="/contygo/casos/henry-presenta.webp" alt="Henry Orellana" width={1024} height={1280} sizes="(max-width:1099px) 46vw, 1px" priority />
                  <Image className={s.onDesk} src="/contygo/casos/henry-cruzados.webp" alt="Henry Orellana" width={1024} height={1280} sizes="(max-width:1099px) 1px, 260px" />
                </div>}
              {phase === "rest" && <span className={s.invite} data-own={Boolean(film) || undefined}>
                <i className={s.playMark}><Play /></i>
                <strong>Mira cómo funciona</strong>
                {!film && <small>Henry te lo explica</small>}
              </span>}
              {phase === "silent" && <span className={s.hear}><Speaker on />Toca para oír</span>}
              {phase === "paused" && <span className={s.held}><i className={s.playMark}><Play /></i></span>}
              {done && <div className={s.after}>
                <strong>{phase === "soon" ? "El video llega muy pronto" : "Ahora te toca a ti"}</strong>
                <span>{ad ? (ad.team ? (phase === "soon" ? "Mientras tanto, pide tu llamada con los botones de abajo." : "Elige abajo: te llamamos ahora o a la hora que prefieras.") : (phase === "soon" ? "Mientras tanto, elige abajo cómo quieres empezar." : "Elige abajo: hazlo tú mismo o pide una llamada."))
                  : phase === "soon" ? "Mientras tanto, toca el botón verde: tu asistente ya puede atenderte." : "Toca el botón verde: tu asistente te acompaña hasta la firma."}</span>
              </div>}
              <button type="button" className={s.tap} onClick={tap} aria-label={tapLabel} />
              {(phase === "playing" || phase === "paused") && <button type="button" className={s.mute} onClick={mute} aria-pressed={quiet} aria-label={quiet ? "Activar el sonido" : "Quitar el sonido"}><Speaker on={!quiet} /></button>}
              {phase === "ended" && <button type="button" className={s.again} onClick={tap}><Again />Ver otra vez</button>}
              {DEV && !film && phase === "rest" && <span className={s.slot}>Aquí va tu video</span>}
            </div>
            <svg className={s.thread} viewBox="0 0 160 90" preserveAspectRatio="none" aria-hidden="true">
              <path className={s.track} d={LOOP} />
              <path className={s.lap} d={LOOP} pathLength={1} />
              <path className={s.live} d={LOOP} pathLength={1} />
            </svg>
          </div>
          <i className={s.drop} aria-hidden="true" />

          {ad ? <div className={s.pair}>
            {/* The green one is this service's first step: the call for what the team closes, the contract for the rest. */}
            <button ref={door} type="button" className={s.cta} onClick={ad.team ? () => call("now") : start}>
              <span className={s.node} aria-hidden="true"><svg viewBox="0 0 100 100"><path className={s.tail} pathLength={1} d="M43 67C35 81 31 89 15 89" /><path className={s.check} pathLength={1} d="M19 41 43 64 83 15" /></svg></span>
              <span className={s.ctaText}><strong>{ad.team ? "Quiero que me llamen ahora" : resume ? "Seguir con mi contrato" : "Hazlo tú mismo"}</strong><small>{ad.team ? "Un asesor te llama por teléfono" : `Tu contrato con tu asistente`}</small></span>
            </button>
            <button type="button" className={s.second} onClick={() => call("schedule")}>
              <span className={s.secondIcon} aria-hidden="true"><Calendar /></span>
              <span className={s.ctaText}><strong>Agendar una llamada</strong><small>Elige el día y la hora</small></span>
            </button>
          </div> : <button ref={door} type="button" className={s.cta} onClick={start}>
            <span className={s.node} aria-hidden="true"><svg viewBox="0 0 100 100"><path className={s.tail} pathLength={1} d="M43 67C35 81 31 89 15 89" /><path className={s.check} pathLength={1} d="M19 41 43 64 83 15" /></svg></span>
            <span className={s.ctaText}><strong>{resume ? "Seguir con mi contrato" : "Empezar mi contrato"}</strong><small>Con tu asistente, en {CONTRACT_TIME}</small></span>
          </button>}
          {(won || claim) && <p className={s.proof}><b>{won ? `${won} casos terminados` : claim}</b> con Henry Orellana</p>}
          <p className={s.note}>{!ad ? "Tu asistente se abre aquí mismo: tú eliges si hablas o escribes." : ad.team ? "Es una llamada por teléfono, en español." : "Firmas solo si estás de acuerdo."}</p>
        </section>
      </main>
    </div>

    <footer className={s.foot}>
      <p>Henry Orellana es consultor de inmigración registrado en Utah (Reg. 14304807-IC00). No es abogado y no puede dar asesoría legal ni realizar los servicios legales que realiza un abogado. El registro no constituye un aval del Estado de Utah. ContyGo ofrece asistencia administrativa y tecnológica, y no garantiza decisiones ni tiempos de las autoridades.</p>
      <nav aria-label="Legal"><a href="/terminos">Términos</a><a href="/privacidad">Privacidad</a><a href={UTAH_REGISTRY.publicRegister} target="_blank" rel="noopener noreferrer">Registro público de Utah</a><a href="/">Ver todos los servicios</a></nav>
      <small>© 2026 USA LATINO PRIME LLC · ContyGo es una marca de USA LATINO PRIME LLC, Highland, Utah</small>
    </footer>

    {/* The same assistant of the main page, without its corner button: this page's button is its door, and it takes the
        whole screen, one step at a time (`immersive`). Its answers stay on the light paper the contract was tested on. */}
    {!ad?.team && <div ref={host} className={`${s.host} ${themeStyles.surface}`} data-contygo-theme="light"><LandingChat hidden={false} raised={false} launcher={false} immersive onService={toService} /></div>}
    {ad && <CallSheet mode={calling} serviceId={ad.id} onMode={setCalling} onClose={() => setCalling(null)} />}

    {DEV && <div className={s.dev} data-open={panel || undefined}>
      {panel && <div>
        <p>Diseño (solo en local)</p>
        {LOOKS.map(item => <button key={item.key} type="button" aria-pressed={look === item.key} onClick={() => choose(item.key)}>{item.label}</button>)}
        <p>Video</p>
        <button type="button" aria-pressed={!sample} onClick={() => standIn(false)}>Aún no hay</button>
        <button type="button" aria-pressed={sample} onClick={() => standIn(true)}>De ejemplo (6 s)</button>
      </div>}
      <button type="button" onClick={() => setPanel(value => !value)} aria-expanded={panel}>{panel ? "Cerrar" : "Diseños"}</button>
    </div>}
  </div>;
}
