"use client";

/* Quien llega desde un enlace del bot trae «?origen=» (31-12-2026): se guarda en la pestaña y se quita de la barra, para que
   no viaje si la persona comparte la página ni lo lean las herramientas de medición. Ver lib/contygo-api/browser.ts. */
import { useEffect } from "react";
import { keepLinkOrigin } from "@/lib/contygo-api/browser";

export default function LinkOrigin() {
  useEffect(() => { keepLinkOrigin(); }, []);
  return null;
}
