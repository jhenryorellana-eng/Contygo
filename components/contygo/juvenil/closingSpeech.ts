import { useEffect } from "react";
import type { useVisaVoice } from "./useVisaVoice";

export const closingName = (value:string) => value.replace(new RegExp("[^\\p{L}\\p{M} '-]", "gu"), "").trim().slice(0,32);
/** Ajuste de estatus: el cierre del segundo vídeo sigue lo que el agente dijo de la fecha de prioridad.
 *  «current»: ya puede presentar → su contrato. «near» (próxima), «far» (aún en el futuro) y «unknown»
 *  (sin la fecha a mano) → el contrato previo, cada uno con su forma de decirlo. El botón es siempre
 *  «Revisar mi contrato»: el vídeo termina diciendo «Toca "Revisar mi contrato"» (guion v2, 10-10-2026). */
/** Reforzamiento de Asilo: igual, sigue lo que el agente dijo del plazo para presentar pruebas. «asilo-tiempo»: hay
 *  tiempo → su contrato. Sin fecha («asilo-sinfecha») o con la próxima audiencia en pocos días («asilo-pronto») → el
 *  contrato con un asesor. El botón dice «Revisar mi contrato», como pide el final del vídeo 2. Con el plazo vencido
 *  («asilo-asesor», y «asilo-apelacion» si el mérito final ya está encima) no hay contrato que revisar: «Hablar con un asesor». */
/** Preparación de audiencia: el cierre nombra la preparación que le toca («audiencia-segunda» o «audiencia-tercera»).
 *  Sin audiencia programada («audiencia-henry») no hay sesión que reservar todavía: «Hablar con Henry». Tampoco se reserva
 *  en línea con la audiencia antes de la antelación de contygo («audiencia-pronto», tooClose) o con otro reparo de contygo
 *  («audiencia-revisar»): también «Hablar con Henry». Sin la fecha a mano sí hay contrato: la ficha pide la fecha. */
/** Los demás servicios, cuando contygo dice que no (13-10-2026): no hay contrato en línea que revisar, así que el cierre no
 *  invita a revisarlo («asesor»; en Apelación, «apelacion-asesor», por el plazo). Botón: «Hablar con un asesor». */
export type ClosingVariant = "current" | "near" | "far" | "unknown" | "asilo-tiempo" | "asilo-sinfecha" | "asilo-pronto" | "asilo-asesor" | "asilo-apelacion" | "audiencia-segunda" | "audiencia-tercera" | "audiencia-henry" | "audiencia-pronto" | "audiencia-revisar" | "asesor" | "apelacion-asesor" | null;
type AsylumClosing = { kind: string; advisor: boolean; appeal: boolean };
type HearingClosing = { kind: string; advisor: boolean; tooClose?: boolean };
export const closingVariant = (serviceId:string, priority?:{status:string;previo:boolean;near?:boolean}|null, asylum?:AsylumClosing|null, hearing?:HearingClosing|null, eligible?:boolean|null):ClosingVariant => {
  const own=ownVariant(serviceId,priority,asylum,hearing);
  // A closing that invites to contract online («current», «asilo-tiempo»…) never survives contygo's «no»; nor does
  // «Tu fecha está muy cerca» when the reason is another answer (Reforzamiento with its time but another blocker).
  const invitesOnline=own==="current"||own==="asilo-tiempo"||own==="audiencia-segunda"||own==="audiencia-tercera";
  if(eligible===false&&(invitesOnline||(own==="asilo-asesor"&&asylum?.kind==="time")))return "asesor";
  return own??(eligible===false&&serviceId!=="evaluacion-asilo"?serviceId==="apelacion"?"apelacion-asesor":"asesor":null);
};
const ownVariant = (serviceId:string, priority?:{status:string;previo:boolean;near?:boolean}|null, asylum?:AsylumClosing|null, hearing?:HearingClosing|null):ClosingVariant =>
  serviceId==="preparacion-audiencia"?!hearing?null:hearing.advisor?hearing.kind==="none"?"audiencia-henry":hearing.tooClose?"audiencia-pronto":"audiencia-revisar":hearing.kind==="tercera"?"audiencia-tercera":"audiencia-segunda"
  :serviceId==="reforzar-asilo"?!asylum?null:!asylum.advisor?"asilo-tiempo":asylum.appeal?"asilo-apelacion"
  :asylum.kind==="nodate"?"asilo-sinfecha":asylum.kind==="soon"?"asilo-pronto":"asilo-asesor"
  :serviceId!=="i-485"||!priority?null:priority.status==="current"?"current":!priority.previo?null
  :priority.status==="unknown"?"unknown":priority.near?"near":"far";
/** Lotería de Visas (26-10-2026): no hay contrato que revisar; el botón abre los dos caminos (gratis o con ContyGo). */
export const LOTTERY_CLOSING_ACTION="Elegir cómo inscribirme";
/** 09-12-2026 · Links separados, y los dos flujos del dueño. El vídeo con su evaluación es un link y el contrato otro; el
 *  link de vídeo lo envía un asesor por su chat o el bot de las redes sociales, y cuando la persona termina vuelve a ESE
 *  chat, donde le dan el link de contrato («en la sección final de los vídeos debe decirle a los usuarios que deberían
 *  volver a responder a los asesores o al bot, dependiendo el flujo que haya tomado»; «al final ya no debe salir el tema
 *  del contrato»). Por eso el cierre ya no invita a revisar ni a crear el contrato, ni lleva a otro chat: dice que la
 *  evaluación terminó, que sus respuestas quedaron guardadas, y que vuelva al chat donde recibió el enlace y escriba
 *  «Listo» (la misma palabra en los dos flujos: al bot le sirve de señal y al asesor de aviso). El link de contrato
 *  reconoce sus respuestas en el mismo teléfono. Donde el caso pide una persona, el botón sigue siendo «Hablar con un
 *  asesor» / «Hablar con Henry». */
/** The same word as CHAT_WORD of lib/contygo-api/messages.ts (a test holds the two together): this file is loaded alone,
 *  with nothing but React, by the voice tests. */
export const CHAT_WORD="Listo";
const ADVISOR_VARIANTS:readonly ClosingVariant[]=["asilo-asesor","asilo-apelacion","asesor","apelacion-asesor"],HENRY_VARIANTS:readonly ClosingVariant[]=["audiencia-henry","audiencia-pronto","audiencia-revisar"];
/** The closing sends the person back to their chat (no button to press): every case that can go on by itself. */
export const closingToChat=(serviceId:string,variant:ClosingVariant=null)=>serviceId!=="loteria-dv-2027"&&!ADVISOR_VARIANTS.includes(variant)&&!HENRY_VARIANTS.includes(variant);
/** The button's words, where the closing still has one; back to the chat, what the screen asks for. */
export const closingAction=(serviceId:string,variant:ClosingVariant=null)=>serviceId==="loteria-dv-2027"?LOTTERY_CLOSING_ACTION
  :ADVISOR_VARIANTS.includes(variant)?"Hablar con un asesor":HENRY_VARIANTS.includes(variant)?"Hablar con Henry":`Escribe ${CHAT_WORD} en tu chat`;
/** The headline, in its two breaths (the second one in green). */
export const closingTitle=(serviceId:string,variant:ClosingVariant=null)=>closingToChat(serviceId,variant)?["Ya terminaste","tu evaluación."] as const:["Tu próximo paso merece","claridad y compañía."] as const;
/** What sends the person back, said the same way after every case's own first line. */
const BACK_TO_CHAT=["Ahora vuelve al chat","donde recibiste este enlace",`y escribe ${CHAT_WORD}.`,"Ahí te enviamos tu siguiente paso.","Tu historia sigue. ContyGo."];
/** The voice reaches these words and the screen lights the word to write. */
export const CHAT_CUE=`y escribe ${CHAT_WORD}`;
const CLOSING_LINES:Record<Exclude<ClosingVariant,null>,string[]>={
  current:["Tu fecha ya está vigente.",...BACK_TO_CHAT],
  near:["Tu fecha está muy cerca.",...BACK_TO_CHAT],
  far:["Tu fecha aún está por llegar, pero puedes prepararte desde hoy.",...BACK_TO_CHAT],
  unknown:["Busca tu fecha en el I-797 y tenla a la mano.",...BACK_TO_CHAT],
  "asilo-tiempo":["Todavía tienes tiempo para reforzar tu caso.",...BACK_TO_CHAT],
  "asilo-sinfecha":["Todavía tienes tiempo para reforzar tu caso.",...BACK_TO_CHAT],
  "asilo-pronto":["Tu próxima audiencia es en pocos días: no lo dejes para después.",...BACK_TO_CHAT],
  "asilo-asesor":["Tu fecha está muy cerca:","un asesor revisa tu caso contigo","por WhatsApp","y te dice cómo seguir.","Tu historia sigue. ContyGo."],
  "asilo-apelacion":["Tu audiencia final está muy cerca:","un asesor revisa tu caso contigo","y, si el juez niega tu asilo,","te acompañamos en la apelación.","Tu historia sigue. ContyGo."],
  "audiencia-segunda":["Tu segunda audiencia se prepara mejor acompañado.",...BACK_TO_CHAT],
  "audiencia-tercera":["Tu audiencia de mérito merece un plan claro.",...BACK_TO_CHAT],
  "audiencia-henry":["Cuando tengas tu audiencia,","Henry te ayuda a prepararla.","Mientras tanto,","escríbele por WhatsApp.","Tu historia sigue. ContyGo."],
  "audiencia-pronto":["Tu audiencia es en pocos días:","Henry te ayuda a prepararla","por WhatsApp,","cuanto antes.","Tu historia sigue. ContyGo."],
  "audiencia-revisar":["Antes de reservar,","Henry revisa tu caso contigo","por WhatsApp","y te dice cómo seguir.","Tu historia sigue. ContyGo."],
  asesor:["Por lo que nos contaste,","un asesor revisa tu caso contigo","por WhatsApp","antes de seguir.","Tu historia sigue. ContyGo."],
  "apelacion-asesor":["Por la fecha de la decisión,","un asesor revisa tu plazo contigo","por WhatsApp,","hoy mismo.","Tu historia sigue. ContyGo."],
};
/** `saved`: the evaluation is really kept on this device (the guide reads it back after writing it). Only then does the
 *  closing say so: a browser that keeps nothing (some private modes) must not hear a promise the contract link can't keep. */
export const closingLines=(serviceId:string,variant:ClosingVariant=null,saved=false)=>
  variant?CLOSING_LINES[variant]
  :serviceId==="loteria-dv-2027"?["Hoy la inscripción está en pausa.","Si abre, hazla tú mismo, gratis,","o deja que ContyGo","la haga por ti.","Tu historia sigue. ContyGo."]
  :[saved?"Tus respuestas quedaron guardadas.":"Gracias por responder.",...BACK_TO_CHAT];
export const closingScript = (name:string,serviceId="visa-juvenil",variant:ClosingVariant=null,saved=false) => closingToChat(serviceId,variant)
  ?`${name ? `${name}, ya` : "Ya"} terminaste tu evaluación. ${closingLines(serviceId,variant,saved).join(" ")}`
  :`${name ? `${name}, tu` : "Tu"} próximo paso merece claridad y compañía. ${closingLines(serviceId,variant).join(" ")} Toca ${closingAction(serviceId,variant)} y descubre cómo vamos a acompañarte. Tu siguiente paso empieza aquí.`;
export type ClosingVoice = ReturnType<typeof useVisaVoice>;

/** Keep the owner's cache alive between the name step, video and closing. */
export function useClosingSpeechWarmup(voice:ClosingVoice, text:string|null) {
  const {prefetch,discardPrefetch}=voice;
  useEffect(()=>{
    if(text===null)return;
    // Typing a name must not launch a separate model session for every letter.
    const timer=setTimeout(()=>{void prefetch(text);},400);
    return()=>{clearTimeout(timer);discardPrefetch(text);};
  },[text,prefetch,discardPrefetch]);
}
