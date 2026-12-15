// When a message may go out. A text to a customer is a promise, so code decides, never the model.

export type MessageKind = "emergency_reply" | "offer" | "confirmation" | "on_the_way" | "late" | "receipt" | "review_request" | "tune_up";
const MARKETING: MessageKind[] = ["review_request", "tune_up"];

export type Customer = { optedOut: boolean; marketingConsent: boolean };

const STOP = /^\s*(stop|stopall|unsubscribe|cancel|end|quit)[\s.!]*$/i;
/** A reply that is only a stop word. "Please stop by at 3" is not one. "cancel" alone opts out, and the dispatcher is told, because it may mean the visit. */
export const isOptOut = (reply: string): boolean => STOP.test(reply);

/** Why a message may not go out now, or null when it may. localHour is the hour where the customer is, 0 to 23. */
export function blockedBecause(kind: MessageKind, customer: Customer, localHour: number): string | null {
  if (customer.optedOut) return "The customer asked for no more texts. Call them instead.";
  if (MARKETING.includes(kind)) {
    if (!customer.marketingConsent) return "The customer did not agree to this kind of text.";
    if (localHour < 9 || localHour >= 20) return "It is outside 9 AM to 8 PM for the customer.";
  }
  return null;
}

/** One message per job, kind and occasion, however often a job runs or a webhook repeats. The database keeps this key unique. */
export const messageKey = (jobId: string, kind: MessageKind, occasion = "once"): string => `${jobId}:${kind}:${occasion}`;

/**
 * When to ask for a review: the same for every finished job. It takes no sentiment on purpose.
 * Asking only happy customers is against Google's review policy. An unhappy reply alerts the owner; it never removes the request.
 */
export const reviewRequestAt = (doneAt: Date, delayMinutes = 120): Date => new Date(doneAt.getTime() + delayMinutes * 60_000);
