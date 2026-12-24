"use client";

export const CHOOSE_EVENT = "choose-service";

/** Goes to the form with this service already chosen. Without scripts it is still a link to the form. */
export function ChooseService({ href, service, label }: { href: string; service: string; label: string }) {
  return (
    <a
      href={href}
      onClick={() => window.dispatchEvent(new CustomEvent(CHOOSE_EVENT, { detail: service }))}
      className="inline-flex min-h-12 items-center rounded-full border-2 border-primary px-6 text-lg font-semibold text-primary hover:bg-tint"
    >
      {label}
      <span className="sr-only">: {service}</span>
    </a>
  );
}
