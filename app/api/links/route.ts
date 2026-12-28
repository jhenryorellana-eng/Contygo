/* /api/links — the team's card for a PROGRAM (14-12-2026). The owner: «quiero que los videos nuevos estén en la sección
   de links… para que el bot tenga la capacidad de sacar los videos de ahí y también los links de los contratos
   directos, mas no los de los ADS». The same data /links shows (lib/contygo-links.ts), as JSON: for each service its
   film as a file that fits inside a chat, its «video y evaluación» link, its contract link, how it is closed and what
   is sent when the client writes «Listo». Never the page of its ads — only the call link of the service the team
   closes, which is that page. Nothing here is private: every address is a public page of the site.
   `guides` (23-12-2026): the «información gratuita» — each free guide with its film as a file for the chat and its
   page. `paidHelp` is what the team can do instead for a fixed price; it is not contracted online yet. */
import { NextResponse } from "next/server";
import { CHAT_WORD } from "@/lib/contygo-api/messages";
import { LINKS_FLOW, LINKS_HOST, LINK_SECTIONS, linkDoors } from "@/lib/contygo-links";
import { CHAT_VIDEO_LIMIT_MB } from "@/lib/contygo-video3";

export const dynamic = "force-static";

const web = (address: string) => `https://${address}`;

export function GET() {
  const services = LINK_SECTIONS.flatMap(section => section.items).filter(item => item.slug).map(item => {
    const next = linkDoors(item)?.find(door => door.main);
    return {
      id: item.key,
      name: item.name,
      about: item.about,
      /** team: always closed with a call of the team · self: the client can make the contract alone · booking: reserved with Henry. */
      closes: item.closes ?? "booking",
      video: item.film ? { url: web(item.film.url), poster: web(`${LINKS_HOST}${item.film.poster}`), seconds: item.film.seconds, megabytes: item.film.megabytes } : null,
      guideUrl: web(item.url),
      callUrl: item.closes === "team" && item.ownUrl ? web(item.ownUrl) : null,
      contractUrl: item.contractUrl ? web(item.contractUrl) : null,
      /** What to send when the client comes back and writes the word: the contract, or the call where the team closes. */
      afterWord: next ? { send: next.key === "own" ? "call" as const : "contract" as const, url: web(next.url) } : null,
    };
  });
  const guides = LINK_SECTIONS.flatMap(section => section.items).filter(item => item.free).map(item => ({
    id: item.key,
    name: item.name,
    about: item.about,
    free: true,
    video: item.film ? { url: web(item.film.url), poster: web(`${LINKS_HOST}${item.film.poster}`), seconds: item.film.seconds, megabytes: item.film.megabytes } : null,
    pageUrl: web(item.url),
    forWhom: item.who ?? null,
    keepInMind: item.mind ?? [],
    paidHelp: item.help ? { name: item.help.name, priceDollars: item.help.dollars, how: item.help.note } : null,
  }));
  return NextResponse.json({ word: CHAT_WORD, videoLimitMegabytes: CHAT_VIDEO_LIMIT_MB, flow: LINKS_FLOW, services, guides },
    { headers: { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "public, max-age=300" } });
}
