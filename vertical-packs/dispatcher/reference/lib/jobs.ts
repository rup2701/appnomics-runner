// The life of a job, and what a person has to approve. The model is not an actor: it can suggest, it can never move a job.

export type Status = "new" | "needs_person" | "offered" | "booked" | "on_the_way" | "in_progress" | "done" | "canceled";
export type Actor = "system" | "customer" | "tech" | "dispatcher";

const MOVES: Record<Status, Partial<Record<Status, Actor[]>>> = {
  new: { needs_person: ["system", "dispatcher"], offered: ["system", "dispatcher"], booked: ["dispatcher"], canceled: ["customer", "dispatcher"] },
  needs_person: { offered: ["dispatcher"], booked: ["dispatcher"], canceled: ["customer", "dispatcher"] },
  offered: { booked: ["customer", "dispatcher"], needs_person: ["system", "dispatcher"], canceled: ["customer", "dispatcher"] },
  booked: { on_the_way: ["tech", "dispatcher"], needs_person: ["system", "customer", "dispatcher"], canceled: ["customer", "dispatcher"] },
  on_the_way: { in_progress: ["tech", "dispatcher"], needs_person: ["tech", "dispatcher"], canceled: ["customer", "dispatcher"] },
  in_progress: { done: ["tech", "dispatcher"], needs_person: ["tech", "dispatcher"] },
  done: {},
  canceled: {},
};

export const canMove = (from: Status, to: Status, actor: Actor): boolean => MOVES[from][to]?.includes(actor) ?? false;

/** Shadow: every message and every offer waits for the dispatcher. Assist: only what is listed below waits. New shops start in shadow. */
export type Mode = "shadow" | "assist";

export type Action =
  | { kind: "send_message" }
  | { kind: "offer_slots"; emergency: boolean }
  | { kind: "move_booking"; keepsWindow: boolean; customerAgreed: boolean }
  | { kind: "cancel_booking"; customerAsked: boolean }
  | { kind: "send_estimate"; cents: number }
  | { kind: "send_invoice" };

/** Why this has to wait for the dispatcher, or null when it can go ahead. */
export function needsApproval(action: Action, settings: { mode: Mode; estimateLimitCents: number }): string | null {
  if (action.kind === "move_booking" && !action.keepsWindow && !action.customerAgreed) return "It breaks the arrival window promised to the customer.";
  if (action.kind === "cancel_booking" && !action.customerAsked) return "The customer did not ask to cancel.";
  if (action.kind === "offer_slots" && action.emergency) return "It is an emergency, so a person handles it.";
  if (action.kind === "send_estimate" && action.cents > settings.estimateLimitCents) return "The estimate is over your limit.";
  if (action.kind === "send_invoice") return "A person checks every invoice before it goes out.";
  if (settings.mode === "shadow") return "You are in shadow mode: you approve everything first.";
  return null;
}
