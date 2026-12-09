"use client";

/* ============================================================
   La línea de la llamada en vivo (03-12-2026)
   Abre la Live API de Gemini desde el navegador con la ficha de /api/agent/live-call: el micrófono viaja en PCM de
   16 kHz en trozos de 40 ms y la voz del asistente vuelve en PCM de 24 kHz y suena según llega. Si la persona habla
   encima, el modelo se calla y aquí se vacía lo que quedaba por sonar.
   Este gancho solo sabe de audio y de mensajes: qué pregunta toca y qué se guarda lo decide quien lo usa (onTool).
   ============================================================ */
import { useCallback, useEffect, useRef, useState } from "react";
import { LIVE_CALL_MAX_S, LIVE_CALL_SILENCE_S } from "@/lib/agent/live-call-config";

export type LiveCallStatus = "off" | "connecting" | "on" | "failed";
export type LiveOrb = "speaking" | "listening" | "thinking" | "idle";
export type LiveCallEvents = {
  /** A tool the assistant called; what it resolves to goes back to the assistant. */
  onTool: (name: string, args: Record<string, unknown>) => Promise<Record<string, unknown>>;
  /** The assistant's words in its turn so far; `done` when the turn is over or was interrupted. */
  onAgentText?: (text: string, done: boolean) => void;
  /** The person's words in their turn so far; `done` when the assistant starts to answer. */
  onUserText?: (text: string, done: boolean) => void;
  /** A turn of the assistant is over and its voice has finished sounding. */
  onTurnEnd?: () => void;
  /** The line could not open or dropped: no microphone, no token, the socket closed, the time ran out. */
  /** `silence`: nobody talked for LIVE_CALL_SILENCE_S; the line closed to be opened again with a tap. */
  onDown?: (reason: "microphone" | "unsupported" | "token" | "connect" | "closed" | "timeout" | "silence") => void;
};
export type LiveCallStart = { /** The service of the call; none on the main page's assistant, which finds it first. */ serviceId?: string; /** The main page's assistant on one service's contract page: that service, already chosen. */ contract?: string; voice?: string; context: AudioContext | null; /** Said to the model as the call opens: how to begin. */ opening: string };

const MIC_WORKLET = `class ContygoCallMic extends AudioWorkletProcessor {
  constructor() { super(); this.ratio = sampleRate / 16000; this.acc = 0; this.sum = 0; this.count = 0; this.out = new Int16Array(640); this.n = 0; }
  process(inputs) {
    const channel = inputs[0] && inputs[0][0]; if (!channel) return true;
    for (let i = 0; i < channel.length; i++) {
      this.sum += channel[i]; this.count++; this.acc += 1;
      if (this.acc >= this.ratio) {
        this.acc -= this.ratio; const value = this.sum / this.count; this.sum = 0; this.count = 0;
        this.out[this.n++] = Math.max(-32768, Math.min(32767, Math.round(value * 32767)));
        if (this.n === this.out.length) { this.port.postMessage(this.out.buffer.slice(0)); this.n = 0; }
      }
    }
    return true;
  }
}
registerProcessor("contygo-call-mic", ContygoCallMic);`;

const toBase64 = (bytes: Uint8Array) => { let binary = ""; for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]); return btoa(binary); };
const fromBase64 = (data: string) => { const binary = atob(data); const bytes = new Uint8Array(binary.length); for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i); return bytes; };

type Session = { sendRealtimeInput: (input: Record<string, unknown>) => void; sendClientContent: (input: Record<string, unknown>) => void; sendToolResponse: (input: Record<string, unknown>) => void; close: () => void };
type ServerMessage = {
  serverContent?: { modelTurn?: { parts?: { inlineData?: { data?: string }; thought?: boolean }[] }; outputTranscription?: { text?: string }; inputTranscription?: { text?: string }; interrupted?: boolean; turnComplete?: boolean };
  toolCall?: { functionCalls?: { id?: string; name?: string; args?: Record<string, unknown> }[] };
  toolCallCancellation?: { ids?: string[] };
  goAway?: unknown;
};

/** After the assistant's last sound, the microphone waits this long: the room (and the speaker) still carry its voice. */
const MIC_AFTER_VOICE_MS = 220;
/** Above this (of full scale) the end of that wait holds a voice, not the room. */
const MIC_VOICE_LEVEL = .012;
const loudness = (chunks: ArrayBuffer[]) => { let sum = 0, count = 0; for (const chunk of chunks) { const samples = new Int16Array(chunk); for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i]; count += samples.length; } return count ? Math.sqrt(sum / count) / 32768 : 0; };

export function useLiveCall(events: LiveCallEvents) {
  const [status, setStatus] = useState<LiveCallStatus>("off");
  const [orb, setOrb] = useState<LiveOrb>("idle");
  const [level, setLevel] = useState(0);
  const [muted, setMuted] = useState(false);
  /** The person's microphone, held: nothing of it travels until it is taken up again. */
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const eventsRef = useRef(events); eventsRef.current = events;
  const line = useRef<{
    session: Session | null; stream: MediaStream | null; nodes: AudioNode[]; context: AudioContext | null; ownsContext: boolean; out: GainNode | null; analyser: AnalyserNode | null;
    sources: Set<AudioBufferSourceNode>; nextAt: number; tools: number; cancelled: Set<string>; agent: string; user: string; turnOver: boolean; spoke: boolean; micLevel: number; timers: number[]; alive: boolean; generation: number;
    /** The assistant stopped sounding at this moment: the microphone opens a breath later (the room still holds its last word). */
    quietAt: number;
    /** What the microphone picked up in that breath: kept, in case the person had already begun to answer. */
    held: ArrayBuffer[];
    /** How long nobody may talk before the line closes (longer while the person fetches their code from their e-mail). */
    silenceMs: number;
    /** The last sign of life of the conversation (someone spoke, an answer was tapped): the silence is counted from here. */
    lastSign: number;
    /** Until this moment, what still arrives of a turn that was cut is neither played nor written. */
    deafUntil: number;
  }>({ session: null, stream: null, nodes: [], context: null, ownsContext: false, out: null, analyser: null, sources: new Set(), nextAt: 0, tools: 0, cancelled: new Set(), agent: "", user: "", turnOver: false, spoke: false, micLevel: 0, timers: [], alive: false, generation: 0, quietAt: 0, held: [], silenceMs: LIVE_CALL_SILENCE_S * 1000, lastSign: 0, deafUntil: 0 });
  const statusRef = useRef<LiveCallStatus>("off");
  const mutedRef = useRef(false);
  const mark = useCallback((next: LiveCallStatus) => { statusRef.current = next; setStatus(next); }, []);

  const refreshOrb = useCallback(() => {
    const state = line.current;
    setOrb(!state.alive || statusRef.current !== "on" ? "idle" : state.sources.size ? "speaking" : state.tools > 0 ? "thinking" : pausedRef.current ? "idle" : "listening");
  }, []);

  /** Everything that was still to sound is dropped (the person spoke over the assistant, or tapped an answer). */
  const flush = useCallback(() => {
    const state = line.current;
    state.sources.forEach(source => { source.onended = null; try { source.stop(); } catch { /* already stopped */ } });
    state.sources.clear(); state.nextAt = 0;
    refreshOrb();
  }, [refreshOrb]);

  const stop = useCallback(() => {
    const state = line.current;
    state.alive = false; state.generation++;
    state.timers.forEach(timer => { window.clearTimeout(timer); window.clearInterval(timer); }); state.timers = [];
    state.sources.forEach(source => { source.onended = null; try { source.stop(); } catch { /* already stopped */ } }); state.sources.clear();
    state.nodes.forEach(node => { try { node.disconnect(); } catch { /* already disconnected */ } }); state.nodes = [];
    state.stream?.getTracks().forEach(track => track.stop()); state.stream = null;
    try { state.session?.close(); } catch { /* already closed */ } state.session = null;
    if (state.ownsContext) void state.context?.close().catch(() => undefined);
    state.context = null; state.out = null; state.analyser = null; state.tools = 0; state.agent = ""; state.user = "";
    if (statusRef.current !== "failed") mark("off");
    pausedRef.current = false; setPaused(false);
    setOrb("idle"); setLevel(0);
  }, [mark]);

  const down = useCallback((reason: Parameters<NonNullable<LiveCallEvents["onDown"]>>[0]) => {
    if (!line.current.alive && statusRef.current !== "connecting") return;
    mark("failed"); stop();
    eventsRef.current.onDown?.(reason);
  }, [mark, stop]);

  const start = useCallback(async ({ serviceId, contract, voice, context: shared, opening }: LiveCallStart): Promise<boolean> => {
    if (statusRef.current === "connecting" || statusRef.current === "on") return false;
    const state = line.current;
    const generation = ++state.generation;
    const current = () => state.generation === generation;
    mark("connecting");
    if (!navigator.mediaDevices?.getUserMedia || typeof WebSocket === "undefined") { down("unsupported"); return false; }
    const Constructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!shared && !Constructor) { down("unsupported"); return false; }
    try {
      // The ficha and the microphone at the same time: the permission prompt shows while the line connects.
      // No echo cancellation (03-12-2026): with it, a Mac or an iPhone puts ALL its sound in «call mode» while the microphone
      // is open — the assistant's voice comes out squeezed, with a pumping noise («como si absorbiera aire», the owner on his
      // first real call; the same voice, recorded, has none). It is not needed: the microphone does not travel while the
      // assistant talks (see `send`).
      const [stream, ticket] = await Promise.all([
        navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true } }).catch(() => null),
        fetch("/api/agent/live-call", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(serviceId ? { serviceId } : contract ? { contrato: contract } : { portada: true }), ...(voice ? { voice } : {}) }) }).then(response => response.ok ? response.json() as Promise<{ ok?: boolean; token?: string; model?: string }> : null).catch(() => null),
      ]);
      if (!current()) { stream?.getTracks().forEach(track => track.stop()); return false; }
      if (!stream) { down("microphone"); return false; }
      state.stream = stream;
      if (!ticket?.ok || !ticket.token || !ticket.model) { down("token"); return false; }

      const context = shared ?? new Constructor!();
      state.context = context; state.ownsContext = !shared;
      if (context.state !== "running") await Promise.race([context.resume().catch(() => undefined), new Promise(resolve => window.setTimeout(resolve, 400))]);
      const out = context.createGain(); out.gain.value = mutedRef.current ? 0 : 1;
      const analyser = context.createAnalyser(); analyser.fftSize = 256;
      out.connect(analyser); analyser.connect(context.destination);
      state.out = out; state.analyser = analyser; state.nodes.push(out, analyser);

      const { GoogleGenAI } = await import("@google/genai");
      if (!current()) return false;
      const ai = new GoogleGenAI({ apiKey: ticket.token, httpOptions: { apiVersion: "v1beta" } });
      const play = (data: string) => {
        if (!state.alive || !state.context || !state.out) return;
        const bytes = fromBase64(data); const samples = new Int16Array(bytes.buffer, 0, Math.floor(bytes.byteLength / 2));
        if (!samples.length) return;
        const buffer = state.context.createBuffer(1, samples.length, 24000); const channel = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) channel[i] = samples[i] / 32768;
        const source = state.context.createBufferSource(); source.buffer = buffer; source.connect(state.out);
        const at = Math.max(state.context.currentTime + .03, state.nextAt);
        source.start(at); state.nextAt = at + buffer.duration; state.sources.add(source); state.spoke = true;
        source.onended = () => { state.sources.delete(source); if (!state.sources.size) { state.lastSign = state.quietAt = Date.now(); refreshOrb(); if (state.turnOver) { state.turnOver = false; eventsRef.current.onTurnEnd?.(); } } };
        refreshOrb();
      };
      const closeUser = () => { if (state.user.trim()) eventsRef.current.onUserText?.(state.user.trim(), true); state.user = ""; };
      const closeAgent = () => { if (state.agent.trim()) eventsRef.current.onAgentText?.(state.agent.trim(), true); state.agent = ""; };
      const onmessage = (message: ServerMessage) => {
        if (!current() || !state.alive) return;
        const content = message.serverContent;
        if (content?.inputTranscription?.text) { state.lastSign = Date.now(); state.user += content.inputTranscription.text; eventsRef.current.onUserText?.(state.user.trim(), false); }
        // A turn that was cut (`cut`): its last words are still on their way. They are dropped until the model marks the cut.
        const deaf = Date.now() < state.deafUntil;
        if (deaf && (content?.interrupted || content?.turnComplete)) { state.deafUntil = 0; return; }
        const parts = deaf ? [] : content?.modelTurn?.parts ?? [];
        for (const part of parts) if (part.inlineData?.data && !part.thought) play(part.inlineData.data);
        if (!deaf && content?.outputTranscription?.text) { state.agent += content.outputTranscription.text; eventsRef.current.onAgentText?.(state.agent.trim(), false); }
        if (content?.interrupted) { flush(); closeAgent(); state.turnOver = false; state.spoke = false; }
        if (message.toolCallCancellation?.ids) message.toolCallCancellation.ids.forEach(id => state.cancelled.add(id));
        for (const call of message.toolCall?.functionCalls ?? []) {
          closeUser();
          const id = call.id ?? "", name = call.name ?? "";
          state.tools++; state.lastSign = Date.now(); refreshOrb();
          void eventsRef.current.onTool(name, call.args ?? {}).catch(() => ({ estado: "error", di: "Perdona, tuve un problema para guardar eso. ¿Me lo repites?" })).then(response => {
            state.tools = Math.max(0, state.tools - 1); refreshOrb();
            if (!current() || !state.alive || state.cancelled.has(id)) return;
            try { state.session?.sendToolResponse({ functionResponses: [{ id, name, response }] }); } catch { /* the line dropped: onclose handles it */ }
          });
        }
        if (content?.turnComplete) {
          // The person's words first: they came before the assistant's answer.
          closeUser(); closeAgent();
          const spoke = state.spoke; state.spoke = false;
          if (spoke) { if (state.sources.size) state.turnOver = true; else eventsRef.current.onTurnEnd?.(); }
        }
      };
      state.alive = true;
      const session = await ai.live.connect({ model: ticket.model, config: {}, callbacks: {
        onmessage: message => onmessage(message as unknown as ServerMessage),
        onerror: () => { if (current()) down("closed"); },
        onclose: () => { if (current() && state.alive) down("closed"); },
      } }) as unknown as Session;
      if (!current()) { try { session.close(); } catch { /* closed */ } return false; }
      state.session = session;

      // The microphone, resampled to 16 kHz in the audio thread.
      const source = context.createMediaStreamSource(stream);
      const silent = context.createGain(); silent.gain.value = 0; silent.connect(context.destination);
      const send = (pcm: ArrayBuffer) => {
        if (!state.alive || !state.session) return;
        if (pausedRef.current) { state.micLevel = 0; return; }
        // One talks at a time: while the assistant is sounding, what the microphone picks up is its own voice from the
        // speaker. Sent on, the model would hear itself and cut itself off — «muchos errores en la voz». Silence travels
        // instead, so the line keeps its rhythm; to stop the assistant there is «Interrumpir».
        const quiet = () => { state.micLevel = 0; try { state.session?.sendRealtimeInput({ audio: { data: toBase64(new Uint8Array(pcm.byteLength)), mimeType: "audio/pcm;rate=16000" } }); } catch { /* the line dropped */ } };
        if (state.sources.size) { state.held = []; quiet(); return; }
        // A breath after its last sound the room still carries it. That breath is kept: someone who answers at once («sí»)
        // has already begun, and losing the start of the word would leave the answer unheard.
        if (Date.now() - state.quietAt < MIC_AFTER_VOICE_MS) { state.held.push(pcm.slice(0)); quiet(); return; }
        if (state.held.length) {
          const held = state.held; state.held = [];
          // Only if its END carries a voice: by then the assistant's echo has died, so it is the person's.
          if (loudness(held.slice(-3)) > MIC_VOICE_LEVEL) for (const chunk of held) { try { state.session.sendRealtimeInput({ audio: { data: toBase64(new Uint8Array(chunk)), mimeType: "audio/pcm;rate=16000" } }); } catch { /* the line dropped */ } }
        }
        const samples = new Int16Array(pcm); let sum = 0;
        for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
        state.micLevel = Math.sqrt(sum / Math.max(1, samples.length)) / 32768;
        try { state.session.sendRealtimeInput({ audio: { data: toBase64(new Uint8Array(pcm)), mimeType: "audio/pcm;rate=16000" } }); } catch { /* the line dropped */ }
      };
      if (context.audioWorklet) {
        const url = URL.createObjectURL(new Blob([MIC_WORKLET], { type: "application/javascript" }));
        try { await context.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
        if (!current()) return false;
        const node = new AudioWorkletNode(context, "contygo-call-mic", { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1 });
        node.port.onmessage = event => send(event.data as ArrayBuffer);
        source.connect(node); node.connect(silent); state.nodes.push(source, node, silent);
      } else {
        // An old Safari: the same resampling on the main thread.
        const node = context.createScriptProcessor(2048, 1, 1); const ratio = context.sampleRate / 16000;
        let acc = 0, sum = 0, count = 0, n = 0, chunk = new Int16Array(640);
        node.onaudioprocess = event => {
          const channel = event.inputBuffer.getChannelData(0);
          for (let i = 0; i < channel.length; i++) {
            sum += channel[i]; count++; acc += 1;
            if (acc >= ratio) { acc -= ratio; chunk[n++] = Math.max(-32768, Math.min(32767, Math.round(sum / count * 32767))); sum = 0; count = 0; if (n === chunk.length) { send(chunk.buffer.slice(0)); chunk = new Int16Array(640); n = 0; } }
          }
        };
        source.connect(node); node.connect(silent); state.nodes.push(source, node, silent);
      }

      // The ring follows whoever is talking.
      const bins = new Uint8Array(analyser.fftSize);
      state.timers.push(window.setInterval(() => {
        if (!state.alive) return;
        if (state.sources.size) { analyser.getByteTimeDomainData(bins); let sum = 0; for (let i = 0; i < bins.length; i++) { const value = (bins[i] - 128) / 128; sum += value * value; } setLevel(Math.min(1, Math.sqrt(sum / bins.length) * 3)); }
        else setLevel(Math.min(1, state.micLevel * 6));
      }, 66));
      state.timers.push(window.setTimeout(() => down("timeout"), LIVE_CALL_MAX_S * 1000));
      // Nobody is talking: the line is not kept open for a screen left alone. (A microphone held on purpose is not silence.)
      state.lastSign = Date.now();
      state.timers.push(window.setInterval(() => {
        if (!state.alive || state.sources.size || state.tools > 0) return;
        if (pausedRef.current) { state.lastSign = Date.now(); return; }
        if (Date.now() - state.lastSign > state.silenceMs) down("silence");
      }, 2000));

      mark("on"); refreshOrb();
      session.sendClientContent({ turns: [{ role: "user", parts: [{ text: opening }] }], turnComplete: true });
      return true;
    } catch {
      if (current()) down("connect");
      return false;
    }
  }, [down, flush, mark, refreshOrb]);

  /** A note from the screen to the assistant (an answer tapped, a button): it stops talking and answers it. */
  const tell = useCallback((text: string) => {
    const state = line.current;
    if (!state.alive || !state.session) return false;
    flush(); state.turnOver = false; state.spoke = false; state.lastSign = Date.now();
    try { state.session.sendClientContent({ turns: [{ role: "user", parts: [{ text }] }], turnComplete: true }); return true; } catch { return false; }
  }, [flush]);

  /** The assistant said what it must not: it is silenced at once, what it had said is closed, and it is told to correct itself. */
  const cut = useCallback((text: string) => {
    const state = line.current;
    if (!state.alive || !state.session) return false;
    const said = state.agent.trim(); state.agent = "";
    state.deafUntil = Date.now() + 1500;
    if (said) eventsRef.current.onAgentText?.(said, true);
    return tell(text);
  }, [tell]);

  /** What the person typed instead of saying it. */
  const type = useCallback((text: string) => {
    const state = line.current;
    if (!state.alive || !state.session) return false;
    flush(); state.lastSign = Date.now();
    try { state.session.sendRealtimeInput({ text }); return true; } catch { return false; }
  }, [flush]);

  /** How long the line waits in silence from now on (the default again with no argument). */
  const patience = useCallback((seconds: number = LIVE_CALL_SILENCE_S) => { line.current.silenceMs = seconds * 1000; line.current.lastSign = Date.now(); }, []);

  const toggleMute = useCallback(() => {
    mutedRef.current = !mutedRef.current; setMuted(mutedRef.current);
    const state = line.current;
    if (state.out && state.context) state.out.gain.setTargetAtTime(mutedRef.current ? 0 : 1, state.context.currentTime, .02);
  }, []);

  const togglePause = useCallback(() => {
    pausedRef.current = !pausedRef.current; setPaused(pausedRef.current);
    const state = line.current;
    // The model is told the stream stopped, so it does not wait for the end of a sentence that will not come.
    if (pausedRef.current && state.alive) { try { state.session?.sendRealtimeInput({ audioStreamEnd: true }); } catch { /* the line dropped */ } }
    refreshOrb();
  }, [refreshOrb]);

  useEffect(() => () => { line.current.generation++; stop(); }, [stop]);

  return { status, orb, level, muted, paused, start, stop, flush, tell, cut, type, patience, toggleMute, togglePause };
}
