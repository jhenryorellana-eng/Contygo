"use client";

/* La llamada con el equipo, en la landing de ADS (/empieza/<servicio>, 14-12-2026). El dueño, sobre su cuadro «Flujo de
   ventas»: dos botones, «Agendar» y «Quiero que me llamen ahora», y «no será videollamada, debe de ser una llamada nada
   más, y debe de ser un calendario del equipo y a la vez que llegue al CRM».
   · «Ahora»: nombre y teléfono, y nada más. Si el equipo no está atendiendo, lo dice y ofrece elegir la hora.
   · «Agendar»: un paso a la vez. Primero el día y la hora (las del horario real del equipo, en la hora del teléfono de
     la persona); después, a quién llamar.
   El pedido llega al CRM (POST /api/llamadas). Hoy es un pedido: nada aquí dice «confirmada». */
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import PhoneField from "@/components/contygo/guide/PhoneField";
import { useLeadCaptcha } from "@/components/contygo/juvenil/useLeadCaptcha";
import { newExternalRef, pageAttribution } from "@/lib/contygo-api/browser";
import { normalizePhone } from "@/lib/contygo-api/checkout";
import type { CallMode } from "@/lib/contygo-llamadas";
import s from "./CallSheet.module.css";

type Hours = { calendar: boolean; openNow: boolean | null; nextOpeningAt: string | null; slots: string[] };
type Props = { mode: CallMode | null; serviceId: string; onMode: (mode: CallMode) => void; onClose: () => void };
type Done = { mode: CallMode; startsAt?: string; first: string; open: boolean | null; next: string | null };

const dayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
/** «3:00 pm»: without the dots of «p. m.», which read badly at the end of a sentence and crowd the hour buttons. */
const hourText = (iso: string) => new Intl.DateTimeFormat("es-US", { hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso)).replace(/\s*([ap])\.\s?m\.?/i, (_, half: string) => ` ${half.toLowerCase()}m`);
const longDay = (iso: string) => new Intl.DateTimeFormat("es-US", { weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
/** «hoy», «mañana» o «el martes 15 de diciembre». */
function spokenDay(iso: string) {
  const key = dayKey(new Date(iso)), now = new Date(), next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return key === dayKey(now) ? "hoy" : key === dayKey(next) ? "mañana" : `el ${longDay(iso)}`;
}
const Close = () => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;

export default function CallSheet({ mode, serviceId, onMode, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), reference = useRef("");
  const [hours, setHours] = useState<Hours | null>(null);
  const [day, setDay] = useState<string | null>(null), [slot, setSlot] = useState<string | null>(null), [step, setStep] = useState<"when" | "who">("when");
  const [name, setName] = useState(""), [phone, setPhone] = useState("");
  const [state, setState] = useState<"form" | "sending">("form"), [done, setDone] = useState<Done | null>(null);
  const [error, setError] = useState<{ name?: string; phone?: string; slot?: string; general?: string }>({});
  const captcha = useLeadCaptcha(mode !== null && !done);
  const titleId = useId(), phoneHelp = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (mode && !element.open) { element.showModal(); element.querySelector<HTMLElement>("[data-start]")?.focus(); }
    if (!mode && element.open) element.close();
  }, [mode]);

  // The team's hours, read each time the sheet opens: what was free an hour ago may not be now.
  const load = () => fetch("/api/llamadas/horarios", { cache: "no-store" }).then(reply => reply.ok ? reply.json() : null)
    .then((body: Hours | null) => body ?? { calendar: false, openNow: null, nextOpeningAt: null, slots: [] }).catch(() => ({ calendar: false, openNow: null, nextOpeningAt: null, slots: [] as string[] }));
  useEffect(() => {
    if (!mode) return;
    let alive = true;
    if (!reference.current) reference.current = newExternalRef();
    setHours(null); setDone(null); setError({}); setStep("when"); setSlot(null);
    void load().then(next => { if (alive) setHours(next); });
    return () => { alive = false; };
  }, [mode]);

  // The hours by day, in the phone's own time zone.
  const days = useMemo(() => {
    const list: { key: string; first: string; slots: string[] }[] = [];
    for (const iso of hours?.slots ?? []) {
      const key = dayKey(new Date(iso)), last = list[list.length - 1];
      if (last?.key === key) last.slots.push(iso); else list.push({ key, first: iso, slots: [iso] });
    }
    return list;
  }, [hours]);
  useEffect(() => { if (days.length && !days.some(item => item.key === day)) setDay(days[0].key); }, [days, day]);
  const today = days.find(item => item.key === day) ?? days[0];

  const scheduling = mode === "schedule" && hours?.calendar === true;
  const closedNow = mode === "now" && hours?.openNow === false;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!mode) return;
    const next: typeof error = {};
    if (!name.trim()) next.name = "Escribe tu nombre.";
    if (!normalizePhone(phone)) next.phone = "Escribe tu teléfono, con el código de tu país.";
    setError(next);
    if (Object.keys(next).length) return;
    const asked: CallMode = scheduling && slot ? "schedule" : "now";
    setState("sending");
    try {
      const captchaToken = await captcha.take();
      const response = await fetch("/api/llamadas", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceId, externalRef: reference.current, mode: asked, displayName: name.trim(), phone, ...(asked === "schedule" ? { startsAt: slot } : {}),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, attribution: pageAttribution(), ...(captchaToken ? { captchaToken } : {}) }) });
      const data = await response.json().catch(() => ({}));
      if (response.status === 409) {
        // Someone took it, or it is too close now: the day's hours are read again.
        setHours(await load()); setSlot(null); setStep("when"); setError({ slot: "Esa hora ya no está disponible. Elige otra." }); setState("form");
        return;
      }
      if (!response.ok || !data.ok) {
        setError({ name: data.errors?.displayName, phone: data.errors?.phone, general: data.errors ? undefined : "No pudimos guardar tu pedido. Inténtalo otra vez en un momento." });
        setState("form");
        return;
      }
      setDone({ mode: asked, startsAt: asked === "schedule" ? slot ?? undefined : undefined, first: name.trim().split(/\s+/)[0], open: hours?.openNow ?? null, next: hours?.nextOpeningAt ?? null });
      reference.current = ""; setState("form");
    } catch {
      setError({ general: "No hay conexión. Revisa tu internet e inténtalo otra vez." }); setState("form");
    }
  }

  const who = <>
    <label className={s.field}>Tu nombre<input autoComplete="name" maxLength={80} value={name} onChange={event => setName(event.target.value)} aria-invalid={Boolean(error.name)} placeholder="Escribe tu nombre" />{error.name && <span className={s.fieldError}>{error.name}</span>}</label>
    <div className={s.field}><span>Tu teléfono</span><PhoneField value={phone} onChange={setPhone} invalid={Boolean(error.phone)} describedBy={phoneHelp} />{error.phone && <span id={phoneHelp} className={s.fieldError}>{error.phone}</span>}</div>
    {error.general && <p className={s.fieldError} role="alert">{error.general}</p>}
  </>;
  const consent = <p className={s.consent}>Al dejar tu teléfono aceptas que ContyGo te llame sobre este servicio. <a href="/privacidad" target="_blank" rel="noopener noreferrer">Ver privacidad</a>.</p>;

  return <dialog ref={dialog} className={s.sheet} aria-labelledby={titleId} onClose={onClose} onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <div className={s.body} tabIndex={-1} data-start>
      <button type="button" className={s.close} onClick={onClose} aria-label="Cerrar"><Close /></button>

      {done ? <div className={s.done} role="status">
        <span className={s.seal} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="m5.5 12.5 4 4 9-9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
        <h2 id={titleId}>¡Listo, {done.first}!</h2>
        {done.mode === "schedule" && done.startsAt
          ? <p>Tu pedido ya está con el equipo. Un asesor te llama <b>{spokenDay(done.startsAt)} a las {hourText(done.startsAt)}</b>, al número que dejaste.</p>
          : done.open === false && done.next
            ? <p>Tu pedido ya está con el equipo. Ahora no está atendiendo: te llama cuando abra, <b>{spokenDay(done.next)} desde las {hourText(done.next)}</b>.</p>
            : <p>Tu pedido ya está con el equipo. Un asesor te llama lo antes posible al número que dejaste. Ten tu teléfono cerca.</p>}
        <button type="button" className={s.primary} onClick={onClose}>Entendido</button>
      </div>

      : !hours ? <div className={s.wait} role="status"><h2 id={titleId}>{mode === "schedule" ? "Elige cuándo te llamamos" : "Te llamamos ahora"}</h2><p><i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" />Viendo el horario del equipo</p></div>

      : scheduling && step === "when" ? <div className={s.when}>
        <h2 id={titleId}>Elige cuándo te llamamos</h2>
        <p className={s.lead}>Es una llamada por teléfono con un asesor de ContyGo.</p>
        <ul className={s.days} aria-label="Día">{days.map(item => { const date = new Date(item.first), label = spokenDay(item.first);
          return <li key={item.key}><button type="button" aria-pressed={item.key === today?.key} onClick={() => { setDay(item.key); setSlot(null); }}>
            <b>{label.startsWith("el ") ? new Intl.DateTimeFormat("es-US", { weekday: "short" }).format(date).replace(".", "") : label}</b><small>{date.getDate()} {new Intl.DateTimeFormat("es-US", { month: "short" }).format(date).replace(".", "")}</small>
          </button></li>; })}</ul>
        <ul className={s.times} aria-label="Hora">{today?.slots.map(iso => <li key={iso}><button type="button" aria-pressed={slot === iso} onClick={() => { setSlot(iso); setError({}); }}>{hourText(iso)}</button></li>)}</ul>
        <p className={s.zone}>Es la hora de tu teléfono.</p>
        {error.slot && <p className={s.fieldError} role="alert">{error.slot}</p>}
        <button type="button" className={s.primary} disabled={!slot} onClick={() => setStep("who")}>{slot ? `Seguir con las ${hourText(slot)}` : "Elige una hora"}</button>
      </div>

      : <form onSubmit={submit} noValidate>
        <h2 id={titleId}>{scheduling ? "¿A quién llamamos?" : closedNow ? "Te llamamos cuando abra el equipo" : mode === "schedule" ? "Te llamamos para acordar la hora" : "Te llamamos ahora"}</h2>
        {scheduling && slot ? <p className={s.picked}><span>{spokenDay(slot).replace(/^el /, "")}, {hourText(slot)}</span><button type="button" onClick={() => setStep("when")}>Cambiar</button></p>
          : closedNow ? <p className={s.lead}>Ahora el equipo no está atendiendo.{hours.nextOpeningAt ? <> Abre <b>{spokenDay(hours.nextOpeningAt)} a las {hourText(hours.nextOpeningAt)}</b>.</> : null} Déjanos tu número y te llamamos apenas abra.</p>
          : mode === "schedule" ? <p className={s.lead}>No pudimos cargar el calendario. Déjanos tu número y un asesor te llama para acordar el día y la hora.</p>
          : <p className={s.lead}>Déjanos tu número y un asesor de ContyGo te llama lo antes posible.</p>}
        {who}
        <button type="submit" className={s.primary} disabled={state === "sending"}>{state === "sending" ? "Enviando…" : scheduling ? "Pedir mi llamada" : closedNow ? "Llámenme cuando abran" : "Llámenme"}</button>
        {closedNow && hours.calendar && <button type="button" className={s.other} onClick={() => onMode("schedule")}>Prefiero elegir el día y la hora</button>}
        {consent}
        <div ref={captcha.container} className={s.captcha} />
      </form>}
    </div>
  </dialog>;
}
