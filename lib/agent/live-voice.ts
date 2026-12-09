/* The assistant's model and voice (03-12-2026): one place for the live call (lib/agent/live-call-config.ts) and for the
   lines it says outside it (lib/agent/visa-live-config.ts). No imports: the browser, the server and the tests read it. */
export const LIVE_CALL_MODEL = "gemini-4-live";

/** Voices of the model's own catalogue (`ai.voices.list`, 02-12-2026): women, native Spanish of the Americas.
 *  The owner found the first choice («Cálida (Perú)», a low, gentle voice) «muy seca, muerta» and asked for one «más
 *  alegre, que inspire confianza, que dé ganas de hablar y que se sienta real». He heard six candidates on the local
 *  sample and chose by ear: «me gusta la mexicana animada» (03-12-2026) — the first one here, the call's voice.
 *  The others stay to be tried on the local page. The labels say the country and how the CATALOGUE describes each. */
export const LIVE_CALL_VOICES = [
  { id: "es-419-training-8", label: "Animada (México)" },      // «bright, breezy, and youthful», 32, a show's host: THE OWNER'S CHOICE
  { id: "es-419-csagent-7", label: "Alegre (México)" },        // «bright, breezy, and youthful», 31, customer service
  { id: "es-419-assistant-1", label: "Cercana (México)" },     // «highly approachable», 25
  { id: "es-419-podcaster-15", label: "Cálida (EE. UU.)" },    // «warm and resonant», early 30s, Houston
  { id: "es-419-concierge-10", label: "Guía (Argentina)" },    // «engaging and empathic», 51, a tour guide
  { id: "es-419-assistant-13", label: "La de antes (Perú)" },  // «gentle natural warmth», late 40s: the first choice
] as const;
export const LIVE_CALL_VOICE: string = LIVE_CALL_VOICES[0].id;
export const isLiveCallVoice = (value: unknown): value is string => LIVE_CALL_VOICES.some(voice => voice.id === value);
