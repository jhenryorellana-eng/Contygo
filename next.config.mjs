/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // A production preview can build beside the running dev server (NEXT_DIST_DIR=.next-movil).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Live API uses Node's WebSocket implementation and optional native modules.
  // Keep the SDK out of Next 14's server bundle (bufferUtil.mask otherwise fails).
  experimental: { serverComponentsExternalPackages: ["@google/genai"] },
  // An optimised image is kept an hour (the default is 60 s: under traffic every size of every picture would be made
  // again each minute). Not longer: a picture replaced under the same name must show up soon after publishing.
  images: { minimumCacheTTL: 3600 },

  // Cabeceras de seguridad para todas las rutas. La CSP lleva SOLO frame-ancestors: un script-src
  // rompería los scripts en línea de Next, Turnstile, GSAP, el Pixel de Meta y Gemini Live.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
        ],
      },
    ];
  },

  // El vídeo de cada servicio para enviarlo DENTRO de un chat (14-12-2026): /video/<nombre corto>.mp4, el mismo nombre
  // corto de sus otros links en /links. Es una reescritura y no una redirección: quien lo descarga para reenviarlo (el
  // bot, la API de WhatsApp) recibe el archivo en esa misma dirección. tests/links-carta.test.cjs lo compara con /links.
  async rewrites() {
    const films = {
      "visa-juvenil": "visa-juvenil", i360: "i-360", i485: "i-485", permiso: "permiso-de-trabajo", asilo: "asilo", "reforzar-asilo": "reforzar-asilo",
      "evaluacion-asilo": "evaluacion-asilo", apelacion: "apelacion", reapertura: "reapertura", "cambio-corte": "cambio-corte", audiencia: "preparacion-audiencia",
      itin: "itin", impuestos: "impuestos", llc: "llc",
    };
    // The free guides (23-12-2026): the film of the «Cuenta ECAS» as a file for the chat.
    const guides = [{ source: "/video/ecas.mp4", destination: "/contygo/ecas/cuenta-ecas-movil.mp4" }];
    return [...Object.entries(films).map(([short, id]) => ({ source: `/video/${short}.mp4`, destination: `/contygo/films/v3/${id}-v3-chat.mp4` })), ...guides];
  },

  // Variantes de URL → slug canónico (para que ningún anuncio caiga en 404). Cada servicio del catálogo
  // también responde a su slug de contygo.app (p. ej. visa-juvenil-premium, apelacion, taxes).
  async redirects() {
    const map = {
      "visa-juvenil": ["visajuvenil", "sijs", "visa-juvenil-premium", "visa-juvenil-basico"],
      "reapertura-in-absentia": ["reapertura"],
      "llc-florida": ["llc"],
      "preparacion-de-audiencia": ["preparacion-audiencia", "preparacion-audiencias", "audiencia"],
      "peticion-i-360": ["i-360", "i360", "peticioni360"],
      "ajuste-de-estatus": ["i-485", "i485", "ajustedeestatus", "ajuste-estatus"],
      "asilo-politico": ["asilo", "asilopolitico"],
      "permiso-de-trabajo": ["permiso-trabajo", "permisodetrabajo", "permiso", "i-765", "i765", "work-permit"],
      "reforzar-asilo": [
        "reforzarasilo",
        "reforzamiento-de-asilo",
        "reforzamientodeasilo",
      ],
      "apelacion-bia": ["apelacion", "apelacionbia"],
      "cambio-de-corte": ["cambio-corte", "cambiodecorte"],
      itin: ["itin-number", "itinnumber"],
      "declaracion-de-impuestos": [
        "impuestos",
        "taxes",
        "declaraciondeimpuestos",
      ],
      "loteria-de-visas": ["loteria-visas-dv-2027", "loteria-dv-2027", "loteria", "loteria-visas", "loteria-de-visas-2027", "dv-2027", "dv2027", "visa-2027"],
      // El link directo de ContyGo Club (app/club, 18-11-2026): otras formas de escribirlo.
      club: ["comunidad", "contygo-club", "contygoclub", "club-contygo"],
      // The free guide «Cómo crear y activar tu cuenta ECAS» (app/cuenta-ecas, 23-12-2026): other ways of writing it.
      "cuenta-ecas": ["ecas", "cuentaecas", "cuenta-eoir", "portal-eoir", "guia-ecas"],
      terminos: ["terminos-y-condiciones", "terminos-condiciones"],
      privacidad: ["politica-de-privacidad", "privacidad-politica"],
    };
    // La Lotería de Visas, fuera del sitio por ahora (30-10-2026): sus links van a la portada. Temporal, para poder volver.
    const hidden = ["/loteria-de-visas", "/guia-loteria-de-visas"].map((source) => ({ source, destination: "/", permanent: false }));
    // The old presentation pages (/servicios/<slug de contygo.app>) go to the service's guide (26-11-2026): four of them
    // said «la presentación en video todavía no está disponible» although the film exists, and all sent the person out
    // to contygo.app instead of the contract on this page. /<slug> is already an alias of every guide (see the map).
    const presentations = [{ source: "/servicios/:slug", destination: "/:slug", permanent: false }];
    // The contract link of each service (/contrato/<servicio>, 09-12-2026) answers to the same short names as its guide
    // (/contrato/permiso, /contrato/i360…), so the team's card can give short links for both. Without a service, the cover.
    const notServices = new Set(["loteria-de-visas", "club", "cuenta-ecas", "terminos", "privacidad"]);
    const contracts = [
      { source: "/contrato", destination: "/", permanent: false },
      ...Object.entries(map).filter(([canonical]) => !notServices.has(canonical)).flatMap(([canonical, aliases]) =>
        aliases.map((alias) => ({ source: `/contrato/${alias}`, destination: `/contrato/${canonical}`, permanent: false }))),
    ];
    // The service's own page (/empieza/<servicio>, 14-12-2026) answers to the same short names (/empieza/permiso…).
    const ownPages = Object.entries(map).filter(([canonical]) => !notServices.has(canonical)).flatMap(([canonical, aliases]) =>
      aliases.map((alias) => ({ source: `/empieza/${alias}`, destination: `/empieza/${canonical}`, permanent: false })));
    return [
      ...hidden,
      ...presentations,
      ...contracts,
      ...ownPages,
      ...Object.entries(map).flatMap(([canonical, aliases]) =>
        aliases.map((alias) => ({
          source: `/${alias}`,
          destination: `/${canonical}`,
          permanent: true,
        })),
      ),
    ];
  },
};

export default nextConfig;
