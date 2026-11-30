"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { APPOINTMENT_URL, COMMUNITY_URL, via, waLink } from "@/lib/config";
import { LANDING_FROM_CENTS, landingFaqs as faqs } from "@/lib/contygo-landing-faq";
import { CONTYGO_SERVICES, VISIBLE_SERVICES, seasonOpen, type ContygoService } from "@/lib/contygo-catalog";
import { BLACK_FRIDAY } from "@/lib/black-friday";
import { ALLIES, OWNER_PENDING } from "@/lib/contygo-route";
import { formatCents, fromPriceLabel, useServicePrices } from "@/lib/contygo-api/prices-client";
import { CONTYGO_CLAIMS, isPublic } from "@/lib/contygo-claims";
import { CONTENT_CATEGORY } from "@/lib/meta/events";
import { trackBrowserWhenReady } from "@/lib/meta/pixel-client";
import themeStyles from "../v6/ExperienceTheme.module.css";
import GreenThread from "./GreenThread";
import { BlackFridayHero, BlackFridayStrip } from "./BlackFriday";
import AppPhone from "./AppPhone";
import RegistryStage from "./RegistryStage";
import { PUBLIC_REGISTER } from "../rebuild/CertificateShowcase";
import BrandLoader from "../rebuild/BrandLoader";
import type { ServiceOrigin } from "../rebuild/ServiceCinemaDialog";
import { getRebuildServiceFilm } from "@/lib/contygo-rebuild-media";
import CommunityButton from "./CommunityButton";
import HelpWays from "./HelpWays";
import HenryHand from "./HenryHand";
import PlatformTour from "./PlatformTour";
import AssistantDoor from "./AssistantDoor";
import TrustBoard from "./TrustBoard";
import { openAssistant } from "./assistantBus";
import { CONTRACT_TIME } from "@/lib/agent/landing-chat-ui";
import HeroStory, { HeroCaption, HeroFlag, HeroLane } from "./HeroStory";
import heroStyles from "./HeroStory.module.css";
import { HERO_PARTS, useFresh, useHeroParts } from "./useFresh";
import { onSoundHeard, playSound, setSoundMuted, soundMuted, warmSound } from "./brandSound";
import RouteSteps from "./RouteSteps";
import type { Star } from "./ServiceShowcase";
import Finale from "./Finale";
import { dropTheme } from "./themeDrop";
import s from "./ContygoLanding.module.css";

// The service flow (video, conversation, contract: gsap, voice, checkout) is the heaviest part of the page.
// It is fetched when the phone is idle after the first paint, not before, so the landing starts light.
const loadCinema = () => import("../rebuild/ServiceCinemaDialog");
// With a slow connection the window's code may still be on its way: the brand's wait covers it (only after 300 ms).
const ServiceCinemaDialog = dynamic(loadCinema, { ssr: false, loading: () => <BrandLoader overlay label="Abriendo el servicio" /> });
// The corner chat is not part of the first paint either: its code comes on its own, after the page.
const LandingChat = dynamic(() => import("./LandingChat"), { ssr: false });

// V7 · «El hilo verde». Direction and reasons: docs/contygo-v7-direccion-arte.md.
// Copy is kept from V6 unless the direction document says otherwise.
// Since 14-11-2026 the page follows the owner's brief «Landing ContyGo: categorías y servicios» (13-11-2026): the
// promise is «La ruta del inmigrante»; under the hero, the three ways to help (HelpWays) and the five steps of the
// route (RouteSteps, with the catalog as step 1); at the end, the partners. The sections that prove trust (how a
// service works, the app, the registry, the contract, the questions and the closing) stay after the route.
type Theme = "light" | "dark";
const THEME_KEY = "contygo-appearance";
// Illustration system V8 (28-09-2026, material-de-diseno/ilustraciones-v8): one paper sculpture per service, each
// with its own meaning, drawn once for both appearances (see docs/contygo-v7-direccion-arte.md).
const art = (name: string) => `/contygo/v8/${name}.webp`;
// The owner's star products, the most requested (30-09-2026; Ajuste de estatus joined them on 10-10-2026 and
// Preparación de audiencia on 12-10-2026, still without its films): they lead
// on their own stage («Vitrina», chosen by the owner among three concepts). Above them, the seasonal services
// (28-10-2026); below, the rest of the migratory catalog and the driver's licence, each in its folder (RouteSteps).
const featured: Star[] = [
  { id: "visa-juvenil", name: "Visa Juvenil", short: "Visa Juvenil", label: "Para el futuro de tus hijos", copy: "Acompañamos a tu familia en cada etapa, con un expediente preparado con cuidado desde el primer día." },
  { id: "apelacion", name: "Apelación", short: "Apelación", label: "Cuando cada día cuenta", copy: "Organizamos la documentación de tu apelación ante la BIA con orden y atentos a tus plazos." },
  { id: "reforzar-asilo", name: "Reforzamiento de Asilo", short: "Reforzar Asilo", label: "Tu historia, con más respaldo", copy: "Revisamos y fortalecemos el respaldo documental de tu caso, para que llegue completo y bien organizado." },
  { id: "i-485", name: "Ajuste de Estatus", short: "Ajuste de Estatus", label: "Después del I-360, la residencia", copy: "Preparamos la solicitud de residencia del menor con I-360 aprobado, atentos a su fecha de prioridad." },
  { id: "preparacion-audiencia", name: "Preparación de Audiencia", short: "Audiencia", label: "Llega a tu audiencia con calma", copy: "Una sesión de 45 minutos con Henry, en español, para repasar ese día y practicar tus respuestas." },
];
/** Seasonal services (the lottery, 28-10-2026): their own card above the stars while the window is open. */
const seasonal = VISIBLE_SERVICES.filter(item => item.season);
const visa = CONTYGO_SERVICES.find(item => item.id === "visa-juvenil");

const paidCount = CONTYGO_SERVICES.filter(item => !item.free).length;
const clients = isPublic(CONTYGO_CLAIMS.clientsServed) ? CONTYGO_CLAIMS.clientsServed.text : null;
// The same person through the whole path, one action per step (Codex, 28-09-2026: material-de-diseno/v7-fotos):
// understanding the video guide, reviewing the contract, sending a document from her phone.
const journey = [
  { image: "/contygo/v7/paso-01-entiende-v2.webp", title: "Entiende tu proceso.", text: "Una guía en vídeo y una conversación corta, con tu voz o por escrito, te muestran qué incluye tu servicio y cuánto cuesta." },
  { image: "/contygo/v7/paso-02-decide.webp", title: "Revisa y decide.", text: "Lees tu contrato antes de pagar: alcance, precio y condiciones. Firmas cuando estés listo." },
  { image: "/contygo/v7/paso-03-avanza-v2.webp", title: "Aporta y avanza.", text: "Compartes tus documentos desde el celular. La plataforma te dice qué sigue y el equipo te acompaña." },
];
// Hero «Personas + tecnología» (Codex, 28-09-2026, material-de-diseno/v7-fotos): the ribbon leaves her
// phone, folds into the check and leaves the image through its bottom edge, where the page thread starts.
// `exit` is that point, measured on each file as a fraction of the image width (GreenThread reads it).
const HERO_ART = {
  light: { src: "/contygo/v8/hero-henry-claro-1.webp", exit: .1746 },
  dark: { src: "/contygo/v8/hero-henry-oscuro-1.webp", exit: .1754 },
} as const;
// First visit of the session: marked before the first paint, so the entrance never flickers.
// Also: once Black Friday is over (the first instant of the Saturday in Utah), the page is marked before anything is
// painted, and the strip, the hero's sign and the cards' tags stay hidden (BlackFriday.module.css). The page's HTML is
// built days earlier and always carries them; without this they flashed on every visit until the script removed them.
const INTRO = `try{var d=document.documentElement;if(Date.now()>=${Date.parse(BLACK_FRIDAY.endsAt)})d.dataset.bf="fuera";if(!d.dataset.cgIntro){d.dataset.cgIntro=sessionStorage.getItem("contygo-intro")?"done":"play";sessionStorage.setItem("contygo-intro","1")}}catch(e){}`;
const proof = [
  { icon: "shield", text: "Comprueba su registro en Utah", href: "#registro" },
  { icon: "app", text: "En español, desde tu celular" },
  { icon: "file", text: "Revisas tu contrato antes de decidir" },
];
const help = waLink("Hola, quiero conocer el alcance de un servicio de ContyGo.");

function Icon({ kind = "arrow", loop }: { kind?: string; loop?: boolean }) {
  const paths: Record<string, ReactNode> = {
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
    moon: <path d="M20 14a8 8 0 0 1-10-10 8.5 8.5 0 1 0 10 10Z" />,
    play: <path d="m9 5 10 7-10 7Z" />,
    tag: <><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z" /><circle cx="8" cy="8" r="1.5" /></>,
    check: <><path d="m7 12 3 3 7-7" /><rect x="3" y="3" width="18" height="18" rx="6" /></>,
    chat: <path d="M7 18 3 21V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4H7Zm0-9h10M7 13h6" />,
    family: <><circle cx="8" cy="8" r="3" /><circle cx="17" cy="10" r="2" /><path d="M2 21v-3a6 6 0 0 1 12 0v3m1-7a5 5 0 0 1 7 4v3" /></>,
    shelter: <><path d="M3 20v-8a9 9 0 0 1 18 0v8" /><path d="M8 20v-5.5l4-3.5 4 3.5V20" /></>,
    steps: <path d="M3 20h5v-5h5v-5h5V5h3" />,
    receipt: <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6m-6 4h6m-6 4h3" />,
    briefcase: <><rect x="3" y="7" width="18" height="13" rx="3" /><path d="M9 7V5.5A2.5 2.5 0 0 1 11.5 3h1A2.5 2.5 0 0 1 15 5.5V7M3 13h18" /></>,
    path: <><circle cx="5" cy="18" r="2" /><path d="M7 18h8a4 4 0 0 0 0-8h-4a3 3 0 0 1 0-6h9m-4-3 4 3-4 3" /></>,
    file: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Zm0 0v6h6M8 13h8m-8 4h5" /></>,
    app: <><rect x="5" y="2" width="14" height="20" rx="4" /><path d="M10 18h4m-6-9 3 3 5-5" /></>,
    shield: <path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6l8-4Zm-4 10 3 3 5-6" />,
    send: <path d="M4.5 11.2 19.6 4.4a.6.6 0 0 1 .8.8l-6.8 15.1a.6.6 0 0 1-1.1-.1l-1.9-6.3-6.3-1.9a.6.6 0 0 1-.1-1.1ZM11 13l4.5-4.5" />,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-loop={loop || undefined}>{paths[kind] ?? paths.arrow}</svg>;
}

/** `initialServiceId`: the link of a service (/visa-juvenil, /apelacion-bia…) opens its guide on arrival, over the landing. */
export default function ContygoLanding({ initialServiceId }: { initialServiceId?: string } = {}) {
  const [theme, setTheme] = useState<Theme>("light");
  const [fresh] = useFresh();
  // The hero under review: which of its pieces are off, and the panel (development only) that turns them on and off.
  const [heroOff, toggleHero] = useHeroParts(), [heroPanel, setHeroPanel] = useState(false);
  const on = (part: string) => !fresh || !heroOff.includes(part);
  // The brand's sound (brandSound.ts): it answers the tap that carries data-sound («Empezar mi ruta»); the first time
  // it plays, a note says how to silence it.
  const [muted, setMuted] = useState(false), [soundNote, setSoundNote] = useState(false);
  useEffect(() => {
    if (!fresh) return;
    setMuted(soundMuted());
    let told = false, hide = 0;
    const warm = () => warmSound();
    const tap = (event: MouseEvent) => {
      if ((event.target as Element | null)?.closest("[data-sound]")) playSound();
    };
    const stop = onSoundHeard(() => { if (told) return; told = true; setSoundNote(true); hide = window.setTimeout(() => setSoundNote(false), 6000); });
    document.addEventListener("pointerdown", warm, { once: true, passive: true });
    document.addEventListener("click", tap, true);
    return () => { stop(); clearTimeout(hide); document.removeEventListener("pointerdown", warm); document.removeEventListener("click", tap, true); };
  }, [fresh]);
  const silence = (off: boolean) => { setSoundMuted(off); setMuted(off); setSoundNote(false); };
  // The day comes from the browser after the first paint (the page is built ahead): a season that has ended leaves then.
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => { setToday(new Date().toISOString().slice(0, 10)); }, []);
  const inSeason = seasonal.filter(item => !today || seasonOpen(item, today));
  /** The first product for the community (26-10-2026): free, so it doesn't count among the services with a published price. */
  const lottery = inSeason.find(item => item.free);
  const [ready, setReady] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [headerCta, setHeaderCta] = useState(false);
  const [dock, setDock] = useState(false);
  const [heroVisible, setHeroVisible] = useState(true);
  const [service, setService] = useState<ContygoService | null>(() => CONTYGO_SERVICES.find(item => item.id === initialServiceId) ?? null);
  // A shared link hides the landing behind the brand navy until the guide has opened over it,
  // so the person lands on the video, not on the hero. Closing the guide fades it out.
  const [linked, setLinked] = useState(() => service !== null);
  // The service opened from the page is written in the address (?servicio=…) so that a reload brings the person back to
  // it (26-11-2026: it was written but never read; someone who left for their mail to copy the code and came back to
  // a reloaded tab found the top of the landing and no sign of their contract). Closing the guide takes it out again.
  useEffect(() => {
    if (initialServiceId) return;
    const asked = new URLSearchParams(window.location.search).get("servicio");
    const found = asked ? VISIBLE_SERVICES.find(item => item.id === asked) : null;
    if (found) setService(found);
  }, [initialServiceId]);
  const closeService = () => {
    setService(null);
    try { const url = new URL(location.href); if (url.searchParams.has("servicio")) { url.searchParams.delete("servicio"); history.replaceState({}, "", url); } } catch { /* The address stays as it is. */ }
  };
  // If the guide does not open (a failed chunk, a very slow connection), the landing shows instead of a blank veil.
  useEffect(() => {
    if (!linked) return;
    const timer = window.setTimeout(() => { if (!document.querySelector("dialog[open]")) setLinked(false); }, 8000);
    return () => clearTimeout(timer);
  }, [linked]);
  // Meta: opening a service's guide is «chose a service» (ViewContent), from the page or from its link,
  // the signal the old funnel sent on arrival. Arriving by link, the Pixel is not loaded yet: the event
  // waits for it. Once per opening (StrictMode runs effects twice; the wait is not cancelled).
  const tracked = useRef<ContygoService | null>(null);
  useEffect(() => {
    if (!service) { tracked.current = null; return; }
    if (tracked.current === service) return;
    tracked.current = service;
    trackBrowserWhenReady("ViewContent", { content_ids: [service.id], content_name: service.name, content_category: CONTENT_CATEGORY });
  }, [service]);
  const prices = useServicePrices();
  const fromPrice = formatCents(LANDING_FROM_CENTS);
  const visaFrom = visa ? fromPriceLabel(prices, visa.slug) : null;
  const [origin, setOrigin] = useState<ServiceOrigin | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const heroCta = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    try { const saved = localStorage.getItem(THEME_KEY); if (saved === "dark" || saved === "light") setTheme(saved); } catch { /* In-memory theme remains available. */ }
    setReady(true);
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const warm = () => { void loadCinema(); };
    const warmTimer = idle ? idle(warm, { timeout: 4000 }) : window.setTimeout(warm, 2500);
    return () => { if (!idle) clearTimeout(warmTimer); };
  }, []);
  // The other appearance's art is fetched when the person reaches for the tone button (the drop gives it time).
  const preloaded = useRef(false);
  const warmed = useRef(new Set<string>());
  function preloadOtherTheme() {
    if (preloaded.current) return;
    preloaded.current = true;
    const other = theme === "light" ? "dark" : "light";
    for (const src of [HERO_ART[other].src, `/contygo/v7/simbolo-${other === "dark" ? "oscuro" : "claro"}.png`]) { const img = new window.Image(); img.src = src; }
  }
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* Private contexts may disable storage. */ }
    const previous = document.documentElement.style.backgroundColor;
    document.documentElement.style.backgroundColor = theme === "dark" ? "#061B3D" : "#FFFFFF";
    return () => { document.documentElement.style.backgroundColor = previous; };
  }, [theme, ready]);
  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 12);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    // The header offers the main action once the hero button has scrolled away.
    const cta = heroCta.current && window.IntersectionObserver ? new IntersectionObserver(([entry]) => { setHeaderCta(!entry.isIntersecting && entry.boundingClientRect.top < 0); setHeroVisible(entry.isIntersecting); }) : null;
    if (cta && heroCta.current) cta.observe(heroCta.current);
    // Phones: a bottom bar keeps the main action under the thumb, except where the person is already
    // choosing (the three ways, the route with its services) or facing the final call to action.
    const seen = new Map<Element, boolean>();
    const watched = ["#ayuda", "#ruta", "#empezar"].map(id => document.querySelector(id)).filter(Boolean) as Element[];
    const busy = window.IntersectionObserver ? new IntersectionObserver(entries => {
      entries.forEach(entry => seen.set(entry.target, entry.isIntersecting));
      setDock(!Array.from(seen.values()).some(Boolean));
    }, { rootMargin: "-20% 0px -35% 0px" }) : null;
    watched.forEach(el => busy?.observe(el));
    return () => { removeEventListener("scroll", onScroll); cta?.disconnect(); busy?.disconnect(); };
  }, []);
  useEffect(() => {
    if (!root.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.setAttribute("data-seen", "true"); observer.unobserve(entry.target); }
    }), { threshold: .08 });
    root.current.querySelectorAll("[data-reveal]").forEach(el => observer.observe(el));
    // Looping details (pulses, rings, the floating symbol) only run while their block is on screen.
    const awake = new IntersectionObserver(entries => entries.forEach(entry => entry.target.setAttribute("data-inview", String(entry.isIntersecting))), { rootMargin: "120px 0px" });
    root.current.querySelectorAll("[data-anim]").forEach(el => awake.observe(el));
    return () => { observer.disconnect(); awake.disconnect(); };
  }, []);
  /** The person reaches for a service (touch, hover or focus): its window and its first images start loading. */
  function warm(item: ContygoService) {
    void loadCinema();
    if (warmed.current.has(item.id)) return;
    warmed.current.add(item.id);
    for (const src of [getRebuildServiceFilm(item.id).poster, `/contygo/v8/servicio-${item.id}.webp`]) if (src) { const image = new window.Image(); image.src = src; }
  }
  function open(item: ContygoService, element: HTMLElement) {
    const rect = element.getBoundingClientRect();
    // The card's drawing flies to the head of the next screen (ServiceCinemaDialog): where it starts and what it is.
    // Its frame, not the image: the image may still be rising into place when the thread lights it.
    const holder = element.querySelector<HTMLElement>("[data-flight-art]");
    const drawing = holder?.querySelector("img");
    const art = holder?.getBoundingClientRect();
    setOrigin({ x: rect.x, y: rect.y, width: rect.width, height: rect.height, ...(drawing && art && art.width > 0 ? { art: { x: art.x, y: art.y, width: art.width, height: art.height, src: drawing.currentSrc || drawing.src } } : {}) });
    // A light tap in the hand (Android; iPhone ignores it).
    try { navigator.vibrate?.(8); } catch { /* Not available. */ }
    setService(item);
    const url = new URL(location.href); url.searchParams.set("servicio", item.id); history.replaceState({}, "", url);
  }
  const logo = `/contygo/brand/logo-${theme}.png`;
  return <div ref={root} className={`${s.page} ${themeStyles.surface}`} data-contygo-theme={theme} data-theme-ready={ready}>
    <script dangerouslySetInnerHTML={{ __html: INTRO }} />
    <a className={s.skip} href="#servicios">Saltar a servicios</a>
    <BlackFridayStrip />
    <header className={s.header} data-scrolled={scrolled} data-cta={headerCta}>
      <div className={s.headerInner}>
        <a className={s.logo} href="#inicio" aria-label="ContyGo · Inicio"><Image src={logo} width={3000} height={849} alt="ContyGo" priority sizes="160px" /></a>
        <nav aria-label="Principal"><a href="#ruta">Servicios</a>{COMMUNITY_URL && <a href={via(COMMUNITY_URL, "nav")}>Comunidad</a>}{APPOINTMENT_URL && <a href={via(APPOINTMENT_URL, "nav")}>Sesión con Henry</a>}{fresh ? <a href="#contrato" onClick={event => { event.preventDefault(); openAssistant(); }}>Preguntas</a> : <a href="#preguntas">Preguntas</a>}</nav>
        <div className={s.headerActions}>
          <button className={s.themeToggle} type="button" onPointerEnter={preloadOtherTheme} onTouchStart={preloadOtherTheme} onFocus={preloadOtherTheme} onClick={event => { const next: Theme = theme === "light" ? "dark" : "light"; void dropTheme(event.currentTarget, next, () => flushSync(() => setTheme(next))); }} aria-label={`Activar modo ${theme === "light" ? "oscuro" : "claro"}`} aria-pressed={theme === "dark"}><span key={theme} className={s.toggleIcon}><Icon kind={theme === "light" ? "moon" : "sun"} /></span></button>
          <a className={s.login} href="https://contygo.app/entrar">Entrar <Icon /></a>
          <a className={s.headerCta} href="#servicios" tabIndex={headerCta ? 0 : -1} aria-hidden={!headerCta}>Elegir trámite <Icon /></a>
        </div>
      </div>
    </header>
    <main ref={main} className={s.main}>
      <section className={fresh ? `${s.hero} ${heroStyles.alive}` : s.hero} id="inicio" data-off={fresh ? heroOff.join(" ") : undefined}>
        <div className={fresh ? `${s.heroCopy} ${heroStyles.copy}` : s.heroCopy}>
          <span className={s.eyebrow}><i /> Henry Orellana · Consultor de inmigración registrado en Utah</span>
          {/* The same words; in the hero under review each line is its own piece, to come in like a film's title. */}
          {fresh
            ? <h1 className={heroStyles.title}>{["La ruta del", "inmigrante,", "paso a paso,"].map((line, n) => <span key={line} style={{ "--n": n } as CSSProperties}><i>{line}</i> </span>)}<span style={{ "--n": 3 } as CSSProperties}><em>ContyGo.</em></span>{on("bandera") && <HeroFlag />}</h1>
            : <h1>La ruta del<br />inmigrante,<br />paso a paso,<br /><em>ContyGo.</em></h1>}
          <p className={s.lead}>Haz tu trámite en la app, aprende cada paso en comunidad y habla con Henry cuando necesites una respuesta para ti.</p>
          <div className={s.heroActions}>
            {/* The two doors of the hero, as a pair (24-11-2026): the services, with three of their figures; and the community,
                with its people. The owner's words: «Ver todos los servicios» and «Únete a la comunidad de ContyGo». */}
            <a ref={heroCta} className={s.primary} href="#ruta" data-sound="">
              <span className={s.stack} aria-hidden="true">{["servicio-visa-juvenil", "servicio-permiso-de-trabajo", "servicio-apelacion"].map(art => <i key={art}><Image src={`/contygo/v8/${art}.webp`} alt="" width={80} height={80} sizes="40px" /></i>)}</span>
              <span className={s.doorCopy}><strong>Ver todos los servicios</strong><small>Migración, corte e impuestos</small></span>
              <span className={s.go}><Icon /></span>
            </a>
            <CommunityButton />
          </div>
          {lottery && <button type="button" className={s.promo} onClick={event => open(lottery, event.currentTarget)}><b>En pausa · Gratis</b><span>Lotería de Visas 2027: prepárate por si abre</span><Icon /></button>}
          {on("comprobaciones") && <ul className={s.proof}>{proof.map(item => <li key={item.text}><Icon kind={item.icon} />{item.href ? <a href={item.href}>{item.text}</a> : <span>{item.text}</span>}</li>)}</ul>}
        </div>
        <div className={fresh ? `${s.heroArt} ${heroStyles.art}` : s.heroArt} data-anim data-thread="start" data-exit={HERO_ART[theme].exit} data-exit-dir="down">
          {/* 21-11-2026: the hero as a short story (HeroStory), in review on the local page; the published one, a single photo. */}
          {fresh ? <HeroStory theme={theme} lift={on("pantalla")} /> : <Image key={theme} src={HERO_ART[theme].src} alt="Henry Orellana revisa un trámite en el celular; de la pantalla sale una cinta verde que sube hasta el símbolo de ContyGo." fill priority unoptimized sizes="(max-width:760px) 100vw, 52vw" />}
          {/* The official symbol, exact to the pixel, where the ribbon's curl points (after the photo: GreenThread reads the first img). */}
          {on("simbolo") && <span className={s.heroMark} data-loop aria-hidden="true"><Image src={`/contygo/v7/simbolo-${theme === "dark" ? "oscuro" : "claro"}.png`} alt="" width={568} height={640} unoptimized priority /></span>}
          {/* After the photo and the symbol: GreenThread reads this box's first img. */}
          {on("letrero") && <BlackFridayHero className={fresh ? heroStyles.sign : undefined} />}
          {fresh && on("cifras") && <HeroCaption where="art" paidCount={paidCount} fromPrice={fromPrice} clients={clients} />}
        </div>
      </section>

      {/* In the hero under review the figures are a caption (HeroCaption), and the lane keeps the thread's way. */}
      {fresh ? <HeroLane figures={on("cifras")} paidCount={paidCount} fromPrice={fromPrice} clients={clients} /> : <section className={s.facts} aria-label="ContyGo en cifras" data-thread="facts">
        <div data-react="count"><strong data-value={String(paidCount)}>{paidCount}</strong><span>servicios con precio publicado</span></div>
        {fromPrice && <div><strong>{fromPrice}</strong><span>honorarios desde</span></div>}
        {clients && <div data-react="count"><strong data-value={clients.split(" ")[0]}>{clients.split(" ")[0]}</strong><span>{clients.split(" ").slice(1).join(" ")}</span></div>}
        <div data-react="count"><strong data-value="100%">100%</strong><span>en español, desde tu celular</span></div>
      </section>}

      {/* The cases, where a visitor arrives: the scoreboard and the way into the stories (only when there are figures or stories). */}
      {fresh && <TrustBoard />}

      {/* The Black Friday banner stood here until 24-11-2026: the owner took it out. Its strip and its sign now lead to the route. */}

      {/* The assistant's promise, right under the hero: where a visitor decides. */}
      {fresh && <AssistantDoor />}
      <HelpWays stars={featured} />

      <RouteSteps seasonal={inSeason} stars={featured} open={open} warm={warm}>
        <a className={s.help} href={help}>¿No sabes por dónde empezar? <b>Hablemos <Icon /></b></a>
      </RouteSteps>

      {/* 21-11-2026: who is behind it, after all the services and before how each one works (in review, like the route). */}
      {fresh && <HenryHand />}

      <section className={s.journey} id="recorrido">
        <div className={s.sectionHeading} data-reveal data-react="title"><div><span className={s.eyebrow}>Así funciona cada trámite</span><h2>No tienes que<br /><em>entenderlo todo hoy.</em></h2></div><p>Hagámoslo paso a paso. Así comienza tu experiencia con ContyGo.</p></div>
        <ol className={s.scenes}>{journey.map((step, i) => <li key={step.title} data-thread="step" data-reveal data-react="scene"><span className={s.stepDot} aria-hidden="true"><b>0{i + 1}</b></span><span className={s.sceneImage}><Image src={step.image} alt="" fill sizes="(max-width:760px) 92vw, 30vw" /></span><span className={s.stepNumber}>0{i + 1}</span><h3>{step.title}</h3><p>{step.text}</p></li>)}</ol>
        <a className={s.inlineLink} href="#servicios">Elegir dónde empezar <Icon /></a>
      </section>

      {/* 21-11-2026: the app as a guided tour (PlatformTour); the section before it, a still phone beside a list. */}
      {fresh ? <PlatformTour /> : <section className={s.platform} id="plataforma" data-thread="platform">
        <div className={s.platformVisual} data-anim data-reveal data-react="phone" data-react-y=".2">
          <span className={s.appAura} aria-hidden="true" />
          <div className={s.appPhone} data-thread="phone"><AppPhone /></div>
          <span className={s.realUi}>Ilustración de tu expediente en ContyGo</span>
        </div>
        <div className={s.platformCopy} data-reveal data-react="title"><span className={s.eyebrow}>Tu expediente, conectado</span><h2>La app organiza.<br /><em>El equipo<br />te acompaña.</em></h2><p>La tecnología pone orden. Las personas te ayudan a avanzar. Tu preparación tiene un lugar, desde el primer documento hasta el siguiente paso.</p><ul><li data-react="pop"><Icon kind="file" /><div><strong>Tu información, en un lugar.</strong><span>Aporta los datos y documentos que tu servicio necesita.</span></div></li><li data-react="pop"><Icon kind="path" /><div><strong>Sabes qué viene después.</strong><span>Consulta el recorrido y las indicaciones de tu preparación.</span></div></li><li data-react="pop"><Icon kind="chat" /><div><strong>Hay alguien del otro lado.</strong><span>Comunícate con el equipo desde Soporte en tu cuenta.</span></div></li></ul><a className={s.inlineLink} href="#servicios">Conocer mi servicio <Icon /></a></div>
      </section>}

      {/* Navy ink sheet: the certificate always reads on the brand navy, in both appearances. */}
      <div className={`${s.inkSheet} ${themeStyles.surface}`} data-contygo-theme="dark" data-react="sheet" data-react-y=".25"><RegistryStage /></div>

      {/* Where «Preguntar también es avanzar» was. The new page had here a second way into the assistant («¿Listo? Tu
          contrato…»); the owner had it removed on 23-11-2026: «no tiene sentido repetirlo 2 veces». Its questions are
          answered by the assistant, which the menu's «Preguntas» now opens. The old list stays with the old page. */}
      {!fresh && <section className={s.faq} id="preguntas" data-thread="faq">
        <div className={s.faqIntro} data-reveal data-react="title"><span className={s.eyebrow}>Claridad antes de decidir</span><h2>Preguntar también<br /><em>es avanzar.</em></h2><p>Toca una pregunta y te respondemos aquí mismo. Si te queda otra, el equipo te contesta por WhatsApp.</p><a className={s.inlineLink} href="#empezar">Prefiero verlo en vídeo <Icon /></a></div>
        <div className={s.chat} data-anim data-reveal>
          <div className={s.chatHead}><span className={s.chatAvatar}><Image src="/contygo/v7/simbolo-oscuro.png" alt="" width={568} height={640} sizes="24px" /></span><span><strong>ContyGo</strong><small><i aria-hidden="true" />Respuestas claras, en español</small></span></div>
          <div className={s.chatBody}>
            <p className={s.chatHello}>Hola. Estas son las preguntas que más nos hacen. Toca la tuya.</p>
            {faqs(fromPrice, visaFrom).map(([question, answer]) => <details key={question} className={s.qa}><summary>{question}</summary><div className={s.reply}><span className={s.typing} aria-hidden="true"><i /><i /><i /></span><p>{answer}</p></div></details>)}
          </div>
          <a className={s.composer} href={help}><span>¿Otra pregunta? <b>Escríbele al equipo</b></span><i><Icon kind="send" /></i></a>
        </div>
      </section>}

      <Finale onOpen={open} />

      {/* The partners (brief, 13-11-2026): each one answers for its own service. With no logo yet, its initials.
          None since 23-11-2026 (the driver's licence left the page), so the strip is not drawn. */}
      {ALLIES.length > 0 && <section className={s.allies} aria-labelledby="aliados-titulo">
        <div><h2 id="aliados-titulo" className={s.eyebrow}>Nuestros aliados</h2><p>Cada aliado presta y responde por su propio servicio.</p></div>
        <ul>{ALLIES.map(ally => <li key={ally.name}>
          <span className={s.allyMark} aria-hidden="true">{OWNER_PENDING.allyLogo ? <Image src={OWNER_PENDING.allyLogo} alt="" width={96} height={96} /> : ally.initials}</span>
          <span><strong>{ally.name}</strong><small>{ally.service}</small></span>
        </li>)}</ul>
      </section>}
      <GreenThread scope={main} />
    </main>
    <footer className={s.footer}>
      <div><a href="#inicio" className={s.logo}><Image src={logo} width={3000} height={849} alt="ContyGo" sizes="150px" /></a><span>Siempre contigo. Paso a paso.</span></div>
      <p>Henry Orellana es consultor de inmigración registrado en Utah (Reg. 14304807-IC00). No es abogado y no puede dar asesoría legal ni realizar los servicios legales que realiza un abogado. El registro no constituye un aval del Estado de Utah. ContyGo ofrece asistencia administrativa y tecnológica, y no garantiza decisiones ni tiempos de las autoridades.</p>
      <p>ContyGo es una marca de USA LATINO PRIME LLC · Highland, Utah</p>
      <div className={s.footerBottom}><span>© 2026 USA LATINO PRIME LLC</span><a href="/terminos">Términos</a><a href="/privacidad">Privacidad</a><a href={PUBLIC_REGISTER} target="_blank" rel="noopener noreferrer">Registro público de Utah <span aria-hidden="true">↗</span></a><a href="https://contygo.app/entrar">Entrar <span aria-hidden="true">↗</span></a>{fresh && <button type="button" className={heroStyles.soundSwitch} aria-pressed={!muted} onClick={() => silence(!muted)}>{muted ? "Activar sonidos" : "Silenciar sonidos"}</button>}</div>
    </footer>
    {/* Whenever the hero button is out of sight (above or still below the fold), the dock offers it. */}
    <div className={s.dock} data-show={!heroVisible && dock && !service} aria-hidden={heroVisible || !dock || Boolean(service)}>
      {fresh
        ? <a href="#contrato" tabIndex={!heroVisible && dock && !service ? 0 : -1} onClick={event => { event.preventDefault(); openAssistant(); }}><span><strong>Haz tu contrato tú mismo</strong><small>{fromPrice ? `En ${CONTRACT_TIME} · desde ${fromPrice}` : `En ${CONTRACT_TIME}`}</small></span><i><Icon /></i></a>
        : <a href="#servicios" tabIndex={!heroVisible && dock && !service ? 0 : -1}><span><strong>Elige tu trámite</strong><small>{fromPrice ? `Precios desde ${fromPrice}` : "Precio publicado antes de empezar"}</small></span><i><Icon /></i></a>}
    </div>
    <LandingChat hidden={Boolean(service)} raised={!heroVisible && dock && !service} onService={open} />
    {linked && <div className={s.linkVeil} data-open={Boolean(service)} aria-hidden="true" onTransitionEnd={event => { if (event.target === event.currentTarget && !service) setLinked(false); }}>
      <span><Image src="/contygo/brand/symbol-dark.png" alt="" width={1024} height={1024} sizes="72px" priority /></span>
      {/* Without JavaScript the guide never opens: the landing stays readable. */}
      <noscript dangerouslySetInnerHTML={{ __html: `<style>.${s.linkVeil}{display:none}</style>` }} />
    </div>}
    {service && <ServiceCinemaDialog service={service} origin={origin} onClose={closeService} />}
    {/* The first time the brand's sound plays: what it was, and how to silence it. */}
    {fresh && <div className={heroStyles.soundNote} data-show={soundNote || undefined} role="status" aria-hidden={!soundNote}>
      <span>Sonido activado</span><button type="button" tabIndex={soundNote ? 0 : -1} onClick={() => silence(true)}>Silenciar</button>
    </div>}
    {/* Development only: the pieces of the hero under review, to take off and put back (useHeroParts). */}
    {process.env.NODE_ENV === "development" && fresh && <div className={heroStyles.parts}>
      {heroPanel && <ul>{HERO_PARTS.map(([part, label]) => <li key={part}><button type="button" aria-pressed={!heroOff.includes(part)} onClick={() => toggleHero(part)}>{label}</button></li>)}</ul>}
      <button type="button" aria-expanded={heroPanel} onClick={() => setHeroPanel(open => !open)}>{heroPanel ? "Cerrar" : "Hero: quitar o poner"}</button>
    </div>}
  </div>;
}
