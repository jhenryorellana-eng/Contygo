"use client";

/* The main page's assistant, by voice (03-12-2026). The owner: «yo quería que este sistema esté en nuestro bot de la
   pantalla principal, donde se hace el contrato»; «este bot necesita aprender a vender el producto: presentarlo, venderlo
   y luego buscar el contrato»; «que el contrato también tenga a Live 4… que el bot termine con todo el proceso en esa
   misma interacción»; «una secuencia muy interactiva visualmente, con imágenes de apoyo».

   One thread, said aloud and shown on the screen at the same time:
     1. the service — the most asked ones are there with their picture; the assistant presents the person's own (its
        picture, what it includes, its price) and asks to review their case;
     2. its questions — the same as the written chat's (/api/agent/service-intake), said or tapped;
     3. the contract — the person's data, the people of the file and the plan are taken by voice; the contract itself opens
        HERE, already filled, and the assistant stays through its last three taps: accept, the code, sign.

   The voice and the ear are Gemini 4 Live (useLiveCall); the brain is still the server and the contract form
   (ContractCheckout, with all its own checks, keys and code: the assistant only fills it and presses its buttons).
   The look is the one the owner chose («La asistente»): the clay scenes of «Haz tu contrato tú mismo» are the face of the
   voice, one sentence at a time in large type, and what was understood always written on the screen. Made for a phone. */
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { newExternalRef } from "@/lib/contygo-api/browser";
import type { PublicServiceView } from "@/lib/contygo-api/catalog";
import { text as named } from "@/lib/contygo-api/checkout";
import { defaultPaymentOption, formatMoney, paymentLabel, paymentOptionsOf, quoteForPlan, selectionOf } from "@/lib/contygo-api/payment-options";
import { formatCents, type PriceMap } from "@/lib/contygo-api/prices-client";
import { LANDING_NEEDS, type LandingNeed } from "@/lib/agent/landing-chat-ui";
import { answerLabel, withAnswer } from "@/lib/agent/answer-summary";
import type { IntakeQuestion } from "@/lib/agent/service-intake";
import {
  LIVE_CALL_CODE_WAIT_S, LIVE_CHAT_CONTRACT_LATER, LIVE_CHAT_PERSON, LIVE_CHAT_QUESTIONS_DONE, LIVE_CONTACT_INTRO, LIVE_CONTRACT_CODE, LIVE_CONTRACT_DONE, LIVE_CONTRACT_DONE_LINK,
  LIVE_CONTRACT_NO_QUESTIONS, liveContractAgain, liveContractAgainQuestions, liveContractHello, liveContractMissing, liveContractQuestions,
  LIVE_CONTRACT_REVIEW, LIVE_CONTRACT_WRONG, LIVE_SLIP_FIX, TOOL_ANSWER, TOOL_CODE, TOOL_CONTACT, TOOL_CONTINUE, TOOL_OPTIONS, TOOL_PERSON, TOOL_PLAN, TOOL_PRESENT, TOOL_SERVICE, TOOL_TOUR,
  askAnotherPerson, askCallPerson, contactDisplayName, contactGroups, lastSentence, liveChatBooking, liveChatHello, liveChatService, spokenCard, liveQuestion, liveSlip, liveTurnReply, readCallContact, readCallPerson,
  type CallContact, type CallPerson, type CallRole, type LiveReply,
} from "@/lib/agent/live-call-config";
import { useLiveCall } from "../juvenil/useLiveCall";
import type { ContractCallState, ContractRemote, ContractSnapshot } from "../contract/ContractCheckout";
import { find, intakeTurn, needsPerson, spokenName, type Flow, type Outcome, type Turn } from "./chat-flow";
import { HEARING_VOICE_LINE, isBookedWithHenry } from "@/lib/contygo-citas";
import c from "./ChatCall.module.css";

const ContractCheckout = dynamic(() => import("../contract/ContractCheckout"), { ssr: false, loading: () => <p className={c.loading} role="status">Preparando tu contrato…</p> });
// Preparación de Audiencia (08-12-2026): its two hearings, each a link to Henry's calendar — not questions and a contract.
const HearingChooser = dynamic(() => import("../audiencia/HearingChooser"), { ssr: false, loading: () => <p className={c.loading} role="status">Abriendo la reserva…</p> });

export type CallResult = { serviceId: string; flow: Flow; outcome: Outcome; contact: CallContact };
type Props = {
  prices: PriceMap | null;
  /** The sound of the call: made in the tap that opened it (a phone only lets sound start from a touch). */
  audio: AudioContext | null;
  /** A service whose questions were already under way in the written chat: the call takes it up there. */
  initial?: Flow | null;
  /** A service's contract page (/contrato/<servicio>, 09-12-2026): the call is about this service alone. No carousel and
   *  no other services — the assistant says hello with it and begins with its first question. */
  only?: string;
  /** The person already answered this service's questions (in its guide, or here another day) and this device remembers
   *  it (09-12-2026): the call says hello again and does not ask them twice. With `outcome`, the questions are all done
   *  and the call goes on with the contract — the data still missing, the people of the file, the plan. Without it,
   *  `initial` carries the question where they stopped. */
  again?: { firstName?: string; outcome?: Outcome; contact?: CallContact } | null;
  /** Where the thread is, for the three steps at the top of the chat: 0 the service, 1 its questions, 2 the contract. */
  onStage: (stage: 0 | 1 | 2) => void;
  /** The contract as it stands (the chat's header says whose it is and its step). */
  onContract: (snapshot: ContractSnapshot | null) => void;
  /** The answers send this case to a person of the team. */
  onPerson: (result: Omit<CallResult, "contact">) => void;
  /** «Seguir por escrito», or the line could not open: the chat goes on written, from where the call was. */
  onWrite: (flow: Flow | null, reason?: "microphone" | "line", done?: CallResult) => void;
  /** What the call knows so far (09-12-2026): the device remembers it, so coming back another day does not start over. */
  onKeep?: (flow: Flow, outcome: Outcome | null, contact: CallContact) => void;
};
type Stage = "need" | "questions" | "doubts" | "contact" | "people" | "plan" | "contract";
type View = Pick<PublicServiceView, "plans" | "partyRoles">;
/** A way to take the service: a package and how it is paid, as the platform publishes it for these people. */
type Choice = { opcion: string; planId: string; installmentId: string; titulo: string; detalle: string };
const SCENES = ["tocas", "respondes", "llena", "confirmas", "firmas"] as const;
const STEP_NAMES: Record<string, string> = { questions: "Preguntas", name: "Tu nombre", contact: "Contacto", address: "Dirección", people: "Personas", plan: "Paquete", review: "Revisa y confirma" };

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const Icon = {
  tick: <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5.500 12.500 4.200 4.200 8.800-9.400" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  mic: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M8.500 21h7" /></svg>,
  stop: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.500" y="6.500" width="11" height="11" rx="2.600" /></svg>,
  hush: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.500" y="5" width="4" height="14" rx="1.300" /><rect x="13.500" y="5" width="4" height="14" rx="1.300" /></svg>,
  keys: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><rect x="2.500" y="6" width="19" height="12" rx="2.500" /><path d="M6.500 10h.010M10 10h.010M13.500 10h.010M17 10h.010M7.500 14h9" /></svg>,
  again: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.600-5.900M4 4.500v4.200h4.200" /></svg>,
  arrow: <svg viewBox="0 0 24 24" {...stroke} strokeWidth="2.500" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  send: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M4 12 20 4l-6 16-2.500-6.500L4 12Z" /></svg>,
};
const lower = (line: string) => line.charAt(0).toLowerCase() + line.slice(1);
/* The carousel follows the assistant's voice (04-12-2026: «que la AI pueda moverlo y mostrarle todo el carrusel de
   productos, así de interactivo»): the words by which each card is recognised in what she says. A bare «asilo» is in
   several names, so it is never a word of its own. */
const CARD_WORDS: Record<string, string[]> = {
  "Visa Juvenil": ["visa juvenil"], "Apelación ante la BIA": ["apelacion"], "Reforzamiento de asilo": ["reforzamiento", "reforzar"],
  "Asilo o corte de inmigración": ["asilo o corte", "corte de inmigracion", "pedir asilo", "asilo politico", "audiencia"], "Permiso de trabajo": ["permiso de trabajo", "i-765"],
  "Residencia del menor": ["residencia del menor", "i-360", "i-485", "ajuste de estatus"], "Impuestos o ITIN": ["impuestos", "itin"], "Abrir mi empresa": ["empresa", "llc", "negocio"],
};
const CARDS = LANDING_NEEDS.map(item => CARD_WORDS[item.label] ?? [item.label.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()]);
const HELLO = liveChatHello(LANDING_NEEDS.filter(item => item.top).map(item => item.label));

export default function ChatCall({ prices, audio, initial = null, only, again = null, onStage, onContract, onPerson, onWrite, onKeep }: Props) {
  /** The evaluation is done and remembered: the call starts at the contract. */
  const back = Boolean(initial && !initial.question && again?.outcome);
  const [stage, setStageNow] = useState<Stage>(initial?.question ? "questions" : back ? "contact" : "need");
  const stageRef = useRef<Stage>(stage);
  const setStage = (next: Stage) => { stageRef.current = next; setStageNow(next); };
  const [flow, setFlow] = useState<Flow | null>(initial);
  const flowRef = useRef<Flow | null>(initial);
  const put = (next: Flow | null) => { flowRef.current = next; setFlow(next); };
  /** Services shown to choose from (the assistant was not sure which), and the one being presented. */
  const [shown, setShown] = useState<string[]>([]);
  const [presented, setPresented] = useState<string | null>(null);
  /** Preparación de Audiencia: its two hearings are on the screen, to be booked with Henry (no questions, no contract). */
  const [booking, setBooking] = useState(false);
  /** The card of the carousel in the middle: the one the assistant is naming. */
  const [focus, setFocus] = useState(0);
  const followed = useRef(-1), strip = useRef<HTMLDivElement>(null);
  /** She is walking the whole carousel: it only goes forward (describing one service she may name another: «apelaciones»). */
  const touring = useRef(false);
  const [contact, setContact] = useState<CallContact>(() => again?.contact ?? {});
  const contactRef = useRef<CallContact>(again?.contact ?? {});
  /** What the service asks beyond the person: who else goes in the file, and how it can be paid. */
  const view = useRef<View | null>(null);
  const [roles, setRoles] = useState<CallRole[]>([]);
  const rolesRef = useRef<CallRole[]>([]);
  const [people, setPeople] = useState<CallPerson[]>([]);
  const peopleRef = useRef<CallPerson[]>([]);
  const roleAt = useRef(0);
  const [choices, setChoices] = useState<Choice[]>([]);
  const choicesRef = useRef<Choice[]>([]);
  const [chosen, setChosen] = useState<Choice | null>(null);
  const chosenRef = useRef<Choice | null>(null);
  const outcome = useRef<Outcome | null>(back ? again?.outcome ?? null : null);
  /** What is being said right now, as it is heard; and the assistant's last finished words. */
  const [caption, setCaption] = useState({ agent: "", user: "" });
  const [said, setSaid] = useState("");
  const [emailCheck, setEmailCheck] = useState<string | null>(null);
  const emailRef = useRef<string | null>(null); emailRef.current = emailCheck;
  const [asleep, setAsleep] = useState(false);
  const [typing, setTyping] = useState(false), [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [cardGroup, setCardGroup] = useState("name");
  /** The contract's form, once it is on the screen: its two buttons, what it last said of itself, and who waits for it. */
  const remote = useRef<ContractRemote | null>(null);
  const [form, setForm] = useState<ContractCallState | null>(null);
  const formRef = useRef<ContractCallState | null>(null);
  const waiting = useRef<((state: ContractCallState) => void)[]>([]);
  const landed = useRef(false), announced = useRef(false);
  /** The assistant is checking a code the person said: what the form answers goes back as that tool's result, not as a new notice. */
  const checking = useRef(false);
  /** The assistant is saying its last words: when they end, the call ends — the chat goes on with a person, or the
      contract stays here to be signed. */
  const hangUp = useRef<"person" | "stay" | null>(null);
  const [over, setOver] = useState(false);
  const opened = useRef(false), alive = useRef(true);
  /** The words the server gave the assistant to say (never a slip), and the times it had to be cut. */
  const givenWords = useRef<string[]>([]);
  const given = (...texts: (string | undefined)[]) => { const fresh = texts.filter((item): item is string => Boolean(item)); if (fresh.length) givenWords.current = [...givenWords.current, ...fresh].slice(-12); };
  const cuts = useRef({ now: false, count: 0 });
  const events = useRef({ onStage, onContract, onPerson, onWrite, onKeep }); events.current = { onStage, onContract, onPerson, onWrite, onKeep };
  /** The device is told what the call knows, each time it learns something. */
  /** One turn of the questions. On a service's contract page, only the ones that evaluate the case (see LandingChat). */
  const turnOf = (serviceId: string, body: Record<string, unknown>) => intakeTurn(serviceId, only ? { ...body, quick: true } : body);
  const keep = () => { const current = flowRef.current; if (current) events.current.onKeep?.(current, current.question ? null : outcome.current, contactRef.current); };

  useEffect(() => { events.current.onStage(stage === "need" ? 0 : stage === "questions" ? 1 : 2); }, [stage]);

  /* ---------- 1 · the service: shown, presented, chosen ---------- */
  const knowledge = async (serviceId: string) => {
    try {
      const response = await fetch("/api/agent/live-call", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conocimiento: serviceId }) });
      const data = await response.json().catch(() => null) as { ok?: boolean; knowledge?: string } | null;
      return response.ok && data?.ok && data.knowledge ? data.knowledge : "";
    } catch { return ""; }
  };
  /** A service's price as the platform has it today, in words to be said as they are; nothing when it is not known. */
  const priceOf = (slug: string, free?: boolean): { precio?: string; forma_de_pago?: string } => {
    if (free) return { precio: "Gratis" };
    const live = prices?.[slug];
    if (!live?.plans.length) return {};
    const plans = [...live.plans].sort((a, b) => a.priceCents - b.priceCents), [first] = plans;
    const ways = plans.length === 1 ? (first.ways ?? []).map(way => lower(way.line)).join("; o ") : "";
    return { precio: plans.length > 1 ? `desde ${formatCents(first.priceCents)}` : formatCents(first.priceCents), ...(ways ? { forma_de_pago: ways } : {}) };
  };
  /** The service goes on the screen — its picture, what it includes, its price — while the assistant talks about it. */
  function present(id: unknown): LiveReply {
    const service = typeof id === "string" ? find(id.trim()) : undefined;
    if (!service) return { estado: "error", di: "Ese servicio no está en el catálogo. Pregúntale un poco más para saber cuál es el suyo." };
    if (isBookedWithHenry(service.id)) return book(service.name);
    setBooking(false); setShown([]); setPresented(service.id); setStage("need");
    const price = priceOf(service.slug, service.free);
    given(price.precio, price.forma_de_pago);
    return { estado: "presentado", servicio: service.name, que_es: service.description, para_quien: service.audience, incluye: service.includes.slice(0, 4), ...price,
      di: "Ya está en la pantalla, con su imagen. Preséntalo en dos o tres frases cortas: qué le resuelve y qué hace ContyGo por ella. Si viene «precio», dilo tal cual. Termina preguntando si revisamos su caso ahora." };
  }
  /** The service that is booked with Henry: its two hearings go on the screen and she says one sentence. Nothing is asked. */
  function book(name: string): LiveReply {
    setShown([]); setPresented(null); put(null); setStage("need"); setBooking(true);
    return liveChatBooking(name, HEARING_VOICE_LINE);
  }
  /** The whole carousel, to be walked aloud: as she names each service, its card comes to the middle. */
  function tour(): LiveReply {
    setBooking(false); setPresented(null); setShown([]); setStage("need"); followed.current = -1; setFocus(0); touring.current = true;
    return { estado: "recorrido", di: "Ya están todos en la pantalla, en el carrusel, que se mueve contigo. Recórrelos en este orden: di el nombre de cada uno y, en pocas palabras, para quién es. Al final pregúntale cuál es el suyo.", servicios: LANDING_NEEDS.map(item => ({ nombre: item.label, para: item.hint })) };
  }
  function showServices(ids: unknown): LiveReply {
    const list = (Array.isArray(ids) ? ids : []).map(id => typeof id === "string" ? find(id.trim()) : undefined).filter((item): item is NonNullable<ReturnType<typeof find>> => Boolean(item)).slice(0, 3);
    if (!list.length) return { estado: "error", di: "Ninguno de esos servicios está en el catálogo. Pregúntale un poco más." };
    setBooking(false); setPresented(null); setShown(list.map(item => item.id)); setStage("need");
    return { estado: "opciones", di: `Ya están en la pantalla, con su imagen: ${list.map(item => item.name).join(", ")}. Di en una frase para qué es cada uno y pregúntale cuál es el suyo; también puede tocarlo.`, opciones: list.map(item => ({ id: item.id, nombre: item.name, para: item.audience })) };
  }
  /** The questions are over: the contract can be made here, or the answers send the case to a person. */
  function questionsDone(data: Turn, done: Flow, lead = ""): LiveReply {
    outcome.current = { eligible: data.eligible, guidance: data.guidance, escalate: data.escalate, unavailableOnline: data.unavailableOnline, priority: data.priority, asylum: data.asylum, hearing: data.hearing };
    put({ ...done, question: null }); keep();
    if (needsPerson(outcome.current)) { hangUp.current = "person"; return { estado: "despedida", di: lead + LIVE_CHAT_PERSON, literal: true }; }
    setStage("doubts");
    void loadView(done.serviceId, done.answers);
    return { estado: "fin", di: lead + LIVE_CHAT_QUESTIONS_DONE, literal: true, pregunta_en_curso: null,
      despues: `Cuando diga que no tiene dudas o que quiere seguir, llama a ${TOOL_CONTINUE}: sus datos los tomas tú, aquí mismo, y su contrato se hace en esta conversación. No la mandes a ningún botón ni a otra página.` };
  }
  async function chooseService(id: unknown): Promise<LiveReply> {
    const service = typeof id === "string" ? find(id.trim()) : undefined;
    if (!service) return { estado: "error", di: "Ese servicio no está en el catálogo. Pregúntale un poco más para saber cuál es el suyo." };
    if (isBookedWithHenry(service.id)) return book(service.name);
    setBooking(false);
    let data: Turn, known = "";
    try { [data, known] = await Promise.all([turnOf(service.id, { answers: {} }), knowledge(service.id)]); }
    catch { return { estado: "error", di: "Perdona, no pude abrir ese servicio. Dile que lo intentamos otra vez en un momento." }; }
    const fresh: Flow = { serviceId: service.id, ref: newExternalRef(), answers: data.answers ?? {}, summary: [], question: data.complete ? null : data.question, answered: data.answered ?? 0, total: data.total ?? 0, retried: false };
    setShown([]); setPresented(null); put(fresh);
    if (data.complete || data.escalate || !data.question) return { ...questionsDone(data, fresh, `Tu trámite es ${service.name}. `), servicio: service.name, conocimiento: known };
    setStage("questions");
    return { estado: "servicio", servicio: service.name, di: liveChatService(service.name, fresh.total || 1, data.question.text), pregunta_en_curso: data.question.kind !== "unknown" ? liveQuestion(data.question) : null, conocimiento: known };
  }

  /* ---------- 2 · its questions ---------- */
  async function saveAnswer(value: string | boolean): Promise<LiveReply> {
    const current = flowRef.current, question = current?.question;
    if (!current || !question) return { estado: "error", di: "Ahora no hay una pregunta en curso.", pregunta_en_curso: null };
    if (value === "") return { estado: "repetir", di: "No quedó clara la respuesta: pídele que la repita.", pregunta_en_curso: liveQuestion(question) };
    let data: Turn;
    try { data = await turnOf(current.serviceId, { answers: current.answers, field: question.id, answer: value, live: true, ...(current.retried ? { retried: true } : {}) }); }
    catch { return { estado: "error", di: "Perdona, tuve un problema para guardar eso. ¿Me lo repites?" }; }
    const repeated = !data.complete && data.question?.id === question.id, taken = data.answers?.[question.id];
    const next: Flow = { ...current, answers: data.answers ?? current.answers, summary: taken !== undefined && !repeated ? withAnswer(current.summary, question, taken) : current.summary,
      question: data.complete ? null : data.question, total: data.total ?? current.total, answered: data.answered ?? current.answered, retried: repeated };
    if (!data.complete && !data.escalate && data.question) { put(next); keep(); return liveTurnReply({ complete: false, repeated, message: data.message || data.question.text, question: data.question }); }
    return questionsDone(data, next);
  }

  /* ---------- 3 · the contract: the person's data, the people of the file, the plan, and the form itself ---------- */
  /** What the service asks besides the person (asked for as soon as the questions end, so it is there when it is needed). */
  async function loadView(serviceId: string, answers: Flow["answers"]) {
    try {
      const response = await fetch("/api/contratar/servicio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ serviceId, answers }) });
      const data = await response.json().catch(() => null) as { ok?: boolean; service?: PublicServiceView | null; eligibility?: { allowedPlanIds?: string[] } } | null;
      if (!response.ok || !data?.ok || !data.service) return;
      const allowed = data.eligibility?.allowedPlanIds, plans = allowed?.length && data.service.plans.some(plan => allowed.includes(plan.id)) ? data.service.plans.filter(plan => allowed.includes(plan.id)) : data.service.plans;
      view.current = { plans, partyRoles: data.service.partyRoles };
      const list = data.service.partyRoles.map(role => ({ roleKey: role.roleKey, label: named(role.label), required: role.isRequired, many: role.cardinality !== "single" }));
      rolesRef.current = list; setRoles(list);
    } catch { /* without it the form asks for the people and the plan itself */ }
  }
  /** «No tengo dudas»: the person's data, so the contract opens almost ready. */
  function toData(): LiveReply {
    const current = flowRef.current;
    if (!current || current.question) return { estado: "repetir", di: "Todavía falta responder la pregunta en curso.", pregunta_en_curso: current?.question ? liveQuestion(current.question) : null };
    setStage("contact");
    return { estado: "datos", di: LIVE_CONTACT_INTRO, literal: true };
  }
  /** Every way to take the service the platform publishes, priced for the people of this file. */
  function waysToTake(): Choice[] {
    const plans = view.current?.plans ?? [];
    // A package the answers already decided (the hearing's, a prior contract) is not offered to choose: the form takes it.
    if (outcome.current?.hearing || outcome.current?.priority) return [];
    return plans.flatMap(plan => {
      const options = paymentOptionsOf(plan), list = options.length ? options : [defaultPaymentOption(plan)].filter((item): item is NonNullable<typeof item> => Boolean(item));
      return list.map(option => {
        const quote = quoteForPlan(plan, option, peopleRef.current), label = quote.kind === "row" ? paymentLabel(quote.row, option.frequency) : null;
        const detalle = !label ? "El precio exacto aparece en tu contrato antes de firmar" : option.installmentCount === 1 ? label.line : `${formatMoney(quote.kind === "row" ? quote.row.totalCents : plan.priceCents)} en total: ${lower(label.line)}`;
        return { opcion: "", planId: plan.id, installmentId: selectionOf(option), titulo: `${named(plan.name)}${list.length > 1 ? ` · ${option.installmentCount === 1 ? "Pago único" : `En ${option.installmentCount} pagos`}` : ""}`, detalle };
      });
    }).map((choice, index) => ({ ...choice, opcion: String(index + 1) }));
  }
  /** The contract's form opens here, with everything that was said. The assistant stays. */
  function openContract(choice: Choice | null, lead = ""): LiveReply {
    chosenRef.current = choice; setChosen(choice);
    landed.current = false; announced.current = false;
    setStage("contract");
    given(choice?.detalle);
    return { estado: "contrato", di: `${lead}${choice ? `Tu plan es ${choice.titulo}: ${lower(choice.detalle)}. ` : ""}${LIVE_CONTRACT_REVIEW}`, literal: true };
  }
  function afterPeople(lead = ""): LiveReply {
    const list = waysToTake();
    choicesRef.current = list; setChoices(list);
    if (list.length > 1) {
      setStage("plan"); given(...list.map(item => item.detalle));
      return { estado: "plan", di: `${lead}Tus opciones están en la pantalla. Preséntalas tal cual, con sus cifras, y pregunta cuál prefiere.`, opciones: list.map(({ opcion, titulo, detalle }) => ({ opcion, titulo, detalle })) };
    }
    return openContract(list[0] ?? null, lead);
  }
  function afterData(firstName?: string, lead = `Gracias${firstName ? `, ${firstName}` : ""}. `): LiveReply {
    const required = rolesRef.current.filter(role => role.required);
    if (!required.length) return afterPeople(lead);
    roleAt.current = 0; setStage("people");
    return { estado: "personas", rol: required[0].roleKey, di: `${lead}Ahora, las personas de tu expediente. ${askCallPerson(required[0])}` };
  }
  function takeData(args: Record<string, unknown>): LiveReply {
    const { contact: next, saved, rejected, missing, next: ask, confirm } = readCallContact(args, contactRef.current);
    contactRef.current = next; setContact(next); keep();
    // «Después»: the contract opens with what there is, and the form asks for the rest.
    if (args.despues === true) { setEmailCheck(null); return openContract(null, `${LIVE_CHAT_CONTRACT_LATER} `); }
    // The code to sign goes to the e-mail: the person sees it large and says (or taps) that it is right.
    if (confirm) { setEmailCheck(confirm); return { estado: "confirmar_correo", correo: confirm, di: "Mira tu correo en la pantalla, está en grande. ¿Está bien?", literal: true }; }
    if (next.email && next.email === emailRef.current) setEmailCheck(null);
    if (!missing.length && !rejected.length) return afterData(next.firstName);
    const again = rejected[0];
    return { estado: "anotado", anotado: saved, ...(rejected.length ? { volver_a_pedir: rejected } : {}), faltan: missing, di: again ? `Perdona, ese dato no me quedó bien. ${again.pregunta}` : ask };
  }
  function takePerson(args: Record<string, unknown>): LiveReply {
    const required = rolesRef.current.filter(role => role.required), role = required[roleAt.current];
    if (!role) return afterPeople();
    const mine = peopleRef.current.filter(person => person.role === role.roleKey);
    const next = () => { roleAt.current++; const following = required[roleAt.current]; return following ? { estado: "personas" as const, rol: following.roleKey, di: askCallPerson(following) } : afterPeople(); };
    if (args.no_hay_mas === true) return mine.length ? next() : { estado: "personas", rol: role.roleKey, di: `Hace falta al menos una persona. ${askCallPerson(role)}` };
    const read = readCallPerson({ ...args, rol: role.roleKey }, rolesRef.current);
    if ("rejected" in read) return { estado: "personas", rol: role.roleKey, di: `Perdona, no me quedó bien: ${read.rejected}. ${askCallPerson(role, mine.length > 0)}` };
    peopleRef.current = [...peopleRef.current, read.person]; setPeople(peopleRef.current);
    const full = [read.person.firstName, read.person.middleName, read.person.lastName].filter(Boolean).join(" ");
    if (role.many && mine.length < 9) return { estado: "personas", rol: role.roleKey, anotado: full, di: `Anotado: ${full}. ${askAnotherPerson(role)}`, nota: "Si dice que sí, pide su nombre completo y anótalo; si dice que no, llama con «no_hay_mas» en true." };
    return next();
  }
  function takePlan(option: unknown): LiveReply {
    const choice = choicesRef.current.find(item => item.opcion === String(option ?? "").trim());
    if (!choice) return { estado: "plan", di: "Esa opción no está en la pantalla. Pregúntale otra vez cuál prefiere.", opciones: choicesRef.current.map(({ opcion, titulo, detalle }) => ({ opcion, titulo, detalle })) };
    return openContract(choice);
  }
  /** The form, when it changes: the assistant is told what happened, and presses «Enviar mi código» once the box is ticked. */
  const tellRef = useRef<(what: string) => void>(() => {});
  const onForm = useCallback((state: ContractCallState) => {
    const before = formRef.current;
    formRef.current = state; setForm(state);
    const queue = waiting.current; waiting.current = [];
    queue.forEach(waiter => waiter(state));
    if (!liveRef.current || liveRef.current.status !== "on") return;
    const say = tellRef.current;
    if (state.stage === "form" && state.step) {
      if (!landed.current) {
        landed.current = true;
        // It opened somewhere else than the review: something is still missing there, and the form shows it.
        if (state.step !== "review") say(`(El contrato se abrió en el paso «${STEP_NAMES[state.step] ?? state.step}»: ahí falta algo. Dile, en una frase, que lo complete en la pantalla y toque «Continuar»; tú la esperas.)`);
      } else if (before?.step !== state.step && state.step === "review") say(`(La persona ya llegó a «Revisa y confirma». Di tal cual: «${LIVE_CONTRACT_REVIEW}»)`);
      // The box is the person's own tap; with it ticked, the code is sent for them.
      if (state.step === "review" && state.accepted && !before?.accepted && !state.busy) remote.current?.send();
      else if (state.tone === "error" && state.notice && state.notice !== before?.notice && !state.busy) say(`(En la pantalla salió este aviso: «${state.notice}». Díselo con calma, en una frase, y dile qué hacer.)`);
    }
    if (state.stage === "code" && before?.stage !== "code") { liveRef.current.patience(LIVE_CALL_CODE_WAIT_S); given(LIVE_CONTRACT_CODE); say(`(El código ya se envió a su correo. Di tal cual: «${LIVE_CONTRACT_CODE}»)`); }
    if (state.stage === "done" && before?.stage !== "done" && !announced.current && !checking.current) {
      announced.current = true; hangUp.current = "stay";
      const line = state.signingUrl ? LIVE_CONTRACT_DONE : LIVE_CONTRACT_DONE_LINK;
      given(line); say(`(El contrato quedó creado. Di tal cual: «${line}»)`);
    }
    if ((state.stage === "blocked" || state.stage === "failed") && before?.stage !== state.stage && !checking.current) {
      hangUp.current = "stay";
      say(`(El contrato no puede seguir en línea: «${state.notice}». Díselo con amabilidad, en una frase, y dile que en la pantalla tiene cómo seguir con una persona del equipo.)`);
    }
  }, []);
  /** The six numbers, said aloud: the form checks them, and the assistant waits for what it answers. */
  async function takeCode(code: unknown): Promise<LiveReply> {
    const digits = String(code ?? "").replace(/\D/g, "");
    const doneLine = (state: ContractCallState) => state.signingUrl ? LIVE_CONTRACT_DONE : LIVE_CONTRACT_DONE_LINK;
    // (Said twice, or checked already: the contract is made.)
    if (formRef.current?.stage === "done") { announced.current = true; hangUp.current = "stay"; return { estado: "contrato", di: doneLine(formRef.current), literal: true }; }
    if (digits.length !== 6) return { estado: "repetir", di: "El código tiene seis números. Pídeselo otra vez, despacio." };
    if (formRef.current?.stage !== "code" || !remote.current) return { estado: "error", di: "El código todavía no se ha enviado: falta que marque la casilla para aceptar su contrato." };
    let wasBusy = false;
    const answer = new Promise<ContractCallState | null>(resolve => {
      const timer = window.setTimeout(() => resolve(null), 40000);
      const watch = (state: ContractCallState) => {
        wasBusy ||= state.busy;
        if (state.stage === "done" || state.stage === "blocked" || (wasBusy && !state.busy)) { window.clearTimeout(timer); resolve(state); } else waiting.current.push(watch);
      };
      waiting.current.push(watch);
    });
    checking.current = true;
    remote.current.confirm(digits);
    const state = await answer;
    checking.current = false;
    if (state?.stage === "done") { announced.current = true; hangUp.current = "stay"; return { estado: "contrato", di: doneLine(state), literal: true }; }
    if (state?.stage === "blocked" || state?.stage === "failed") { hangUp.current = "stay"; return { estado: "error", di: `El contrato no puede seguir en línea: «${state.notice}». Díselo con amabilidad, en una frase, y dile que en la pantalla tiene cómo seguir con una persona del equipo.` }; }
    if (state?.stage === "code") return { estado: "repetir", di: LIVE_CONTRACT_WRONG, literal: true };
    return { estado: "error", di: state?.notice ? `En la pantalla dice: «${state.notice}». Díselo con calma.` : "Está tardando un poco. Dile que espere un momento y mire la pantalla." };
  }

  /** The call is over: the chat goes on where the thread is. */
  const finish = useCallback((how: "person" | "write", reason?: "microphone" | "line") => {
    const current = flowRef.current, result = outcome.current;
    if (how === "person" && current && result) { events.current.onPerson({ serviceId: current.serviceId, flow: current, outcome: result }); return; }
    // (The questions done: the contract goes on in writing, with what was said.)
    events.current.onWrite(current?.question ? current : null, reason, current && !current.question && result ? { serviceId: current.serviceId, flow: current, outcome: result, contact: contactRef.current } : undefined);
  }, []);

  const live = useLiveCall({
    onTool: async (name, args) => {
      const reply: LiveReply = name === TOOL_TOUR ? tour() : name === TOOL_PRESENT ? present(args.id) : name === TOOL_OPTIONS ? showServices(args.ids) : name === TOOL_SERVICE ? await chooseService(args.id)
        : name === TOOL_ANSWER ? await saveAnswer(typeof args.valor === "string" ? args.valor.trim() : "") : name === TOOL_CONTACT ? takeData(args) : name === TOOL_CONTINUE ? toData()
        : name === TOOL_PERSON ? takePerson(args) : name === TOOL_PLAN ? takePlan(args.opcion) : name === TOOL_CODE ? await takeCode(args.codigo) : { estado: "error" };
      if (process.env.NODE_ENV !== "production") console.debug("[asistente]", name, JSON.stringify(args), "→", JSON.stringify(reply).slice(0, 420));
      given(reply.di);
      return reply;
    },
    onAgentText: (text, done) => {
      if (done) { if (cuts.current.now) cuts.current.now = false; else setSaid(text); touring.current = false; setCaption(current => ({ ...current, agent: "" })); return; }
      // The watch (lib/agent/live-call-config.ts): a verdict, a promise or an amount of money that the server did not give.
      const slip = cuts.current.now ? null : liveSlip(text, givenWords.current);
      if (slip) {
        cuts.current.now = true; cuts.current.count++;
        if (process.env.NODE_ENV !== "production") console.debug("[asistente] cortada:", slip, JSON.stringify(text));
        if (cuts.current.count > 3 || !liveRef.current.cut(LIVE_SLIP_FIX[slip])) { cuts.current.now = false; liveRef.current.stop(); drop("line"); }
        return;
      }
      setCaption(current => ({ ...current, agent: text }));
    },
    onUserText: (text, done) => setCaption(current => ({ ...current, user: done ? "" : text })),
    onTurnEnd: () => {
      const how = hangUp.current;
      if (!how) return;
      hangUp.current = null; liveRef.current.stop();
      if (how === "stay") setOver(true); else finish("person");
    },
    onDown: reason => {
      setCaption({ agent: "", user: "" }); setEmailCheck(null);
      if (!alive.current) return;
      const how = hangUp.current; hangUp.current = null;
      if (how === "stay") { setOver(true); return; }
      if (how === "person") { finish("person"); return; }
      if (reason === "silence" || reason === "timeout") { setAsleep(true); return; }
      drop(!opened.current && reason === "microphone" ? "microphone" : "line");
    },
  });
  const liveRef = useRef(live); liveRef.current = live;
  const liveOn = live.status === "on";
  /** The line dropped by itself. With the contract on the screen nothing is lost: it stays, and «Hablar» calls again. */
  function drop(reason: "microphone" | "line") {
    // The line never opened (no microphone, most often): the chat goes on in writing — at the contract, when the questions
    // were already answered (someone the device remembers).
    if (!opened.current) { finish("write", reason); return; }
    if (stageRef.current === "contract" || (flowRef.current && !flowRef.current.question && outcome.current)) { if (stageRef.current !== "contract") openContract(chosenRef.current); setAsleep(true); return; }
    finish("write", reason);
  }

  /** How the assistant begins, or takes the call up again: from where the thread is. */
  const opening = () => {
    const current = flowRef.current, service = current ? find(current.serviceId) : undefined, at = stageRef.current;
    if (!current || !service) { given(HELLO); return `(La llamada acaba de conectar. En la pantalla la persona ve el carrusel de trámites, con sus imágenes: se mueve cuando nombras cada uno. Di tal cual: «${HELLO}»)`; }
    if (current.question && again && !opened.current) {
      // (They come back with part of the evaluation answered: only what is missing is asked.)
      const say = liveContractAgainQuestions(spokenName(service), Math.max(1, (current.total || 1) - current.answered), current.question.text, again.firstName);
      given(say);
      return `(La llamada acaba de conectar. La persona entró por el link de su contrato de «${spokenName(service)}» y ya respondió antes parte de su evaluación: no le repitas esas preguntas ni le presentes otros servicios. Di tal cual: «${say}»${current.question.kind !== "unknown" ? ` La pregunta en curso es: ${JSON.stringify(liveQuestion(current.question))}` : ""})`;
    }
    if (current.question) return `(La llamada acaba de conectar. El trámite de la persona ya está elegido: «${service.name}». Preséntate en una frase como la asistente virtual de ContyGo y haz la pregunta en curso: ${JSON.stringify(current.question.kind !== "unknown" ? liveQuestion(current.question) : current.question.text)})`;
    if (at === "contract") { const state = formRef.current; return `(La llamada se retomó. El contrato de «${service.name}» está en la pantalla${state?.stage === "code" ? ", esperando el código de seis números que le llegó al correo: pídeselo" : state?.stage === "done" ? ", listo para firmar: dile que toque el botón verde" : `, en «${STEP_NAMES[state?.step ?? "review"] ?? "Revisa y confirma"}»: dile en una frase que siga ahí, que tú la acompañas`}.)`; }
    if (at === "contact") return `(La llamada se retomó. Sigue pidiendo los datos del contrato de «${service.name}»: falta ${readCallContact({}, contactRef.current).missing.join(", ")}.)`;
    if (at === "people") { const role = rolesRef.current.filter(item => item.required)[roleAt.current]; return `(La llamada se retomó. Sigue con las personas del expediente${role ? `: ${askCallPerson(role)}` : ""}.)`; }
    if (at === "plan") return `(La llamada se retomó. Las opciones de plan están en la pantalla: pregunta cuál prefiere. Opciones: ${JSON.stringify(choicesRef.current.map(({ opcion, titulo, detalle }) => ({ opcion, titulo, detalle })))})`;
    return `(La llamada se retomó. Las preguntas de «${service.name}» ya terminaron: pregunta si le queda alguna duda antes de seguir.)`;
  };
  /* A service's contract page: the service is known before the line opens, so its first question is fetched first and the
     assistant's hello already carries it («Vienes por tu contrato de…»). Asked for once, even if the call starts twice.
     `null`: the questions could not be read — the conversation goes on in writing. */
  const ownOpening = useRef<Promise<string | null> | null>(null);
  const openOwn = (service: NonNullable<ReturnType<typeof find>>) => ownOpening.current ??= (async () => {
    let data: Turn;
    try { data = await turnOf(service.id, { answers: {} }); } catch { ownOpening.current = null; return null; }
    const name = spokenName(service), hello = liveContractHello(name);
    const fresh: Flow = { serviceId: service.id, ref: newExternalRef(), answers: data.answers ?? {}, summary: [], question: data.complete ? null : data.question, answered: data.answered ?? 0, total: data.total ?? 0, retried: false };
    put(fresh);
    const before = `(La llamada acaba de conectar. La persona entró por el link de su contrato de «${name}»: su trámite ya está elegido y lo ve en la pantalla. No le presentes otros servicios. Di tal cual: `;
    if (data.complete || data.escalate || !data.question) {
      const end = questionsDone(data, fresh), say = `${hello} ${end.estado === "despedida" ? end.di ?? "" : LIVE_CONTRACT_NO_QUESTIONS}`;
      given(say);
      return `${before}«${say}»${end.despues ? ` ${end.despues}` : ""})`;
    }
    setStage("questions");
    const say = `${hello} ${liveContractQuestions(fresh.total || 1, data.question.text)}`;
    given(say);
    return `${before}«${say}»${data.question.kind !== "unknown" ? ` La pregunta en curso es: ${JSON.stringify(liveQuestion(data.question))}` : ""})`;
  })();
  /* The person comes back with the evaluation done (the guide's, remembered on this device): none of it is asked again.
     The hello says so, and the call goes on with what the contract still needs — the data that is missing, the people of
     the file, the plan, or the contract itself. What the service asks is read first, so that step is known. Once. */
  const againOpening = useRef<Promise<string> | null>(null);
  const openAgain = (service: NonNullable<ReturnType<typeof find>>, current: Flow) => againOpening.current ??= (async () => {
    await loadView(current.serviceId, current.answers);
    const name = spokenName(service), hello = `${liveContractAgain(name, again?.firstName ?? contactRef.current.firstName)} `;
    const { missing, next } = readCallContact({}, contactRef.current);
    const have = contactGroups(contactRef.current).filter(group => group.done).map(group => group.own.toLowerCase());
    let reply: LiveReply;
    if (missing.length) { setStage("contact"); reply = { estado: "datos", di: `${hello}${liveContractMissing(have, next)}`, literal: true }; }
    else reply = afterData(contactRef.current.firstName, hello);
    given(reply.di);
    return `(La llamada acaba de conectar. La persona entró por el link de su contrato de «${name}» y ya hizo su evaluación antes: sus respuestas están guardadas y su trámite lo ve en la pantalla. No le repitas las preguntas de la evaluación ni le presentes otros servicios. Empieza con lo que dice este resultado. Resultado: ${JSON.stringify(missing.length ? { ...reply, faltan: missing } : reply)})`;
  })();
  const start = useCallback(() => {
    cuts.current.now = false; setAsleep(false); setOver(false);
    const own = only && !flowRef.current ? find(only) : undefined;
    const known = back && !opened.current && flowRef.current ? find(flowRef.current.serviceId) : undefined;
    void (own ? openOwn(own) : known ? openAgain(known, flowRef.current!) : Promise.resolve(opening())).then(first => {
      if (!alive.current) return;
      if (first === null) { finish("write", "line"); return; }
      void liveRef.current.start({ context: audio, opening: first, ...(only ? { contract: only } : {}) }).then(ok => { if (ok) { opened.current = true; if (formRef.current?.stage === "code") liveRef.current.patience(LIVE_CALL_CODE_WAIT_S); } });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audio]);
  useEffect(() => { alive.current = true; start(); return () => { alive.current = false; events.current.onContract(null); }; }, [start]);

  /* ---------- what the person does on the screen: the assistant is told, and goes on from there ---------- */
  const tell = (what: string, reply: LiveReply) => { given(reply.di); if (!liveRef.current.tell(`(${what} Resultado: ${JSON.stringify(reply)})`)) drop("line"); };
  tellRef.current = what => { if (!liveRef.current.tell(what)) setAsleep(true); };
  async function pick(serviceId: string) {
    if (busy) return;
    liveRef.current.flush(); setBusy(true);
    try { tell(`La persona tocó «Sí, revisar mi caso» de «${find(serviceId)?.name ?? serviceId}» en la pantalla.`, await chooseService(serviceId)); } finally { setBusy(false); }
  }
  const look = (serviceId: string) => { liveRef.current.flush(); tell(`La persona tocó el servicio «${find(serviceId)?.name ?? serviceId}» en la pantalla: quiere conocerlo.`, present(serviceId)); };
  const need = (item: LandingNeed) => { liveRef.current.flush(); tell(`La persona tocó «${item.label}» en la pantalla.`, item.ids.length === 1 ? present(item.ids[0]) : showServices(item.ids)); };
  const others = () => { liveRef.current.flush(); setBooking(false); setPresented(null); setShown([]); if (!liveRef.current.tell("(La persona tocó «Ver otros trámites»: en la pantalla vuelve a ver los más pedidos. Pregúntale, en una frase, qué necesita.)")) drop("line"); };
  async function tap(question: IntakeQuestion, value: string | boolean) {
    if (busy) return;
    liveRef.current.flush(); setBusy(true);
    try { tell(`La persona tocó su respuesta en la pantalla: «${answerLabel(question, value) ?? String(value)}».`, await saveAnswer(value)); } finally { setBusy(false); }
  }
  const noDoubts = () => { liveRef.current.flush(); tell("La persona tocó «No tengo dudas, seguir» en la pantalla.", toData()); };
  const later = () => { liveRef.current.flush(); tell("La persona tocó «Escribir lo que falta en mi contrato» en la pantalla.", stageRef.current === "contact" ? takeData({ despues: true }) : openContract(chosenRef.current)); };
  const choose = (choice: Choice) => { liveRef.current.flush(); tell(`La persona tocó la opción «${choice.titulo}» en la pantalla.`, takePlan(choice.opcion)); };
  function confirmEmail(right: boolean) {
    const email = emailRef.current;
    setEmailCheck(null);
    if (!email) return;
    if (right) { tell("La persona miró su correo en la pantalla y tocó «Sí, está bien».", takeData({ correo: email, correo_confirmado: true })); return; }
    contactRef.current = { ...contactRef.current, email: undefined }; setContact(contactRef.current);
    if (!liveRef.current.tell("(La persona tocó «Corregir»: su correo no estaba bien y se borró. Pídele que lo diga otra vez, despacio; dile que también puede tocar «Escribir» y escribirlo.)")) drop("line");
  }
  const typed = () => { const line = draft.replace(/\s+/g, " ").trim().slice(0, 500); if (!line) return; setDraft(""); setCaption(current => ({ ...current, user: line })); liveRef.current.type(line); };

  /* ---------- what is seen ---------- */
  const service = flow ? find(flow.serviceId) : undefined, offered = presented ? find(presented) : undefined;
  const orb = over ? "idle" : live.status === "connecting" || (!liveOn && !asleep) ? "ringing" : asleep ? "idle" : live.orb;
  const status = over ? "La llamada terminó. Tu contrato queda aquí." : orb === "ringing" ? "Llamando a tu asistente…" : asleep ? "La llamada está en pausa. Toca «Hablar» para seguir"
    : orb === "speaking" ? "Hablando" : orb === "thinking" ? (stage === "need" ? (only ? "Un momento…" : "Buscando tu trámite…") : stage === "contract" ? "Un momento…" : "Anotando…") : orb === "listening" ? "Te escucho" : "Micrófono en pausa. Toca «Hablar»";
  const line = caption.agent ? lastSentence(caption.agent) : lastSentence(said);
  const sceneNow = orb === "ringing" ? "tocas" : stage === "contract" ? (form?.stage === "code" ? "confirmas" : form?.stage === "done" ? "firmas" : "llena") : stage === "contact" || stage === "people" || stage === "plan" ? "llena" : "respondes";
  const question = stage === "questions" ? flow?.question ?? null : null;
  const groups = contactGroups(contact, emailCheck), groupNow = groups.find(group => !group.done) ?? groups[groups.length - 1];
  const card = groups.find(group => group.id === cardGroup) ?? groupNow;
  const hearing = card.id === groupNow.id && !card.done ? caption.user : "";
  const groupNowId = groupNow.id, cardDone = card.done;
  // The card follows the datum being asked; one just written stays a moment, to be seen.
  useEffect(() => {
    if (cardGroup === groupNowId) return;
    const timer = window.setTimeout(() => setCardGroup(groupNowId), cardDone ? 2400 : 0);
    return () => window.clearTimeout(timer);
  }, [cardGroup, groupNowId, cardDone]);
  // The contract's form, each time it moves on, comes up under the assistant's words (its code box, its button to sign).
  const stageBox = useRef<HTMLDivElement>(null), contractBox = useRef<HTMLDivElement>(null), presenterBox = useRef<HTMLDivElement>(null);
  const formAt = `${form?.stage ?? ""}:${form?.step ?? ""}`;
  useEffect(() => {
    if (stage !== "contract") return;
    const timer = window.setTimeout(() => { const box = stageBox.current, target = contractBox.current, above = presenterBox.current?.offsetHeight ?? 84; if (box && target) box.scrollTo({ top: Math.max(0, target.offsetTop - above - 6), behavior: "smooth" }); }, 350);
    return () => window.clearTimeout(timer);
  }, [stage, formAt]);
  // The carousel follows her voice: the card of the service she has just named comes to the middle.
  useEffect(() => {
    if (!caption.agent) { followed.current = -1; return; }
    const named = spokenCard(caption.agent, CARDS, followed.current);
    if (!named) return;
    followed.current = named.at;
    setFocus(current => touring.current && named.card < current ? current : named.card);
  }, [caption.agent]);
  useEffect(() => {
    const row = strip.current, card = row?.children[focus] as HTMLElement | undefined;
    if (row && card) row.scrollTo({ left: Math.max(0, card.offsetLeft - (row.clientWidth - card.clientWidth) / 2), behavior: "smooth" });
  }, [focus, stage, presented, shown.length]);
  const required = roles.filter(role => role.required), roleNow = required[Math.min(roleAt.current, Math.max(0, required.length - 1))];
  /** The dots of the contract's data: the person's four, then the people and the plan when the service has them. */
  const beads = [...groups.map(group => ({ id: group.id, short: group.short, done: group.done, on: stage === "contact" && group.id === groupNow.id })),
    ...(required.length ? [{ id: "people", short: "Personas", done: stage === "plan" || stage === "contract", on: stage === "people" }] : []),
    ...(choices.length > 1 || stage === "plan" ? [{ id: "plan", short: "Plan", done: stage === "contract", on: stage === "plan" }] : [])];

  const today = new Date(), isoDay = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const unknown = question?.allowUnknown ? <button type="button" className={c.option} data-soft disabled={busy} onClick={() => void tap(question, "UNKNOWN")}>{question.unknownLabel ?? (question.kind === "date" ? "No la sé" : "Aún no lo sé")}</button> : null;
  const answers: ReactNode = !question ? null
    : question.kind === "yesno" ? <div className={c.yesno}><button type="button" disabled={busy} onClick={() => void tap(question, true)}>Sí</button><button type="button" disabled={busy} onClick={() => void tap(question, false)}>No</button></div>
    : (question.kind === "choice" || question.kind === "state") && question.options?.length
      ? question.options.length <= 6
        ? <div className={c.options}>{question.options.map(option => <button key={option.code} type="button" className={c.option} disabled={busy} onClick={() => void tap(question, option.code)}>{option.label}</button>)}{unknown}</div>
        : <div className={c.options}><select className={c.field} defaultValue="" aria-label="Elige una opción" disabled={busy} onChange={event => { if (event.target.value) void tap(question, event.target.value); }}><option value="" disabled>Elige una opción</option>{question.options.map(option => <option key={option.code} value={option.code}>{option.label}</option>)}</select>{unknown}</div>
    : question.kind === "date" ? <div className={c.options}><input className={c.field} type="date" aria-label="Elige la fecha" disabled={busy} {...(question.dateMode === "future_event" ? { min: isoDay } : { max: isoDay })} onChange={event => { if (/^(19|20)\d{2}-\d{2}-\d{2}$/.test(event.target.value)) void tap(question, event.target.value); }} />{unknown}</div>
    : null;

  const main = asleep || over ? { label: "Hablar", icon: Icon.mic, act: start }
    : orb === "speaking" ? { label: "Interrumpir", icon: Icon.stop, act: () => { liveRef.current.tell("(La persona tocó «Interrumpir»: deja de hablar. Di solo «Te escucho» y espera.)"); } }
    : orb === "listening" ? { label: "Pausar", icon: Icon.hush, act: () => liveRef.current.togglePause() }
    : { label: "Hablar", icon: Icon.mic, act: () => { if (liveOn) liveRef.current.togglePause(); } };
  /** With something to look at (a service, the data, the contract) the assistant steps aside: small, beside its words. */
  const aside = stage === "need" || stage === "contact" || stage === "people" || stage === "plan" || stage === "contract";
  const price = offered ? priceOf(offered.slug, offered.free) : null;
  const contractService = stage === "contract" && flow ? find(flow.serviceId) : undefined;

  return <div className={c.call} data-stage={stage} data-aside={aside || undefined} style={{ "--level": Math.min(1, live.level * 1.6).toFixed(3) } as CSSProperties}>
    <div className={c.stage} ref={stageBox}>
      {service && stage !== "contract" && <p className={c.chip}><span>Tu trámite</span><b>{service.name}</b></p>}
      <div className={c.presenter} ref={presenterBox}>
        <div className={c.scene} data-state={orb}>
          <span className={c.halo} aria-hidden="true" />
          {SCENES.map(name => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={name} src={`/contygo/v8/viaje/${name}.webp`} alt="" width={1254} height={1254} data-on={sceneNow === name || undefined} draggable={false} />
          ))}
        </div>
        <div className={c.words}>
          <p className={c.status} role="status" data-state={orb}>{status}</p>
          {caption.user && !hearing && <p className={c.you}><b>Tú</b>{caption.user}</p>}
          {line && !over && <p className={c.caption} key={line} aria-live="polite">{line}</p>}
        </div>
      </div>

      {/* 1 · the service: the most asked, with their picture; a few to choose from; or the one being presented */}
      {/* Preparación de Audiencia: the person taps their hearing and goes on in Henry's calendar (the call ends there). */}
      {stage === "need" && booking && <div className={c.booking}>
        <HearingChooser compact medium="asistente-voz" onGo={() => { hangUp.current = null; liveRef.current.stop(); }} />
        <button type="button" className={c.plain} disabled={busy || !liveOn} onClick={others}>Ver otros trámites</button>
      </div>}
      {stage === "need" && !only && !booking && !offered && !shown.length && <div className={c.shelf}>
        <small>{LANDING_NEEDS[focus]?.top ? "Los más pedidos" : "Otros trámites"}<b>{focus + 1} de {LANDING_NEEDS.length}</b></small>
        <div className={c.strip} ref={strip}>{LANDING_NEEDS.map((item, index) => <button key={item.label} type="button" className={c.need} data-on={index === focus || undefined} disabled={busy || !liveOn} onClick={() => { setFocus(index); need(item); }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className={c.picture}><img src={`/contygo/v8/${item.art}.webp`} alt="" width={512} height={512} draggable={false} /></span>
          <strong>{item.label}</strong><em>{item.hint}</em>
        </button>)}</div>
      </div>}
      {stage === "need" && !only && !booking && !offered && shown.length > 0 && <div className={c.cards}>{shown.map(id => {
        const item = find(id);
        if (!item) return null;
        const tag = priceOf(item.slug, item.free).precio;
        return <button key={id} type="button" className={c.service} disabled={busy} onClick={() => look(id)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className={c.picture}><img src={`/contygo/v8/servicio-${id}.webp`} alt="" width={512} height={512} draggable={false} /></span>
          <span className={c.serviceText}><strong>{item.name}</strong><small>{item.audience}</small>{tag && <b>{tag}</b>}</span>
          <i aria-hidden="true">{Icon.arrow}</i>
        </button>;
      })}</div>}
      {stage === "need" && !only && !booking && offered && <article className={c.offer}>
        <header>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className={c.picture}><img src={`/contygo/v8/servicio-${offered.id}.webp`} alt="" width={512} height={512} draggable={false} /></span>
          <div><h4>{offered.name}</h4>{price?.precio && <p className={c.price}><b>{price.precio}</b>{price.forma_de_pago && <span>{price.forma_de_pago}</span>}</p>}</div>
        </header>
        <p className={c.about}>{offered.description}</p>
        <ul>{offered.includes.slice(0, 3).map(entry => <li key={entry}><i aria-hidden="true">{Icon.tick}</i>{entry}</li>)}</ul>
        <footer>
          <button type="button" className={c.next} disabled={busy} onClick={() => void pick(offered.id)}><span>Sí, revisar mi caso</span><i aria-hidden="true">{Icon.arrow}</i></button>
          <button type="button" className={c.plain} disabled={busy} onClick={others}>Ver otros trámites</button>
        </footer>
      </article>}

      {/* 2 · its questions */}
      {question && <div className={c.reply}>
        {flow && flow.total > 0 && <small className={c.step}>Pregunta {Math.min(flow.answered + 1, flow.total)} de {flow.total}</small>}
        {answers}
      </div>}
      {stage === "doubts" && liveOn && <button type="button" className={c.next} onClick={noDoubts}><span>No tengo dudas, seguir</span><i aria-hidden="true">{Icon.arrow}</i></button>}

      {/* 3 · the contract: the data, the people, the plan — and the form itself */}
      {(stage === "contact" || stage === "people" || stage === "plan") && <div className={c.data}>
        {stage === "contact" && <div className={c.datum} data-done={card.done || undefined}>
          <small>{card.own}</small>
          {card.value ? <b key={card.value}>{card.value}</b> : hearing ? <span>{hearing}</span> : <b><em aria-hidden="true" /></b>}
          {card.done && <i aria-hidden="true">{Icon.tick}</i>}
        </div>}
        {stage === "people" && <div className={c.people}>
          <small>Las personas de tu expediente</small>
          {people.map((person, index) => <p key={index} data-done><b>{[person.firstName, person.middleName, person.lastName].filter(Boolean).join(" ")}</b><span>{roles.find(role => role.roleKey === person.role)?.label}</span><i aria-hidden="true">{Icon.tick}</i></p>)}
          {roleNow && <p><b>{caption.user ? <span>{caption.user}</span> : <em aria-hidden="true" />}</b><span>{roleNow.label}</span></p>}
        </div>}
        {stage === "plan" && <div className={c.plans}>{choices.map(choice => <button key={choice.opcion} type="button" className={c.plan} disabled={busy} onClick={() => choose(choice)}>
          <b>{choice.opcion}</b><span><strong>{choice.titulo}</strong><small>{choice.detalle}</small></span><i aria-hidden="true">{Icon.arrow}</i>
        </button>)}</div>}
        <ol className={c.beads} style={{ "--beads": beads.length } as CSSProperties} aria-label={`${beads.filter(bead => bead.done).length} de ${beads.length} datos`}>{beads.map(bead => <li key={bead.id} data-done={bead.done || undefined} data-on={bead.on || undefined}><i aria-hidden="true">{bead.done && Icon.tick}</i><span>{bead.short}</span></li>)}</ol>
        {liveOn && <button type="button" className={c.plain} onClick={later}>Escribir lo que falta en mi contrato</button>}
      </div>}
      {contractService && flow && outcome.current && <div className={c.contract} ref={contractBox}>
        <ContractCheckout service={contractService} via="asistente-voz" answers={flow.answers} eligible={outcome.current.eligible ?? null} externalRef={flow.ref} priority={outcome.current.priority} asylum={outcome.current.asylum} hearing={outcome.current.hearing}
          seed={contact} displayName={contactDisplayName(contact) || undefined} phone={contact.phone} email={contact.email} onProgress={events.current.onContract}
          call={{ people, ...(chosen ? { plan: { planId: chosen.planId, installmentId: chosen.installmentId } } : {}), remote, onState: onForm }} />
      </div>}
    </div>

    {typing && <form className={c.type} onSubmit={event => { event.preventDefault(); typed(); }}>
      <input value={draft} onChange={event => setDraft(event.target.value)} maxLength={500} placeholder={stage === "contact" || stage === "people" ? "Escribe el dato" : stage === "questions" ? "Escribe tu respuesta" : stage === "contract" ? "Escribe tu duda" : "Escribe aquí"} aria-label="Escribe en vez de hablar" enterKeyHint="send" autoComplete="off" autoFocus />
      <button type="submit" disabled={!draft.trim() || !liveOn} aria-label="Enviar">{Icon.send}</button>
    </form>}
    <div className={c.controls}>
      <button type="button" className={c.ctl} aria-pressed={typing} disabled={!liveOn} onClick={() => setTyping(value => !value)}><i>{Icon.keys}</i>{typing ? "Cerrar" : "Escribir"}</button>
      <button type="button" className={`${c.ctl} ${c.main}`} data-state={orb} disabled={orb === "thinking" || orb === "ringing"} onClick={main.act}><i>{main.icon}</i>{orb === "thinking" ? "Un momento" : main.label}</button>
      <button type="button" className={c.ctl} disabled={!liveOn || orb === "thinking"} onClick={() => { liveRef.current.tell("(La persona tocó «Repetir»: no te oyó o no te entendió. Repite lo último que dijiste, más despacio y con palabras más sencillas.)"); }}><i>{Icon.again}</i>Repetir</button>
    </div>
    {stage !== "contract" && <button type="button" className={c.leave} onClick={() => { hangUp.current = null; liveRef.current.stop(); finish("write"); }}>Seguir por escrito</button>}

    {emailCheck && <div className={c.veil}><div className={c.confirm} role="dialog" aria-label="Confirma tu correo">
      <small>¿Está bien tu correo?</small>
      <b>{emailCheck.split("@")[0]}<wbr />@{emailCheck.split("@")[1]}</b>
      <p>Ahí te llega tu código para firmar.</p>
      <button type="button" className={c.yes} onClick={() => confirmEmail(true)}>{Icon.tick}Sí, está bien</button>
      <button type="button" className={c.fix} onClick={() => confirmEmail(false)}>Corregir</button>
    </div></div>}
  </div>;
}
