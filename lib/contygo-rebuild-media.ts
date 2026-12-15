import { TECH_PLATFORM_FILMS } from "./contygo-video2";
import { SERVICE_FILMS, hasSingleFilm } from "./contygo-video3";
import { CONTYGO_SERVICES, type ContygoCategory } from "./contygo-catalog";
import { AJUSTE_ESTATUS_VIDEO, AJUSTE_ESTATUS_VIDEO_2, APELACION_VIDEO, APELACION_VIDEO_2, PREPARACION_AUDIENCIA_VIDEO, PREPARACION_AUDIENCIA_VIDEO_2, FIRST_FILMS, REFORZAMIENTO_ASILO_VIDEO, REFORZAMIENTO_ASILO_VIDEO_2, VISA_JUVENIL_VIDEO, VISA_JUVENIL_VIDEO_2, getServicePresentation } from "./contygo-presentation";

/** New films only; retained category artwork remains until its visual pilot is ready.
 * null means the owner has not supplied the Grok export. */
/** onScreenText: `captions` is on-screen text for a film without narration (no subtitles toggle). */
/** endAt: the second where the film ends for the person, before its real end (the second films' recorded invitation). */
export type RebuildFilm = { src: string | null; poster: string; captions?: string; onScreenText?: boolean; duration: number; provisional?: boolean; endAt?: number };
export const REBUILD_ASSET_ROOT = "/contygo/rebuild-v4";
export const REBUILD_HERO = { poster: `${REBUILD_ASSET_ROOT}/hero.png`, video: null as string | null };
export const REBUILD_CATEGORIES: Record<ContygoCategory, { poster: string; video: string | null; label: string; headline: string; description: string }> = {
  familia: { poster: `${REBUILD_ASSET_ROOT}/familia.png`, video: null, label: "Familia", headline: "El siguiente paso de tu familia.", description: "Custodia, petición juvenil y ajuste de estatus: cada etapa, con su propio alcance." },
  asilo: { poster: `/contygo/cinema-v3/asilo.png`, video: null, label: "Asilo", headline: "Tu historia merece estar bien preparada.", description: "Preparación, respaldo documental y evaluación de tu caso." },
  corte: { poster: `/contygo/cinema-v3/corte.png`, video: null, label: "Corte", headline: "Documentos para tu siguiente paso.", description: "Conoce el alcance de cada preparación ante la corte o la BIA." },
  fiscal: { poster: `/contygo/cinema-v3/fiscal.png`, video: null, label: "Impuestos", headline: "Tus documentos fiscales, en orden.", description: "ITIN y declaración de impuestos, con tus datos organizados." },
  empresa: { poster: `/contygo/cinema-v3/empresa.png`, video: null, label: "Empresa", headline: "Dale forma a lo que estás construyendo.", description: "Constituye tu LLC en Florida y conoce qué incluye cada paquete." },
};

// Populate only after each assembled export has been reviewed. Do not map old
// category loops or unrelated service videos to these explanatory films.
export const REBUILD_SERVICE_FILMS: Record<string, string | null> = {
  ...Object.fromEntries(CONTYGO_SERVICES.map(s => [s.id, null])),
  "visa-juvenil": VISA_JUVENIL_VIDEO.src,
  "apelacion": APELACION_VIDEO.src,
  "reforzar-asilo": REFORZAMIENTO_ASILO_VIDEO.src,
  "i-485": AJUSTE_ESTATUS_VIDEO.src,
  "preparacion-audiencia": PREPARACION_AUDIENCIA_VIDEO.src,
  ...Object.fromEntries(Object.entries(FIRST_FILMS).map(([id, film]) => [id, film.src])),
};
export const REBUILD_PLATFORM_FILMS: Record<string, string | null> = {
  ...Object.fromEntries(CONTYGO_SERVICES.map(s => [s.id, null])),
  "visa-juvenil": VISA_JUVENIL_VIDEO_2.src,
  "i-485": AJUSTE_ESTATUS_VIDEO_2.src,
  "reforzar-asilo": REFORZAMIENTO_ASILO_VIDEO_2.src,
  "apelacion": APELACION_VIDEO_2.src,
  "preparacion-audiencia": PREPARACION_AUDIENCIA_VIDEO_2.src,
};
/** Shared app demonstration (6 s) until each service's final second film is supplied. */
export const PROVISIONAL_PLATFORM_FILM: RebuildFilm = { src: "/contygo/hero-video-v2/01-elige-desktop.mp4", poster: "/contygo/hero-video-v2/01-elige-desktop.jpg", captions: "/contygo/hero-video-v2/01-elige.es.vtt", onScreenText: true, duration: 6, provisional: true };
export function getRebuildServiceFilm(id: string): RebuildFilm {
  // The service's own film (14-12-2026) comes before any earlier one.
  if (hasSingleFilm(id)) return { ...SERVICE_FILMS[id] };
  if (id === "visa-juvenil") return { ...VISA_JUVENIL_VIDEO, src: REBUILD_SERVICE_FILMS[id] };
  if (id === "apelacion") return { ...APELACION_VIDEO, src: REBUILD_SERVICE_FILMS[id] };
  if (id === "reforzar-asilo") return { ...REFORZAMIENTO_ASILO_VIDEO, src: REBUILD_SERVICE_FILMS[id] };
  if (id === "i-485") return { ...AJUSTE_ESTATUS_VIDEO, src: REBUILD_SERVICE_FILMS[id] };
  if (id === "preparacion-audiencia") return { ...PREPARACION_AUDIENCIA_VIDEO, src: REBUILD_SERVICE_FILMS[id] };
  if (Object.prototype.hasOwnProperty.call(FIRST_FILMS, id)) return { ...FIRST_FILMS[id] };
  const service = CONTYGO_SERVICES.find(s => s.id === id);
  const presentation = getServicePresentation(id);
  return { src: REBUILD_SERVICE_FILMS[id] ?? presentation?.src ?? null, poster: presentation?.poster ?? REBUILD_CATEGORIES[service?.category ?? "familia"].poster, duration: 0 };
}
/* 09-12-2026 · Links separados: el vídeo con su evaluación es un link y el contrato otro, y el dueño pidió que al final de
   los vídeos «ya no salga el tema del contrato». Cada vídeo 2 técnico termina con una escena grabada que dice «Ahora elige
   cómo seguir: crea tu contrato tú mismo, en minutos, o pide ayuda a uno de nuestros asesores». El vídeo no se vuelve a
   montar: aquí está el segundo en que esa escena empieza a aparecer, menos un cuadro (medido cuadro a cuadro sobre cada
   archivo de 720p; la frase anterior ya terminó entre 0,2 y 0,45 s antes), y la guía da el vídeo por terminado ahí. Si un vídeo se rehace, su segundo se mide otra vez; sin entrada, el
   vídeo se ve hasta su final. La Lotería (oculta) conserva su cierre. */
export const PLATFORM_FILM_ENDS: Record<string, number> = {
  "apelacion": 103.2,
  "asilo": 122.95,
  "cambio-corte": 95.39,
  "evaluacion-asilo": 75.34,
  "i-360": 128.07,
  "i-485": 129.91,
  "impuestos": 100.64,
  "itin": 89.14,
  "llc": 92.55,
  "permiso-de-trabajo": 122.69,
  "preparacion-audiencia": 112.39,
  "reapertura": 110.93,
  "reforzar-asilo": 120.14,
  "visa-juvenil": 141.08,
};

export function getRebuildPlatformFilm(id: string): RebuildFilm {
  // 14-12-2026 · One film per service: it also shows how the case is done in the platform, so there is no second film
  // (src null). The guide goes from the evaluation to its closing, and the assistant offers one film, not two.
  if (hasSingleFilm(id)) return { src: null, poster: SERVICE_FILMS[id].poster, duration: 0 };
  // The technical second film (26-10-2026) replaces the older one wherever it exists.
  const tech = TECH_PLATFORM_FILMS[id];
  if (tech) return { ...tech, ...(PLATFORM_FILM_ENDS[id] ? { endAt: PLATFORM_FILM_ENDS[id], duration: PLATFORM_FILM_ENDS[id] } : {}) };
  if (id === "visa-juvenil") return { ...VISA_JUVENIL_VIDEO_2, src: REBUILD_PLATFORM_FILMS[id] };
  if (id === "i-485") return { ...AJUSTE_ESTATUS_VIDEO_2, src: REBUILD_PLATFORM_FILMS[id] };
  if (id === "reforzar-asilo") return { ...REFORZAMIENTO_ASILO_VIDEO_2, src: REBUILD_PLATFORM_FILMS[id] };
  if (id === "apelacion") return { ...APELACION_VIDEO_2, src: REBUILD_PLATFORM_FILMS[id] };
  if (id === "preparacion-audiencia") return { ...PREPARACION_AUDIENCIA_VIDEO_2, src: REBUILD_PLATFORM_FILMS[id] };
  const src=REBUILD_PLATFORM_FILMS[id];
  if(!src||src===PROVISIONAL_PLATFORM_FILM.src)return PROVISIONAL_PLATFORM_FILM;
  return {src,poster:getRebuildServiceFilm(id).poster,duration:0};
}

