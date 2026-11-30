"use client";

/* A failure while showing a page (a script that did not arrive on a weak connection, an unexpected error): the brand's
   own screen with «Reintentar», instead of Next's «Application error: a client-side exception has occurred». A script
   that fails to download usually means the phone holds an older copy of the page, so the retry reloads it whole. */
import { useEffect } from "react";
import BrandNotice from "@/components/BrandNotice";

export default function PageError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => { console.error("[contygo] error de página", error?.message, error?.digest ?? ""); }, [error]);
  return <BrandNotice title="Algo no cargó bien." detail="Suele ser la conexión. Toca «Reintentar» y la página vuelve a cargar; lo que ya escribiste en tu contrato se conserva en este teléfono.">
    <button type="button" onClick={() => window.location.reload()} style={{ padding: "15px 20px", borderRadius: 999, border: 0, background: "#fff", color: "#061B3D", fontWeight: 800, fontSize: 17, cursor: "pointer", fontFamily: "inherit" }}>Reintentar</button>
  </BrandNotice>;
}
