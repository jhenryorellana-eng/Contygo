/* «Una sola cara» (04-12-2026): la segunda versión de la landing, a prueba junto a la actual (que sigue en «/»). Una
   pantalla: a quién le habla, la promesa, UN vídeo y UN botón, que abre el mismo asistente de la portada y termina en
   el contrato. Mientras está a prueba no la leen los buscadores. */
import type { Metadata } from "next";
import OneFace from "@/components/contygo/cara/OneFace";

export const metadata: Metadata = {
  title: "Haz tu contrato tú mismo · ContyGo",
  alternates: { canonical: "/empieza" },
  robots: { index: false, follow: false },
};
export default function Page() { return <OneFace />; }
