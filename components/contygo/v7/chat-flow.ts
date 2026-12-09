/* What the main page's assistant keeps of a service's questions, shared by its written conversation (LandingChat) and
   its voice (ChatCall, 03-12-2026): the same reference, the same answers and the same two ways out. */
import { VISIBLE_SERVICES } from "@/lib/contygo-catalog";
import type { SummaryItem } from "@/lib/agent/answer-summary";
import type { IntakeQuestion } from "@/lib/agent/service-intake";
import type { CallContact } from "@/lib/agent/live-call-config";
import type { VisaIntakeSession } from "../juvenil/VisaJuvenilExperience";

export type Outcome = Pick<VisaIntakeSession, "eligible" | "guidance" | "escalate" | "unavailableOnline" | "priority" | "asylum" | "hearing">;
/** A turn of the service's questions, as /api/agent/service-intake answers it (only what the chat reads). */
export type Turn = Outcome & { ok?: boolean; answers: VisaIntakeSession["answers"]; question: IntakeQuestion | null; total?: number; answered?: number; complete?: boolean; message?: string };
/** The service's questions in progress: its reference, the answers so far and the question on screen. */
export type Flow = { serviceId: string; ref: string; answers: VisaIntakeSession["answers"]; summary: SummaryItem[]; question: IntakeQuestion | null; answered: number; total: number; retried: boolean };
/** What the contract starts from: the chat's reference, its answers, what they decided and, after a call, the person's data. */
export type Seed = { ref: string; answers: VisaIntakeSession["answers"]; outcome: Outcome; contact?: CallContact;
  /** What the service's guide already knew of the person (their name, phone and e-mail), when the contract page takes its evaluation up. */
  who?: { displayName?: string; phone?: string; email?: string } };

export const find = (id: string) => VISIBLE_SERVICES.find(item => item.id === id);
/** A service as it is said to the person: «Visa Juvenil», not the package's full name. */
export const spokenName = (service: { id: string; name: string }) => service.id === "visa-juvenil" ? "Visa Juvenil" : service.name;
/** The answers already send this person to a person, not to the online contract (as the contract itself would). */
export const needsPerson = (turn: Outcome) => Boolean(turn.escalate || turn.unavailableOnline || turn.eligible === false || turn.asylum?.advisor || turn.hearing?.advisor
  || (turn.priority?.previo && turn.priority.status === "unknown"));

/** One turn of the service's questions: the same call and the same questions as the guide (its evaluation and its script). */
export async function intakeTurn(serviceId: string, body: Record<string, unknown>): Promise<Turn> {
  const response = await fetch("/api/agent/service-intake", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ serviceId, ...body }) });
  const data = await response.json().catch(() => null) as Turn | null;
  if (!response.ok || !data?.ok) throw new Error("turn_failed");
  return data;
}
