/* El vídeo de cada servicio (14-12-2026). El dueño (10-12-2026): un vídeo por servicio, «de qué trata y así lo hacemos»,
   con las etapas, lo que se paga aparte, la guía que acompaña por videollamada o dentro de la plataforma, y el cierre
   hacia la evaluación. Y al ponerlos (14-12-2026): «ya no será vídeo, evaluación, vídeo y contrato; solo será vídeo,
   evaluación y contrato… este vídeo hace lo que hacían antes dos vídeos». Por eso un servicio con vídeo aquí no tiene
   segundo vídeo (lib/contygo-rebuild-media.ts): al terminar su evaluación la guía pasa a su cierre.
   Ninguno dice nuestros precios: los da el asesor o el asistente en el chat, y el contrato antes de firmar.
   Versiones web de 720p con sus subtítulos (el guion, con los tiempos de la narración grabada). Los originales de 1080p,
   las tomas y el montaje de cada uno están en «Contygo plataforma /videos-3» (herramientas/web.py los prepara). */
export type ServiceFilm = { src: string; poster: string; captions: string; duration: number };
const film = (id: string, duration: number): ServiceFilm => ({ src: `/contygo/films/v3/${id}-v3-720p.mp4`, poster: `/contygo/films/v3/${id}-v3-poster.webp`, captions: `/contygo/films/v3/${id}-v3.es.vtt`, duration });
export const SERVICE_FILMS: Readonly<Record<string, ServiceFilm>> = {
  "visa-juvenil": film("visa-juvenil", 181.5),
  "i-360": film("i-360", 177),
  "i-485": film("i-485", 154.7),
  "asilo": film("asilo", 166.08),
  "permiso-de-trabajo": film("permiso-de-trabajo", 154.2),
  "reforzar-asilo": film("reforzar-asilo", 156.29),
  "evaluacion-asilo": film("evaluacion-asilo", 117.4),
  "apelacion": film("apelacion", 149),
  "reapertura": film("reapertura", 154.9),
  "cambio-corte": film("cambio-corte", 138.08),
  "preparacion-audiencia": film("preparacion-audiencia", 107),
  "itin": film("itin", 128.58),
  "impuestos": film("impuestos", 136.7),
  "llc": film("llc", 147.7),
};
/* The same films in a version that goes INSIDE a chat (14-12-2026). The owner: «quiero que los videos nuevos estén en la
   sección de links, ya que ahora se usarán solo esos videos. Esto es para que el bot tenga la capacidad de sacar los
   videos de ahí». WhatsApp's Cloud API takes a video of at most 16 MB, H.264 + AAC, and Meta warns that the «High»
   profile with B-frames does not play on Android; the web versions are High profile and nine of them are over 16 MB.
   So each film has a second file (854×480, Main profile, no B-frames, under 15.5 MB), made from its 1080p master by
   «videos-3/herramientas/chat.py», which prints these sizes. /video/<nombre corto>.mp4 serves it (next.config.mjs). */
export const CHAT_VIDEO_LIMIT_MB = 16;
const CHAT_MEGABYTES: Readonly<Record<string, number>> = {
  "visa-juvenil": 14.5, "i-360": 14.4, "i-485": 14.4, "asilo": 14.5, "permiso-de-trabajo": 14.5,
  "reforzar-asilo": 14.4, "evaluacion-asilo": 11.2, "apelacion": 14.1, "reapertura": 14.4, "cambio-corte": 13.0,
  "preparacion-audiencia": 10.3, "itin": 12.2, "impuestos": 13.0, "llc": 14.1,
};
export type ChatFilm = { file: string; poster: string; seconds: number; megabytes: number };
export function chatFilm(id: string): ChatFilm | null {
  const film = hasSingleFilm(id) ? SERVICE_FILMS[id] : null, megabytes = CHAT_MEGABYTES[id];
  return film && megabytes ? { file: `/contygo/films/v3/${id}-v3-chat.mp4`, poster: film.poster, seconds: film.duration, megabytes } : null;
}
/** One film does what two did: the service has no second film, and its evaluation ends on the closing. */
export function hasSingleFilm(id: string) { return Object.prototype.hasOwnProperty.call(SERVICE_FILMS, id); }
