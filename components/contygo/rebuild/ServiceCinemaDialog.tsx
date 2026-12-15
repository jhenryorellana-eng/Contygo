"use client";

import Image from "next/image";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { serviceVariants, type ContygoService } from "@/lib/contygo-catalog";
import type { AnswerValue } from "@/lib/contygo-api/types";
import { clearJourney, forgetEvaluation, newExternalRef, readEvaluation, readJourney, rememberEvaluation, saveJourney } from "@/lib/contygo-api/browser";
import { getContygoServiceUrl } from "@/lib/contygo";
import { crmWaLink, waLink } from "@/lib/config";
import { publicRef } from "@/lib/contygo-api/checkout";
import { whatsappLotteryMessage } from "@/lib/contygo-api/messages";
import { LOTTERY_GUIDE_PATH, LOTTERY_SERVICE } from "@/lib/agent/lottery-intake";
import { formatCents, planPriceCents, useServicePrices } from "@/lib/contygo-api/prices-client";
import { formatVideoDuration } from "@/lib/contygo-presentation";
import { CONTYGO_DELIVERABLES } from "@/lib/contygo-deliverables";
import { getRebuildPlatformFilm, getRebuildServiceFilm, PROVISIONAL_PLATFORM_FILM, type RebuildFilm } from "@/lib/contygo-rebuild-media";
import VisaJuvenilExperience, { type VisaIntakeSession } from "../juvenil/VisaJuvenilExperience";
import ContractCheckout from "../contract/ContractCheckout";
import ContractModeChooser, { type ChooserCopy } from "../contract/ContractModeChooser";
import ServiceVariantPicker from "../contract/ServiceVariantPicker";
import ContractClosingConcept from "../juvenil/PaperPlaneClosing";
import { useVisaVoice } from "../juvenil/useVisaVoice";
import { closingName, closingScript, closingToChat, closingVariant, useClosingSpeechWarmup } from "../juvenil/closingSpeech";
import type { VisaVisualTheme } from "../juvenil/BrandLiquidSurface";
import { LiquidGlow } from "../juvenil/ThinkingOverlay";
import JourneyBackdrop from "../juvenil/JourneyBackdrop";
import ServiceRoute from "./ServiceRoute";
import { flyDrawing } from "./flight";
import JourneyMap from "./JourneyMap";
import s from "./ServiceCinemaDialog.module.css";

type Stage = "service" | "platform" | "decision";
type Rect = { x: number; y: number; width: number; height: number };
/** Where the window opens from: the card the person touched and, if it has one, its drawing (which flies, 28-10-2026). */
export type ServiceOrigin = Rect & { art?: Rect & { src: string } };
type Origin = ServiceOrigin;
export type ServiceCinemaDialogProps = {
  service: ContygoService | null;
  origin: Origin | null;
  onClose: () => void;
  initialStage?: Stage;
  initialPlanName?: string;
  previewFilm?: RebuildFilm;
  /** Development preview only: start with a completed, entirely fictitious intake. */
  previewCompletedIntake?: boolean;
  /** Development preview only: open on the second film's closing with the Básico / Premium picker already open. */
  previewPicker?: boolean;
  /** Development preview only: open on the second film's closing, before «Revisar mi contrato» (the button opens the modal). */
  previewClosing?: boolean;
  visualTheme?: VisaVisualTheme;
};

const stages: { id: Stage; label: string }[] = [
  { id: "service", label: "Tu servicio" },
  { id: "platform", label: "Cómo funciona" },
  { id: "decision", label: "Para empezar" },
];

const DEBUG_COMPLETED_INTAKE: VisaIntakeSession = {
  watched: true,
  answers: {},
  messages: [{ id:1, role:"agent", text:"Gracias por compartir tus respuestas. Ya podemos dar el siguiente paso y conocer cómo te acompaña ContyGo." }],
  complete: false,
  field: "evidence",
};

function Arrow({ back = false }: { back?: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" style={back ? { transform: "rotate(180deg)" } : undefined}><path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function Mark() {
  return <svg viewBox="0 0 44 44" fill="none" aria-hidden="true"><path d="M20 26c-3 8-6 11-12 11" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /><path d="m10 18 11 12L37 8" stroke="#1dce64" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function Check() {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12 4 4L19 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function Film({ film, title, caption, onEnded, autoPlay = false, immersive = false, visualTheme = "lagoon" }: { film: RebuildFilm; title: string; caption: string; onEnded: () => void; autoPlay?: boolean; immersive?: boolean; visualTheme?: VisaVisualTheme }) {
  const video = useRef<HTMLVideoElement>(null);
  const filmScene = useRef<HTMLDivElement>(null);
  const filmTransition = useRef<gsap.core.Timeline | null>(null);
  const ending = useRef(false);
  const [failed, setFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [started, setStarted] = useState(false);
  const [playError, setPlayError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const captionId = useId();

  useLayoutEffect(() => {
    if (!immersive || !filmScene.current) return;
    const scene = filmScene.current;
    ending.current = false;
    const context = gsap.context(() => {
      // The preceding button has already opened this exact frame. Keep its
      // geometry and start at frame zero, without a second entrance animation.
    }, scene);
    return () => { filmTransition.current?.kill(); context.revert(); };
  }, [immersive, attempt]);

  useEffect(() => {
    const element = video.current;
    if (autoPlay && element) void element.play().catch(() => setPlayError(true));
    return () => { element?.pause(); };
  }, [attempt, autoPlay]);

  async function play() {
    const element = video.current;
    if (!element) return;
    setPlayError(false);
    try { await element.play(); }
    catch { if (video.current === element) setPlayError(true); }
  }

  function retry() {
    setFailed(false);
    setStarted(false);
    setPlayError(false);
    setAttempt(value => value + 1);
  }

  function finishFilm() {
    const scene = filmScene.current;
    if (!immersive || !scene) { onEnded(); return; }
    if (ending.current || scene.closest("dialog")?.hasAttribute("data-closing")) return;
    ending.current = true;
    setPlayError(false);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { onEnded(); return; }
    filmTransition.current = gsap.timeline({ onComplete: () => {
      if (filmScene.current && !filmScene.current.closest("dialog")?.hasAttribute("data-closing")) onEnded();
    } })
      .to(scene.querySelector("[data-film-frame]"), { opacity:0, scale:.91, y:-18, duration:.65, ease:"power3.inOut" }, 0)
      .fromTo(scene.querySelector("[data-film-sheet]"), { opacity:0, scale:.72, y:50, rotationZ:-12 }, { opacity:1, scale:1, y:0, rotationZ:-6, duration:.75, ease:"power3.out" }, .15)
      .to(scene.querySelector("[data-film-atmosphere]"), { opacity:.25, duration:.8, ease:"power2.inOut" }, 0);
  }

  if (immersive) return <div ref={filmScene} className={s.immersiveFilm}>
    <div className={s.filmAtmosphere} data-film-atmosphere aria-hidden="true">
      <div className={s.filmLightTop}><LiquidGlow className={s.filmLightSurface} intensity={.78} /></div>
      <div className={s.filmLightBottom}><LiquidGlow className={s.filmLightSurface} intensity={.9} /></div>
    </div>
    <div className={s.filmStage} data-film-frame>
      <video ref={video} key={attempt} src={film.src ?? undefined} poster={film.poster} autoPlay playsInline preload="auto" controls={false} controlsList="nodownload nofullscreen noremoteplayback" disablePictureInPicture disableRemotePlayback tabIndex={-1} aria-label={title} onPlay={()=>{setStarted(true);setPlayError(false);}} onEnded={finishFilm} onError={()=>setFailed(true)} onPause={event=>{if(!ending.current&&!event.currentTarget.ended&&!event.currentTarget.closest("dialog")?.hasAttribute("data-closing"))setPlayError(true);}} onContextMenu={event=>event.preventDefault()}/>
    </div>
    <div className={s.filmHandoff} data-film-sheet aria-hidden="true"><Image src="/contygo/brand/logo-light.png" alt="" width={3000} height={849}/><span/><span/><span/><Image className={s.handoffSymbol} src="/contygo/brand/symbol-light.png" alt="" width={1024} height={1024}/></div>
    {playError&&!failed&&<button className={s.filmResume} type="button" onClick={play}>{started?"Continuar vídeo":"Comenzar vídeo"}</button>}
    {failed&&<div className={s.filmFailure} role="status"><p>No se pudo cargar el vídeo.</p><button type="button" onClick={retry}>Reintentar vídeo</button></div>}
  </div>;

  return <figure className={s.film}>
    <div className={s.filmFrame} data-video={Boolean(film.src && !failed)}>
      {film.src && !failed ? <>
        <video
          key={attempt}
          ref={video}
          className={s.video}
          src={film.src}
          poster={film.poster}
          controls
          autoPlay={autoPlay}
          playsInline
          preload="none"
          aria-label={title}
          aria-describedby={captionId}
          onPlay={() => { setStarted(true); setPlayError(false); }}
          onEnded={onEnded}
          onError={() => setFailed(true)}
        >
          {film.captions && <track kind="captions" src={film.captions} srcLang="es" label="Español" default />}
        </video>
        {!started && <div className={s.playCover}>
          <button className={s.playButton} type="button" onClick={play} aria-label={`Reproducir: ${title}`}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 5 11 7-11 7V5Z" fill="currentColor" /></svg>
            <span>Ver vídeo</span>
          </button>
        </div>}
      </> : <>
        {!posterFailed && <Image className={s.poster} src={film.poster} alt="" fill sizes="(max-width: 700px) 95vw, 520px" onError={() => setPosterFailed(true)} />}
        <div className={s.posterShade} />
        <div className={s.posterContent}>
          <span className={s.posterBrand}><Mark /> ContyGo</span>
          <strong>{caption}</strong>
          <span className={s.previewLabel}>{failed ? "Vídeo no disponible" : "Vista previa · vídeo en preparación"}</span>
        </div>
      </>}
    </div>
    <figcaption id={captionId} className={s.filmCaption}>
      <span>{film.src && !failed ? `${formatVideoDuration(film.duration)} · ${title}` : "Puedes continuar y conocer todos los detalles."}</span>
      {film.src && !failed && <span>Controlas la reproducción</span>}
    </figcaption>
    {failed && <div className={s.mediaNotice} role="status"><p>No pudimos cargar el vídeo. Puedes reintentar o seguir con la información de esta página.</p><button type="button" onClick={retry}>Reintentar vídeo <Arrow /></button></div>}
    {playError && <p className={s.playError} role="status">La reproducción no pudo empezar. Pulsa el control de reproducción del vídeo o continúa al siguiente paso.</p>}
  </figure>;
}

/** «Ya conozco mi caso»: the call opens on the doubts, without the service's film or questions. */
/** Lotería de Visas (26-10-2026): the closing's two ways, instead of the contract's. */
const LOTTERY_WAYS: ChooserCopy = {
  title: "¿Cómo quieres inscribirte?",
  lead: "Lotería de Visas DV-2027. Hoy la inscripción está en pausa y sin fecha. Elige cómo prepararte.",
  self: { title: "Hazlo tú gratis", text: "Con nuestra guía dejas todo listo y, si abre, te inscribes tú mismo en el sitio oficial. Solo pagarías el dólar de la inscripción.", href: LOTTERY_GUIDE_PATH },
  advisor: { title: "Que ContyGo lo haga por ti", text: "Escríbenos por WhatsApp. Si la inscripción abre, revisamos tus fotos y tus datos, la enviamos y te entregamos tu número de confirmación." },
};
const fastSession = (): VisaIntakeSession => ({ watched: true, externalRef: newExternalRef(), answers: {}, messages: [], complete: false, field: null, quick: true });

/** A saved conversation worth resuming: the shape the guide keeps, with something already done. */
const resumableSession = (value: unknown): value is VisaIntakeSession => {
  const session = value as VisaIntakeSession | null;
  return Boolean(session && typeof session === "object" && session.answers && typeof session.answers === "object" && Array.isArray(session.messages)
    && typeof session.complete === "boolean" && (session.watched || session.messages.length > 0));
};

function OpenDialog({ service, origin, onClose, initialStage = "service", initialPlanName, previewFilm, previewCompletedIntake = false, previewPicker = false, previewClosing = false, visualTheme = "lagoon" }: Omit<ServiceCinemaDialogProps, "service"> & { service: ContygoService }) {
  const isVisa = service.id === "visa-juvenil";
  const completedPreview = process.env.NODE_ENV !== "production" && isVisa && previewCompletedIntake;
  const pickerPreview = process.env.NODE_ENV !== "production" && isVisa && (previewPicker || previewClosing);
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const closeCallback = useRef(onClose);
  closeCallback.current = onClose;
  const originRef = useRef(origin);
  const flight = useRef<(() => void) | null>(null);
  const animation = useRef<Animation | null>(null);
  const closing = useRef(false);
  const mounted = useRef(false);
  // Closed by mistake (the X, Escape)? The same tab picks the guide up where it was: conversation, stage and variant
  // (15-10-2026). Never in the development previews.
  // Development only: «?demo=chat» opens straight on the conversation, without the first film, to try the bot.
  const [chatPreview] = useState(() => process.env.NODE_ENV !== "production" && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("demo") === "chat");
  const resumable = !completedPreview && !pickerPreview && !previewFilm && !chatPreview;
  const [saved] = useState(() => {
    const journey = resumable ? readJourney<VisaIntakeSession>(service.id) : null;
    return journey && resumableSession(journey.session) ? journey : null;
  });
  const [resumed, setResumed] = useState(Boolean(saved));
  /** The evaluation is on this device (read back after each save): what the closing may say about it. */
  const [kept, setKept] = useState(false);
  // How the service starts: one route card (ServiceRoute, 29-10-2026) opens the full guide. The quick call (no first film;
  // only the evaluation questions, then the doubts, then the process film, 25-10-2026) is reached by a link from an ad
  // that already explains the service (?ruta=rapida), which skips the card.
  const [fromAd] = useState(() => resumable && !saved && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("ruta") === "rapida");
  const [path, setPath] = useState<"full" | "fast" | null>(() => !resumable ? "full" : saved ? (saved.session.quick ? "fast" : "full") : fromAd ? "fast" : null);
  /** A new conversation («Empezar de nuevo») mounts a fresh guide. */
  const [attempt, setAttempt] = useState(0);
  // A journey kept on the contract's form (from before the links were separated) comes back at the closing: the form is
  // no longer part of this link. Who needs a person keeps their card.
  const [stage, setStage] = useState<Stage>(pickerPreview ? "platform" : saved?.session.complete ? (saved.stage === "decision" && service.id !== LOTTERY_SERVICE && closingToChat(service.id, closingVariant(service.id, saved.session.priority, saved.session.asylum, saved.session.hearing, saved.session.eligible)) ? "platform" : saved.stage) : "service");
  const [visaSession, setVisaSession] = useState<VisaIntakeSession | null>(() => completedPreview || pickerPreview
    ? { ...DEBUG_COMPLETED_INTAKE, answers: { ...DEBUG_COMPLETED_INTAKE.answers }, messages: [...DEBUG_COMPLETED_INTAKE.messages], ...(pickerPreview ? { complete: true, field: null, displayName: "Ana" } : {}) }
    : chatPreview ? { watched: true, externalRef: newExternalRef(), answers: {}, messages: [], complete: false, field: null }
    : saved?.session ?? (fromAd ? fastSession() : null));
  const [visaPhase, setVisaPhase] = useState<"watch" | "packing" | "interview">(completedPreview || chatPreview || saved?.session.watched || fromAd ? "interview" : "watch");
  // Visa Juvenil: «Revisar mi contrato» first asks Básico or Premium; the contract is for the chosen one.
  const variants = useMemo(() => serviceVariants(service.id), [service.id]);
  const [picker, setPicker] = useState(false);
  /** «Revisar mi contrato» first asks how (20-10-2026): by oneself (the form) or with an advisor (the CRM's WhatsApp). */
  const [chooser, setChooser] = useState(false);
  const [contract, setContract] = useState<{ service: ContygoService; answers: Record<string, AnswerValue> } | null>(() => {
    const chosen = saved?.variant && serviceVariants(service.id).find(item => item.id === saved.variant!.serviceId);
    return chosen ? { service: chosen, answers: saved!.variant!.answers } : null;
  });
  const contractService = contract?.service ?? service;
  // This owner survives the chat -> film switch, retaining decoded personalized speech.
  const closingVoice=useVisaVoice();
  useClosingSpeechWarmup(closingVoice,(visaSession?.complete||visaSession?.displayName!==undefined)
    ?closingScript(closingName(visaSession?.displayName??""),service.id,closingVariant(service.id,visaSession?.priority,visaSession?.asylum,visaSession?.hearing,visaSession?.eligible),kept):null);
  const immersive = true;
  const previousStage = useRef(stage);
  const [planIndex, setPlanIndex] = useState(Math.max(0, service.plans.findIndex(plan => plan.name === initialPlanName)));
  const headingId = useId();
  const planName = useId();
  const stageIndex = stages.findIndex(item => item.id === stage);
  const isEvaluation = service.id === "evaluacion-asilo";
  // The local preview modes (never production) use the 6 s clip as the second film too, to reach the contract quickly.
  const platformFilm = process.env.NODE_ENV !== "production" && (previewFilm || completedPreview || pickerPreview) ? PROVISIONAL_PLATFORM_FILM : getRebuildPlatformFilm(service.id);
  /* The journey's map (28-10-2026): its stages and roughly how long is left. The service's film is a stage only when the
     person watches it; the questions, the data and the doubts are «Tu caso»; the second film and its closing, «Tu
     proceso». 09-12-2026 · Links separados: the contract is another link, so the map ends there (the owner: «la sección
     de los vídeos, al final ya no debe salir el tema del contrato»). Only the lottery keeps its last stage. */
  const firstFilm = getRebuildServiceFilm(service.id);
  /* 14-12-2026 · One film per service (lib/contygo-video3.ts). The owner: «ya no será vídeo, evaluación, vídeo y contrato;
     solo será vídeo, evaluación y contrato… este vídeo hace lo que hacían antes dos vídeos». A service without a second
     film has no «Tu proceso»: when its evaluation ends, the guide goes straight to its closing. */
  const secondFilm = Boolean(platformFilm.src);
  const journeySteps = [...(path === "full" && firstFilm.src ? [{ label: "Conoce el servicio", seconds: firstFilm.duration || 100 }] : []),
    { label: "Tu caso", seconds: 120 }, ...(secondFilm ? [{ label: "Tu proceso", seconds: (platformFilm.duration || 60) + 20 }] : []), ...(service.id === LOTTERY_SERVICE ? [{ label: "Tu contrato", seconds: 180 }] : [])];
  const caseStep = journeySteps.findIndex(step => step.label === "Tu caso"), processStep = journeySteps.findIndex(step => step.label === "Tu proceso");
  const journeyIndex = stage === "service" ? (visaPhase === "interview" ? caseStep : 0) : stage === "platform" ? (processStep < 0 ? caseStep : processStep) : journeySteps.length - 1;
  const minutesLeft = Math.ceil(journeySteps.slice(journeyIndex).reduce((sum, step) => sum + step.seconds, 0) / 60);
  const deliverables = CONTYGO_DELIVERABLES[service.id];
  // Prices are live (GET /catalog); the local list only gives the plan names. No price until the live one arrives.
  const prices = useServicePrices();
  const plans = service.plans.length ? service.plans : [{ name: "Servicio", price: service.price }];
  const priceOf = (plan: { name: string }) => { const cents = planPriceCents(prices, service.slug, plan.name, plans.length); return cents === null ? null : formatCents(cents); };
  const selectedPlan = plans[planIndex] ?? plans[0];
  const contractUrl = getContygoServiceUrl(service.id) ?? `https://contygo.app/servicios/${service.slug}`;
  const whatsappUrl = waLink(`Hola, quiero orientación sobre ${service.name}, plan ${selectedPlan.name}, en ContyGo.`);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    mounted.current = true;
    closing.current = false;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const body = document.body;
    const original = { overflow: body.style.overflow, position: body.style.position, top: body.style.top, left: body.style.left, width: body.style.width, paddingRight: body.style.paddingRight };
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const paddingRight = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;
    Object.assign(body.style, { overflow: "hidden", position: "fixed", top: `-${scrollY}px`, left: `-${scrollX}px`, width: "100%" });
    if (scrollbarWidth > 0) body.style.paddingRight = `${paddingRight + scrollbarWidth}px`;
    element.showModal();
    closeButton.current?.focus({ preventScroll: true });

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && typeof element.animate === "function") {
      const rect = element.getBoundingClientRect();
      const from = originRef.current;
      const transform = from && from.width > 0 && from.height > 0
        ? `translate(${from.x + from.width / 2 - rect.x - rect.width / 2}px, ${from.y + from.height / 2 - rect.y - rect.height / 2}px) scale(${from.width / rect.width}, ${from.height / rect.height})`
        : "translateY(20px) scale(.97)";
      const focalX = from ? Math.max(0, Math.min(100, (from.x + from.width / 2) / window.innerWidth * 100)) : 50;
      const focalY = from ? Math.max(0, Math.min(100, (from.y + from.height / 2) / window.innerHeight * 100)) : 55;
      animation.current = element.animate(immersive ? [
        { clipPath:`circle(0% at ${focalX}% ${focalY}%)`, opacity:.7 },
        { clipPath:`circle(150% at ${focalX}% ${focalY}%)`, opacity:1 },
      ] : [{ transform, opacity: .15, borderRadius: "28px" }, { transform: "translate(0, 0) scale(1)", opacity: 1 }], { duration: immersive ? 850 : 550, easing: "cubic-bezier(.76,0,.24,1)" });
      // The touched card's drawing flies to the head of «¿Cómo quieres empezar?» while the window opens.
      const art = from?.art;
      if (art) flight.current = flyDrawing(art, element, { layer: s.flightLayer, image: s.flyer });
    }

    return () => {
      mounted.current = false;
      animation.current?.cancel();
      flight.current?.();
      element.querySelector("video")?.pause();
      if (element.open) element.close();
      Object.assign(body.style, original);
      window.scrollTo({ left: scrollX, top: scrollY, behavior: "instant" });
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  // Everything done so far stays in this tab (sessionStorage) until the guide starts over.
  useEffect(() => {
    if (!resumable || !visaSession || (!visaSession.watched && !visaSession.messages.length)) return;
    saveJourney<VisaIntakeSession>({ serviceId: service.id, stage, session: visaSession, ...(contract ? { variant: { serviceId: contract.service.id, answers: contract.answers } } : {}) });
    /* What the person answered is also remembered on this device, without the conversation (09-12-2026: the video with
       its evaluation is one link and the contract another). The owner: «que pueda guardar la información del cliente,
       para cuando se le envíe el link de contrato el bot tenga toda esa información y solo pase al proceso del contrato».
       The service's contract link, opened another day, says hello again and goes straight to the contract. */
    if (Object.keys(visaSession.answers).length || visaSession.displayName?.trim() || visaSession.contact?.firstName) rememberEvaluation<VisaIntakeSession>(service.id, { ...visaSession, messages: [], question: null });
    // Read back, not assumed: the closing only says «Tus respuestas quedaron guardadas» when this browser really kept them.
    setKept(readEvaluation(service.id) !== null);
  }, [resumable, service.id, stage, visaSession, contract]);
  // «Seguimos donde lo dejaste» says it once, then gets out of the way.
  useEffect(() => {
    if (!resumed) return;
    const timer = window.setTimeout(() => setResumed(false), 12_000);
    return () => window.clearTimeout(timer);
  }, [resumed]);
  function startOver() {
    clearJourney(); forgetEvaluation(service.id);
    closingVoice.stop();
    dialog.current?.querySelector("video")?.pause();
    setResumed(false); setPicker(false); setChooser(false); setContract(null); setVisaSession(null); setVisaPhase("watch"); setStage("service"); setPath(null); setAttempt(count => count + 1);
  }
  function choosePath(next: "full" | "fast") {
    if (next === "fast") { setVisaSession(fastSession()); setVisaPhase("interview"); }
    setPath(next);
  }
  /** «Prefiero ver el vídeo del servicio» during the quick call: the full guide from its first film, keeping the answers
      already given (its interview goes on with the questions still missing). */
  function watchFilm() {
    setVisaSession(current => current ? { watched: false, externalRef: current.externalRef, answers: current.answers, messages: [], complete: false, field: null } : null);
    setVisaPhase("watch"); setPath("full"); setAttempt(count => count + 1);
  }

  // The picker preview opens only once this dialog is open, so the sheet sits above it. It starts where the button
  // leads now: «¿Cómo quieres crear tu contrato?» («por ti mismo» then opens Básico / Premium).
  useEffect(() => { if (pickerPreview && previewPicker) setChooser(true); }, [pickerPreview, previewPicker]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0, left: 0, behavior: "instant" });
    if (previousStage.current !== stage) heading.current?.focus({ preventScroll: true });
    previousStage.current = stage;
  }, [stage]);

  /* 09-12-2026 · Links separados, the owner's two flows. This link (the video and its evaluation) is sent by an advisor
     in their chat or by the bot of the social networks; when the person ends, they go back to THAT chat and are given
     the contract link («en la sección final de los vídeos debe decirle a los usuarios que deberían volver a responder a
     los asesores o al bot»). So the closing opens nothing: it asks to go back to the chat and write «Listo»
     (PaperPlaneClosing), and the contract link takes the contract up with what was answered here (remembered on this
     device, above). Only who needs a person reaches «decision», which shows their card. */
  const closingNeedsPerson = !closingToChat(service.id, closingVariant(service.id, visaSession?.priority, visaSession?.asylum, visaSession?.hearing, visaSession?.eligible));

  function changeStage(next: Stage) {
    if (closing.current || next === stage) return;
    if (next !== "service" && !visaSession?.complete) return;
    // The contract's form is not part of this link: «decision» is only the card of who needs a person (and the lottery's).
    if (next === "decision" && service.id !== LOTTERY_SERVICE && !closingNeedsPerson) return;
    dialog.current?.querySelector("video")?.pause();
    setStage(next);
  }

  function requestClose() {
    const element = dialog.current;
    if (!element || closing.current) return;
    closing.current = true;
    closingVoice.stop();
    element.setAttribute("data-closing", "true");
    element.querySelector("video")?.pause();
    const finish = () => {
      if (!mounted.current) return;
      if (element.open) element.close();
      closeCallback.current();
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof element.animate !== "function") { finish(); return; }
    const currentStyle = window.getComputedStyle(element);
    const transform = currentStyle.transform;
    const opacity = currentStyle.opacity;
    animation.current?.cancel();
    // A brief fade avoids shrinking toward an origin that may have moved after a resize.
    animation.current = element.animate([{ transform, opacity }, { transform: "translateY(10px) scale(.98)", opacity: 0 }], { duration: 220, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
    void animation.current.finished.then(finish).catch(() => {});
  }

  return <dialog
    ref={dialog}
    className={s.dialog}
    data-visa={isVisa}
    data-visual-theme={visualTheme}
    data-immersive={immersive}
    data-visa-phase={stage === "service" ? (path === null ? "start" : visaPhase) : stage}
    aria-labelledby={headingId}
    onPointerDown={()=>closingVoice.unlock()}
    onKeyDown={()=>closingVoice.unlock()}
    onCancel={event => { event.preventDefault(); requestClose(); }}
    onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) requestClose();
    }}
  >
    {immersive && <JourneyBackdrop />}
    <header className={s.header} data-immersive={immersive}>
      <span className={s.brand}><Mark />ContyGo</span>
      <span className={s.headerCaption}>{isVisa ? "Un paso a la vez, contigo." : "Un paso más cerca."}</span>
      <button ref={closeButton} className={s.close} type="button" aria-label="Cerrar y volver a los servicios" onClick={requestClose}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg></button>
    </header>
    {immersive && path !== null && stage !== "decision" && (secondFilm || stage !== "platform") && <JourneyMap steps={journeySteps.map(step => step.label)} current={journeyIndex} minutesLeft={minutesLeft} />}
    {resumed && <div className={s.resumeNotice} role="status">
      <span>{saved?.origin === "chat" ? "Tus respuestas del chat ya están aquí." : "Seguimos donde lo dejaste."}</span>
      <button type="button" onClick={startOver}>Empezar de nuevo</button>
      <button type="button" className={s.resumeDismiss} aria-label="Cerrar este aviso" onClick={() => setResumed(false)}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
    </div>}

    {!immersive && (isVisa ? <nav className={`${s.stepNav} ${s.visaStepNav}`} aria-label="Tu recorrido de Visa Juvenil"><ol>
      <li><span className={s.visaStep} data-current={stage === "service" && visaPhase !== "interview"} data-complete={visaSession?.watched}><span>{visaSession?.watched ? "✓" : "01"}</span>La guía</span></li>
      <li><span className={s.visaStep} data-current={stage === "service" && visaPhase === "interview"} data-complete={visaSession?.complete}><span>{visaSession?.complete ? "✓" : "02"}</span>Conversemos</span></li>
      <li><span className={s.visaStep} data-current={stage === "platform"} data-complete={stage === "decision"}><span>03</span>ContyGo</span></li>
      <li><span className={s.visaStep} data-current={stage === "decision"}><span>04</span>Tu plan</span></li>
    </ol></nav> : <nav className={s.stepNav} aria-label="Pasos de la presentación"><ol>{stages.map((item, index) => <li key={item.id}><button type="button" aria-current={stage === item.id ? "step" : undefined} onClick={() => changeStage(item.id)}><span>{String(index + 1).padStart(2, "0")}</span>{item.label}</button></li>)}</ol></nav>)}

    <div ref={scroller} className={s.scroller}>
      <div key={stage} className={s.stage} data-visa-service={isVisa && stage === "service"}>
        <div className={immersive ? s.visaAccessibleHeading : s.intro}>
          <span className={s.eyebrow}>{stage === "service" ? "Conoce tu servicio" : stage === "platform" ? "Tu proceso, en un solo lugar" : "Elige cómo dar el siguiente paso"}</span>
          <h2 id={headingId} ref={heading} tabIndex={-1}>{stage === "service" ? service.name : stage === "platform" ? "Así avanzas con ContyGo." : isVisa ? "Tu contrato, con todo claro." : "Empieza con todo claro."}</h2>
          {stage !== "service" && <p className={s.serviceContext}>{service.name}</p>}
        </div>

        {stage === "service" && path === null && <ServiceRoute serviceName={isVisa ? "Visa Juvenil" : service.name} art={`/contygo/v8/servicio-${service.id}.webp`} family={service.season ? "temporada" : service.category} filmSeconds={firstFilm.src ? firstFilm.duration || 100 : 0} filmCaptions={Boolean(firstFilm.captions)} processSeconds={secondFilm ? (platformFilm.duration || 60) + 20 : 0} lottery={service.id === LOTTERY_SERVICE} onStart={() => choosePath("full")} />}
        {stage === "service" && path !== null && <VisaJuvenilExperience key={attempt} onWatchFilm={path === "fast" ? watchFilm : undefined} serviceId={service.id} serviceName={isVisa ? "Visa Juvenil" : service.name} visualTheme={visualTheme} film={process.env.NODE_ENV !== "production" && previewFilm ? previewFilm : getRebuildServiceFilm(service.id)} nextFilm={platformFilm} initialSession={visaSession} onSessionChange={setVisaSession} onPhaseChange={setVisaPhase} onContinue={() => changeStage("platform")} replayCompletion={completedPreview} />}

        {stage === "platform" && <div className={s.closingConcept}><ContractClosingConcept key={service.id} autoPlay service={service} film={platformFilm} displayName={visaSession?.displayName} priority={visaSession?.priority} asylum={visaSession?.asylum} hearing={visaSession?.hearing} eligible={visaSession?.eligible} preparedVoice={closingVoice} skipFilm={!secondFilm || (process.env.NODE_ENV !== "production" && previewClosing)} evaluationSaved={kept} reference={visaSession?.externalRef ? publicRef(visaSession.externalRef) : null} onContract={service.id === LOTTERY_SERVICE ? () => setChooser(true) : closingNeedsPerson ? () => changeStage("decision") : undefined} /></div>}

        {/* El bot termina en la ficha: datos, código y firma en ContyGo (lib/contygo-api). */}
        {/* The chat's verdict is for the service it asked about; another variant is evaluated by contygo when contracting. */}
        {stage === "decision" && <ContractCheckout key={contractService.id} via="ficha-web" service={contractService} displayName={visaSession?.displayName} phone={visaSession?.phone} email={visaSession?.email} seed={visaSession?.contact} answers={contract?.answers ?? visaSession?.answers} eligible={contractService.id === service.id ? visaSession?.eligible ?? null : null} externalRef={visaSession?.externalRef} priority={visaSession?.priority} asylum={visaSession?.asylum} hearing={visaSession?.hearing} voice={closingVoice} onChangeService={variants.length > 1 && visaSession?.eligible !== false ? () => setPicker(true) : undefined} />}

        {stage === "decision" && !immersive && <>
          <div className={s.decisionGrid}>
            <section className={s.planPanel} aria-label="Planes y precios">
              <span className={s.eyebrow}>{isEvaluation ? "Tu evaluación" : "Tu servicio"}</span><h3>{service.name}</h3>
              {priceOf(selectedPlan) && <div className={s.price}><strong>{priceOf(selectedPlan)}</strong><span>USD</span></div>}
              <p className={s.priceNote}>{isEvaluation ? "Un intento de evaluación por pago." : "Honorarios del servicio. Revisa las tasas y el alcance en tu contrato."}</p>
              <fieldset className={s.plans}><legend>{plans.length > 1 ? "Elige el plan que quieres revisar" : "Plan disponible"}</legend>{plans.map((plan, index) => <label key={plan.name} className={s.plan} data-selected={planIndex === index}><input type="radio" name={planName} checked={planIndex === index} onChange={() => setPlanIndex(index)} /><span>{plan.name}</span>{priceOf(plan) && <strong>{priceOf(plan)}</strong>}</label>)}</fieldset>
              <p className={s.planNote}>{isEvaluation ? "Entra o crea tu cuenta en ContyGo para revisar el precio, las condiciones y el pago de tu evaluación." : "Entra o crea tu cuenta en ContyGo para revisar tu contrato, confirmar el plan y consultar las opciones de pago."}</p>
            </section>
            <div className={s.scope}>
              <section><span className={s.scopeLabel}>Incluido en el alcance</span><h3>{isEvaluation ? "El informe que recibes" : "Lo que preparamos para ti"}</h3><ul className={s.checkList}>{(deliverables?.outputs ?? service.includes).map(item => <li key={item}><Check /><span>{item}</span></li>)}</ul></section>
              <section className={s.exclusions}><h3>Ten en cuenta</h3><ul>{service.exclusions.map(item => <li key={item}>{item}</li>)}</ul></section>
              {deliverables && <details className={s.documents}><summary>{isEvaluation ? "Sobre los documentos de la evaluación" : "Qué documentos podrías necesitar"}<span aria-hidden="true">+</span></summary>{deliverables.documents.length > 0 && <ul>{deliverables.documents.map(item => <li key={item}>{item}</li>)}</ul>}<p>{deliverables.documentNote}</p></details>}
            </div>
          </div>
          <aside className={s.conditions}><span className={s.conditionsIcon}><Check /></span><div><h3>{isEvaluation ? "Revisa las condiciones antes de pagar." : "Garantía y condiciones, por escrito."}</h3><p>{isEvaluation ? "Consulta el alcance y las condiciones de pago, cancelación y reembolso de la evaluación. Cada pago incluye un intento y un informe PDF generado con IA. Si necesitas ayuda, contacta a Soporte en ContyGo." : "Revisa el alcance, cancelación y condiciones de reembolso en tu contrato. Si necesitas ayuda con nuestro proceso, puedes solicitar una revisión desde Soporte en ContyGo."}</p></div></aside>
        </>}
      </div>
    </div>

    {!immersive && <footer className={s.footer} data-decision={stage === "decision"}>
      <div className={s.footerMeta}>{stageIndex > 0 ? <button className={s.back} type="button" onClick={() => changeStage(stages[stageIndex - 1].id)}><Arrow back />Volver</button> : <span className={s.atYourPace}>A tu ritmo.</span>}<span className={s.stepCount}>{String(stageIndex + (isVisa ? 2 : 1)).padStart(2, "0")} / {isVisa ? "04" : "03"}</span></div>
      {stage === "decision" ? <div className={s.decisionActions}><a className={s.whatsapp} href={whatsappUrl} target="_blank" rel="noopener noreferrer">Hablar con un agente <Arrow /></a><a className={s.primary} href={contractUrl} target="_blank" rel="noopener noreferrer">{isEvaluation ? "Continuar con mi evaluación" : "Ir a mi contrato"}<Arrow /></a></div> : <button type="button" className={s.primary} onClick={() => changeStage(stage === "service" ? "platform" : "decision")}>{stage === "service" ? "Ver cómo funciona ContyGo" : "Ver opciones para empezar"}<Arrow /></button>}
    </footer>}
    {chooser && service.id === LOTTERY_SERVICE && <ContractModeChooser serviceName={service.name} copy={LOTTERY_WAYS}
      advisorHref={crmWaLink(whatsappLotteryMessage(visaSession?.displayName, visaSession?.externalRef ? publicRef(visaSession.externalRef) : null))}
      onSelf={() => setChooser(false)} onAdvisor={() => setChooser(false)} onClose={() => setChooser(false)} />}
    {picker && <ServiceVariantPicker variants={variants} answers={visaSession?.answers} current={stage === "decision" ? contractService.id : undefined} onClose={() => setPicker(false)} onChoose={(chosen, answers) => { setContract({ service: chosen, answers }); setPicker(false); changeStage("decision"); }} />}
  </dialog>;
}

export default function ServiceCinemaDialog(props: ServiceCinemaDialogProps) {
  return props.service ? <OpenDialog key={props.service.id} {...props} service={props.service} /> : null;
}
