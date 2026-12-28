/* ============================================================
   «Cómo crear y activar tu cuenta ECAS» (23-12-2026): the page of the free guide. The film first, then the same steps
   as text for whoever prefers to read, and EOIR's own links. Nothing to download. Content: lib/cuenta-ecas.ts.

   Two voices on purpose (the brief: «distinguir las páginas oficiales de EOIR de la plataforma ContyGo»): green is
   ContyGo; blue, with the name of the site, is a link that leaves for a page of the government. The words of the
   official pages stay in English, as the person will see them, each with its meaning.
   Phone first. Only the player is interactive (EcasPlayer).
   ============================================================ */
import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import {
  ECAS_ABOUT, ECAS_CARE, ECAS_DISCLAIMER, ECAS_FIELDS, ECAS_HELP, ECAS_IDS, ECAS_NEEDS, ECAS_NO_ID, ECAS_OFFICIAL, ECAS_PORTAL,
  ECAS_REPRESENTED, ECAS_REVIEWED, ECAS_STAGES, ECAS_SUPPORT, ECAS_TITLE, ECAS_WINDOW,
} from "@/lib/cuenta-ecas";
import EcasPlayer from "./EcasPlayer";
import s from "./EcasGuide.module.css";

const Out = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.500 5H19v5.500M19 5l-8.500 8.500M10 6.500H6.500A1.500 1.500 0 0 0 5 8v9.500A1.500 1.500 0 0 0 6.500 19H16a1.500 1.500 0 0 0 1.500-1.500V14" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Check = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.500 12.600 4.200 4.200 8.800-9.600" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Whatsapp = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.040 2.500a9.440 9.440 0 0 0-8.070 14.330L2.500 21.500l4.800-1.430a9.440 9.440 0 1 0 4.740-17.570Zm0 1.700a7.740 7.740 0 1 1-4.040 14.340l-.300-.180-2.700.800.820-2.620-.200-.320A7.740 7.740 0 0 1 12.040 4.200Zm-3.300 3.900c-.180 0-.460.060-.700.330-.240.260-.920.900-.920 2.200 0 1.300.940 2.550 1.070 2.730.130.170 1.830 2.900 4.500 3.950 2.230.880 2.680.700 3.160.660.480-.040 1.560-.640 1.780-1.250.220-.620.220-1.150.150-1.260-.060-.100-.240-.170-.500-.300-.270-.130-1.560-.770-1.800-.860-.240-.090-.420-.130-.600.130-.170.270-.680.860-.830 1.040-.150.170-.300.200-.570.060-.260-.130-1.110-.410-2.110-1.300-.780-.700-1.300-1.560-1.460-1.820-.150-.270-.010-.410.120-.540.120-.120.260-.300.400-.460.130-.150.170-.260.260-.440.090-.170.040-.330-.020-.460-.070-.130-.590-1.450-.820-1.980-.210-.510-.430-.440-.590-.450Z" /></svg>;

/** «Register for an account» → the words of the official page, set apart; any other «quote» stays as written. */
function mark(text: string, en: readonly string[] = []): ReactNode {
  return text.split(/(«[^»]+»)/).map((part, index) => {
    const inner = part.startsWith("«") ? part.slice(1, -1) : null;
    return inner && en.includes(inner) ? <b key={index} className={s.en} lang="en">{inner}</b> : <Fragment key={index}>{part}</Fragment>;
  });
}
const host = (url: string) => new URL(url).host.replace(/^www\./, "");

export default function EcasGuide({ helpHref }: { helpHref: string }) {
  return (
    <main className={s.page}>
      <header className={s.top}>
        <Link href="/" className={s.logo} aria-label="ContyGo · Inicio"><img src="/contygo/brand/logo-dark.png" alt="ContyGo" width={150} height={42} /></Link>
        <span className={s.free}>Guía gratuita</span>
      </header>

      <section className={s.hero}>
        <div className={s.heroCopy}>
          <h1>{ECAS_TITLE}</h1>
          <p className={s.lead}>{ECAS_ABOUT}</p>
        </div>
        <EcasPlayer />
        <div className={s.actions}>
          <a className={s.official} href={ECAS_PORTAL} target="_blank" rel="noopener noreferrer"><Out /><span>Ir al portal oficial<small>{host(ECAS_PORTAL)}, sitio del gobierno</small></span></a>
        </div>
      </section>

      <div className={s.sheet}>
        <section className={s.needs} aria-labelledby="ecas-antes">
          <h2 id="ecas-antes">Antes de empezar, ten esto a la mano</h2>
          <ul>{ECAS_NEEDS.map(item => <li key={item}><Check />{item}</li>)}</ul>
        </section>

        <section aria-labelledby="ecas-etapas">
          <h2 id="ecas-etapas" className={s.routeTitle}>Son tres etapas, en este orden</h2>
          <ol className={s.stages}>
            {ECAS_STAGES.map((stage, index) => (
              <li key={stage.id} id={stage.id} className={s.stage}>
                <header><b aria-hidden="true">{index + 1}</b><div><h3>{stage.title}</h3><p>{stage.where}</p></div></header>
                <ol className={s.steps}>
                  {stage.steps.map(step => (
                    <li key={step.title}>
                      <h4>{step.title}</h4>
                      <p>{mark(step.text, step.en)}</p>
                      {step.note && <p className={s.note}>{mark(step.note, ["Attorney", "Fully Accredited Representative", "Respondent"])}</p>}
                    </li>
                  ))}
                </ol>
                {stage.id === "registro" && (
                  <details className={s.more}>
                    <summary>Qué significa cada casilla del formulario</summary>
                    <dl className={s.fields}>{ECAS_FIELDS.map(([en, es]) => <Fragment key={en}><dt lang="en">{en}</dt><dd>{es}</dd></Fragment>)}</dl>
                  </details>
                )}
                {stage.id === "verificacion" && (
                  <>
                    <details className={s.more}>
                      <summary>Qué identificación acepta EOIR</summary>
                      {ECAS_IDS.map(group => <Fragment key={group.rule}><h4>{group.rule}</h4><ul>{group.items.map(item => <li key={item}>{item}</li>)}</ul></Fragment>)}
                      <p>{ECAS_NO_ID}</p>
                    </details>
                    <figure className={s.window}>
                      <figcaption>En la ventanilla puedes decir esto, o mostrar esta pantalla</figcaption>
                      <blockquote lang="en">{ECAS_WINDOW.en}</blockquote>
                      <p>{ECAS_WINDOW.es}</p>
                    </figure>
                  </>
                )}
              </li>
            ))}
          </ol>
        </section>

        <section className={s.care} aria-labelledby="ecas-cuida">
          <h2 id="ecas-cuida">Cuida tus datos</h2>
          <ul>{ECAS_CARE.map(item => <li key={item}>{item}</li>)}</ul>
          <p>{ECAS_REPRESENTED}</p>
        </section>

        <section className={s.help} aria-labelledby="ecas-asesor">
          <div>
            <h2 id="ecas-asesor">¿Prefieres hacerlo acompañado?</h2>
            <p>Un asesor de ContyGo lo hace contigo por videollamada. Tú escribes tus datos y él te guía en cada pantalla.</p>
            <ul>{ECAS_HELP.includes.map(item => <li key={item}><Check />{item}</li>)}</ul>
          </div>
          <div className={s.helpPay}>
            <p className={s.price}><b>${ECAS_HELP.dollars}</b><span>un solo pago</span></p>
            <a className={s.whatsapp} href={helpHref} target="_blank" rel="noopener noreferrer"><Whatsapp />Hacerlo con un asesor</a>
            <ul className={s.mind}>{ECAS_HELP.mind.map(item => <li key={item}>{item}</li>)}</ul>
          </div>
        </section>

        <section className={s.links} aria-labelledby="ecas-enlaces">
          <h2 id="ecas-enlaces">Enlaces oficiales de EOIR</h2>
          <p>Salen de ContyGo y abren páginas del gobierno de Estados Unidos.</p>
          <ul>
            {ECAS_OFFICIAL.map(link => (
              <li key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer"><span><strong>{link.name}</strong><small>{link.note}</small></span><em>{host(link.url)}</em><Out /></a></li>
            ))}
          </ul>
          <p className={s.support}><strong>Si la página oficial falla</strong>, escribe o llama al soporte técnico de EOIR: <a href={`mailto:${ECAS_SUPPORT.email}`}>{ECAS_SUPPORT.email}</a>, <a href={`tel:+${ECAS_SUPPORT.phone.replace(/\D/g, "")}`}>{ECAS_SUPPORT.phone}</a>. {ECAS_SUPPORT.hours}</p>
        </section>

        <footer className={s.footer}>
          <p><strong>Revisada con las fuentes oficiales de EOIR el {ECAS_REVIEWED}.</strong> Si EOIR cambia el procedimiento, actualizamos esta guía.</p>
          <p>{ECAS_DISCLAIMER}</p>
        </footer>
      </div>
    </main>
  );
}
