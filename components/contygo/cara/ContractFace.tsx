"use client";

/* El link de contrato de un servicio (/contrato/<servicio>, 09-12-2026). El dueño: «ese último landing donde el bot lo
   acompaña en la creación de su servicio, solo que ya no debe de estar la sección principal donde Henry sale en el vídeo
   ni que el bot le hable de los servicios… el link estará "visa juvenil": el bot debe de saber que el usuario viene por
   el servicio de visa juvenil y siga el proceso del contrato guiando al usuario».
   La página es el asistente de /empieza (LandingChat, a pantalla completa y un paso a la vez), abierto desde el primer
   momento y fijo en ese servicio: saluda con él, hace sus preguntas y abre su contrato. No tiene salida ni otros
   trámites. Quien llega desde la guía del servicio con la evaluación hecha entra directo al contrato, con sus respuestas.
   Lo que se ve mientras llega el código del asistente (y sin JavaScript) es el mismo azul, con el servicio a la vista. */
import dynamic from "next/dynamic";
import Image from "next/image";
import themeStyles from "../v6/ExperienceTheme.module.css";
import type { ContygoService } from "@/lib/contygo-catalog";
import { getServiceGuideUrl } from "@/lib/contygo";
import s from "./ContractFace.module.css";

const LandingChat = dynamic(() => import("../v7/LandingChat"), { ssr: false });

export default function ContractFace({ serviceId, name }: { serviceId: string; name: string }) {
  // (Never used here: the assistant of a contract page does not offer other services.)
  const toService = (item: ContygoService) => { const url = getServiceGuideUrl(item.id); if (url) window.location.assign(url); };
  return <div className={s.face}>
    <main className={s.wait}>
      <Image className={s.logo} src="/contygo/brand/logo-dark.png" alt="ContyGo" width={3000} height={849} sizes="140px" priority />
      <Image className={s.art} src={`/contygo/v8/servicio-${serviceId}.webp`} alt="" width={512} height={512} sizes="150px" priority />
      <h1>Tu contrato de {name}</h1>
      <p role="status"><i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" />Abriendo tu asistente</p>
      <noscript><p className={s.plain}>Para hacer tu contrato aquí necesitas activar JavaScript en tu navegador. También puedes <a href={getServiceGuideUrl(serviceId) ?? "/"}>ver el servicio</a>.</p></noscript>
    </main>
    <div className={`${s.host} ${themeStyles.surface}`} data-contygo-theme="light"><LandingChat hidden={false} raised={false} launcher={false} immersive serviceId={serviceId} onService={toService} /></div>
  </div>;
}
