"use client";

/* The team's menu (/links), made for whoever answers clients all day: a short header so the list starts on the first
   screen, the search at hand, and each service in a compact row — its clay picture, its live price, one line, and
   three actions always in sight (the message for the client's chat, straight to WhatsApp, or the link alone). What a
   client asks next (who it is for, what it includes) opens under the row, and each row has the assistant's own box:
   a question written there is about that service (components/contygo/links/TeamChat.tsx). Prices come from the platform as on the rest
   of the site (useServicePrices): while they load or if they fail, no price is shown, never an old one.
   03-12-2026, the owner: each price says how it is paid — «Pago único», or the parts drawn (the first payment and the
   ones that follow, as the platform publishes them) — and each service has «Copiar requisitos»: what the client needs
   for the contract and what is uploaded, to paste in the client's chat (lib/contygo-requisitos.ts).
   09-12-2026, the owner: each service has TWO links — «1 link donde nuestros trabajadores tengan la opción de poder copiar
   directamente… y el otro link donde ya los lleve directamente a la sección del contrato según el servicio». The row
   shows them as two numbered doors, each with its own three actions: 1 the guide (video and evaluation), 2 the contract.
   14-12-2026, the owner: «hay servicios en los que él debe de poder hacerlo él mismo, pero debe de haber servicios en los
   que sí o sí debe de agendar una llamada, como visa juvenil… cada servicio debe de tener su link personal. Todo esto debe
   de estar en la sección de links ya que es de ahí donde el bot y el trabajador de la empresa sacará los videos». Each
   row says which kind it is («Con llamada» / «Lo hace él mismo») and has a third door, the service's own page
   (/empieza/<servicio>). For Visa Juvenil that page is door 2 — the call — and its contract comes after it
   (lib/contygo-links.ts, linkDoors).
   The same day: «quiero que los videos nuevos estén en la sección de links, ya que ahora se usarán solo esos videos. Esto
   es para que el bot tenga la capacidad de sacar los videos de ahí y también los links de los contratos directos, mas
   no los de los ADS». So each row opens with its film as a FILE (the version that fits inside a chat: copy its link,
   download it, watch it), and the pages for the ads left the rows: they are listed apart, under «Páginas para
   anuncios», and are not in «Copiar toda la carta» nor in /api/links, which is what the bot reads. */
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { CLOSES_LABEL, CLUB_SEEN_ON, LINKS_FLOW, LINK_SECTIONS, SESSION_SET_ON, adPages, amount, filmLength, linkDoors, linkLine, linkMessage, lower, money, paidAtOnce, payLine, waysLine, type LinkItem, type LinkPlan } from "@/lib/contygo-links";
import { CHAT_WORD } from "@/lib/contygo-api/messages";
import { requirementSections, requirementsText } from "@/lib/contygo-requisitos";
import { formatMoney, type PayWay } from "@/lib/contygo-api/payment-options";
import { useServicePrices, type PriceMap } from "@/lib/contygo-api/prices-client";
import { copyText } from "./copy";
import Brain3D from "./Brain3D";
import TeamChat, { ServiceAsk } from "./TeamChat";
import s from "./LinksMenu.module.css";

const plain = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** The plans to show: the item's own, or the live ones of its service. `null` = a priced service whose price is not known yet. */
function plansOf(item: LinkItem, prices: PriceMap | null): LinkPlan[] | null | undefined {
  if (item.plans) return item.plans;
  if (!item.slug) return undefined;
  const live = prices?.[item.slug];
  if (!live) return null;
  return [...live.plans].sort((a, b) => a.priceCents - b.priceCents).map(plan => ({ name: plan.name.es || plan.name.en || "", dollars: plan.priceCents / 100, ways: plan.ways, people: plan.people }));
}
const payments = (count: number, frequency: PayWay["frequency"]) => frequency === "weekly" ? (count === 1 ? "pago semanal" : "pagos semanales") : count === 1 ? "pago mensual" : "pagos mensuales";
/** «2 menores»: the role as the platform names it, in plural; a name of several words is not guessed. */
const who = (count: number, role: string) => !role || /\s/.test(role) ? `${count} personas` : `${count} ${role.toLowerCase()}${/[aeiouáéíóú]$/i.test(role) ? "s" : "es"}`;

const stroke = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;
const Icon = {
  copy: <svg viewBox="0 0 24 24" {...stroke} strokeWidth="2.3" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2.5" /><path d="M5 15h-.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" /></svg>,
  link: <svg viewBox="0 0 24 24" {...stroke} strokeWidth="2.4" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.400-6.400l-1.200 1.200" /><path d="M14 10a4.5 4.5 0 0 0-6.400 0l-3 3a4.500 4.500 0 0 0 6.400 6.400l1.200-1.200" /></svg>,
  whatsapp: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2a9.800 9.800 0 0 0-8.400 14.800L2.300 21.800l4.900-1.300A9.800 9.800 0 1 0 12 2.200zm0 1.800a8 8 0 1 1-4.200 14.800l-.3-.2-2.700.7.700-2.600-.2-.3A8 8 0 0 1 12 4zm-3.300 3.900c-.2 0-.5.100-.7.400-.300.300-1 1-1 2.400s1 2.800 1.200 3c.100.200 2 3.200 5 4.300 2.500 1 3 .800 3.500.700.500 0 1.700-.700 2-1.400.200-.700.200-1.200.100-1.400l-.500-.300-1.800-.900c-.300-.100-.500-.100-.700.200l-.800 1c-.100.200-.300.200-.600.100-.300-.200-1.200-.500-2.300-1.400a8.500 8.500 0 0 1-1.600-2c-.200-.300 0-.400.100-.600l.400-.500.300-.500v-.500l-.800-2c-.200-.500-.400-.500-.600-.500h-.200z" /></svg>,
  list: <svg viewBox="0 0 24 24" {...stroke} strokeWidth="2.3" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2.5" /><path d="M9 4.500V3h6v1.500M9 10.500h6M9 14.500h6" /></svg>,
  done: <svg viewBox="0 0 24 24" {...stroke} strokeWidth="3" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>,
  find: <svg viewBox="0 0 24 24" {...stroke} strokeWidth="2.4" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.800-3.800" /></svg>,
  more: <svg viewBox="0 0 24 24" {...stroke} strokeWidth="2.800" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>,
  down: <svg viewBox="0 0 24 24" {...stroke} strokeWidth="2.4" aria-hidden="true"><path d="M12 4v11m0 0-4.500-4.500M12 15l4.500-4.500M5 20h14" /></svg>,
  play: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.200v13.600a.800.800 0 0 0 1.200.700l11-6.800a.800.800 0 0 0 0-1.400l-11-6.800a.800.800 0 0 0-1.200.700z" /></svg>,
  seen: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#061b3d" /><path d="M6.800 12.400l3.400 3.400 7-7.400" fill="none" stroke="#25d366" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" /></svg>,
};

/** A button that copies and says so for a moment. */
function Copy({ text, label, icon, kind, className }: { text: () => string; label: string; icon: JSX.Element; kind?: "main"; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const run = async () => {
    setState((await copyText(text())) ? "done" : "failed");
    clearTimeout(timer.current); timer.current = setTimeout(() => setState("idle"), 1700);
  };
  return (
    <button type="button" className={`${s.act} ${kind === "main" ? s.main : ""} ${className ?? ""}`} data-state={state} onClick={run}>
      {state === "done" ? Icon.done : icon}
      <span aria-live="polite">{state === "done" ? "Copiado" : state === "failed" ? "No se pudo" : label}</span>
    </button>
  );
}

/** One way to pay, drawn as its parts: what is paid first, and the payments that follow. */
function Way({ way }: { way: PayWay }) {
  if (way.single) return <span className={s.part}><b>{formatMoney(way.totalCents)}</b><small>en un solo pago</small></span>;
  return (
    <>
      <span className={s.part}><b>{formatMoney(way.downCents)}</b><small>cuota inicial</small></span>
      <i aria-hidden="true">+</i>
      <span className={s.part}><b>{way.after} × {formatMoney(way.eachCents)}</b><small>{payments(way.after, way.frequency)}{way.lastCents !== way.eachCents ? `, el último de ${formatMoney(way.lastCents)}` : ""}</small></span>
    </>
  );
}

/** A package that can be paid in parts: each way the platform publishes and, if the price changes with the people, each quoted count. */
function Pay({ plan }: { plan: LinkPlan }) {
  const ways = plan.ways ?? [];
  return (
    <div className={s.pay}>
      <h4>{ways.length === 1 ? "Se paga en partes" : ways.every(way => !way.single) ? `Se paga en partes, de ${ways.length} formas` : `Se paga de ${ways.length} formas`}</h4>
      <ul className={s.ways}>
        {ways.map((way, index) => <Fragment key={way.line}>{index > 0 && <li className={s.or} aria-hidden="true">o</li>}<li><Way way={way} /></li></Fragment>)}
      </ul>
      {plan.people?.map(group => (
        <p className={s.people} key={`${group.role}-${group.count}`}>
          <span>Con {who(group.count, group.role)}</span><i className={s.dots} /><b>{formatMoney(group.ways[0].totalCents)}</b>
          <small>{group.ways.map(way => lower(way.line)).join("; o ")}</small>
        </p>
      ))}
    </div>
  );
}

function Dish({ item, prices, flash, onJump }: { item: LinkItem; prices: PriceMap | null; flash: boolean; onJump: (key: string) => void }) {
  const [open, setOpen] = useState(false);
  const [listed, setListed] = useState(false);
  const plans = plansOf(item, prices);
  const text = () => linkMessage(item);
  /* The two links of a catalogue service, each with what it is for; a product with one link keeps the single row. */
  const doors = linkDoors(item);
  const address = (url: string) => url.split("/").map((part, index) => index ? <span key={index}>/<wbr />{part}</span> : part);
  const details = Boolean(item.who || item.includes?.length);
  const once = paidAtOnce(plans), parts = plans?.length === 1 && !once && plans[0].ways?.length ? plans[0] : null;
  const requirements = item.requirements, pay = payLine(plans, requirements?.payNote);
  return (
    <article className={s.item} id={`servicio-${item.key}`} data-flash={flash || undefined}>
      <Image src={`/contygo/v8/${item.art}.webp`} alt="" width={64} height={64} />
      <div className={s.body}>
        <div className={s.name}>
          <h3>{item.name}</h3>
          {plans !== undefined && <i className={s.dots} />}
          {plans?.length ? (
            <span className={s.price}>{plans.length > 1 && <small>desde</small>}{money(plans[0].dollars)}{plans.length === 1 && plans[0].per ? <sub>{plans[0].per}</sub> : null}</span>
          ) : plans === null ? <span className={s.pending} aria-label="Cargando el precio" /> : null}
        </div>
        {(item.top || once || item.closes || item.free) && <p className={s.tags}>{item.free && <span className={s.top}>Gratis</span>}{item.top && <span className={s.top}>Más pedido</span>}{item.closes && <span className={item.closes === "team" ? s.byCall : s.bySelf}>{CLOSES_LABEL[item.closes]}</span>}{once && <span className={s.once}>Pago único</span>}</p>}
        <p className={s.about}>{item.about}</p>
        {plans && plans.length > 1 && (
          <ul className={s.plans}>
            {plans.map(plan => (
              <Fragment key={plan.name}>
                <li><span>{plan.name}</span><i className={s.dots} /><b>{amount(plan)}</b></li>
                {plan.ways?.some(way => !way.single) && <li className={s.planPay}>{waysLine(plan)}</li>}
              </Fragment>
            ))}
          </ul>
        )}
        {parts && <Pay plan={parts} />}
        {item.help && <p className={s.helpWay}><span>Opcional · {item.help.name}</span><i className={s.dots} /><b>{money(item.help.dollars)}</b><small>{item.help.note}</small></p>}
        <div className={s.meta} data-alone={doors ? "" : undefined}>
          {!doors && <a className={s.url} href={`https://${item.url}`} target="_blank" rel="noopener noreferrer">{address(item.url)}</a>}
          {details && (
            <button type="button" className={s.more} aria-expanded={open} onClick={() => setOpen(value => !value)}>
              {open ? "Ocultar" : "Qué incluye"}{Icon.more}
            </button>
          )}
        </div>
        {details && open && (
          <div className={s.details}>
            {item.who && <><h4>Para quién es</h4><p>{item.who}</p></>}
            {item.includes?.length ? <><h4>Qué incluye</h4><ul>{item.includes.map(entry => <li key={entry}>{entry}</li>)}</ul></> : null}
            {item.mind?.length ? <><h4>Ten en cuenta</h4><ul>{item.mind.map(entry => <li key={entry}>{entry}</li>)}</ul></> : null}
          </div>
        )}
      </div>
      {item.film && <section className={s.film} aria-label={`Video de ${item.name}`}>
        <a className={s.filmShot} href={item.film.path} target="_blank" rel="noopener noreferrer" aria-label={`Ver el video de ${item.name}`}><Image src={item.film.poster} alt="" width={184} height={104} />{Icon.play}</a>
        <span><strong>{item.free ? "Video de la guía" : "Video del servicio"}</strong><small>{filmLength(item.film.seconds)} min · {item.film.megabytes} MB. El archivo, para enviarlo dentro del chat.{doors ? " Es el mismo video del link 1." : ""}{item.free ? " En formato vertical, para verlo en el celular." : ""}</small></span>
        <a className={s.url} href={item.film.path} target="_blank" rel="noopener noreferrer">{address(item.film.url)}</a>
        <div className={s.acts}>
          <Copy text={() => `https://${item.film!.url}`} label="Copiar link" icon={Icon.link} />
          <a className={s.act} href={item.film.path} download={`ContyGo - ${item.name.replace(/[·\/\\:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim()}.mp4`}>{Icon.down}<span>Descargar</span></a>
          <a className={s.act} href={item.film.path} target="_blank" rel="noopener noreferrer">{Icon.play}<span>Ver</span></a>
        </div>
      </section>}
      {doors ? <div className={s.doors}>
        {doors.map((door, index) => {
          const message = () => linkMessage(item, door.key);
          return <section className={s.door} key={door.key} data-contract={door.main} aria-label={`${door.title} de ${item.name}`}>
            <header><b aria-hidden="true">{index + 1}</b><span><strong>{door.title}</strong><small>{door.hint}</small></span></header>
            <a className={s.url} href={`https://${door.url}`} target="_blank" rel="noopener noreferrer">{address(door.url)}</a>
            <div className={s.acts}>
              <Copy kind={door.main ? "main" : undefined} text={message} label="Copiar mensaje" icon={Icon.copy} />
              <a className={`${s.act} ${s.wa}`} href={`https://wa.me/?text=${encodeURIComponent(message())}`} target="_blank" rel="noopener noreferrer">{Icon.whatsapp}<span>WhatsApp</span></a>
              <Copy text={() => `https://${door.url}`} label="Link" icon={Icon.link} />
            </div>
          </section>;
        })}
      </div> : <div className={s.acts}>
        <Copy kind="main" text={text} label="Copiar mensaje" icon={Icon.copy} />
        <a className={`${s.act} ${s.wa}`} href={`https://wa.me/?text=${encodeURIComponent(text())}`} target="_blank" rel="noopener noreferrer">{Icon.whatsapp}<span>WhatsApp</span></a>
        <Copy text={() => `https://${item.url}`} label="Link" icon={Icon.link} />
      </div>}
      {requirements && (
        <div className={s.reqs}>
          <Copy text={() => requirementsText(requirements, pay)} label="Copiar requisitos" icon={Icon.list} />
          <button type="button" className={`${s.act} ${s.see}`} aria-expanded={listed} aria-label={`${listed ? "Ocultar" : "Ver"} los requisitos de ${item.name}`} onClick={() => setListed(value => !value)}>{listed ? "Ocultar" : "Ver"}{Icon.more}</button>
          {listed && (
            <div className={`${s.details} ${s.reqList}`}>
              {!requirements.confirmed && <p className={s.draft}><b>Borrador.</b> Falta que Henry confirme esta lista.</p>}
              {requirementSections(requirements, pay).map(section => (
                <Fragment key={section.title}><h4>{section.title}</h4><ol>{section.items.map(entry => <li key={entry}>{entry}</li>)}</ol></Fragment>
              ))}
              {!pay && <p className={s.unpaid}>El pago se añade cuando carga el precio.</p>}
            </div>
          )}
        </div>
      )}
      {item.slug && <ServiceAsk serviceId={item.key} name={item.name} onJump={onJump} />}
    </article>
  );
}

export default function LinksMenu() {
  const prices = useServicePrices();
  const [query, setQuery] = useState("");
  const [stuck, setStuck] = useState(false);
  const [late, setLate] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [chat, setChat] = useState(false);
  const tools = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const check = () => setStuck((tools.current?.getBoundingClientRect().top ?? 1) <= 0);
    check(); window.addEventListener("scroll", check, { passive: true });
    // At a desk the keyboard is already under the hands: start in the search. (On a phone that would raise the keyboard over the list.)
    if (window.matchMedia("(hover:hover) and (min-width:900px)").matches) field.current?.focus({ preventScroll: true });
    return () => window.removeEventListener("scroll", check);
  }, []);
  // Prices that have not come after a while: say so instead of leaving the card silently without them.
  useEffect(() => { if (prices) return; const wait = setTimeout(() => setLate(true), 6000); return () => clearTimeout(wait); }, [prices]);

  // From the assistant: «Ver Permiso de Trabajo» clears the search, goes to that row and marks it for a moment.
  const jump = (key: string) => {
    setQuery(""); setFlash(key);
    window.setTimeout(() => document.getElementById(`servicio-${key}`)?.scrollIntoView({ block: "center" }), 60);
    window.setTimeout(() => setFlash(current => current === key ? null : current), 2600);
  };

  const q = plain(query.trim());
  const sections = useMemo(() => LINK_SECTIONS.map(section => ({
    ...section,
    items: section.items.filter(item => !q || plain(`${item.name} ${item.about} ${section.title} ${item.url}`).includes(q)),
  })).filter(section => section.items.length), [q]);

  const everything = () => "ContyGo - Carta de servicios\n\n" + LINKS_FLOW + "\n\n" + LINK_SECTIONS.map(section => section.title.toUpperCase() + "\n" + section.items.map(item => linkLine(item, plansOf(item, prices))).join("\n")).join("\n\n");

  return (
    <div className={s.page}>
      <header className={s.cover}>
        <div className={s.wrap}>
          <Image className={s.logo} src="/contygo/brand/logo-dark.png" alt="ContyGo" width={170} height={40} priority />
          <Brain3D className={s.hero} />
          <h1>Carta de servicios</h1>
          <p>El precio, cómo se paga, los requisitos y los links de cada servicio, listos para enviar al cliente.</p>
          <span className={s.seen}>{Icon.seen}Precios al día</span>
        </div>
      </header>

      <main className={s.sheet}>
        <div className={s.tools} ref={tools} data-stuck={stuck || undefined}>
          <div className={s.wrap}>
            <label className={s.find}>
              {Icon.find}
              <input ref={field} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Busca: permiso, asilo, ITIN…" aria-label="Busca un servicio" autoComplete="off" enterKeyHint="search" />
            </label>
            <nav className={s.chips} aria-label="Secciones de la carta">
              {LINK_SECTIONS.map(section => <a key={section.id} href={`#${section.id}`} onClick={() => setQuery("")}>{section.chip}</a>)}
            </nav>
          </div>
        </div>

        <div className={s.wrap}>
          <button type="button" className={s.band} onClick={() => setChat(true)}>
            <Image src="/contygo/v8/producto-henry.webp" alt="" width={56} height={56} />
            <span><b>¿Tu cliente tiene una duda?</b>Pregúntale al Cerebro: costos, pagos, documentos, cortes y edades por estado.</span>
            <i>Preguntar</i>
          </button>
          <p className={s.rule}>Precios en dólares. Son los <b>honorarios de ContyGo</b>: las tasas del gobierno se pagan aparte.</p>
          {/* 09-12-2026 · How the two links of a service are used, the same in the two flows: an advisor's chat, or the bot's. */}
          <section className={s.flow} aria-label="Cómo se usan los links de un servicio">
            <h2>Así se usan los links <small>con un asesor o con el bot</small></h2>
            <ol>
              <li><b>1</b><span>Envía el <strong>Video</strong> en el chat, o el link <strong>Video y evaluación</strong>, que lo trae dentro.</span></li>
              <li><b>2</b><span>El cliente termina, vuelve al chat y escribe <strong>«{CHAT_WORD}»</strong>.</span></li>
              <li><b>3</b><span>Si el servicio dice <strong>«{CLOSES_LABEL.self}»</strong>, envía <strong>Contrato directo</strong>. Si dice <strong>«{CLOSES_LABEL.team}»</strong> (Visa Juvenil), envía <strong>Llamada con el equipo</strong>: el contrato va después de la llamada.</span></li>
            </ol>
          </section>
          {!prices && late && <p className={s.wait} role="status"><b>Los precios no cargaron.</b>Revisa tu internet y recarga la página. Los links sí funcionan.</p>}

          {sections.map(section => (
            <section className={s.course} id={section.id} key={section.id}>
              <h2>{section.title}</h2>
              <p>{section.note}</p>
              <div className={s.list}>{section.items.map(item => <Dish key={item.key} item={item} prices={prices} flash={flash === item.key} onJump={jump} />)}</div>
            </section>
          ))}

          {!q && <section className={s.ads} id="anuncios" aria-label="Páginas para anuncios">
            <h2>Páginas para anuncios <small>solo para la publicidad</small></h2>
            <p>Una por servicio. No se envían en el chat y el bot no las usa.</p>
            <ul>{adPages().map(page => <li key={page.key}><span><strong>{page.name}</strong><a className={s.url} href={`https://${page.url}`} target="_blank" rel="noopener noreferrer">{page.url.split("/").map((part, index) => index ? <span key={index}>/<wbr />{part}</span> : part)}</a></span><Copy text={() => `https://${page.url}`} label="Link" icon={Icon.link} /></li>)}</ul>
          </section>}

          {!sections.length && <p className={s.none}><b>No hay un servicio con ese nombre.</b>Borra lo que escribiste para ver la carta completa.</p>}

          <footer className={s.foot}>
            <h2>Antes de dar un precio</h2>
            <ul>
              <li>Los precios de los servicios se leen de la plataforma cada vez que abres esta página: <b>siempre son los de hoy</b>.</li>
              <li>Con cada precio va cómo se paga: «Pago único», o la cuota inicial y los pagos que siguen. También salen de la plataforma.</li>
              <li>El precio del Club es el que mostraba su página el {CLUB_SEEN_ON}; el de la asesoría con Henry lo indicó Henry el {SESSION_SET_ON}.</li>
              <li>Los links de un servicio se usan igual con un asesor o con el bot. <b>1 · Video y evaluación</b> se envía primero: el cliente ve el video y responde las preguntas de su caso; al final, la página le pide volver al chat y escribir <b>«{CHAT_WORD}»</b>. En un servicio <b>«{CLOSES_LABEL.self}»</b>, <b>2 · Contrato directo</b> se envía cuando escribe «{CHAT_WORD}» (o de una vez, si ya decidió y no necesita el video).</li>
              <li><b>Visa Juvenil es «{CLOSES_LABEL.team}»</b>: se cierra siempre con una llamada del equipo. Cuando el cliente escribe «{CHAT_WORD}» se le envía <b>2 · Llamada con el equipo</b>, donde agenda su hora o pide que lo llamen ahora; <b>3 · Contrato</b> va solo después de esa llamada.</li>
              <li><b>Video del servicio</b> es el video nuevo como archivo, en un tamaño que WhatsApp deja enviar (menos de 16 MB): «Descargar» lo guarda para adjuntarlo en el chat y «Copiar link» copia su dirección. Es el mismo video que trae el link 1.</li>
              <li>Las <b>páginas para anuncios</b> (al final de la carta) son solo para la publicidad: no se envían en el chat. La única excepción es la de Visa Juvenil, que es su link de la llamada.</li>
              <li>El link de contrato reconoce al cliente si lo abre <b>en el mismo teléfono y desde la misma app</b> donde hizo su evaluación: lo saluda y pasa directo al contrato, sin preguntarle lo mismo. En otro teléfono o navegador le hace solo las preguntas que el contrato necesita.</li>
              <li>«Copiar mensaje» copia el nombre del servicio y ese link, <b>sin el precio ni las formas de pago</b>: los costos de esta carta son solo para el equipo. «WhatsApp» abre el mismo mensaje para elegir el chat; «Link» copia solo el link. «Copiar toda la carta» copia todos los servicios con cómo se cierra cada uno, su video, sus links y cómo se usan, sin las páginas de anuncios: sirve para dárselo al bot.</li>
              <li>«Copiar requisitos» copia lo que el cliente necesita para su contrato y lo que sube a la plataforma, con el pago de hoy. Una lista marcada «Borrador» todavía no la confirmó Henry.</li>
              <li>El asistente responde con lo que ContyGo tiene escrito de cada servicio; en la fila de un servicio, responde sobre ese servicio. Si no tiene un dato, lo dice: confírmalo antes de responder.</li>
              <li>Henry Orellana es consultor de inmigración registrado en Utah. <b>No es abogado</b> y no da asesoría legal.</li>
            </ul>
            <Copy className={s.all} text={everything} label="Copiar toda la carta" icon={Icon.copy} />
          </footer>
        </div>
      </main>
      <TeamChat open={chat} onOpen={setChat} onJump={jump} />
    </div>
  );
}
