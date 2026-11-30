"use client";

/* The last net: a failure in the layout itself. It replaces the whole document, so it carries its own <html> and <body>
   and nothing but inline styles. */
export default function GlobalError() {
  return <html lang="es"><body style={{ margin: 0 }}>
    <main style={{ minHeight: "100dvh", background: "#061B3D", color: "#fff", display: "grid", placeItems: "center", padding: "32px 22px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", textAlign: "center" }}>
      <div style={{ width: "min(100%, 440px)", display: "grid", gap: 16 }}>
        <h1 style={{ margin: 0, fontSize: 28, lineHeight: 1.15 }}>Algo no cargó bien.</h1>
        <p style={{ margin: 0, fontSize: 17, lineHeight: 1.5, color: "rgba(255,255,255,.78)" }}>Suele ser la conexión. Toca «Reintentar» y la página vuelve a cargar.</p>
        <button type="button" onClick={() => window.location.reload()} style={{ padding: "15px 20px", borderRadius: 999, border: 0, background: "#25D366", color: "#061B3D", fontWeight: 800, fontSize: 17, cursor: "pointer" }}>Reintentar</button>
        <a href="/" style={{ color: "rgba(255,255,255,.78)", fontSize: 15 }}>Ir al inicio</a>
      </div>
    </main>
  </body></html>;
}
