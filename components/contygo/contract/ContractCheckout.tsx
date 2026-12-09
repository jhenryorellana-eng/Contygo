"use client";

/* Ficha de contratación dentro del recorrido (rediseño 28-09-2026: paso a paso y guiada).
   Una pregunta por pantalla, letra grande y botones grandes: la usan personas de 40 a 60 años que
   usan poco la tecnología. En cada paso la guía por voz dice qué va y va iluminando el campo que
   nombra (frases fijas, grabadas, sin datos de la persona). Al final, un resumen para revisar,
   la casilla de aceptación y el CAPTCHA → «Enviar mi código» → código → firma.
   Sin base de datos (guía §2 bis): este navegador guarda el flujo en sessionStorage (la ficha, el
   verificationId y el cuerpo exacto de la 1.ª llamada) y lo borra al terminar; la Idempotency-Key de
   cada intento vive en memoria. La clave de contygo solo está en el servidor (/api/contratar/*) y la
   URL de firma solo existe en memoria, para el botón. */
import Image from "next/image";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import type { ContygoService } from "@/lib/contygo-catalog";
import { US_STATES } from "@/lib/agent/visa-intake";
import { normalizeAnswer, normalizeEmail, publicRef, text, validateContractForm, PHONE_US_MESSAGE, type FieldErrors } from "@/lib/contygo-api/checkout";
import { missingQuestions, type ContractQuestion } from "@/lib/contygo-api/variants";
import { ACCOUNT_LOGIN_URL, asylumMessage, fixContactMessages, ineligibleMessage, outcomeMessage, previoMessage, readResend, serviceAlreadyLiveMessage, whatsappAsylumMessage, whatsappHearingMessage, whatsappHelpMessage, whatsappPrevioMessage, whatsappSwitchToAdvisorMessage, HEARING_ADVISOR_MESSAGE, HEARING_TOO_CLOSE_MESSAGE, RECOGNIZED_MESSAGE, type ScreenOutcome } from "@/lib/contygo-api/messages";
import { crmWaLink, waLink } from "@/lib/config";
import type { PublicServiceView } from "@/lib/contygo-api/catalog";
import type { AnswerValue } from "@/lib/contygo-api/types";
import type { PriorityOutcome } from "@/lib/agent/adjustment-intake";
import type { AsylumOutcome } from "@/lib/agent/asylum-intake";
import type { HearingOutcome } from "@/lib/agent/hearing-intake";
import { getServiceGuideUrl } from "@/lib/contygo";
import {
  PAYMENT_NOTE_EXACT_TOTAL, PAYMENT_NOTE_NO_OPTIONS, PAYMENT_NOTE_NO_ROW, PAYMENT_NOTE_NOT_QUOTABLE, defaultPaymentOption, extraPartiesNote, formatMoney, hasRolePricing, installmentIdForRequest,
  optionForSelection, paymentLabel, paymentOptionsOf, paymentShape, quoteForPlan, reconcileSelection, selectionOf,
} from "@/lib/contygo-api/payment-options";
import {
  clearDraft, newExternalRef, newIdempotencyKey, pageAttribution, readContract, readDraft, saveContract, saveDraft,
  type DraftForm, type DraftPerson, type SentVerification,
} from "@/lib/contygo-api/browser";
import { afterOutcome, confirmKey, confirmRetryDelay, retriesConfirmAlone, startKey, type Pending } from "@/lib/contygo-api/checkout-keys";
import type { GuideLineId } from "@/lib/agent/guide-scripts";
import type { CallContact, CallPerson } from "@/lib/agent/live-call-config";
import { useVisaVoice } from "../juvenil/useVisaVoice";
import type { ClosingVoice } from "../juvenil/closingSpeech";
import { useGuide } from "../guide/useGuide";
import GuideCaption from "../guide/GuideCaption";
import PhoneField, { COUNTRIES, splitPhone } from "../guide/PhoneField";
import AdvisorSwitch from "./AdvisorSwitch";
import { trackJourney } from "@/lib/meta/pixel-client";
import s from "./ContractCheckout.module.css";

type Terms = { version: string; es: string; en: string };
/** contygo's verdict asked by the form itself (when the chat had none, or after answering what was missing); null: unknown. */
type EarlyVerdict = { eligible: boolean; reasons: string[]; allowedPlanIds?: string[] } | null;
type ServiceData = { service: PublicServiceView | null; checkoutEnabled?: boolean; reason?: string; terms: Terms; captchaSiteKey: string | null; eligibility?: EarlyVerdict };
/** The same data once the service is known to be contractable. */
type ReadyData = Omit<ServiceData, "service"> & { service: PublicServiceView };
type Person = DraftPerson;
/** `action`: the exit the notice offers under its text (FIX_CONTACT): the account login or the WhatsApp number. */
type Notice = { title: string; detail?: string; tone: "info" | "error" | "success"; action?: "login" | "whatsapp" };
type Result = { clientCreated: boolean; caseNumber: string; signingUrl: string | null; token: string | null; serviceAlreadyLive: string | null; firstName: string };
type Stage = "loading" | "form" | "code" | "done" | "blocked" | "failed";
type ApiOutcome = ScreenOutcome & {
  errors?: FieldErrors; maskedEmail?: string; expiresAt?: string | null; caseNumber?: string; signingUrl?: string; token?: string;
  verificationId?: string; body?: SentVerification["body"]; ticket?: string; role?: string | null; retryAfter?: number | null; ref?: string; code?: string; clientCreated?: boolean; firstName?: string;
};
type Step = "questions" | "name" | "contact" | "address" | "people" | "plan" | "review";

/** Whole dollars when exact, two decimals otherwise (an installment is never rounded). */
const cents = formatMoney;
/** The contract phone is US only (+1). A value that is not +1 (the reveal phone may be international) is not carried over. */
const isUsPhone = (value: string) => /^\+1\d{0,10}$/.test(value.trim());
/** «Confirmar» goes alone up to this many times while contygo is still creating the contract. */
const CONFIRM_ATTEMPTS = 3;

/** Each step: what it asks, which validator errors belong to it and what the guide says there. */
/** The last three taps and the clay scene of each (public/contygo/v8/viaje). */
const LAST_TAPS = [{ label: "Aceptar", scene: "llena" }, { label: "Código", scene: "confirmas" }, { label: "Firmar", scene: "firmas" }] as const;
const STEPS: Record<Step, { label: string; title: string; lead?: string; guide?: GuideLineId; owns: (key: string) => boolean }> = {
  // Only when the chosen service asks something the conversation did not (a variant such as Visa Juvenil Premium). No recorded guide line.
  questions: { label: "Preguntas", title: "Unas preguntas sobre tu caso", lead: "Este servicio necesita saber esto antes de preparar tu contrato.", owns: key => key.startsWith("answers.") },
  name: { label: "Tu nombre", title: "¿Cómo te llamas?", lead: "Escríbelo tal como aparece en tus documentos.", guide: "contractName", owns: key => ["firstName", "middleName", "lastName"].includes(key) },
  contact: { label: "Contacto", title: "¿Cómo te escribimos?", lead: "A tu correo llega un código para confirmar que eres tú.", guide: "contractContact", owns: key => key === "email" || key === "phone" },
  address: { label: "Dirección", title: "¿Dónde vives?", lead: "La dirección donde recibes tu correspondencia.", guide: "contractAddress", owns: key => key.startsWith("address.") },
  people: { label: "Personas", title: "Personas de tu expediente", lead: "Sus nombres como aparecen en sus documentos.", guide: "contractPeople", owns: key => key.startsWith("parties") || key.startsWith("role.") },
  plan: { label: "Paquete", title: "Tu paquete", lead: "Precio publicado. Las tasas del gobierno, cuando aplican, van aparte.", guide: "contractPlan", owns: key => key === "servicePlanId" || key === "installmentOptionId" },
  review: { label: "Revisar", title: "Revisa y confirma", lead: "Si algo no está bien, toca «Cambiar».", guide: "contractReview", owns: key => key === "consent" },
};

declare global {
  interface Window { turnstile?: { render: (el: HTMLElement, options: Record<string, unknown>) => string; reset: (id?: string) => void; remove: (id: string) => void } }
}

/** Cloudflare Turnstile en modo explícito. Cada token vale una vez: se reinicia tras cada envío.
 *  `slot` names the place where the widget lives (review step, code screen): a new place, a new widget. */
function useTurnstile(siteKey: string | null, slot: string) {
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  /** The widget's script did not arrive after three tries (a weak connection, a blocker): the form says so. */
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const element = container.current;
    if (!siteKey || !element || !slot) return;
    let cancelled = false, tries = 0, timer: number | undefined;
    const theme = element.closest("[data-contygo-theme]")?.getAttribute("data-contygo-theme") === "light" ? "light" : "dark";
    const mount = () => {
      if (cancelled || widget.current || !window.turnstile) return;
      widget.current = window.turnstile.render(element, {
        sitekey: siteKey, action: "contratar", theme, size: "flexible", language: "es",
        callback: (value: string) => setToken(value),
        "expired-callback": () => setToken(null),
        "error-callback": () => setToken(null),
      });
    };
    let script: HTMLScriptElement | null = null;
    // A script that fails to download leaves a dead tag: it is taken out and asked for again (26-11-2026; before, every
    // «Enviar mi código» answered «estamos confirmando que no eres un robot» until the person reloaded by themselves).
    const load = () => {
      if (cancelled) return;
      if (window.turnstile) { mount(); return; }
      script = document.querySelector<HTMLScriptElement>("script[data-turnstile]");
      if (!script) {
        script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true; script.defer = true; script.dataset.turnstile = "true";
        document.head.appendChild(script);
      }
      const tag = script;
      tag.addEventListener("load", () => { setFailed(false); mount(); }, { once: true });
      tag.addEventListener("error", () => {
        tag.remove();
        if (cancelled) return;
        if (++tries < 3) timer = window.setTimeout(load, 1500 * tries); else setFailed(true);
      }, { once: true });
    };
    load();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, [siteKey, slot]);
  const reset = useCallback(() => { setToken(null); if (widget.current && window.turnstile) window.turnstile.reset(widget.current); }, []);
  // Sin clave de sitio (desarrollo), el servidor no exige CAPTCHA.
  return { container, token: siteKey ? token : "dev", reset, required: Boolean(siteKey), failed };
}

async function postJson(url: string, body: unknown) {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
  const data = await response.json().catch(() => null) as ({ ok?: boolean; error?: string; outcome?: ApiOutcome } & Record<string, unknown>) | null;
  const header = Number(response.headers.get("Retry-After"));
  return { status: response.status, data, retryAfter: Number.isFinite(header) && header > 0 ? header : null };
}

/** +13055550199 → 🇺🇸 +1 (305) 555-0199, for the summary. */
function phoneLabel(value: string) {
  const { country, national } = splitPhone(value);
  const shown = country.dial === "1" && national.length === 10 ? `(${national.slice(0, 3)}) ${national.slice(3, 6)}-${national.slice(6)}` : national.replace(/(\d{3,4})(?=\d)/g, "$1 ");
  return `${(COUNTRIES.find(c => c.dial === country.dial) ?? country).flag} +${country.dial} ${shown}`;
}

/** Preparación de audiencia: el paquete de la audiencia que dio la conversación (por su nombre en contygo), si lo hay. */
const hearingPlan = (plans: PublicServiceView["plans"], kind: HearingOutcome["kind"] | undefined) => {
  const words = kind === "tercera" ? /tercera|merito/ : kind === "segunda" ? /segunda|preliminar/ : null;
  return words ? plans.find(plan => words.test(text(plan.name).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase())) : undefined;
};

/** The packages contygo allows with these answers (allowedPlanIds), when it says so and they are in the catalog; else all. */
const allowedPlans = (plans: PublicServiceView["plans"], allowed: string[] | undefined) =>
  allowed?.length && plans.some(plan => allowed.includes(plan.id)) ? plans.filter(plan => allowed.includes(plan.id)) : plans;

/** Sin la fecha a mano falta la respuesta del boletín: el contrato en línea no puede salir aunque contygo no diga que no. */
const previoWithAdvisor = (priority: PriorityOutcome | undefined, eligible: boolean | null | undefined) =>
  Boolean(priority?.previo && (eligible === false || priority.status === "unknown"));

/** The conversation already sends this person to an advisor (the form would only show that): no online contract to choose. */
export const journeyNeedsAdvisor = (journey: { eligible?: boolean | null; priority?: PriorityOutcome; asylum?: AsylumOutcome; hearing?: HearingOutcome } | null | undefined) =>
  Boolean(journey && (previoWithAdvisor(journey.priority, journey.eligible) || journey.asylum?.advisor || journey.hearing?.advisor || journey.eligible === false));

type Props = {
  service: ContygoService;
  /** From the journey: its conversation lives in this browser, not on the server (guía §2 bis). */
  displayName?: string;
  phone?: string;
  /** The email the person wrote before the closing film (21-10-2026): the contact step starts with it. */
  email?: string;
  answers?: Record<string, AnswerValue>;
  eligible?: boolean | null;
  externalRef?: string;
  /** Ajuste de estatus: la fecha de prioridad aún no está vigente (o no la tiene a mano) → contrato previo con un asesor. */
  priority?: PriorityOutcome;
  /** Reforzamiento de Asilo: plazo vencido, sin fecha o audiencia en pocos días → un asesor (y la Apelación si toca). */
  asylum?: AsylumOutcome;
  /** Preparación de audiencia: la preparación que le toca (elige su paquete) o, sin audiencia, WhatsApp con Henry. */
  hearing?: HearingOutcome;
  voice?: ClosingVoice;
  /** Visa Juvenil: back to the Básico / Premium picker. */
  onChangeService?: () => void;
  /** Where this contract is being made («asistente-web», «ficha-web»): it travels with the contract as `utm_via`, so
   *  the platform can tell the contracts people made by themselves on the site, and through what (22-11-2026). */
  via?: string;
  /** What the form holds so far, each time it changes: the assistant shows it on a sheet that fills itself. It never
   *  leaves the screen. */
  onProgress?: (snapshot: ContractSnapshot) => void;
  /** The person's data as the assistant took it during the live call (03-12-2026): the form opens with it and goes
   *  straight to the first thing still missing. Every field can still be changed. */
  seed?: CallContact;
  /** The contract inside the assistant's live call (03-12-2026: «que el contrato también tenga a Live 4… que el bot termine
   *  con todo el proceso en esa misma interacción»). The assistant speaks, so the form's own guide stays silent; the people
   *  and the plan it heard go in; it is told what the form is doing, and it can press «Enviar mi código» and «Confirmar».
   *  Only who talks and who presses changes: the checks, the code, the keys and the signature are the form's own. */
  call?: ContractCall;
};
/** What the assistant is told of the form, each time it changes. */
export type ContractCallState = { stage: ContractSnapshot["stage"]; step: string; accepted: boolean; busy: boolean; notice: string; tone: "info" | "error" | "success" | ""; maskedEmail: string; signingUrl: boolean; caseNumber: string };
/** The two buttons the assistant can press for the person. */
export type ContractRemote = { send: () => void; confirm: (code: string) => void };
export type ContractCall = { people?: CallPerson[]; plan?: { planId: string; installmentId: string }; remote: MutableRefObject<ContractRemote | null>; onState: (state: ContractCallState) => void };
/** The contract as it stands on screen (ContractSheet). */
export type ContractSnapshot = {
  stage: "loading" | "form" | "code" | "done" | "blocked" | "failed"; stepLabel: string; stepIndex: number; steps: number;
  firstName: string; lastName: string; email: string; phone: string; city: string; state: string; plan: string; people: number; caseNumber: string;
};

/** The page's attribution plus how the contract was made (`utm_via`; the server keeps only utm_* keys). */
function viaAttribution(via?: string) {
  const page = pageAttribution();
  return via && page ? { ...page, utm: { ...page.utm, utm_via: via } } : page;
}

export default function ContractCheckout({ service, displayName = "", phone = "", email = "", answers, eligible = null, externalRef, priority, asylum, hearing, voice: sharedVoice, onChangeService, via, onProgress, seed, call }: Props) {
  const ownVoice = useVisaVoice();
  const guide = useGuide(sharedVoice ?? ownVoice);
  const [data, setData] = useState<ReadyData | null>(null);
  const [phoneHint, setPhoneHint] = useState(false);
  /** The short reference of the web attempt the server named (WEB-XXXXXX), for the WhatsApp message. */
  const [helpRef, setHelpRef] = useState<string | null>(null);
  // «Terminar con un asesor» (29-10-2026): always at hand; it grows into an invitation when the person seems stuck.
  const [stuck, setStuck] = useState(false);
  const [toAdvisor, setToAdvisor] = useState(false);
  const errorRounds = useRef(0), backs = useRef(0), inviteNext = useRef(false);
  /** The blocked screen offers «Reintentar» when what failed may pass (a cut, a hiccup). */
  const [retryable, setRetryable] = useState(false);
  const [stage, setStage] = useState<Stage>("loading");
  const [step, setStep] = useState<Step>("name");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  /** contygo's «no» found by the form itself (the chat had no verdict): the same exit as the chat's «no». */
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [maskedEmail, setMaskedEmail] = useState("");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [pendingRestart, setPendingRestart] = useState(false);
  const [form, setForm] = useState<DraftForm>({ firstName: "", middleName: "", lastName: "", email: "", phone: "", line1: "", apartment: "", city: "", state: "", zip: "", locale: "es", planId: "", installmentId: "" });
  const [persons, setPersons] = useState<Person[]>([]);
  /** Questions of this service the conversation did not answer, and the answers given here. */
  const [missing, setMissing] = useState<ContractQuestion[]>([]);
  const [extraAnswers, setExtraAnswers] = useState<Record<string, AnswerValue>>({});
  const [consent, setConsent] = useState<{ accepted: boolean; at: string }>({ accepted: false, at: "" });
  const [sent, setSent] = useState<SentVerification | null>(null);
  /** While the flow runs, this tab keeps it in sessionStorage; at the end it forgets it. */
  const [keeping, setKeeping] = useState(false);
  /** A form restored from this tab (the guide reopened, or Básico ↔ Premium) opens on its first unfinished step. */
  const resumeAtGap = useRef(false);
  const reference = useRef("");
  const pending = useRef<Pending | null>(null);
  const resendKey = useRef<string | null>(null);
  const journey = useRef({ displayName, phone, email, answers, eligible, externalRef, priority, asylum, hearing, seed, call });
  journey.current = { displayName, phone, email, answers, eligible, externalRef, priority, asylum, hearing, seed, call };
  const personKey = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const codeInput = useRef<HTMLInputElement>(null);
  const uid = useId();
  const captcha = useTurnstile(data?.captchaSiteKey ?? null, stage === "code" ? "code" : stage === "form" && step === "review" ? "review" : "");

  /** What a «no» of contygo says here: a hearing too close for its notice has its own words. */
  const refusal = useCallback((reasons: string[] = []) =>
    service.id === "preparacion-audiencia" && reasons.includes("event_too_close") ? HEARING_TOO_CLOSE_MESSAGE : ineligibleMessage(service.id), [service.id]);

  const load = useCallback(async () => {
    setStage("loading"); setNotice(null);
    // What the conversation already decided (an advisor on WhatsApp) does not depend on loading the service:
    // «No pudimos cargar los datos» never stands in for it.
    const known = journey.current;
    reference.current = known.externalRef || reference.current;
    const advisorNotice = previoWithAdvisor(known.priority, known.eligible) ? previoMessage(known.priority!.status === "unknown" ? "unknown" : known.priority!.near ? "near" : "far")
      // Asilo con el plazo vencido, sin fecha o con la audiencia en pocos días: el contrato lo prepara un asesor, aunque contygo lo acepte.
      : known.asylum?.advisor ? asylumMessage(known.asylum)
      // Preparación de audiencia sin una audiencia programada (o tan pronto que no da tiempo): Henry, por WhatsApp.
      : known.hearing?.advisor ? (known.hearing.tooClose ? HEARING_TOO_CLOSE_MESSAGE : known.hearing.kind === "none" ? HEARING_ADVISOR_MESSAGE : ineligibleMessage(service.id))
      : known.eligible === false ? ineligibleMessage(service.id) : null;
    if (advisorNotice) { setRetryable(false); setStage("blocked"); setNotice({ tone: "info", ...advisorNotice }); return; }
    try {
      // Without the chat's verdict (contygo did not answer then, or this is another variant), the form asks for it now:
      // a «no» is said before the person types anything, not at the end.
      const { status, data: body } = await postJson("/api/contratar/servicio", { serviceId: service.id, ...(known.eligible == null ? { answers: known.answers ?? {} } : {}) });
      // Not in contygo's catalog (yet): not a connection problem, the service is not contracted online.
      if (status === 404 && body?.error === "service_not_contractable") { setRetryable(false); setStage("blocked"); setNotice({ tone: "info", ...outcomeMessage({ step: "UNAVAILABLE_ONLINE" }) }); return; }
      // Our own brake by address (many people behind one network): not a connection problem, and it passes by itself.
      if (status === 429) { setStage("failed"); setNotice({ tone: "error", title: "Estamos recibiendo muchas solicitudes.", detail: "Espera un minuto y toca «Reintentar». Lo que ya escribiste se conserva." }); return; }
      if (status !== 200 || !body?.ok) throw new Error(body?.error ?? String(status));
      const answer = body as unknown as ServiceData;
      const from = journey.current;
      reference.current = from.externalRef || reference.current;
      // Kill switch (CONTYGO_CHECKOUT_ENABLED=0) or a catalog the key cannot read: WhatsApp from the first moment.
      if (answer.checkoutEnabled === false || !answer.service) {
        setRetryable(false); setStage("blocked"); setNotice({ tone: "info", ...outcomeMessage({ step: "UNAVAILABLE_ONLINE" }) });
        return;
      }
      if (answer.eligibility?.eligible === false) { setVerdict(false); setRetryable(false); setStage("blocked"); setNotice({ tone: "info", ...refusal(answer.eligibility.reasons) }); return; }
      // Only the packages these answers allow; in Preparación de audiencia, the one of the hearing the chat gave (contygo
      // does not accept the other).
      const permitted = allowedPlans(answer.service.plans, answer.eligibility?.allowedPlanIds);
      const only = hearingPlan(permitted, journey.current.hearing?.kind);
      const next: ReadyData = { ...answer, service: { ...answer.service, plans: only ? [only] : permitted } };
      setData(next);
      // A contract already made in this tab goes straight to its screen (the link can be resent).
      const saved = readContract();
      if (saved?.serviceId === service.id) {
        setResult({ clientCreated: saved.clientCreated, caseNumber: saved.caseNumber, signingUrl: null, token: saved.token, serviceAlreadyLive: null, firstName: "" });
        setStage("done"); setNotice({ tone: "info", ...outcomeMessage({ step: "ALREADY_DONE", caseNumber: saved.caseNumber }) });
        return;
      }
      // Ajuste sin fecha vigente (contrato previo), asilo o audiencia con asesor, o un «no» de contygo: ya resuelto al empezar
      // (advisorNotice), antes de cargar el servicio.
      // A question this web cannot answer (a kind it does not know) is never guessed: WhatsApp.
      if (next.service.questions.some(question => question.kind === "unknown")) { setRetryable(false); setStage("blocked"); setNotice({ tone: "info", ...outcomeMessage({ step: "UNAVAILABLE_ONLINE" }) }); return; }
      // A question the conversation did not ask (another variant of the service) is asked here, first.
      const unanswered = missingQuestions(next.service.questions, from.answers);
      setMissing(unanswered);
      if (unanswered.length) setStep("questions");

      const draft = readDraft();
      // (What a call has just taken down is a new conversation, with its own reference: an older draft kept in this tab
      // must not come back over it.)
      const fresh = Boolean(from.seed && from.externalRef && draft?.externalRef !== from.externalRef);
      const mine = draft?.serviceId === service.id && !fresh ? draft : null;
      // Visa Juvenil Básico ↔ Premium (15-10-2026): the same conversation keeps what the person already wrote (name, contact,
      // address and people). The package, the acceptance and a code already sent belong to the other contract: they start again.
      const sibling = !mine && !fresh && draft && from.externalRef && draft.externalRef === from.externalRef ? draft : null;
      reference.current = from.externalRef || mine?.externalRef || reference.current || newExternalRef();
      if (mine) {
        // A draft from before the US-only phone may carry a foreign number: it does not go in the contract.
        const usable = isUsPhone(mine.form.phone) ? mine.form.phone : "";
        if (mine.form.phone && !usable) setPhoneHint(true);
        // A restored plan or payment option that contygo no longer offers falls back to the first plan / its default option.
        setForm({ ...mine.form, ...reconcileSelection(next.service.plans, mine.form.planId, mine.form.installmentId), phone: usable }); setPersons(mine.persons); setConsent(mine.consent);
        personKey.current = Math.max(personKey.current, ...mine.persons.map(person => person.key));
      } else {
        const plan = hearingPlan(next.service.plans, from.hearing?.kind) ?? next.service.plans[0];
        if (sibling) {
          const roles = new Set(next.service.partyRoles.map(role => role.roleKey));
          const kept = sibling.persons.filter(person => roles.has(person.role));
          personKey.current = Math.max(personKey.current, ...kept.map(person => person.key));
          const added = next.service.partyRoles.filter(role => role.isRequired && !kept.some(person => person.role === role.roleKey))
            .map(role => ({ key: ++personKey.current, role: role.roleKey, firstName: "", middleName: "", lastName: "", dateOfBirth: "" }));
          setForm({ ...sibling.form, phone: isUsPhone(sibling.form.phone) ? sibling.form.phone : "", ...reconcileSelection(next.service.plans, plan?.id ?? "", "") });
          setPersons([...kept, ...added]);
        } else {
          const name = from.displayName.trim();
          // The reveal phone may be international; the contract needs +1. If it is not, the field starts empty with the hint.
          const prefill = from.phone && isUsPhone(from.phone) ? from.phone : "";
          if (from.phone?.trim() && !prefill) setPhoneHint(true);
          // What the assistant took down during the call fills what is still empty.
          const told = from.seed ?? {}, chosen = from.call?.plan;
          setForm(current => ({ ...current, ...reconcileSelection(next.service.plans, current.planId || chosen?.planId || plan?.id || "", current.installmentId || chosen?.installmentId || ""), firstName: current.firstName || told.firstName || name.split(" ")[0] || "", middleName: current.middleName || told.middleName || "", lastName: current.lastName || told.lastName || "", phone: current.phone || prefill, email: current.email || normalizeEmail(from.email) || "",
            line1: current.line1 || told.line1 || "", apartment: current.apartment || told.apartment || "", city: current.city || told.city || "", state: current.state || told.state || "", zip: current.zip || told.zip || "" }));
          // The people the assistant heard, each in a role of this service; a required role nobody was named for keeps its empty place.
          const heard = (from.call?.people ?? []).filter(person => next.service.partyRoles.some(role => role.roleKey === person.role));
          setPersons(current => current.length ? current : [
            ...heard.map(person => ({ key: ++personKey.current, role: person.role, firstName: person.firstName, middleName: person.middleName ?? "", lastName: person.lastName, dateOfBirth: person.dateOfBirth ?? "" })),
            ...next.service.partyRoles.filter(role => role.isRequired && !heard.some(person => person.role === role.roleKey)).map(role => ({ key: ++personKey.current, role: role.roleKey, firstName: "", middleName: "", lastName: "", dateOfBirth: "" })),
          ]);
        }
      }
      setKeeping(true);
      // A code already sent in this same conversation is still waiting on its screen.
      if (mine?.sent && mine.externalRef === reference.current) {
        setSent(mine.sent); setMaskedEmail(mine.sent.maskedEmail); setStage("code");
        setNotice({ tone: "info", ...outcomeMessage({ step: "ASK_CODE", maskedEmail: mine.sent.maskedEmail }) });
      } else { resumeAtGap.current = Boolean(mine || sibling || from.seed?.lastName || from.seed?.line1); setStage("form"); }
    } catch {
      setStage("failed");
      setNotice({ tone: "error", title: "No pudimos cargar los datos de tu servicio.", detail: "Revisa tu conexión e inténtalo de nuevo." });
    }
  }, [service.id, refusal]);
  useEffect(() => { void load(); }, [load]);

  // Guía §2 bis: while the flow runs this tab remembers it, so a refresh or a trip back to the video
  // keeps the form and a code already sent. sessionStorage only, never localStorage.
  useEffect(() => {
    if (!keeping || (stage !== "form" && stage !== "code")) return;
    saveDraft({ v: 1, serviceId: service.id, externalRef: reference.current, form, persons, consent, ...(sent ? { sent } : {}) });
  }, [keeping, stage, service.id, form, persons, consent, sent]);
  /** The flow is over: this browser forgets the form, the envelope and the body. */
  function finish() { setKeeping(false); setSent(null); clearDraft(); }

  const roles = useMemo(() => data?.service.partyRoles ?? [], [data]);
  const steps = useMemo<Step[]>(() => [...(missing.length ? ["questions" as const] : []), "name", "contact", "address", ...(roles.length ? ["people" as const] : []), "plan", "review"], [missing.length, roles.length]);
  const stepIndex = Math.max(0, steps.indexOf(step));
  const plan = data?.service.plans.find(item => item.id === form.planId) ?? data?.service.plans[0];
  // The assistant's sheet follows the form (what is on screen, to the screen).
  const report = useRef(onProgress);
  report.current = onProgress;
  const planName = text(plan?.name), caseNumber = result?.caseNumber ?? "", stageNow = stage as ContractSnapshot["stage"];
  useEffect(() => {
    report.current?.({ stage: stageNow, stepLabel: STEPS[step].label, stepIndex, steps: steps.length, firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), phone: form.phone.trim(),
      city: form.city.trim(), state: form.state, plan: steps.indexOf("plan") <= stepIndex || stageNow !== "form" ? planName : "", people: persons.length, caseNumber });
  }, [stageNow, step, stepIndex, steps, form.firstName, form.lastName, form.email, form.phone, form.city, form.state, planName, persons.length, caseNumber]);
  const installmentOptionId = installmentIdForRequest(plan, form.installmentId);
  const chosenOption = plan ? optionForSelection(plan, form.installmentId) ?? defaultPaymentOption(plan) : null;
  /** The people of the form against the package price by role: contygo publishes no price for this many (PRICE_NOT_QUOTABLE). */
  const chosenQuote = plan && chosenOption ? quoteForPlan(plan, chosenOption, persons) : null;
  const notQuotable = chosenQuote?.kind === "not_quotable";
  const input = useMemo(() => ({
    firstName: form.firstName, middleName: form.middleName, lastName: form.lastName, email: form.email, phone: form.phone,
    address: { line1: form.line1, apartment: form.apartment, city: form.city, state: form.state, zip: form.zip },
    locale: form.locale, servicePlanId: form.planId,
    // Only a chosen option WITH an id travels; the package's own default plan (id null) omits it. Amounts never travel.
    ...(installmentOptionId ? { installmentOptionId } : {}),
    parties: persons.map(({ role, firstName, middleName, lastName, dateOfBirth }) => ({ role, firstName, ...(middleName.trim() ? { middleName } : {}), lastName, ...(dateOfBirth ? { dateOfBirth } : {}) })),
    consent,
  }), [form, persons, consent, installmentOptionId]);
  useEffect(() => {
    if (!resumeAtGap.current || stage !== "form" || !data) return;
    resumeAtGap.current = false;
    if (missing.length) return;
    const check = validateContractForm(input, data.service);
    const gap = check.ok ? "review" : steps.find(item => Object.keys(check.errors).some(key => STEPS[item].owns(key)));
    if (gap) setStep(gap);
  }, [stage, data, missing.length, input, steps]);

  // The guide speaks when a step (or the code / done screen) appears, once the screen has settled.
  const spokenFor = useRef("");
  const guideRef = useRef(guide); guideRef.current = guide;
  useEffect(() => {
    const key = stage === "form" ? `form:${step}` : stage === "code" ? "code" : stage === "done" ? `done:${Boolean(result?.signingUrl)}` : "";
    if (!key || spokenFor.current === key) return;
    const line: GuideLineId | undefined = stage === "form" ? STEPS[step].guide : stage === "code" ? "contractCode" : result?.signingUrl ? "contractDone" : "contractDoneNoLink";
    // In the assistant's live call it is the assistant who speaks.
    if (!line || journey.current.call) { spokenFor.current = key; return; }
    // Marked as spoken only when it really plays: a timer cleared by a quick re-render must not leave
    // the previous screen's caption on this one.
    const timer = window.setTimeout(() => { spokenFor.current = key; guideRef.current.play(line); }, 450);
    return () => window.clearTimeout(timer);
  }, [stage, step, result?.signingUrl]);
  useEffect(() => () => guideRef.current.stop(), []);

  function show(outcome: ApiOutcome) {
    const roleLabel = outcome.step === "INVALID_PARTIES" ? text(roles.find(role => role.roleKey === outcome.role)?.label) : undefined;
    const message = outcomeMessage(outcome, roleLabel);
    const tone: Notice["tone"] = ["WRONG_CODE", "ERROR", "INVALID", "INVALID_PARTIES", "RETRY_LATER"].includes(outcome.step) ? "error" : "info";
    setNotice({ tone, ...message });
  }

  /** Go to a step and put the person on its first field (or its first error). */
  function goTo(next: Step, withErrors?: FieldErrors) {
    setStep(next);
    window.requestAnimationFrame(() => {
      body.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      const target = withErrors && Object.keys(withErrors).length
        ? root.current?.querySelector<HTMLElement>("[data-invalid=true] input, [data-invalid=true] select")
        : root.current?.querySelector<HTMLElement>("[data-step-body] input:not([type=radio]):not([type=checkbox]), [data-step-body] select");
      target?.focus({ preventScroll: true });
    });
  }
  /** Server-side field errors send the person back to the first step that has one. */
  function reopen(found: FieldErrors) {
    const first = steps.find(item => Object.keys(found).some(key => STEPS[item].owns(key))) ?? "review";
    setErrors(found); setStage("form"); goTo(first, found);
  }

  function handle(status: number, body: Awaited<ReturnType<typeof postJson>>["data"], retryAfter: number | null = null) {
    const outcome = body?.outcome;
    // contygo answered for good: the next attempt gets a new key. Only «busy» (IN_PROGRESS, 503, a cut, our own 429)
    // lets the same key and body be repeated as they are (guía §8). The decision is afterOutcome (unit-tested).
    pending.current = afterOutcome(pending.current, { status, outcome, error: body?.error });
    if (status === 429) { show({ step: "RETRY_LATER", reason: "destination", retryAfter }); return; }
    if (status === 403 && body?.error?.startsWith("captcha")) { setNotice({ tone: "error", title: "No pudimos confirmar que no eres un robot.", detail: "Espera a que se complete la verificación e inténtalo de nuevo." }); return; }
    // 502, 504, 503 or a page that is not JSON: our own route did not answer. It is «busy»: same key, same body.
    if (!outcome && (status >= 500 || status === 200)) { show({ step: "RETRY_LATER", reason: "busy" }); return; }
    // Anything else without an outcome (400, 404, 413…): not transient, but the person can still try again or write.
    if (status !== 200 || !outcome) { setRetryable(true); setStage("blocked"); show({ step: "ERROR" }); return; }
    if (outcome.ref) setHelpRef(outcome.ref);
    switch (outcome.step) {
      case "INVALID":
        if (outcome.errors?.code) { setErrors(outcome.errors); setNotice({ tone: "error", title: outcome.errors.code }); }
        else { show(outcome); reopen(outcome.errors ?? {}); }
        return;
      case "ASK_CODE":
        if (!outcome.body || !outcome.ticket || !outcome.verificationId) { finish(); setRetryable(false); setStage("blocked"); show({ step: "ERROR" }); return; }
        // Guía §4, paso 3: the UI keeps the verificationId and the exact body; the server keeps nothing.
        setSent({ body: outcome.body, ticket: outcome.ticket, verificationId: outcome.verificationId, maskedEmail: outcome.maskedEmail ?? "", expiresAt: outcome.expiresAt ?? null });
        setMaskedEmail(outcome.maskedEmail ?? ""); setCode(""); setStage("code"); show(outcome);
        // The person left their details (a path without the guide's contact step, like the assistant, has no other «Lead»).
        trackJourney("lead", reference.current, service);
        window.requestAnimationFrame(() => codeInput.current?.focus({ preventScroll: true }));
        return;
      case "SIGN": {
        const caseNumber = outcome.caseNumber ?? "", token = outcome.token ?? null;
        // Only the signed token (no personal data) stays, for the «gracias» page. The link stays in memory.
        finish();
        if (token) saveContract({ v: 1, serviceId: service.id, token, caseNumber, clientCreated: outcome.clientCreated });
        setResult({ clientCreated: outcome.clientCreated, caseNumber, signingUrl: outcome.signingUrl ?? null, token, serviceAlreadyLive: outcome.serviceAlreadyLive, firstName: outcome.firstName });
        setStage("done"); setNotice({ tone: "success", ...outcomeMessage(outcome) });
        trackJourney("contract", reference.current, service);
        return;
      }
      case "EXISTING_CLIENT": {
        // An account the checkout cannot link by itself (decision 2026-10-03): info screen with the WhatsApp CTA (prefilled with the
        // service and the WEB ref, already in helpRef) and the login link. No retry: only the team can adopt the phone.
        finish(); setRetryable(false); setStage("blocked"); setNotice({ tone: "info", ...outcomeMessage(outcome), action: "login" });
        return;
      }
      case "FIX_CONTACT": {
        // The code was used and the data does not fit an account: not a dead end. The used verification is dropped
        // (the next «Enviar mi código» is a normal first call: new key, new code) and the person goes back to the phone.
        if (outcome.reason !== "email_has_account" && outcome.reason !== "phone_in_use") { finish(); setRetryable(false); setStage("blocked"); show({ step: "HUMAN" }); return; }
        const fix = fixContactMessages({ reason: outcome.reason, phoneHint: outcome.phoneHint });
        setSent(null); setCode(""); setPendingRestart(false); pending.current = null;
        const found: FieldErrors = { phone: fix.fieldError };
        setErrors(found); setStage("form");
        // tone info: the phone field keeps the role=alert error, so a screen reader announces one alert, not two.
        setNotice({ tone: "info", title: fix.title, detail: fix.detail, action: outcome.reason === "email_has_account" ? "login" : "whatsapp" });
        goTo("contact", found);
        return;
      }
      case "SIGN_LINK_PENDING": {
        // The case exists but the link did not come back: show the case and offer «Enviarme el enlace» (/reenviar).
        const caseNumber = outcome.caseNumber ?? "", token = outcome.token ?? null;
        finish();
        if (token) saveContract({ v: 1, serviceId: service.id, token, caseNumber, clientCreated: outcome.clientCreated ?? false });
        setResult({ clientCreated: outcome.clientCreated ?? false, caseNumber, signingUrl: null, token, serviceAlreadyLive: null, firstName: outcome.firstName ?? "" });
        setStage("done"); setNotice({ tone: "info", ...outcomeMessage({ step: "SIGN_LINK_PENDING", caseNumber }) });
        trackJourney("contract", reference.current, service);
        return;
      }
      case "WRONG_CODE": setCode(""); show(outcome); return;
      case "RESTART": setSent(null); show(outcome); setStage("code"); setPendingRestart(true); return;
      case "INVALID_PARTIES": setSent(null); show(outcome); setStage("form"); goTo(steps.includes("people") ? "people" : "review"); return;
      case "PRICE_NOT_QUOTABLE": setSent(null); setStage("form"); goTo(steps.includes("people") ? "people" : "review"); setNotice({ tone: "error", ...outcomeMessage(outcome), action: "whatsapp" }); return;
      case "RETRY_LATER": show(outcome); return;
      // ERROR keeps the form (and a code already sent) so «Reintentar» comes back to where the person was.
      case "ERROR": setRetryable(true); setStage("blocked"); show(outcome); return;
      default: finish(); setRetryable(false); setStage("blocked"); show(outcome); // HUMAN, NOT_ELIGIBLE, UNAVAILABLE, UNAVAILABLE_ONLINE, NEEDS_ANSWERS
    }
  }

  /** «Continuar»: only this step's answers are checked; the rest waits for its own step. */
  /** Each question asked here needs a valid answer (the same rules as the conversation). */
  function questionErrors(): FieldErrors {
    return Object.fromEntries(missing.flatMap(question => normalizeAnswer(question, extraAnswers[question.id]) === null
      ? [[`answers.${question.id}`, question.kind === "date" ? "Elige la fecha." : question.kind === "state" ? "Elige el estado." : question.kind === "choice" ? "Elige una opción." : "Elige «Sí» o «No»."]] : []));
  }

  function next() {
    if (!data) return;
    const check = validateContractForm(input, data.service);
    const mine = step === "questions" ? questionErrors() : check.ok ? {} : Object.fromEntries(Object.entries(check.errors).filter(([key]) => STEPS[step].owns(key)));
    if (Object.keys(mine).length) {
      setErrors(current => ({ ...current, ...mine }));
      setNotice({ tone: "error", title: "Revisa lo que está marcado en rojo.", detail: Object.values(mine)[0] });
      window.requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("[data-invalid=true] input, [data-invalid=true] select")?.focus());
      return;
    }
    if (notQuotable && step === "plan") { setNotice({ tone: "error", ...outcomeMessage({ step: "PRICE_NOT_QUOTABLE" }), action: "whatsapp" }); return; }
    setNotice(null);
    setErrors(current => Object.fromEntries(Object.entries(current).filter(([key]) => !STEPS[step].owns(key))));
    const following = steps[stepIndex + 1];
    // The answers just given complete what contygo needs: its verdict now, not after the whole form.
    if (step === "questions" && journey.current.eligible == null) { void confirmAnswers(following); return; }
    if (following) goTo(following);
  }
  async function confirmAnswers(following: Step | undefined) {
    if (!data) return;
    setBusy(true);
    try {
      const { status, data: body } = await postJson("/api/contratar/servicio", { serviceId: service.id, answers: { ...journey.current.answers, ...extraAnswers } });
      const early = status === 200 && body?.ok ? (body as unknown as ServiceData).eligibility : null;
      if (early?.eligible === false) { finish(); setVerdict(false); setRetryable(false); setStage("blocked"); setNotice({ tone: "info", ...refusal(early.reasons) }); return; }
      if (early?.eligible) {
        setVerdict(true);
        const permitted = allowedPlans(data.service.plans, early.allowedPlanIds);
        if (permitted.length !== data.service.plans.length) {
          setData({ ...data, service: { ...data.service, plans: permitted } });
          setForm(current => ({ ...current, ...reconcileSelection(permitted, current.planId, current.installmentId) }));
        }
      }
    } catch { /* No verdict: «Enviar mi código» asks contygo again anyway. */ }
    finally { setBusy(false); }
    if (following) goTo(following);
  }
  function back() {
    setNotice(null);
    // Going back and forth is a sign of being lost: the next screen offers the advisor.
    backs.current += 1; if (backs.current >= 2) { inviteNext.current = true; backs.current = 0; }
    const previous = steps[stepIndex - 1]; if (previous) goTo(previous);
  }

  async function start() {
    if (!data || busy) return;
    const check = validateContractForm(input, data.service);
    if (!check.ok) { show({ step: "INVALID" }); reopen(check.errors); return; }
    const unanswered = questionErrors();
    if (Object.keys(unanswered).length) { show({ step: "INVALID" }); reopen(unanswered); return; }
    // Nothing is sent when contygo publishes no price for these people: the office quotes it.
    if (notQuotable) { setNotice({ tone: "error", ...outcomeMessage({ step: "PRICE_NOT_QUOTABLE" }), action: "whatsapp" }); return; }
    if (!captcha.token) {
      setNotice(captcha.failed
        ? { tone: "error", title: "No pudimos cargar la verificación de seguridad.", detail: "Revisa tu conexión y recarga la página: lo que escribiste se conserva. Si sigue igual, escríbenos.", action: "whatsapp" }
        : { tone: "info", title: "Un momento: estamos confirmando que no eres un robot.", detail: "Cuando termine la verificación, toca «Enviar mi código» otra vez." });
      return;
    }
    const answersNow = { ...journey.current.answers, ...extraAnswers };
    // After a cut, the same form and answers go again with the same key: contygo answers the same
    // and nothing is sent twice. Anything else is a new attempt with a new key.
    const fingerprint = JSON.stringify([input, answersNow]);
    const key = startKey(pending.current, fingerprint, newIdempotencyKey);
    pending.current = { op: "start", key, fingerprint };
    setErrors({}); setBusy(true);
    try {
      const { status, data: body, retryAfter } = await postJson("/api/contratar/iniciar", {
        serviceId: service.id, externalRef: reference.current, form: input, answers: answersNow, attribution: viaAttribution(via), idempotencyKey: key, captchaToken: captcha.token,
      });
      handle(status, body, retryAfter);
    } catch { show({ step: "RETRY_LATER", reason: "busy" }); }
    finally { captcha.reset(); setBusy(false); }
  }

  // Código caducado: se pide uno nuevo en cuanto hay un token de CAPTCHA fresco.
  const startRef = useRef(start); startRef.current = start;
  useEffect(() => {
    if (!pendingRestart || !captcha.token || busy) return;
    setPendingRestart(false);
    void startRef.current();
  }, [pendingRestart, captcha.token, busy]);

  async function confirm(heard?: string) {
    if (busy) return;
    // (`heard`: the code as the person said it to the assistant, instead of typed in the box.)
    const clean = (heard ?? code).replace(/\D/g, "");
    if (heard !== undefined) setCode(clean.slice(0, 6));
    if (clean.length !== 6) { setNotice({ tone: "error", title: "El código tiene 6 números." }); return; }
    if (!sent) { show({ step: "RESTART" }); setPendingRestart(true); return; }
    // The same code again after a cut reuses its key; a new code gets a new one (guía §4, paso 4).
    const key = confirmKey(pending.current, clean, sent.verificationId, newIdempotencyKey);
    pending.current = { op: "confirm", key, code: clean, verificationId: sent.verificationId };
    setBusy(true);
    try {
      // While contygo is still creating the contract («busy», 5xx, a cut), the same key and body go again by
      // themselves a couple of times: the person typed the code once and should not have to press again.
      for (let attempt = 1; ; attempt++) {
        let answer: Awaited<ReturnType<typeof postJson>> | null = null;
        try { answer = await postJson("/api/contratar/confirmar", { body: sent.body, verificationId: sent.verificationId, ticket: sent.ticket, code: clean, idempotencyKey: key }); } catch { answer = null; }
        const again = answer ? retriesConfirmAlone({ status: answer.status, outcome: answer.data?.outcome }) : true;
        if (!again || attempt >= CONFIRM_ATTEMPTS) {
          if (answer) handle(answer.status, answer.data, answer.retryAfter);
          else show({ step: "RETRY_LATER", reason: "busy" });
          return;
        }
        setNotice({ tone: "info", title: "Estamos confirmando tu contrato…", detail: "Puede tardar unos segundos. No cierres esta página." });
        await new Promise(resolve => window.setTimeout(resolve, confirmRetryDelay(answer?.retryAfter) * 1000));
      }
    } finally { setBusy(false); }
  }

  // The assistant's live call: its two buttons, and what it is told of the form.
  const confirmRef = useRef(confirm); confirmRef.current = confirm;
  const callRef = useRef(call); callRef.current = call;
  useEffect(() => {
    const remote = callRef.current?.remote;
    if (!remote) return;
    remote.current = { send: () => void startRef.current(), confirm: heard => void confirmRef.current(heard) };
    return () => { remote.current = null; };
  }, []);
  const noticeTitle = notice?.title ?? "", noticeTone = notice?.tone ?? "", signable = Boolean(result?.signingUrl), caseNow = result?.caseNumber ?? "";
  useEffect(() => {
    callRef.current?.onState({ stage: stage as ContractSnapshot["stage"], step, accepted: consent.accepted, busy, notice: noticeTitle, tone: noticeTone, maskedEmail, signingUrl: signable, caseNumber: caseNow });
  }, [stage, step, consent.accepted, busy, noticeTitle, noticeTone, maskedEmail, signable, caseNow]);

  async function resend() {
    if (busy || !result?.token) return;
    // One key per resend; a cut repeats it (guía §6).
    const key = resendKey.current ?? newIdempotencyKey();
    resendKey.current = key;
    setBusy(true);
    try {
      const { status, data: body, retryAfter } = await postJson("/api/contratar/reenviar", { token: result.token, idempotencyKey: key });
      const reading = readResend(status, body?.outcome as Parameters<typeof readResend>[1], retryAfter);
      // Busy / in progress / a cut: the next try repeats the same key; anything else gets a new one.
      if (reading.kind === "link" || !reading.keepKey) resendKey.current = null;
      if (reading.kind === "link") {
        setResult(current => current ? { ...current, signingUrl: reading.signingUrl } : current);
        setNotice({ tone: "success", title: "Listo: te lo enviamos también a tu correo y a tu app de ContyGo." });
      } else setNotice({ tone: reading.tone, title: reading.title, ...(reading.detail ? { detail: reading.detail } : {}) });
    } catch { show({ step: "RETRY_LATER", reason: "busy" }); }
    finally { setBusy(false); }
  }

  // Cada campo de la ficha y la clave con la que el validador nombra su error.
  const errorKey: Partial<Record<keyof typeof form, string>> = { line1: "address.line1", apartment: "address.apartment", city: "address.city", state: "address.state", zip: "address.zip" };
  const clear = (key: string) => setErrors(current => { if (!(key in current)) return current; const next = { ...current }; delete next[key]; return next; });
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) => {
    const value = event.target.value;
    setForm(current => ({ ...current, [key]: value }));
    clear(errorKey[key] ?? key);
  };
  const setPerson = (key: number, patch: Partial<Person>) => setPersons(current => current.map(person => person.key === key ? { ...person, ...patch } : person));
  /** A large, labelled field; `guide` names it for the voice guide's spotlight. */
  const field = (name: string, label: string, control: ReactNode, options: { hint?: string; guide?: string; wide?: boolean } = {}) =>
    <label className={s.field} data-invalid={Boolean(errors[name])} data-guided={(options.guide && guide.target === options.guide) || undefined} data-wide={options.wide || undefined}>
      <span className={s.label}>{label}</span>{control}
      {errors[name] ? <small className={s.error} role="alert">{errors[name]}</small> : options.hint ? <small className={s.hint}>{options.hint}</small> : null}
    </label>;
  // El contrato previo (fecha de prioridad sin llegar) lo pide con su propio mensaje: la persona no está atascada, está reservando.
  const previo = previoWithAdvisor(priority, eligible);
  const refused = eligible === false || verdict === false;
  const advisor = previo || Boolean(asylum?.advisor) || Boolean(hearing?.advisor) || refused;
  const whatsapp = waLink((previo ? whatsappPrevioMessage : asylum?.advisor || refused ? whatsappAsylumMessage : hearing?.advisor ? whatsappHearingMessage : whatsappHelpMessage)(service.name, helpRef ?? (reference.current ? publicRef(reference.current) : advisor && externalRef ? publicRef(externalRef) : null)));
  // «Terminar con un asesor»: a minute and a half on one screen, two rounds of fields in red or going back and forth, and
  // the switch invites. Each new screen starts calm (unless the person just went back twice).
  useEffect(() => {
    if (stage !== "form" && stage !== "code") return;
    errorRounds.current = 0; setStuck(inviteNext.current); inviteNext.current = false;
    const timer = window.setTimeout(() => setStuck(true), stage === "code" ? 120_000 : 90_000);
    return () => window.clearTimeout(timer);
  }, [stage, step]);
  useEffect(() => {
    if (notice?.tone !== "error") return;
    errorRounds.current += 1;
    if (errorRounds.current >= 2) setStuck(true);
  }, [notice]);
  const advisorHref = crmWaLink(whatsappSwitchToAdvisorMessage(service.name, {
    name: [form.firstName, form.lastName].filter(Boolean).join(" ") || journey.current.displayName,
    step: stage === "code" ? "el código de confirmación" : `${STEPS[step].label} (paso ${stepIndex + 1} de ${steps.length})`,
    ref: helpRef ?? (reference.current ? publicRef(reference.current) : externalRef ? publicRef(externalRef) : null),
  }));
  // (In the assistant's live call the person is already being helped: the way out to WhatsApp shows only if the form cannot go on.)
  const switchToAdvisor = call ? null : <AdvisorSwitch href={advisorHref} invite={stuck} opened={toAdvisor} onOpen={() => { setToAdvisor(true); setStuck(false); guide.stop(); }} onDismiss={() => setStuck(false)} />;
  const appealUrl = asylum?.appeal ? getServiceGuideUrl("apelacion") : null;
  /** «Reintentar» from the blocked screen: back to the code (if one was sent) or to the last step of the form. */
  function retryFromBlocked() {
    setNotice(null); setRetryable(false);
    if (sent) { setStage("code"); return; }
    if (!data) { void load(); return; }
    setStage("form"); goTo("review");
  }
  const extraCount = persons.length;
  const rolePriced = hasRolePricing(plan);
  const payOptions = paymentOptionsOf(plan);
  const stateName = US_STATES.find(item => item.code === form.state)?.name ?? (form.state === "PR" ? "Puerto Rico" : form.state);
  /** Review: «{name} · Total $T», the chosen breakdown and the extra people included. Old API (no paymentOptions): name · base price. */
  const planSummary: string[] = !plan ? [] : !chosenOption ? [`${text(plan.name)} · ${cents(plan.priceCents)}`]
    : chosenQuote?.kind === "row" ? [`${text(plan.name)} · Total ${cents(chosenQuote.row.totalCents)}`, paymentLabel(chosenQuote.row, chosenOption.frequency).line, ...(!rolePriced && extraPartiesNote(extraCount, plan.extraPartyPriceCents) ? [extraPartiesNote(extraCount, plan.extraPartyPriceCents) as string] : [])]
    : chosenQuote?.kind === "base_only" ? [`${text(plan.name)} · Desde ${cents(chosenQuote.row.totalCents)}`, paymentLabel(chosenQuote.row, chosenOption.frequency).line, PAYMENT_NOTE_EXACT_TOTAL]
    : chosenQuote?.kind === "not_quotable" ? [text(plan.name), PAYMENT_NOTE_NOT_QUOTABLE]
    : [text(plan.name), PAYMENT_NOTE_NO_ROW];
  /** «Sí», «14/05/2012» or «Texas», for the summary. */
  const answerLabel = (question: ContractQuestion, value: AnswerValue | undefined) => value === undefined ? "—"
    : typeof value === "boolean" ? value ? "Sí" : "No"
    : question.kind === "date" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split("-").reverse().join("/")
    : question.options?.find(option => option.code === value)?.label ?? value;
  const summary: { step: Step; title: string; lines: string[] }[] = [
    ...(missing.length ? [{ step: "questions" as const, title: "Tu caso", lines: missing.map(question => `${text(question.prompt)} ${answerLabel(question, extraAnswers[question.id])}`) }] : []),
    { step: "name", title: "Tu nombre", lines: [[form.firstName, form.middleName, form.lastName].filter(Boolean).join(" ")] },
    { step: "contact", title: "Contacto", lines: [form.email, form.phone ? phoneLabel(form.phone) : ""] },
    { step: "address", title: "Dirección", lines: [[form.line1, form.apartment].filter(Boolean).join(", "), [form.city, stateName, form.zip].filter(Boolean).join(", ")] },
    ...(roles.length ? [{ step: "people" as const, title: "Personas", lines: persons.map(person => `${text(roles.find(role => role.roleKey === person.role)?.label)}: ${[person.firstName, person.lastName].filter(Boolean).join(" ") || "—"}`) }] : []),
    { step: "plan", title: "Paquete", lines: [...planSummary, form.locale === "es" ? "Contrato y correos en español" : "Contract and emails in English"] },
  ];
  const talk = stage === "blocked" && (refused || Boolean(hearing?.advisor) || asylum?.kind === "late");
  const title = stage === "done" ? "Tu contrato está listo para firmar." : stage === "code" ? "Confirma que eres tú." : stage === "form" ? STEPS[step].title : talk ? "Hablemos de tu caso." : "Preparemos tu contrato.";

  /* The last three taps (03-12-2026; the owner chose the design «La asistente»): accept, the code, sign. The clay scene
     of each moment stands at the top (the ones of «Haz tu contrato tú mismo») and three dots say which one it is. Only
     what is seen changes: the steps, the code and the signature are the form's own, as always. */
  const lastTap = stage === "done" ? 2 : stage === "code" ? 1 : stage === "form" && step === "review" ? 0 : null;
  const lastNow = lastTap === 0 && consent.accepted ? 1 : lastTap ?? 0;

  return <div ref={root} className={s.checkout} data-stage={stage} data-call={call ? "" : undefined} aria-busy={busy || stage === "loading"}>
    <div className={s.card}>
      <header className={s.head}>
        <span className={s.eyebrow}><span className={s.nucleus} aria-hidden="true"><Image src="/contygo/brand/symbol-light.png" alt="" width={1024} height={1024} sizes="20px" /></span>{service.name} · Tu contrato</span>
        {onChangeService && (stage === "form" || stage === "blocked" || stage === "failed") && <button type="button" className={s.changeService} onClick={onChangeService}>Cambiar de servicio</button>}
        {lastTap !== null && <div className={s.lastTaps}>
          <Image key={LAST_TAPS[lastTap].scene} className={s.lastScene} src={`/contygo/v8/viaje/${LAST_TAPS[lastTap].scene}.webp`} alt="" width={1254} height={1254} sizes="150px" />
          <ol aria-label="Últimos pasos de tu contrato">{LAST_TAPS.map((tap, index) => {
            const done = index < lastNow;
            return <li key={tap.label} data-state={done ? "done" : index === lastNow ? "current" : "next"}><i aria-hidden="true">{done ? <svg viewBox="0 0 24 24" fill="none"><path d="m6 12.500 4 4 8-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg> : index + 1}</i><span>{tap.label}</span></li>;
          })}</ol>
        </div>}
        {stage === "form" && step !== "review" && <div className={s.progress} aria-label={`Paso ${stepIndex + 1} de ${steps.length}: ${STEPS[step].label}`}>
          <ol>{steps.map((item, index) => <li key={item} data-state={index < stepIndex ? "done" : index === stepIndex ? "current" : "next"}><span>{STEPS[item].label}</span></li>)}</ol>
          <p>Paso {stepIndex + 1} de {steps.length} · <strong>{STEPS[step].label}</strong></p>
        </div>}
        <h3 className={s.title} key={title}>{title}</h3>
        {stage === "form" && STEPS[step].lead && <p className={s.lead}>{STEPS[step].lead}</p>}
      </header>

      {!call && (stage === "form" || stage === "code" || stage === "done") && <GuideCaption guide={guide} />}
      {notice && <div className={s.notice} data-tone={notice.tone} role={notice.tone === "error" ? "alert" : "status"}><strong>{notice.title}</strong>{notice.detail && <span>{notice.detail}</span>}
        {notice.action === "login" && <a className={s.noticeLink} href={ACCOUNT_LOGIN_URL} target="_blank" rel="noopener noreferrer">Entrar a mi cuenta</a>}
        {notice.action === "whatsapp" && <a className={s.noticeLink} href={whatsapp} target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a>}</div>}

      {stage === "loading" && <div className={s.loading} role="status"><i /><i /><i /><span>Preparando tu contrato…</span></div>}
      {stage === "failed" && <div className={s.links}>
        <button type="button" className={s.secondary} onClick={() => void load()}>Reintentar</button>
        <a className={s.secondary} href={whatsapp} target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a>
      </div>}

      {stage === "form" && data && <form className={s.form} noValidate onSubmit={event => { event.preventDefault(); if (step === "review") void start(); else next(); }}>
        <div ref={body} className={s.stepBody} data-step-body key={step}>
          {step === "questions" && <div className={s.fields}>
            {missing.map(question => {
              const name = `answers.${question.id}`, value = extraAnswers[question.id], prompt = text(question.prompt);
              const setAnswer = (next: AnswerValue | undefined) => {
                setExtraAnswers(current => { const copy = { ...current }; if (next === undefined || next === "") delete copy[question.id]; else copy[question.id] = next; return copy; });
                clear(name);
              };
              if (question.kind === "yesno") return <div key={question.id} className={s.options} role="radiogroup" aria-label={prompt} data-invalid={Boolean(errors[name])}>
                <p className={s.groupTitle}>{prompt}</p>
                <div className={s.segmented}>{[true, false].map(choice => <label key={String(choice)} data-selected={value === choice}><input type="radio" name={`${uid}-${question.id}`} checked={value === choice} onChange={() => setAnswer(choice)} />{choice ? "Sí" : "No"}</label>)}</div>
                {errors[name] && <small className={s.error} role="alert">{errors[name]}</small>}
              </div>;
              if (question.kind === "date") {
                const today = new Date().toISOString().slice(0, 10), future = question.dateMode === "future_event";
                return <div key={question.id}>{field(name, prompt, <input type="date" min={future ? today : "1900-01-01"} max={future ? "2100-12-31" : today} value={typeof value === "string" ? value : ""} onChange={event => setAnswer(event.target.value || undefined)} />, { wide: true })}</div>;
              }
              return <div key={question.id}>{field(name, prompt, <select value={typeof value === "string" ? value : ""} onChange={event => setAnswer(event.target.value || undefined)}>
                <option value="">{question.kind === "choice" ? "Elige una opción" : "Elige el estado"}</option>
                {(question.options ?? []).map(option => <option key={option.code} value={option.code}>{option.label}</option>)}
              </select>, { wide: true })}</div>;
            })}
          </div>}

          {step === "name" && <div className={s.fields}>
            {field("firstName", "Nombre", <input autoComplete="given-name" maxLength={80} value={form.firstName} onChange={set("firstName")} placeholder="Ej.: María" />, { guide: "firstName" })}
            {field("middleName", "Segundo nombre (si tienes)", <input autoComplete="additional-name" maxLength={80} value={form.middleName} onChange={set("middleName")} />, { hint: "Puedes dejarlo vacío." })}
            {field("lastName", "Apellidos", <input autoComplete="family-name" maxLength={120} value={form.lastName} onChange={set("lastName")} placeholder="Ej.: López García" />, { guide: "lastName" })}
          </div>}

          {step === "contact" && <div className={s.fields}>
            {field("email", "Correo electrónico", <input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={160} value={form.email} onChange={set("email")} placeholder="nombre@correo.com" />, { hint: "Aquí te llega el código para confirmar.", guide: "email" })}
            <div className={s.field} data-invalid={Boolean(errors.phone)} data-guided={guide.target === "phone" || undefined}>
              <span className={s.label} id={`${uid}-phone`}>Teléfono</span>
              <PhoneField usOnly value={form.phone} onChange={value => { setForm(current => ({ ...current, phone: value })); clear("phone"); setPhoneHint(false); }} invalid={Boolean(errors.phone)} describedBy={`${uid}-phone-help`} />
              {errors.phone ? <small className={s.error} role="alert" id={`${uid}-phone-help`}>{errors.phone}</small> : <small className={s.hint} id={`${uid}-phone-help`}>{phoneHint && !form.phone ? PHONE_US_MESSAGE : "Un teléfono de EE. UU. (+1) para tu cuenta."}</small>}
            </div>
          </div>}

          {step === "address" && <div className={s.fields}>
            {field("address.line1", "Calle y número", <input autoComplete="address-line1" maxLength={200} value={form.line1} onChange={set("line1")} placeholder="Ej.: 1234 NW 7th St" />, { guide: "line1" })}
            {field("address.apartment", "Apartamento (si tienes)", <input autoComplete="address-line2" maxLength={200} value={form.apartment} onChange={set("apartment")} placeholder="Ej.: Apt 5B" />, { hint: "Puedes dejarlo vacío." })}
            {field("address.city", "Ciudad", <input autoComplete="address-level2" maxLength={120} value={form.city} onChange={set("city")} placeholder="Ej.: Miami" />, { guide: "city" })}
            <div className={s.pair}>
              {field("address.state", "Estado", <select autoComplete="address-level1" value={form.state} onChange={set("state")}>
                <option value="">Elige tu estado</option>
                {US_STATES.map(state => <option key={state.code} value={state.code}>{state.name}</option>)}
                <option value="PR">Puerto Rico</option>
              </select>, { guide: "state" })}
              {field("address.zip", "Código postal", <input inputMode="numeric" autoComplete="postal-code" maxLength={5} value={form.zip} onChange={event => set("zip")({ target: { value: event.target.value.replace(/\D/g, "").slice(0, 5) } })} placeholder="33125" />, { guide: "zip" })}
            </div>
          </div>}

          {step === "people" && <div className={s.fields} data-guided-zone={guide.target === "people" || undefined}>
            {roles.map(role => {
              const list = persons.filter(person => person.role === role.roleKey);
              const label = text(role.label);
              return <div key={role.roleKey} className={s.role}>
                <p className={s.roleTitle}>{label}{role.isRequired ? <em>Obligatorio</em> : <em data-optional>Opcional</em>}</p>
                {errors[`role.${role.roleKey}`] && <small className={s.error} role="alert">{errors[`role.${role.roleKey}`]}</small>}
                {list.map(person => {
                  const index = persons.indexOf(person);
                  return <fieldset key={person.key} className={s.person}>
                    <legend>{label}{list.length > 1 ? ` ${list.indexOf(person) + 1}` : ""}</legend>
                    {field(`parties.${index}.firstName`, "Nombre", <input maxLength={80} value={person.firstName} onChange={event => { setPerson(person.key, { firstName: event.target.value }); clear(`parties.${index}.firstName`); }} />)}
                    {field(`parties.${index}.middleName`, "Segundo nombre (si tiene)", <input maxLength={80} value={person.middleName} onChange={event => setPerson(person.key, { middleName: event.target.value })} />)}
                    {field(`parties.${index}.lastName`, "Apellidos", <input maxLength={120} value={person.lastName} onChange={event => { setPerson(person.key, { lastName: event.target.value }); clear(`parties.${index}.lastName`); }} />)}
                    {field(`parties.${index}.dateOfBirth`, "Fecha de nacimiento (si la sabes)", <input type="date" min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={person.dateOfBirth} onChange={event => setPerson(person.key, { dateOfBirth: event.target.value })} />)}
                    {!(role.isRequired && list.length === 1) && <button type="button" className={s.linkButton} onClick={() => setPersons(current => current.filter(item => item.key !== person.key))}>Quitar a esta persona</button>}
                  </fieldset>;
                })}
                {(role.cardinality !== "single" || list.length === 0) && <button type="button" className={s.add} onClick={() => setPersons(current => [...current, { key: ++personKey.current, role: role.roleKey, firstName: "", middleName: "", lastName: "", dateOfBirth: "" }])}>+ Añadir {label.toLowerCase()}</button>}
              </div>;
            })}
          </div>}

          {step === "plan" && <div className={s.fields}>
            <div className={s.options} role="radiogroup" aria-label="Tu paquete" data-guided-zone={guide.target === "plan" || undefined}>
              {data.service.plans.map(item => {
                const itemOption = defaultPaymentOption(item);
                const itemQuote = itemOption ? quoteForPlan(item, itemOption, persons) : null;
                const itemRow = itemQuote?.kind === "row" ? itemQuote.row : null;
                return <label key={item.id} className={s.option} data-selected={form.planId === item.id}>
                  <input type="radio" name={`${uid}-plan`} checked={form.planId === item.id} onChange={() => setForm(current => ({ ...current, planId: item.id, installmentId: selectionOf(defaultPaymentOption(item)) }))} />
                  <span className={s.optionMark} aria-hidden="true" />
                  <span className={s.optionText}>{text(item.name)}{!hasRolePricing(item) && item.extraPartyPriceCents > 0 && (!itemRow || extraCount === 0) && <small>+ {cents(item.extraPartyPriceCents)} por persona adicional</small>}</span>
                  {itemQuote?.kind === "not_quotable" ? <strong className={s.optionOffice}>Consulta con la oficina</strong> : <strong>{cents(itemRow ? itemRow.totalCents : item.priceCents)}</strong>}
                </label>;
              })}
            </div>
            {errors.servicePlanId && <small className={s.error} role="alert">{errors.servicePlanId}</small>}
            {plan && payOptions.length > 0 ? <div className={s.options}>
              <p className={s.groupTitle} id={`${uid}-pay-title`}>¿Cómo prefieres pagar?</p>
              {/* The guide highlights only the cards: the title stays outside the glowing zone. */}
              <div className={s.options} role={payOptions.length > 1 ? "radiogroup" : "group"} aria-labelledby={`${uid}-pay-title`} data-guided-zone={guide.target === "pay" || undefined}>
              {payOptions.map(option => {
                const quote = quoteForPlan(plan, option, persons);
                const label = quote.kind === "row" ? paymentLabel(quote.row, option.frequency)
                  : quote.kind === "base_only" ? { ...paymentLabel(quote.row, option.frequency), detail: `${paymentLabel(quote.row, option.frequency).detail}. ${PAYMENT_NOTE_EXACT_TOTAL}` }
                  : quote.kind === "not_quotable" ? { title: paymentShape(option), detail: "Precio según la oficina" }
                  : { title: paymentShape(option), detail: PAYMENT_NOTE_NO_ROW };
                const card = <span className={s.optionText}>{label.title}<small>{label.detail}</small></span>;
                if (payOptions.length === 1) return <div key={selectionOf(option) || "default"} className={`${s.option} ${s.optionStatic}`} data-selected="true">{card}</div>;
                const value = selectionOf(option);
                return <label key={value} className={s.option} data-selected={chosenOption === option}>
                  <input type="radio" name={`${uid}-pay`} checked={chosenOption === option} onChange={() => setForm(current => ({ ...current, installmentId: value }))} />
                  <span className={s.optionMark} aria-hidden="true" />
                  {card}
                </label>;
              })}
              </div>
            </div> : <p className={s.note} data-guided-zone={guide.target === "pay" || undefined}>{PAYMENT_NOTE_NO_OPTIONS}</p>}
            {notQuotable && <p className={s.note} role="status">{PAYMENT_NOTE_NOT_QUOTABLE} <a href={whatsapp} target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a></p>}
            {errors.installmentOptionId && <small className={s.error} role="alert">{errors.installmentOptionId}</small>}
            <div className={s.options} role="radiogroup" aria-label="Idioma de tu contrato">
              <p className={s.groupTitle}>Idioma de tu contrato y tus correos</p>
              <div className={s.segmented}>
                {(["es", "en"] as const).map(locale => <label key={locale} data-selected={form.locale === locale}><input type="radio" name={`${uid}-lang`} checked={form.locale === locale} onChange={() => { setForm(current => ({ ...current, locale })); setConsent({ accepted: false, at: "" }); }} />{locale === "es" ? "Español" : "English"}</label>)}
              </div>
            </div>
          </div>}

          {step === "review" && <div className={s.fields}>
            <dl className={s.summary} data-guided-zone={guide.target === "summary" || undefined}>
              {summary.map(item => <div key={item.step} className={s.summaryRow}>
                <dt>{item.title}</dt>
                <dd>{item.lines.filter(Boolean).map((line, index) => <span key={index}>{line}</span>)}</dd>
                <button type="button" className={s.change} onClick={() => goTo(item.step)}>Cambiar</button>
              </div>)}
            </dl>
            <label className={s.consent} data-invalid={Boolean(errors.consent)} data-guided={guide.target === "consent" || undefined}>
              <input type="checkbox" checked={consent.accepted} onChange={event => { setConsent(event.target.checked ? { accepted: true, at: new Date().toISOString() } : { accepted: false, at: "" }); clear("consent"); }} />
              <span className={s.check} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="m6 12.5 4 4 8-9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
              <span lang={form.locale}>{form.locale === "en" ? data.terms.en : data.terms.es} <a href="/terminos" target="_blank" rel="noopener noreferrer">{form.locale === "en" ? "Terms" : "Términos"}</a> · <a href="/privacidad" target="_blank" rel="noopener noreferrer">{form.locale === "en" ? "Privacy" : "Privacidad"}</a></span>
            </label>
            {errors.consent && <small className={s.error} role="alert">{errors.consent}</small>}
            <div ref={captcha.container} className={s.captchaBox} />
            <p className={s.note}>Te enviaremos un código a tu correo para confirmar que eres tú. Firmas en ContyGo solo cuando estés listo.</p>
          </div>}
        </div>

        <nav className={s.stepNav} aria-label="Pasos del contrato">
          {switchToAdvisor}
          {stepIndex > 0 ? <button type="button" className={s.back} onClick={back}><Arrow back />Atrás</button> : <span />}
          {step === "review"
            ? <button type="submit" className={s.primary} disabled={busy} data-guided={guide.target === "submit" || undefined}><span>{busy ? "Enviando…" : "Enviar mi código"}</span><i aria-hidden="true"><Arrow /></i></button>
            : <button type="submit" className={s.primary}><span>Continuar</span><i aria-hidden="true"><Arrow /></i></button>}
        </nav>
      </form>}

      {stage === "code" && <form className={s.form} onSubmit={event => { event.preventDefault(); void confirm(); }}>
        <div className={s.stepBody}>
          <label className={s.codeField} data-guided={guide.target === "code" || undefined}>
            <span className={s.label}>Código de 6 números</span>
            <input ref={codeInput} value={code} onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" aria-describedby={`${uid}-code-help`} disabled={busy || pendingRestart} placeholder="••••••" />
          </label>
          <p id={`${uid}-code-help`} className={s.note}>Lo enviamos a <strong>{maskedEmail || "tu correo"}</strong>. Si no lo ves, revisa la carpeta de correo no deseado.</p>
          <div ref={captcha.container} className={s.captchaBox} />
        </div>
        <nav className={s.stepNav}>
          {switchToAdvisor}
          <button type="button" className={s.back} disabled={busy} onClick={() => { setSent(null); pending.current = null; setStage("form"); setCode(""); goTo("review"); setNotice({ tone: "info", title: "Corrige lo que necesites y toca «Enviar mi código»: te mandamos uno nuevo." }); }}><Arrow back />Corregir</button>
          <button type="submit" className={s.primary} disabled={busy || pendingRestart || code.length !== 6}><span>{busy ? "Confirmando…" : "Confirmar"}</span><i aria-hidden="true"><Arrow /></i></button>
        </nav>
        <button type="button" className={s.linkButton} disabled={busy || pendingRestart} onClick={() => void start()}>¿No te llegó? Enviar otro código</button>
      </form>}

      {stage === "done" && result && <div className={s.done}>
        {result.serviceAlreadyLive && <p className={s.warning}>{serviceAlreadyLiveMessage(result.serviceAlreadyLive)}</p>}
        <div className={s.signAction} data-guided={guide.target === "sign" || undefined}>
          {result.signingUrl
            ? <a className={s.primary} href={result.signingUrl} target="_blank" rel="noopener noreferrer"><span>Firmar mi contrato</span><i aria-hidden="true"><Arrow /></i></a>
            : <button type="button" className={s.primary} disabled={busy || !result.token} onClick={() => void resend()}><span>{busy ? "Enviando…" : "Enviarme el enlace"}</span><i aria-hidden="true"><Arrow /></i></button>}
        </div>
        {result.caseNumber && <p className={s.caseNumber}>Tu número de caso: <strong>{result.caseNumber}</strong></p>}
        {/* The success notice above already says it right after the code; a reload of the done screen has no such notice. */}
        {!result.clientCreated && notice?.title !== RECOGNIZED_MESSAGE && <p className={s.note}>{RECOGNIZED_MESSAGE}</p>}
        {result.clientCreated && <p className={s.note}>Entra a tu app de ContyGo con tu correo. Tu contraseña inicial son los 10 dígitos de tu teléfono.</p>}
        <p className={s.note}>El enlace para firmar vale 14 días y también te llega por correo.{result.token && <> <a href="/contratar/gracias">Ver el estado de mi contrato</a></>}</p>
        {result.signingUrl && <button type="button" className={s.linkButton} disabled={busy} onClick={() => void resend()}>¿No te llegó el enlace? Reenviarlo</button>}
      </div>}

      {stage === "blocked" && <div className={s.links}>
        <a className={s.secondary} href={whatsapp} target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a>
        {appealUrl && <a className={s.secondary} href={appealUrl}>Conocer la Apelación</a>}
        {retryable && <button type="button" className={s.secondary} onClick={retryFromBlocked}>Reintentar</button>}
      </div>}
    </div>
  </div>;
}

function Arrow({ back = false }: { back?: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" style={back ? { transform: "scaleX(-1)" } : undefined}><path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
