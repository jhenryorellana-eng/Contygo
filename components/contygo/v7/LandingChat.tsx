"use client";

/* El asistente de cierre de la portada (03-11-2026): abajo a la derecha. Entiende qué necesita la persona, le propone el
   servicio (hasta tres, con su escultura y su «desde»), le hace allí mismo las preguntas del recorrido de ese servicio
   (/api/agent/service-intake, las mismas de la guía: las de evaluación y las del guion de cada servicio) y termina
   siempre en dos caminos: crear su contrato por su cuenta —abre ese servicio directamente en el contrato con sus
   respuestas ya puestas— o que la atienda una persona por WhatsApp, con el servicio, sus respuestas en corto y la
   referencia. Después de cualquier respuesta suelta también ofrece al asesor: lo pone la pantalla, no la IA, así que
   está aunque el modelo falle.
   Diseño (03-11-2026, segunda versión): el hilo verde de la página sigue dentro del chat. Arriba marca los tres pasos
   (tu trámite, tus preguntas, tu contrato) y la conversación cuelga de él. El botón es el símbolo de ContyGo —el check
   con su cola— que se dibuja solo, como un nodo vivo del recorrido; en escritorio lleva al lado una línea que se escribe
   sola con los trámites. Las imágenes son la cinta verde del hero: una burbuja de diálogo y el contrato con su sello.
   El contrato, dentro (22-11-2026): el dueño quiere «un sistema de autocompletado de contrato» que la persona haga
   sola desde la web. «Llenar mi contrato aquí» ya no salta a otra pantalla: la ficha del contrato (la misma de la
   guía, ContractCheckout, con sus pasos, su voz, su código y su firma) se abre en la conversación con las respuestas
   ya puestas, y a su lado la hoja del contrato se va llenando sola (ContractSheet). Una duda a mitad del contrato se
   responde sin mover la ficha. Lo que quedó a medias se recuerda dos días en este aparato. También: los vídeos de
   cada servicio se ven aquí mismo, «Escuchar» lee las respuestas en voz alta (ChatVoice), se puede dictar donde el
   navegador lo permite, y la página lo abre con lo que la persona ya dijo (assistantBus). Los contratos hechos
   aquí viajan marcados (`utm_via=asistente-web`).
   En el celular es una hoja sobre la página; el botón sube por encima de la barra «Elige tu trámite» y del aviso de
   cookies, y se aparta mientras hay un servicio abierto. La conversación vive solo en esta pestaña. */
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { waLink, crmWaLink } from "@/lib/config";
import { VISIBLE_SERVICES, serviceVariants, type ContygoService } from "@/lib/contygo-catalog";
import { getRebuildPlatformFilm, getRebuildServiceFilm, type RebuildFilm } from "@/lib/contygo-rebuild-media";
import { formatVideoDuration } from "@/lib/contygo-presentation";
import { fromPriceLabel, useServicePrices } from "@/lib/contygo-api/prices-client";
import { clearJourney, forgetEvaluation, newExternalRef, publicRef, readEvaluation, readJourney, rememberEvaluation, saveJourney } from "@/lib/contygo-api/browser";
import { CONTRACT_TIME, CONTRACT_TIME_SHORT, LANDING_GREETING, LANDING_NEEDS, advisorMessage, closingMessage, type LandingNeed } from "@/lib/agent/landing-chat-ui";
import { answerLabel, withAnswer, type SummaryItem } from "@/lib/agent/answer-summary";
import type { IntakeQuestion } from "@/lib/agent/service-intake";
import type { VisaIntakeSession } from "../juvenil/VisaJuvenilExperience";
import { trackBrowser } from "@/lib/meta/pixel-client";
import type { ContractSnapshot } from "../contract/ContractCheckout";
import ContractSheet from "./ContractSheet";
import { ASSISTANT_EVENT, clearResume, readResume, saveResume, type AssistantAsk, type AssistantResume } from "./assistantBus";
import { contactDisplayName, readCallContact, type CallContact } from "@/lib/agent/live-call-config";
import { HEARING_ASK, HEARING_CHAT_LINE, isBookedWithHenry } from "@/lib/contygo-citas";
import { find, intakeTurn, needsPerson, spokenName, type Flow, type Outcome, type Seed, type Turn } from "./chat-flow";
import type { CallResult } from "./ChatCall";
// Preparación de Audiencia is not contracted here (08-12-2026): its two hearings, and from there Henry's calendar. (Small,
// and loaded with the chat: the conversation scrolls to it at its full height.)
import HearingChooser from "../audiencia/HearingChooser";
import s from "./LandingChat.module.css";

// The contract and the voice arrive only when the person reaches them: the page does not carry them.
const ContractCheckout = dynamic(() => import("../contract/ContractCheckout"), { ssr: false, loading: () => <p className={s.preparing} role="status">Preparando tu contrato…</p> });
const ChatVoice = dynamic(() => import("./ChatVoice"), { ssr: false });
// The assistant by voice (03-12-2026): the live line and its screen arrive when the person taps «Hablar».
const ChatCall = dynamic(() => import("./ChatCall"), { ssr: false, loading: () => <p className={s.preparing} role="status">Llamando a tu asistente…</p> });

type Props = { hidden: boolean; raised: boolean; onService: (item: ContygoService, element: HTMLElement) => void;
  /** `false`: no corner button. The page has its own door and opens the assistant itself (openAssistant): the one-screen
   *  version of the landing, /empieza, 04-12-2026. */
  launcher?: boolean;
  /** The whole screen, one step at a time (/empieza, 04-12-2026: «más sencillo, que el usuario sienta y comprenda qué debe
   *  hacer sin equivocarse… más inmersivo»). Above, on navy, the assistant: her picture, what she says and what to do now.
   *  Below, on paper, only this step's answers. The conversation's logic is the same; only what is on the screen changes. */
  immersive?: boolean;
  /** The page is this service's contract (/contrato/<servicio>, 09-12-2026: «el link estará "visa juvenil": el bot debe de
   *  saber que el usuario viene por el servicio de visa juvenil… y siga el proceso del contrato guiando al usuario»). The
   *  assistant IS the page: open from the start and with no way out; it does not ask which service nor offers others. It
   *  greets with this one, asks its questions and opens its contract. A person who comes from the service's guide with
   *  the evaluation done goes straight to the contract, with those answers. */
  serviceId?: string };
type Item =
  | { id: number; kind: "bot"; text: string; step?: string }
  | { id: number; kind: "user"; text: string }
  | { id: number; kind: "refine"; need: LandingNeed; picked?: string }
  | { id: number; kind: "services"; ids: string[] }
  | { id: number; kind: "advisor"; question?: string }
  | { id: number; kind: "close"; serviceId: string; ok: boolean; detail: string; outcome: Outcome; flow: Flow }
  /** The service's films, to watch here. */
  | { id: number; kind: "video"; serviceId: string }
  /** After a loose answer: the needs again, so the next step is the person's service and not a goodbye. */
  | { id: number; kind: "needs" }
  /** The contract itself, filled in here: the same form as the guide's (ContractCheckout), with the chat's answers in it. */
  | { id: number; kind: "contract"; serviceId: string; seed: Seed }
  /** Preparación de Audiencia (08-12-2026): no questions and no contract — the two hearings, each a link to Henry's calendar. */
  | { id: number; kind: "hearing" };
/** The browser's dictation, where it exists (Chrome, Safari): only what the chat uses of it. */
type Dictation = { lang: string; interimResults: boolean; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start(): void; stop(): void };
const dictation = (): (new () => Dictation) | null => { const w = window as unknown as { SpeechRecognition?: new () => Dictation; webkitSpeechRecognition?: new () => Dictation }; return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null; };
/** The films of a service that exist: what it is, and how it is done in the app. */
const filmsOf = (id: string) => [{ label: "El servicio", film: getRebuildServiceFilm(id) }, { label: "Cómo se hace en la app", film: getRebuildPlatformFilm(id) }].filter((item): item is { label: string; film: RebuildFilm & { src: string } } => Boolean(item.film.src) && !item.film.provisional);
type Draft = Item extends infer T ? T extends Item ? Omit<T, "id"> : never : never;

const TEASER_KEY = "contygo.chat-teaser";
const ERROR_TEXT = "Se me cortó la conexión. Una persona del equipo te responde ahora por WhatsApp.";
/** What the button writes beside itself on the first visit: what people come for, then the offer. */
const TYPED = ["¿Visa Juvenil?", "¿Apelación?", "¿Reforzar tu asilo?", "¿Permiso de trabajo?", `En ${CONTRACT_TIME}`];
/* The button (22-11-2026): «que llame más la atención, para que el usuario que entre sepa que puede hacer su contrato
   él mismo y en menos de 3 minutos». It now says so, on a green pill. Of three looks on the local page (the pill, the
   symbol as a small contract filling itself, the promise turning around the symbol like a seal) the owner chose the
   pill: «me gusta la 1». */
const Clock = () => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2.2" /><path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const STEPS = ["Tu trámite", "Tus preguntas", "Tu contrato"];
const art = (name: string) => `/contygo/chat/${name}.webp`;

const WhatsApp = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7c-1.5 0-2.9-.4-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.4-.4-.4-.5-.4h-.5a.9.9 0 0 0-.6.3 2.7 2.7 0 0 0-.8 2 4.6 4.6 0 0 0 1 2.5 10.6 10.6 0 0 0 4.1 3.6c1.5.6 2.1.7 2.9.6a2.4 2.4 0 0 0 1.6-1.1 2 2 0 0 0 .1-1.1c0-.1-.2-.2-.5-.3Z" /></svg>;
const Close = () => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
const Send = () => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12 20 4l-6 16-2.5-6.5L4 12Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" /></svg>;
const Arrow = () => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Restart = () => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Tick = () => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 12.5 4 4 8-9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Speaker = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 10v4h3l5 4V6l-5 4H4Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />{on ? <path d="M16 9a4 4 0 0 1 0 6m2.5-9a8 8 0 0 1 0 12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /> : <path d="m16.5 9.5 5 5m0-5-5 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />}</svg>;
const Mic = () => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.9" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>;
const Play = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5Z" fill="currentColor" /></svg>;

/** A service's films inside the chat: one at a time, with its captions; then, straight to its questions. */
function Films({ serviceId, onReady, disabled }: { serviceId: string; onReady: () => void; disabled: boolean }) {
  const films = filmsOf(serviceId), [at, setAt] = useState(0), current = films[at];
  if (!current) return null;
  return <div className={s.films}>
    {films.length > 1 && <div className={s.filmTabs} role="group" aria-label="Qué vídeo ver">{films.map((item, index) => <button key={item.label} type="button" aria-pressed={at === index} onClick={() => setAt(index)}>{item.label}{item.film.duration ? <small>{formatVideoDuration(item.film.duration)}</small> : null}</button>)}</div>}
    <video key={current.film.src} className={s.film} src={current.film.src} poster={current.film.poster} controls playsInline preload="none">{current.film.captions && <track kind="captions" src={current.film.captions} srcLang="es" label="Español" default />}</video>
    <button type="button" className={s.go} onClick={onReady} disabled={disabled}><span>Ya lo vi, quiero mi contrato</span><i aria-hidden="true"><Arrow /></i></button>
  </div>;
}


/** ContyGo's symbol, drawn: the tail of the «y» first, then the check. */
function Mark({ className }: { className?: string }) {
  return <svg className={`${s.mark} ${className ?? ""}`} viewBox="0 0 100 100" aria-hidden="true">
    <path className={s.markTail} pathLength={1} d="M43 67C35 81 31 89 15 89" />
    <path className={s.markCheck} pathLength={1} d="M19 41 43 64 83 15" />
  </svg>;
}

/** The line beside the button types what people come for, once, and stays on the offer. Without motion: the offer. */
function useTypedLine(active: boolean) {
  const [text, setText] = useState(TYPED[TYPED.length - 1]);
  useEffect(() => {
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let phrase = 0, chars = 0, deleting = false, timer = 0;
    const tick = () => {
      const target = TYPED[phrase];
      if (!deleting) {
        chars++;
        setText(target.slice(0, chars));
        if (chars === target.length) {
          if (phrase === TYPED.length - 1) return;
          deleting = true; timer = window.setTimeout(tick, 1100); return;
        }
        timer = window.setTimeout(tick, 48);
      } else {
        chars = Math.max(0, chars - 2);
        setText(target.slice(0, chars) || " ");
        if (!chars) { deleting = false; phrase++; }
        timer = window.setTimeout(tick, chars ? 22 : 240);
      }
    };
    setText(" ");
    timer = window.setTimeout(tick, 500);
    return () => window.clearTimeout(timer);
  }, [active]);
  return text;
}

/** A date is sent with its own button: the phone's wheels and the computer's day/month/year boxes change the value
 *  on the way to the real date, and sending on every change would send a date the person never chose. */
function DateAnswer({ bounds, onAnswer }: { bounds: { min?: string; max?: string }; onAnswer: (value: string) => void }) {
  const [value, setValue] = useState("");
  const valid = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(value) && (!bounds.min || value >= bounds.min) && (!bounds.max || value <= bounds.max);
  return <form className={s.dateAnswer} onSubmit={event => { event.preventDefault(); if (valid) onAnswer(value); }}>
    <input className={s.field} type="date" aria-label="Elige la fecha" value={value} {...bounds} onChange={event => setValue(event.target.value)} />
    <button type="submit" disabled={!valid}>Listo</button>
  </form>;
}

/** The person, as this device remembers them for a service: their answers, and what the guide knew of them. */
type Known = { flow: Flow; outcome: Outcome | null; firstName: string; who: NonNullable<Seed["who"]>; contact?: CallContact };
/** The guide's conversation as the assistant keeps it on the device: no messages, only what was answered. */
const keptSession = (flow: Flow, outcome: Outcome | null, person?: Pick<VisaIntakeSession, "displayName" | "phone" | "email" | "contact">): VisaIntakeSession => ({
  watched: true, quick: true, externalRef: flow.ref, answers: flow.answers, messages: [], complete: !flow.question && Boolean(outcome), field: flow.question?.id ?? null, summary: flow.summary,
  ...(outcome ? { eligible: outcome.eligible ?? null, ...(outcome.guidance ? { guidance: outcome.guidance } : {}), ...(outcome.priority ? { priority: outcome.priority } : {}), ...(outcome.asylum ? { asylum: outcome.asylum } : {}), ...(outcome.hearing ? { hearing: outcome.hearing } : {}) } : {}),
  ...(person?.displayName ? { displayName: person.displayName } : {}), ...(person?.phone ? { phone: person.phone } : {}), ...(person?.email ? { email: person.email } : {}), ...(person?.contact ? { contact: person.contact } : {}),
});

export default function LandingChat({ hidden, raised, onService, launcher: door = true, immersive = false, serviceId: ownId }: Props) {
  /** The service of the page, on a contract link: the only one this assistant talks about. */
  const own = ownId ? find(ownId) : undefined, ownName = own ? spokenName(own) : "";
  const [open, setOpen] = useState(Boolean(own));
  const [items, setItems] = useState<Item[]>([]);
  const [flow, setFlow] = useState<Flow | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  // First visit of the tab: the button calls once (the symbol drawn again, the typed line). Its float and beat are CSS.
  const [calling, setCalling] = useState(false);
  // How much of the screen the cookie notice takes from the bottom (0 when it is not there).
  const [banner, setBanner] = useState(0);
  // The welcome's pictures load only when the person reaches for the button (hover, touch, focus), not with the page.
  const [primed, setPrimed] = useState(false);
  const prime = () => setPrimed(true);
  const showArt = primed || open;
  const prices = useServicePrices();
  const typed = useTypedLine(calling);
  const nextId = useRef(1), panel = useRef<HTMLElement>(null), list = useRef<HTMLDivElement>(null), launcher = useRef<HTMLButtonElement>(null);
  /* The contract in the chat: what its form holds so far (for the sheet that fills itself). */
  const [snap, setSnap] = useState<ContractSnapshot | null>(null);
  // «Escuchar»: the assistant reads its messages aloud. Off until the person turns it on.
  const [listen, setListen] = useState(false);
  // The voice's bar: it takes the focus when the chat opens, once per visit, and a light calls to it for a while.
  const voiceBar = useRef<HTMLButtonElement>(null), called = useRef(false), [spot, setSpot] = useState(false);
  /* Once the voice is on, or the conversation has begun, the bar folds into a small button in the header (the owner:
     «que se repliegue a un botón más pequeño y que no ocupe espacio como está ahora»). It does not unfold again. */
  const [folded, setFolded] = useState(false), voicePill = useRef<HTMLButtonElement>(null);
  // Dictation: whether this browser has it, and whether it is listening now.
  const [canTalk, setCanTalk] = useState(false), [hearing, setHearing] = useState(false);
  const ear = useRef<Dictation | null>(null);
  // What was left unfinished on this device (two days): the welcome offers to go on.
  const [resume, setResume] = useState<AssistantResume<Seed, SummaryItem[]> | null>(null);
  // A doubt asked while the contract is open: its answer shows over the form, without moving it.
  const [aside, setAside] = useState<{ q: string; a: string } | null>(null);
  /* The assistant by voice (03-12-2026): «yo quería que este sistema esté en nuestro bot de la pantalla principal, donde
     se hace el contrato». One thread, said aloud: the service, its questions, the data, the contract — all in this panel.
     `callAudio`: the call's sound, made in the tap itself (a phone only lets sound begin from a touch). */
  const [voice, setVoice] = useState(false), [callStage, setCallStage] = useState<0 | 1 | 2>(0), [callFrom, setCallFrom] = useState<Flow | null>(null);
  /* The first thing the chat shows (03-12-2026: «apenas se abre debe de aparecer 2 opciones, hacerlo por escrito o acompañado
     con un asistente»). `written`: the person chose to write (or the page opened the chat with something to do). */
  const [written, setWritten] = useState(false);
  /* What this device already knows of the person for this page's service (09-12-2026): the evaluation done in the
     service's guide (its video link), or the questions begun here another day. The owner: «para cuando se le envíe el
     link de contrato el bot tenga toda esa información y solo pase al proceso del contrato». `flow.question`: the
     question where they stopped, if any is still missing; with none, `outcome` says the contract can be made. */
  const [known, setKnown] = useState<Known | null>(null);
  /** Looking up what the device remembers: the saved answers are checked again with the server (one request). */
  const [recalling, setRecalling] = useState(false);
  const callAudio = useRef<AudioContext | null>(null);
  // What the page asked for when it opened the chat (a need, a question, a service).
  const asked = useRef<AssistantAsk | null>(null), [askTurn, setAskTurn] = useState(0);

  const add = useCallback((...next: Draft[]) => setItems(current => [...current, ...next.map(item => ({ ...item, id: nextId.current++ }) as Item)]), []);

  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem(TEASER_KEY) === "1"; } catch { /* Private mode: it may call again. */ }
    if (seen) return;
    const timer = window.setTimeout(() => setCalling(true), 7000);
    return () => window.clearTimeout(timer);
  }, []);
  const quiet = useCallback(() => { setCalling(false); try { sessionStorage.setItem(TEASER_KEY, "1"); } catch { /* Not kept. */ } }, []);
  // The cookie notice sits at the bottom of the screen: the button waits above it.
  useEffect(() => {
    const check = () => { const notice = document.querySelector("[data-consent-banner]"); setBanner(notice ? Math.max(0, Math.round(window.innerHeight - notice.getBoundingClientRect().top)) : 0); };
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.body, { childList: true });
    window.addEventListener("resize", check);
    return () => { observer.disconnect(); window.removeEventListener("resize", check); };
  }, []);
  useEffect(() => { if (hidden) setOpen(false); }, [hidden]);
  useEffect(() => { if (!open) setVoice(false); }, [open]);
  useEffect(() => () => { void callAudio.current?.close().catch(() => undefined); }, []);
  useEffect(() => {
    if (!open || called.current) return;
    called.current = true;
    // (After the window has come in: a focus given earlier would scroll the page under it.)
    const focus = window.setTimeout(() => { if (voiceBar.current) { voiceBar.current.focus({ preventScroll: true }); setSpot(true); } }, 650);
    const rest = window.setTimeout(() => setSpot(false), 9000);
    return () => { window.clearTimeout(focus); window.clearTimeout(rest); };
  }, [open]);
  useEffect(() => {
    // (A contract of Preparación de Audiencia left unfinished before 08-12-2026 is not taken up again: it is booked with Henry now.)
    const saved = readResume<Seed, SummaryItem[]>();
    // (On a service's contract page, only that service's contract is taken up again; another one waits on its own page.)
    if (saved && isBookedWithHenry(saved.serviceId)) clearResume(); else setResume(saved && own && saved.serviceId !== own.id ? null : saved);
    setCanTalk(Boolean(dictation()));
    return () => ear.current?.stop();
    // (Once, as the page arrives: its service does not change.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The page opens the chat (the section «Dime qué necesitas», the button at the foot, an invitation).
  useEffect(() => {
    const onAsk = (event: Event) => { asked.current = (event as CustomEvent<AssistantAsk>).detail ?? {}; setPrimed(true); setOpen(true); setAskTurn(turn => turn + 1); };
    window.addEventListener(ASSISTANT_EVENT, onAsk);
    return () => window.removeEventListener(ASSISTANT_EVENT, onAsk);
  }, []);
  // Closed, the panel is out of reach of the keyboard and screen readers.
  useEffect(() => { if (panel.current) panel.current.inert = !open; }, [open]);
  // Each new message slides into view; the welcome stays at the top until the first one.
  useEffect(() => {
    const box = list.current;
    if (!box || !items.length) return;
    // One step at a time: each new step starts at its top.
    if (immersive) { box.scrollTo({ top: 0 }); return; }
    const last = box.querySelector<HTMLElement>("[data-last]");
    // Its place in the list by layout (offsetTop), not on screen: the entrance animation moves it while it plays.
    let top = 0;
    for (let node: HTMLElement | null = last; node && node !== box; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
    top = last ? top - 16 : box.scrollHeight;
    box.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, [items, busy, immersive]);
  useEffect(() => {
    if (!open) return;
    quiet();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !own) { setOpen(false); launcher.current?.focus(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, quiet, own]);

  const contact = () => { try { trackBrowser("Contact", { content_name: "chat-portada" }); } catch { /* Pixel off. */ } };
  const close = () => { setOpen(false); launcher.current?.focus(); };

  const askRef = useRef<(question: string) => Promise<void>>(async () => {});
  /** A question or a story in the person's words: the chat answers, proposes services and, always, a person. */
  async function ask(question: string) {
    const text = question.replace(/\s+/g, " ").trim().slice(0, 500);
    if (!text || busy) return;
    const history = items.flatMap((item, index) => {
      const next = items[index + 1];
      return item.kind === "user" && next?.kind === "bot" ? [{ q: item.text, a: next.text }] : [];
    }).slice(-4);
    // With the contract open, a doubt does not move the form: its answer shows over it.
    const duringContract = items.some(item => item.kind === "contract");
    if (!duringContract) add({ kind: "user", text });
    setDraft(""); setBusy(true);
    try {
      const response = await fetch("/api/agent/landing-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: text, history }) });
      const data = await response.json().catch(() => null) as { ok?: boolean; reply?: string; serviceIds?: string[] } | null;
      if (!response.ok || !data?.ok || !data.reply) throw new Error("no_reply");
      if (duringContract) { setAside({ q: text, a: data.reply }); return; }
      const ids = (data.serviceIds ?? []).filter(id => find(id));
      // Without a service to propose, the next step is still the person's own: which one is theirs.
      // (On a service's contract page the next step is always that contract: no other service is proposed.)
      add({ kind: "bot", text: data.reply }, ...(own ? [{ kind: "needs" as const }] : onlyHearing(ids) ? [{ kind: "hearing" as const }] : ids.length ? [{ kind: "services" as const, ids }] : [{ kind: "needs" as const }]), { kind: "advisor", question: text });
    } catch {
      if (duringContract) setAside({ q: text, a: ERROR_TEXT });
      else add({ kind: "bot", text: ERROR_TEXT }, { kind: "advisor", question: text });
    } finally { setBusy(false); }
  }

  askRef.current = ask;

  /** The service that is booked with Henry: the chat says so and shows its two hearings — no questions, no contract. */
  const hearingTurn = (): Draft[] => [{ kind: "bot", text: `${HEARING_CHAT_LINE} ${HEARING_ASK}` }, { kind: "hearing" }, { kind: "advisor" }];
  const onlyHearing = (ids: string[]) => ids.length === 1 && isBookedWithHenry(ids[0]);
  function chooseNeed(need: LandingNeed) {
    if (busy || flow) return;
    if (need.refine) { add({ kind: "user", text: need.label }, { kind: "refine", need }); return; }
    if (onlyHearing(need.ids)) { add({ kind: "user", text: need.label }, ...hearingTurn()); return; }
    add({ kind: "user", text: need.label }, { kind: "bot", text: need.ids.length === 1 ? "Este es tu servicio. Revisemos si calificas: son unas preguntas rápidas." : "Para eso tienes estos servicios. Elige el tuyo y revisamos si calificas." }, { kind: "services", ids: need.ids }, { kind: "advisor" });
  }
  function refine(item: Extract<Item, { kind: "refine" }>, step: { label: string; ids: string[] }) {
    if (item.picked || busy || flow) return;
    setItems(current => current.map(entry => entry.id === item.id ? { ...entry, picked: step.label } : entry));
    if (onlyHearing(step.ids)) { add({ kind: "user", text: step.label }, ...hearingTurn()); return; }
    add({ kind: "user", text: step.label }, { kind: "bot", text: step.ids.length === 1 ? "Para eso es este servicio. Revisemos si calificas: son unas preguntas rápidas." : "Para eso tienes estos servicios. Elige el tuyo y revisamos si calificas." }, { kind: "services", ids: step.ids }, { kind: "advisor" });
  }

  /* On a service's contract page only the questions that evaluate the case are asked (`quick`, the guide's «Ya conozco mi
     caso», 09-12-2026): the conversation of the service's script belongs to its video link, and what was answered there
     is not asked again here. Elsewhere, the whole script as always. */
  const turn = (serviceId: string, body: Record<string, unknown>) => intakeTurn(serviceId, own ? { ...body, quick: true } : body);
  /** What the server answered: the next question (or the same one, asked again), or the end with its two ways out. */
  function settle(serviceId: string, data: Turn, current: Flow, asked?: IntakeQuestion, first = false) {
    const repeated = Boolean(asked && data.question?.id === asked.id && !data.complete);
    const next: Flow = { ...current, answers: data.answers ?? current.answers, question: data.complete ? null : data.question, total: data.total ?? current.total, answered: data.answered ?? current.answered, retried: repeated };
    // What is answered stays on this device (09-12-2026): leaving and coming back does not start over, and the service's
    // contract link, opened another day, already has it.
    const keep = (outcome: Outcome | null) => rememberEvaluation<VisaIntakeSession>(serviceId, keptSession(next, outcome, known ? { ...known.who, contact: known.contact } : undefined));
    if (!data.complete && !data.escalate && data.question) {
      setFlow(next); keep(null);
      // The first question goes alone (the chat already said hello); the next ones keep the server's words: its «got it»,
      // its «say it again» or its answer to a doubt, before the question.
      const text = first ? data.question.text : data.message || data.question.text;
      add({ kind: "bot", text, step: next.total ? `Pregunta ${Math.min(next.answered + 1, next.total)} de ${next.total}` : undefined });
      return;
    }
    setFlow(null);
    const outcome: Outcome = { eligible: data.eligible, guidance: data.guidance, escalate: data.escalate, unavailableOnline: data.unavailableOnline, priority: data.priority, asylum: data.asylum, hearing: data.hearing };
    const ok = !needsPerson(outcome);
    keep(outcome);
    // On the service's contract page there is no «ya puedes» to tap: the last answer opens the contract.
    if (own && ok) { openContract(serviceId, { ref: next.ref, answers: next.answers, outcome, ...(known?.contact ? { contact: known.contact } : {}), ...(known ? { who: known.who } : {}) }, next.summary); return; }
    add({ kind: "close", serviceId, ok, outcome, flow: next,
      detail: ok ? "Lo revisas con calma antes de firmar: alcance, precio y condiciones."
        : data.guidance?.title ? `${data.guidance.title}. Una persona del equipo lo revisa contigo y te dice cómo seguir.`
        : "Una persona del equipo revisa tu caso contigo y te dice cómo seguir." });
  }
  async function startFlow(serviceId: string) {
    const service = find(serviceId);
    if (!service || busy || flow) return;
    if (isBookedWithHenry(serviceId)) { add({ kind: "user", text: `Reservar mi ${service.name}` }, ...hearingTurn()); return; }
    const fresh: Flow = { serviceId, ref: newExternalRef(), answers: {}, summary: [], question: null, answered: 0, total: 0, retried: false };
    add({ kind: "user", text: `Revisar si califico para ${service.name}` });
    setBusy(true);
    try {
      const data = await turn(serviceId, { answers: {} });
      if (data.total) add({ kind: "bot", text: `Perfecto. Son ${data.total === 1 ? "una pregunta rápida" : `${data.total} preguntas rápidas`} sobre ${service.name}. Toca tu respuesta o escríbela con tus palabras.` });
      settle(serviceId, data, fresh, undefined, true);
    } catch { add({ kind: "bot", text: ERROR_TEXT }, { kind: "advisor" }); }
    finally { setBusy(false); }
  }
  async function answer(value: unknown, typedAnswer?: string) {
    const current = flow, question = current?.question;
    if (!current || !question || busy) return;
    add({ kind: "user", text: typedAnswer ?? answerLabel(question, value) ?? String(value) });
    setBusy(true);
    try {
      const data = await turn(current.serviceId, { answers: current.answers, field: question.id, answer: typedAnswer ?? value, ...(current.retried ? { retried: true } : {}) });
      // The summary keeps what the server took as the answer, in words (a typed «sí, vive aquí» becomes «Sí»).
      const taken = data.answers?.[question.id];
      const summary = taken !== undefined && (data.question?.id !== question.id || data.complete) ? withAnswer(current.summary, question, taken) : current.summary;
      settle(current.serviceId, data, { ...current, summary }, question);
    } catch { add({ kind: "bot", text: ERROR_TEXT }, { kind: "advisor" }); setFlow(null); }
    finally { setBusy(false); }
  }

  /** The contract opens here, in the chat, with what the person already answered. It is remembered on this device. */
  function openContract(serviceId: string, seed: Seed, summary: SummaryItem[]) {
    setSnap(null); setAside(null); setFlow(null);
    setItems(current => [...current.filter(item => item.kind !== "contract"), { id: nextId.current++, kind: "contract", serviceId, seed }]);
    saveResume({ serviceId, seed, summary }); setResume(null);
  }
  /** «Llenar mi contrato aquí». A service with two versions (its picker lives in the guide) still opens there. */
  function toContract(item: Extract<Item, { kind: "close" }>, element: HTMLElement) {
    const service = find(item.serviceId);
    if (!service) return;
    const { outcome } = item;
    if (serviceVariants(service.id).length <= 1) { openContract(service.id, { ref: item.flow.ref, answers: item.flow.answers, outcome }, item.flow.summary); return; }
    const session: VisaIntakeSession = { watched: true, quick: true, externalRef: item.flow.ref, answers: item.flow.answers, messages: [], complete: true, field: null, doubtsDone: true,
      eligible: outcome.eligible ?? null, summary: item.flow.summary,
      ...(outcome.guidance ? { guidance: outcome.guidance } : {}), ...(outcome.priority ? { priority: outcome.priority } : {}),
      ...(outcome.asylum ? { asylum: outcome.asylum } : {}), ...(outcome.hearing ? { hearing: outcome.hearing } : {}) };
    saveJourney<VisaIntakeSession>({ serviceId: service.id, stage: "decision", session, origin: "chat" });
    setOpen(false);
    onService(service, element);
  }
  /** «Hablar»: the call opens here. Questions already under way in writing go on by voice, from the same one. */
  function startVoice() {
    if (busy || voice || items.some(item => item.kind === "contract")) return;
    try {
      const Audio = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Audio && (!callAudio.current || callAudio.current.state === "closed")) callAudio.current = new Audio();
      void callAudio.current?.resume();
    } catch { callAudio.current = null; }
    ear.current?.stop(); setListen(false); setSpot(false);
    // (Someone this device remembers: the call takes their evaluation up — the question still missing, or straight the contract.)
    const from = flow?.question ? flow : known ? known.flow : null;
    setCallFrom(from); setFlow(null); setCallStage(from?.question ? 1 : from ? 2 : 0); setSnap(null); setVoice(true);
  }
  /** The answers send the case to a person: the same end as in writing. */
  function callToPerson({ serviceId, flow: done, outcome }: Omit<CallResult, "contact">) {
    setVoice(false); setWritten(true);
    add({ kind: "close", serviceId, ok: false, outcome, flow: done, detail: outcome.guidance?.title ? `${outcome.guidance.title}. Una persona del equipo lo revisa contigo y te dice cómo seguir.` : "Una persona del equipo revisa tu caso contigo y te dice cómo seguir." });
  }
  /** «Seguir por escrito», or the line did not open: the conversation goes on written, from the same question. */
  function callToWriting(pending: Flow | null, reason?: "microphone" | "line", done?: CallResult) {
    setVoice(false); setWritten(true);
    const why = reason === "microphone" ? "No pude usar tu micrófono. Sigamos por escrito." : reason === "line" ? "Se cortó la llamada, pero seguimos por aquí." : "";
    // The questions were already answered (in the call, or before it): the contract goes on here, with what was said.
    if (done && !needsPerson(done.outcome)) { openContract(done.serviceId, { ref: done.flow.ref, answers: done.flow.answers, outcome: done.outcome, ...(Object.keys(done.contact).length ? { contact: done.contact } : {}), ...(known ? { who: known.who } : {}) }, done.flow.summary); return; }
    if (pending?.question) { setFlow(pending); add({ kind: "bot", text: `${why ? `${why} ` : ""}${pending.question.text}`, step: pending.total ? `Pregunta ${Math.min(pending.answered + 1, pending.total)} de ${pending.total}` : undefined }); }
    else if (own) { if (why) add({ kind: "bot", text: why }); void startFlow(own.id); }
    else if (why) add({ kind: "bot", text: `${why} Cuéntame qué necesitas o elige tu trámite.` }, { kind: "needs" });
  }
  function restart() {
    if (busy) return;
    setVoice(false); setWritten(false);
    setFlow(null); setItems([]); setDraft(""); setSnap(null); setAside(null); clearResume(); setResume(null);
    // (The evaluation brought from the service's guide is let go too, and what this device remembered of it: «de nuevo»
    // is from the first question.)
    if (own) { clearJourney(); forgetEvaluation(own.id); setKnown(null); }
    list.current?.scrollTo({ top: 0, behavior: "smooth" });
  }

  /** Dictation into the box: the person reads what was heard and sends it. A second tap stops it. */
  function talk() {
    const Hear = dictation();
    if (!Hear) return;
    if (ear.current) { ear.current.stop(); return; }
    const hear = new Hear();
    hear.lang = "es-US"; hear.interimResults = true;
    hear.onresult = event => setDraft(Array.from(event.results, result => result[0].transcript).join(" ").replace(/\s+/g, " ").trim().slice(0, 500));
    hear.onend = hear.onerror = () => { ear.current = null; setHearing(false); };
    ear.current = hear; setHearing(true);
    try { hear.start(); } catch { ear.current = null; setHearing(false); }
  }
  // The bar folds: the focus it had goes to the small button that takes its place.
  const started = items.length > 0;
  useEffect(() => {
    if (folded || (!listen && !started)) return;
    const held = document.activeElement === voiceBar.current;
    setFolded(true); setSpot(false);
    if (held) window.setTimeout(() => voicePill.current?.focus({ preventScroll: true }), 0);
  }, [folded, listen, started]);
  // What the page asked for, once the chat is open.
  useEffect(() => {
    const ask = asked.current;
    if (!ask || !open) return;
    asked.current = null;
    if (ask.listen || ask.serviceId || ask.need || ask.question || ask.talk) setWritten(true);
    if (ask.listen) setListen(true);
    if (ask.serviceId) void startFlow(ask.serviceId);
    else if (ask.need) { const need = LANDING_NEEDS.find(item => item.label === ask.need); if (need) chooseNeed(need); }
    else if (ask.question) void askRef.current(ask.question);
    if (ask.talk) talk();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askTurn, open]);
  /* A service's contract page (09-12-2026: the video and its evaluation are one link, the contract another), opened by
     someone who already answered that service's questions: in its guide a moment ago (this tab), in its guide another
     day, or here. Nothing is asked twice. The saved answers are checked again with the server — a date that has passed
     changes what the platform decides, and a question added since is the only one asked — and then the first screen
     says hello again and offers the two ways straight to the contract (or the same end with a person the guide would
     have given). */
  const arrived = useRef(false);
  useEffect(() => {
    if (!own || arrived.current) return;
    arrived.current = true;
    // (Something to go on: an answer, or at least who the person is.)
    const answered = (session?: VisaIntakeSession | null): session is VisaIntakeSession => Boolean(session && session.answers && typeof session.answers === "object" && !Array.isArray(session.answers)
      && (Object.keys(session.answers).length || session.displayName?.trim() || session.contact?.firstName));
    const tab = readJourney<VisaIntakeSession>(own.id)?.session, kept = readEvaluation<VisaIntakeSession>(own.id)?.session;
    // (The guide just left in this tab comes first; otherwise what the device remembers.)
    const session = answered(tab) ? tab : answered(kept) ? kept : null;
    if (!session) return;
    const serviceId = own.id, ref = session.externalRef ?? newExternalRef(), summary = Array.isArray(session.summary) ? session.summary : [];
    const who = { displayName: session.displayName, phone: session.phone, email: session.email };
    // What the guide's call took down, or what its written form knew: checked field by field, like anything said in a call.
    const first = (session.contact?.firstName ?? session.displayName?.trim().split(/\s+/)[0] ?? "").slice(0, 32);
    const contact = session.contact ?? readCallContact({ nombre: first, telefono: session.phone ?? "", correo: session.email ?? "", correo_confirmado: true }).contact;
    const person = { firstName: contact.firstName ?? "", who, ...(Object.keys(contact).length ? { contact } : {}) };
    const saved: Outcome = { eligible: session.eligible, guidance: session.guidance, escalate: session.escalate, unavailableOnline: session.unavailableOnline, priority: session.priority, asylum: session.asylum, hearing: session.hearing };
    const settleKnown = (flow: Flow, outcome: Outcome | null) => {
      if (outcome && needsPerson(outcome)) {
        setWritten(true);
        add({ kind: "close", serviceId, ok: false, outcome, flow,
          detail: outcome.guidance?.title ? `${outcome.guidance.title}. Una persona del equipo lo revisa contigo y te dice cómo seguir.` : "Una persona del equipo revisa tu caso contigo y te dice cómo seguir." });
        return;
      }
      setKnown({ flow, outcome, ...person });
    };
    setRecalling(true);
    // (Only the questions that evaluate the case count here: the guide may have asked its whole script, or — by its quick
    // way, or when its time ran out — just those.)
    intakeTurn(serviceId, { answers: session.answers, quick: true }).then(data => {
      const done = Boolean(data.complete || data.escalate || !data.question), answers = data.answers ?? session.answers;
      const flow: Flow = { serviceId, ref, answers, summary, question: done ? null : data.question, answered: data.answered ?? summary.length, total: data.total ?? summary.length, retried: false };
      settleKnown(flow, done ? { eligible: data.eligible, guidance: data.guidance, escalate: data.escalate, unavailableOnline: data.unavailableOnline, priority: data.priority, asylum: data.asylum, hearing: data.hearing } : null);
    }).catch(() => {
      // Without the server's word, a finished evaluation still opens the contract (which checks it again before anything
      // is created); an unfinished one starts over.
      if (session.complete) settleKnown({ serviceId, ref, answers: session.answers, summary, question: null, answered: summary.length, total: summary.length, retried: false }, saved);
    }).finally(() => setRecalling(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /** The two ways of the first screen, for someone this device remembers: the question still missing, or the contract. */
  function goOnWritten() {
    if (!known || busy) return;
    setWritten(true);
    const { flow: kept, outcome } = known;
    if (kept.question) {
      const left = Math.max(1, (kept.total || 1) - kept.answered);
      setFlow(kept);
      add({ kind: "bot", text: `${left === 1 ? "Solo falta una pregunta" : `Solo faltan ${left} preguntas`}. ${kept.question.text}`, step: kept.total ? `Pregunta ${Math.min(kept.answered + 1, kept.total)} de ${kept.total}` : undefined });
      return;
    }
    if (outcome) openContract(kept.serviceId, { ref: kept.ref, answers: kept.answers, outcome, ...(known.contact ? { contact: known.contact } : {}), who: known.who }, kept.summary);
  }
  /** «¿No eres Ana?»: another person holds this device. What it remembered goes, and the page starts clean. */
  function forgetPerson() {
    if (!own) return;
    clearJourney(); forgetEvaluation(own.id); clearResume(); setResume(null); setKnown(null);
  }
  // The form says what it holds: the sheet shows it; done, there is nothing left to resume; a name, the welcome uses it.
  const onProgress = useCallback((next: ContractSnapshot) => setSnap(next), []);
  const firstName = snap?.firstName ?? "", finished = snap?.stage === "done";
  useEffect(() => {
    // (Signed: the device forgets the evaluation as well — the contract is made.)
    if (finished) {
      clearResume();
      const made = items.find((item): item is Extract<Item, { kind: "contract" }> => item.kind === "contract")?.serviceId ?? own?.id;
      if (made) forgetEvaluation(made);
      return;
    }
    const saved = firstName ? readResume<Seed, SummaryItem[]>() : null;
    if (saved && saved.firstName !== firstName) saveResume({ serviceId: saved.serviceId, seed: saved.seed, summary: saved.summary, firstName });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstName, finished]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.replace(/\s+/g, " ").trim();
    if (!text || busy) return;
    if (flow?.question) { setDraft(""); void answer(text, text); } else void ask(text);
  };

  const lastAdvisor = [...items].reverse().find(item => item.kind === "advisor")?.id;
  const lastBot = [...items].reverse().find(item => item.kind === "bot")?.id;
  const lastId = items.at(-1)?.id;
  const closed = items.some(item => item.kind === "close");
  const contract = items.find((item): item is Extract<Item, { kind: "contract" }> => item.kind === "contract") ?? null, desk = Boolean(contract);
  const contractService = contract ? find(contract.serviceId) : undefined;
  // (On a service's contract page «Tu trámite» is done from the first screen.)
  /** This device remembers the person's evaluation, complete: only the contract is left. */
  const knownDone = Boolean(known && !known.flow.question && known.outcome);
  const stage = Math.max(own ? knownDone ? 2 : 1 : 0, voice ? callStage : desk ? 2 : flow ? 1 : closed ? 2 : 0) as 0 | 1 | 2;
  /** «¡Hola de nuevo, Ana!»: what the first screen says to someone it remembers. */
  const again = !known ? "" : (() => {
    const hello = `¡Hola de nuevo${known.firstName ? `, ${known.firstName}` : ""}!`, left = Math.max(1, (known.flow.total || 1) - known.flow.answered);
    return knownDone ? `${hello} Ya tengo tus respuestas: solo falta tu contrato.`
      : `${hello} Ya tengo lo que respondiste de ${ownName}. ${left === 1 ? "Solo falta una pregunta" : `Solo faltan ${left} preguntas`}.`;
  })();
  /** The contract is on the screen: in the written chat (`desk`), or inside the call. */
  const inContract = desk || (voice && Boolean(snap));
  /** Nothing chosen yet: the two ways to do it. */
  const choosing = !voice && !written && !items.length && !desk;
  /* What «Escuchar» reads: the assistant's last words. Before any, the welcome. */
  const spoken = (() => {
    for (let index = items.length - 1; index >= 0; index--) {
      const item = items[index];
      if (item.kind === "bot") return { text: item.text, turn: item.id };
      if (item.kind === "refine" && !item.picked) return { text: item.need.ask ?? "", turn: item.id };
      if (item.kind === "close") return { text: `${item.ok ? "Ya puedes crear tu contrato." : "Sigamos con una persona del equipo."} ${item.detail}`, turn: item.id };
      if (item.kind === "needs") return { text: own ? `¿Seguimos con tu contrato de ${ownName}?` : "¿Vemos cuál es tu trámite? Tu contrato lo llenamos aquí mismo.", turn: item.id };
      if (item.kind === "hearing") return { text: `${HEARING_ASK} Toca «Audiencia de mérito» y elige la tuya: la segunda, que es la preliminar, o la audiencia final, que es la individual o de méritos.`, turn: item.id };
    }
    return { text: again || (own ? `Vienes por ${ownName}. Te acompaño a hacer tu contrato aquí mismo.` : `¿Qué trámite quieres resolver hoy? ${LANDING_GREETING}`), turn: 0 };
  })();
  const resumeService = resume ? find(resume.serviceId) : undefined;
  const today = new Date();
  const isoDay = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const q = flow?.question ?? null;
  const unknown = q?.allowUnknown ? <button type="button" className={s.option} data-soft onClick={() => void answer("UNKNOWN")}><i aria-hidden="true" />{q.unknownLabel ?? (q.kind === "date" ? "No la sé" : "Aún no lo sé")}</button> : null;
  const options = (choices: { code: string; label: string }[]) => choices.length <= 6
    ? choices.map(option => <button key={option.code} type="button" className={s.option} onClick={() => void answer(option.code)}><i aria-hidden="true" />{option.label}</button>)
    : <select className={s.field} defaultValue="" aria-label="Elige una opción" onChange={event => { if (event.target.value) void answer(event.target.value); }}>
      <option value="" disabled>Elige una opción</option>
      {choices.map(option => <option key={option.code} value={option.code}>{option.label}</option>)}
    </select>;
  const controls: ReactNode = !q || busy ? null
    : q.kind === "yesno" ? <div className={s.yesno}><button type="button" onClick={() => void answer(true)}>Sí</button><button type="button" onClick={() => void answer(false)}>No</button></div>
    : (q.kind === "choice" || q.kind === "state") && q.options?.length ? <div className={s.options}>{options(q.options)}{unknown}</div>
    : q.kind === "date" ? <div className={s.options}><DateAnswer key={q.id} bounds={q.dateMode === "future_event" ? { min: isoDay } : { max: isoDay }} onAnswer={value => void answer(value)} />{unknown}</div>
    : null;

  /* The immersive screen's guide: the assistant's words of this turn, large, and under them what the person has to do
     now, in one line. With the contract open, the contract's own header guides; in a call, the call's presenter does. */
  const guide = !immersive || inContract || voice ? null : (() => {
    // (Looking up what the device remembers: a moment, with nothing to tap yet.)
    if (choosing && recalling) return { scene: "tocas", text: "", todo: "" };
    if (choosing && known) return { scene: knownDone ? "llena" : "respondes", text: again, todo: knownDone ? "Toca cómo quieres llenarlo: hablando o por escrito." : "Toca una de las dos. Las dos terminan en tu contrato." };
    if (choosing) return { scene: "tocas", text: own ? `Vienes por ${ownName}. ¿Cómo quieres hacer tu contrato?` : "¿Cómo quieres hacerlo?", todo: "Toca una de las dos. Las dos terminan en tu contrato." };
    if (!items.length) return own ? { scene: "respondes", text: "", todo: "" } : { scene: "tocas", text: "¿Qué trámite quieres resolver hoy?", todo: "Toca el tuyo. Si no lo ves, escríbelo abajo." };
    let said: { text: string; step?: string; todo?: string } | null = null;
    for (let index = items.length - 1; index >= 0 && !said; index--) {
      const item = items[index];
      if (item.kind === "user") break;
      if (item.kind === "bot") said = { text: item.text, step: item.step };
      else if (item.kind === "refine") said = { text: item.need.ask ?? "", todo: "Toca la que más se parece a tu caso." };
      else if (item.kind === "needs") said = own ? { text: `¿Seguimos con tu contrato de ${ownName}?`, todo: "Toca «Seguir con mi contrato»." } : { text: "¿Vemos cuál es tu trámite? Tu contrato lo llenamos aquí mismo.", todo: "Toca tu trámite." };
      else if (item.kind === "video") said = { text: "Mira el vídeo aquí mismo.", todo: "Cuando termines, toca «Ya lo vi, quiero mi contrato»." };
      else if (item.kind === "close") said = { text: item.ok ? "Ya puedes crear tu contrato." : "Sigamos con una persona del equipo.", todo: item.ok ? "Toca «Llenar mi contrato aquí»." : "Toca «Hablar con una persona»." };
      else if (item.kind === "hearing") said = { text: HEARING_ASK, todo: "Toca «Audiencia de mérito» y elige la tuya. Sigues en la agenda de Henry." };
    }
    const offered = [items.at(-1), items.at(-2)].find((item): item is Extract<Item, { kind: "services" }> => item?.kind === "services");
    const shown = Boolean(offered);
    const todo = busy ? "" : said?.todo ?? (q ? q.kind === "date" ? "Pon la fecha y toca «Listo»." : controls ? "Toca tu respuesta." : "Escribe tu respuesta abajo y envíala." : shown ? (offered!.ids.every(isBookedWithHenry) ? "Toca «Elegir mi audiencia»." : "Toca «Revisar si califico» en tu servicio.") : "");
    return { scene: flow ? "respondes" : closed ? "llena" : "tocas", text: busy ? "" : said?.text ?? "", step: busy ? undefined : said?.step, todo };
  })();

  return <div className={s.chat} data-hidden={hidden || undefined} data-bare={!door || undefined} data-immersive={immersive || undefined} data-own={own ? "" : undefined} data-raised={raised || undefined} data-banner={banner > 0 || undefined} data-open={open || undefined} style={banner ? { "--banner": `${banner}px` } as CSSProperties : undefined}>
    {open && <div className={s.backdrop} aria-hidden="true" onClick={() => setOpen(false)} />}
    <section ref={panel} className={s.panel} data-desk={desk || undefined} data-voice={voice || undefined} role="dialog" aria-label="Asistente de ContyGo" aria-hidden={!open}>
      <header className={s.head}>
        <div className={s.identity}>
          <span className={s.avatar}><Mark /></span>
          <span className={s.title}><strong>{inContract && firstName ? `${firstName}, tu contrato` : "Asistente ContyGo"}</strong><small><i aria-hidden="true" />{inContract && snap?.stage === "form" ? `Paso ${snap.stepIndex + 1} de ${snap.steps}: ${snap.stepLabel.toLowerCase()}` : own ? `Tu contrato de ${ownName}` : desk ? "Tu contrato, aquí mismo" : `En ${CONTRACT_TIME}`}</small></span>
          {!desk && folded && <button ref={voicePill} type="button" className={s.voicePill} data-on={listen || undefined} aria-pressed={listen} onClick={() => setListen(value => !value)} aria-label={listen ? "Apagar la voz" : "Escuchar las respuestas en voz alta"}><Speaker on={listen} /><span>{listen ? "Voz" : "Oír"}</span></button>}
          {items.length > 0 && <button type="button" className={s.headButton} onClick={restart} aria-label="Empezar de nuevo" title="Empezar de nuevo"><Restart /><span className={s.headLabel} aria-hidden="true">Empezar de nuevo</span></button>}
          {/* On a service's contract page the assistant is the page: there is nothing behind it to go back to. */}
          {!own && <button type="button" className={s.headButton} onClick={close} aria-label="Cerrar el chat"><Close /><span className={s.headLabel} aria-hidden="true">Salir</span></button>}
        </div>
        <ol className={s.rail} style={{ "--fill": stage / 2 } as CSSProperties} aria-label="Tu recorrido">
          {STEPS.map((label, index) => <li key={label} data-state={index < stage ? "done" : index === stage ? "current" : "next"} aria-current={index === stage ? "step" : undefined}>
            <i aria-hidden="true">{index < stage && <Tick />}</i><span>{label}</span>
          </li>)}
        </ol>
      </header>
      {/* The contract's sheet, filling itself: one line that opens on a phone, the whole sheet beside the chat on a wide screen. */}
      {desk && contractService && <div className={s.deskTop}><ContractSheet compact service={contractService.name} data={snap} /></div>}
      {/* The voice (22-11-2026): «el botón para que el usuario invoque a la voz del chat debe de ser muy visible, y apenas
          el cliente entra este debe de enfocarse para que sea lo primero que active». A bar under the header, in words;
          when the chat opens it takes the focus and a light calls to it for a few seconds. */}
      {listen && !desk && !voice && open && spoken.text && <ChatVoice text={spoken.text} turn={spoken.turn} />}
      {guide && <div className={s.guide} data-long={guide.text.length > 130 || undefined} aria-live="polite">
        <span className={s.guideArt}>{showArt && <img src={`/contygo/v8/viaje/${guide.scene}.webp`} alt="" width={1254} height={1254} draggable={false} />}</span>
        <div className={s.guideWords}>
          {guide.step && <small>{guide.step}</small>}
          {guide.text ? <p key={guide.text}>{guide.text}</p> : <p className={s.typing} aria-label="Un momento"><i /><i /><i /></p>}
        </div>
        {guide.todo && <p className={s.guideTodo} key={guide.todo}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4v15m-6-6 6 6 6-6" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>{guide.todo}</p>}
      </div>}
      {voice && open ? <ChatCall prices={prices} audio={callAudio.current} initial={callFrom} only={own?.id} again={known && callFrom === known.flow ? { firstName: known.firstName, ...(known.outcome ? { outcome: known.outcome } : {}), ...(known.contact ? { contact: known.contact } : {}) } : null} onStage={setCallStage} onContract={setSnap} onPerson={callToPerson} onWrite={callToWriting}
        onKeep={(kept, outcome, said) => rememberEvaluation<VisaIntakeSession>(kept.serviceId, keptSession(kept, outcome, { ...known?.who, ...(Object.keys(said).length ? { contact: said, displayName: contactDisplayName(said) || known?.who.displayName } : known?.contact ? { contact: known.contact } : {}) }))} />
      : choosing ? <div className={s.choice}>
        <h3 className={s.ask}>{own ? `Tu contrato de ${ownName}` : "¿Cómo quieres hacerlo?"}</h3>
        <p className={s.greeting}>{again || (own ? "Elige cómo quieres hacerlo: te acompaño hasta la firma." : "Encuentra tu trámite y deja tu contrato listo aquí mismo.")}</p>
        {/* The service the link is for, in sight from the first screen: the person sees the assistant already knows it. */}
        {own && <p className={s.own}>
          <span className={s.tile}><img src={`/contygo/v8/servicio-${own.id}.webp`} alt="" width={512} height={512} draggable={false} /></span>
          <span className={s.ownText}><small>Tu trámite</small><strong>{own.name}</strong></span>
          {!own.free && fromPriceLabel(prices, own.slug) && <span className={s.ownPrice}><small>desde</small><b>{fromPriceLabel(prices, own.slug)}</b></span>}
        </p>}
        {/* (While the device's memory is looked up there is nothing to tap: a tap then would start from the first question.) */}
        {recalling ? <p className={s.recall} role="status"><i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" />Busco tus respuestas…</p> : <>
        <button type="button" className={s.way} data-main onClick={startVoice}>
          <span className={s.wayArt}>{showArt && <img src="/contygo/v8/viaje/respondes.webp" alt="" width={1254} height={1254} draggable={false} />}</span>
          <span className={s.wayText}><strong>Con la asistente</strong><small>{knownDone ? "La misma que te hizo las preguntas: llena tu contrato contigo." : own ? "Te habla y llena tu contrato contigo." : "Te habla, te muestra los servicios y llena tu contrato contigo."}</small></span>
          <b><Mic />Hablar</b>
        </button>
        <button type="button" className={s.way} onClick={() => { if (known) { goOnWritten(); return; } setWritten(true); if (own) void startFlow(own.id); }}>
          <span className={s.wayArt}>{showArt && <img src={art("cinta-burbuja")} alt="" width={512} height={512} draggable={false} />}</span>
          <span className={s.wayText}><strong>Por escrito</strong><small>{knownDone ? "Llenas tu contrato tocando y escribiendo." : own ? "Respondes tocando o escribiendo." : "Eliges tu trámite y respondes tocando o escribiendo."}</small></span>
          <b>Escribir</b>
        </button>
        </>}
        {/* Another person may hold this phone: what it remembers goes with one tap. */}
        {known && <button type="button" className={s.notMe} onClick={forgetPerson}>{known.firstName ? `¿No eres ${known.firstName}? ` : ""}Empezar de nuevo</button>}
        {!known && !recalling && resume && resumeService && <div className={s.resume}>
          <strong>{resume.firstName ? `Seguimos donde quedaste, ${resume.firstName}.` : "Seguimos donde quedaste."}</strong>
          <small>Tu contrato de {resumeService.name} te espera, con tus respuestas.</small>
          <button type="button" className={s.go} onClick={() => { setWritten(true); openContract(resume.serviceId, resume.seed, resume.summary); }}><span>Continuar mi contrato</span><i aria-hidden="true"><Arrow /></i></button>
        </div>}
        <a className={s.person} href={waLink(advisorMessage())} target="_blank" rel="noopener noreferrer" onClick={contact}><span><WhatsApp /></span>Prefiero hablar con una persona</a>
        {/* The contract page has no footer behind the assistant: who Henry is goes here, on its first screen. */}
        {own && <p className={s.notice}>Henry Orellana es consultor de inmigración registrado en Utah (Reg. 14304807-IC00). No es abogado y no puede dar asesoría legal ni realizar los servicios legales que realiza un abogado. El registro no constituye un aval del Estado de Utah. ContyGo ofrece asistencia administrativa y tecnológica, y no garantiza decisiones ni tiempos de las autoridades. <a href="/terminos">Términos</a> · <a href="/privacidad">Privacidad</a></p>}
      </div> : <>
      <div className={s.body}>
      <div ref={list} className={s.list} role="log" aria-live="polite">
        {!desk && !own && <div className={s.welcome}>
          {showArt && <img className={s.welcomeArt} src={art("cinta-burbuja")} alt="" width={512} height={512} draggable={false} />}
          {/* What was left unfinished on this device: it goes on from there. */}
          {resume && resumeService && !items.length && <div className={s.resume}>
            <strong>{resume.firstName ? `Seguimos donde quedaste, ${resume.firstName}.` : "Seguimos donde quedaste."}</strong>
            <small>Tu contrato de {resumeService.name} te espera, con tus respuestas.</small>
            <button type="button" className={s.go} onClick={() => openContract(resume.serviceId, resume.seed, resume.summary)}><span>Continuar mi contrato</span><i aria-hidden="true"><Arrow /></i></button>
            <button type="button" className={s.more} onClick={() => { clearResume(); setResume(null); }}>Empezar de nuevo</button>
          </div>}
          <h3 className={s.ask}>¿Qué trámite quieres resolver hoy?</h3>
          <p className={s.greeting}>{LANDING_GREETING}</p>
          {[{ title: "Los más pedidos", list: LANDING_NEEDS.filter(need => need.top) }, { title: "Otros trámites", list: LANDING_NEEDS.filter(need => !need.top) }].map(group => <div key={group.title} className={s.needGroup}>
            <h4>{group.title}</h4>
            <div className={s.needs}>{group.list.map(need => <button key={need.label} type="button" className={s.need} data-top={need.top || undefined} onClick={() => chooseNeed(need)} disabled={busy || Boolean(flow)}>
              <span className={s.tile}>{showArt && <img src={`/contygo/v8/${need.art}.webp`} alt="" width={512} height={512} draggable={false} />}</span>
              <span className={s.needText}><strong>{need.label}</strong><small>{need.hint}</small></span>
              <span className={s.chevron} aria-hidden="true"><Arrow /></span>
            </button>)}</div>
          </div>)}
          <a className={s.person} href={waLink(advisorMessage())} target="_blank" rel="noopener noreferrer" onClick={contact}><span><WhatsApp /></span>Prefiero hablar con una persona</a>
        </div>}
        {items.length > 0 && <div className={s.track}>
          {items.map(item => {
            const last = item.id === lastId || undefined;
            if (item.kind === "user") return <div key={item.id} className={s.user} data-last={last}><p>{item.text}</p></div>;
            if (item.kind === "bot") return <div key={item.id} className={s.bot} data-live={item.id === lastBot || undefined} data-last={last}>
              {item.step && <small className={s.stepLabel}>{item.step}</small>}
              <p>{item.text}</p>
            </div>;
            if (item.kind === "refine") return <div key={item.id} className={s.bot} data-live={!item.picked || undefined} data-last={last}>
              <p>{item.need.ask}</p>
              <div className={s.options}>{item.need.refine!.map(step => <button key={step.label} type="button" className={s.option} data-picked={item.picked === step.label || undefined} disabled={Boolean(item.picked) || busy || Boolean(flow)} onClick={() => refine(item, step)}><i aria-hidden="true" />{step.label}</button>)}</div>
            </div>;
            if (item.kind === "services") return <div key={item.id} className={s.services} data-last={last}>{item.ids.map(id => {
              const service = find(id);
              if (!service) return null;
              const from = service.free ? null : fromPriceLabel(prices, service.slug);
              return <article key={id} className={s.service}>
                <span className={s.serviceTop}>
                  <span className={s.tile}><img src={`/contygo/v8/servicio-${id}.webp`} alt="" width={512} height={512} draggable={false} /></span>
                  <span className={s.needText}><strong>{service.name}</strong>{(service.free || from) && <small className={s.price}>{service.free ? "Gratis" : <>desde <b>{from}</b></>}</small>}</span>
                </span>
                {/* Preparación de Audiencia is booked with Henry: no «do I qualify», no film, no guide of its own. */}
                <button type="button" className={s.go} onClick={() => void startFlow(id)} disabled={busy || Boolean(flow)}><span>{isBookedWithHenry(id) ? "Elegir mi audiencia" : "Revisar si califico"}</span><i aria-hidden="true"><Arrow /></i></button>
                {!isBookedWithHenry(id) && filmsOf(id).length > 0 && <button type="button" className={s.watch} onClick={() => add({ kind: "user", text: `Ver el vídeo de ${service.name}` }, { kind: "video", serviceId: id })} disabled={busy || Boolean(flow)}><i aria-hidden="true"><Play /></i>Ver el vídeo aquí</button>}
                {!isBookedWithHenry(id) && <button type="button" className={s.more} onClick={event => { setOpen(false); onService(service, event.currentTarget); }}>Ver el servicio completo</button>}
              </article>;
            })}</div>;
            if (item.kind === "video") return <div key={item.id} className={s.bot} data-last={last}><Films serviceId={item.serviceId} disabled={busy || Boolean(flow)} onReady={() => void startFlow(item.serviceId)} /></div>;
            if (item.kind === "needs") return lastId !== undefined && item.id >= lastId - 1 ? <div key={item.id} className={s.bot} data-last={last}>
              <p>{own ? `¿Seguimos con tu contrato de ${ownName}?` : "¿Vemos cuál es tu trámite? Tu contrato lo llenamos aquí mismo."}</p>
              {own ? <div className={s.options}><button type="button" className={s.go} disabled={busy || Boolean(flow)} onClick={() => void startFlow(own.id)}><span>Seguir con mi contrato</span><i aria-hidden="true"><Arrow /></i></button></div>
                : <div className={s.options}>{LANDING_NEEDS.map(need => <button key={need.label} type="button" className={s.option} disabled={busy || Boolean(flow)} onClick={() => chooseNeed(need)}><i aria-hidden="true" />{need.label}</button>)}</div>}
            </div> : null;
            // (The conversation scrolls to the hearings, not to the line under them that offers a person.)
            if (item.kind === "hearing") return <div key={item.id} className={s.hearing} data-last={last || (items.at(-1)?.kind === "advisor" && items.at(-2)?.id === item.id) || undefined}><HearingChooser compact medium="asistente-web" /></div>;
            if (item.kind === "contract") { const service = find(item.serviceId); return service ? <div key={item.id} className={s.contract} data-last={last}>
              <ContractCheckout key={item.id} service={service} via="asistente-web" answers={item.seed.answers} eligible={item.seed.outcome.eligible ?? null} externalRef={item.seed.ref} seed={item.seed.contact} displayName={item.seed.contact ? contactDisplayName(item.seed.contact) : item.seed.who?.displayName} phone={item.seed.contact?.phone ?? item.seed.who?.phone} email={item.seed.contact?.email ?? item.seed.who?.email} priority={item.seed.outcome.priority} asylum={item.seed.outcome.asylum} hearing={item.seed.outcome.hearing} onProgress={onProgress} />
            </div> : null; }
            if (item.kind === "advisor") return desk ? null : item.id === lastAdvisor && !flow && !busy
              ? <a key={item.id} className={s.alt} data-last={last} href={waLink(advisorMessage(item.question))} target="_blank" rel="noopener noreferrer" onClick={contact}><WhatsApp />Prefiero que me atienda una persona</a> : null;
            const service = find(item.serviceId);
            if (!service) return null;
            const answered = item.flow.summary.length;
            const message = closingMessage(service.name, item.flow.summary, publicRef(item.flow.ref));
            return <div key={item.id} className={s.milestone} data-last={last}><div className={s.case} data-ok={item.ok || undefined}>
              <img className={s.caseArt} src={art(item.ok ? "cinta-contrato" : "cinta-persona")} alt="" width={512} height={512} draggable={false} />
              <span className={s.chip}>{service.name}</span>
              <strong className={s.caseTitle}>{item.ok ? "Ya puedes crear tu contrato" : "Sigamos con una persona del equipo"}</strong>
              <ul className={s.checklist}>
                <li data-done><i aria-hidden="true"><Tick /></i>Elegiste tu servicio</li>
                <li data-done={answered > 0 || undefined}><i aria-hidden="true">{answered > 0 && <Tick />}</i>{answered ? `Respondiste ${answered === 1 ? "1 pregunta" : `${answered} preguntas`}` : "Sin preguntas previas"}</li>
                <li data-next><i aria-hidden="true" />{item.ok ? "Tu contrato" : "Una persona revisa tu caso"}</li>
              </ul>
              <p className={s.caseText}>{item.detail}</p>
              {answered > 0 && <details className={s.answers}>
                <summary>Ver mis respuestas</summary>
                <ul>{item.flow.summary.map(entry => <li key={entry.id}><span>{entry.question}</span><b>{entry.answer}</b></li>)}</ul>
              </details>}
              {item.ok
                ? <button type="button" className={s.go} disabled={desk} onClick={event => toContract(item, event.currentTarget)}><span>Llenar mi contrato aquí</span><i aria-hidden="true"><Arrow /></i></button>
                : <a className={s.go} href={crmWaLink(message)} target="_blank" rel="noopener noreferrer" onClick={contact}><span>Hablar con una persona</span><i aria-hidden="true"><WhatsApp /></i></a>}
              {item.ok && <a className={s.alt} href={crmWaLink(message)} target="_blank" rel="noopener noreferrer" onClick={contact}><WhatsApp />Prefiero que me atienda una persona</a>}
              <small className={s.ref}>{item.ok ? (answered ? "Tus respuestas ya van en tu contrato." : "Tu contrato se abre aquí mismo.") : "Le llegan tus respuestas y tu referencia."} Referencia {publicRef(item.flow.ref)}</small>
            </div></div>;
          })}
          {controls && <div className={s.reply}>{controls}</div>}
          {busy && !desk && <div className={s.bot} data-live><p className={s.typing} aria-label="Escribiendo"><i /><i /><i /></p></div>}
        </div>}
      </div>
      {desk && contractService && <aside className={s.side}><ContractSheet service={contractService.name} data={snap} /><p>Se llena mientras respondes. Lo revisas todo antes de firmar.</p></aside>}
      </div>
      {/* A doubt asked with the contract open: answered here, the form stays where it was. */}
      {aside && <div className={s.aside} role="status"><small>{aside.q}</small><p>{aside.a}</p><button type="button" onClick={() => setAside(null)} aria-label="Cerrar la respuesta"><Close /></button></div>}
      <form className={s.composer} onSubmit={submit}>
        <input value={draft} onChange={event => setDraft(event.target.value)} maxLength={500} placeholder={hearing ? "Te escucho…" : busy ? "Un momento…" : desk ? "¿Una duda? Pregúntame" : q ? controls ? "O escribe tu respuesta" : "Escribe tu respuesta aquí" : "Cuéntame tu caso o pregunta"} aria-label={desk ? "Escribe tu duda" : q ? "Escribe tu respuesta" : "Cuéntame tu caso o pregunta"} disabled={busy} enterKeyHint="send" />
        {/* The microphone is the assistant's voice now: it talks and listens (before the contract). With the contract open it dictates into the box, as before. */}
        {desk ? canTalk && <button type="button" className={s.mic} data-on={hearing || undefined} aria-pressed={hearing} onClick={talk} disabled={busy} aria-label={hearing ? "Dejar de dictar" : "Dictar con mi voz"}><Mic /></button>
          : <button type="button" className={s.mic} onClick={startVoice} disabled={busy} aria-label="Hablar con la asistente"><Mic /></button>}
        <button type="submit" disabled={busy || !draft.trim()} aria-label="Enviar"><Send /></button>
      </form>
      </>}
      <p className={s.legal}>{immersive && items.length > 0 && !voice && <button type="button" className={s.again} onClick={restart}>Empezar de nuevo</button>}Respuestas automáticas. No es asesoría legal.</p>
    </section>
    {door && calling && !open && <button type="button" className={s.teaser} onPointerDown={prime} onClick={() => setOpen(true)} aria-label="Abrir el asistente de ContyGo">
      <span aria-hidden="true">{typed}</span>
    </button>}
    {door && <button ref={launcher} type="button" className={s.launcher} data-calling={calling || undefined} onPointerEnter={prime} onPointerDown={prime} onFocus={prime} onClick={() => setOpen(value => !value)} aria-expanded={open} aria-label={open ? "Cerrar el chat" : `Haz tu contrato tú mismo, en ${CONTRACT_TIME}: abrir el asistente de ContyGo`}>
      <span className={s.node} data-open={open || undefined}>
        <i className={s.ring} aria-hidden="true" /><i className={s.ring} aria-hidden="true" />
        <Mark key={calling ? "call" : "rest"} className={s.launcherMark} />
        <Close />
      </span>
      <span className={s.launcherText} aria-hidden="true"><strong>{resume && resumeService ? "Sigue con tu contrato" : "Haz tu contrato tú mismo"}</strong><small><Clock />{resume && resumeService ? "Te falta poco" : `En ${CONTRACT_TIME}`}</small></span>
      <span className={s.shine} aria-hidden="true"><i /></span>
      <b className={s.minutes} aria-hidden="true">{CONTRACT_TIME_SHORT}</b>
    </button>}
  </div>;
}
