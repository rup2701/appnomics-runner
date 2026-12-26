// EXAMPLE, for a made-up dog walker. Keep the shape, and replace every value with what specs/brief.json says.
// The seed inserts it once.
import type { LinkItem, NavItem } from "@/db/schema";

export const SITE = {
  name: "Jackie's Walks",
  oneLiner: "Dog walking and stays in Oakland, CA",
  voice: "I" as const,
  hours: "Walks on weekdays, 9 to 5. Stays can start any day, for up to 3 days. I confirm all times.",
  areaShown: "Oakland, CA and a few miles around",
  address: null as string | null,
  phone: null as string | null,
  notifyEmail: "jackiewalks@gmail.com",
  showEmail: false,
  links: [] as LinkItem[],
  nav: [
    { label: "Services", target: "services" },
    { label: "About", target: "about" },
    { label: "Send a request", target: "request", style: "button" },
  ] as NavItem[],
  credit: true,
};

export const BLOCKS: { id: string; type: string; content: Record<string, unknown> }[] = [
  {
    id: "hero",
    type: "hero",
    content: {
      headline: "Jackie's Walks",
      subheadline: "Dog walks and stays in Oakland, CA",
      ctaLabel: "Send a request",
      ctaTarget: "request",
      imageId: null,
      dimming: "soft",
    },
  },
  {
    id: "services",
    type: "services",
    content: {
      heading: "Walks and stays",
      intro: "",
      priceMissing: "Ask me for a price",
      chooseLabel: "Send a request",
    },
  },
  { id: "area", type: "area", content: { heading: "Where", hoursHeading: "When" } },
  {
    id: "about",
    type: "about",
    content: {
      heading: "About Jackie",
      text: "I have two dogs of my own. I work from home, and they keep me company.",
      imageId: null,
    },
  },
  {
    id: "request",
    type: "intake",
    content: {
      heading: "Send a request",
      nextHeading: "What happens next",
      nextSteps: [
        "You tell me about your dog and the dates you need.",
        "I read your request and answer you myself.",
        "Nothing is set until I have confirmed it with you.",
      ],
      jobLegend: "Your dog and the dates",
      contactLegend: "How I can answer you",
    },
  },
  { id: "footer", type: "footer", content: { note: "" } },
];

export const SERVICES = [
  {
    id: "dog-walking",
    name: "Dog walking",
    text: "A walk for your dog, either on its own or with other dogs, depending on my schedule.",
    limits: ["30 or 60 minutes", "Alone or with other dogs, I confirm which", "3 days/week"],
    price: null as string | null,
  },
  {
    id: "dog-stays-at-my-home",
    name: "Dog stays at my home",
    text: "Your dog stays at my home while you're away.",
    limits: ["3 days maximum"],
    price: null as string | null,
  },
];

export const INTAKES = [
  {
    id: "request",
    kind: "request",
    calledOne: "request",
    calledMany: "requests",
    steps: ["New", "Accepted", "Declined"],
    submitLabel: "Send my request",
    confirmNote: "I will confirm the dates, the times and the price with you.",
    successMessage: "Thank you! Your request is in. I will confirm the dates and times with you.",
    privacyNote: "Your details are only used by Jackie's Walks to answer you.",
    fields: [
      { key: "service", type: "select", label: "Which service?", required: true, options: null, optionsFrom: "services" },
      { key: "dates", type: "text", label: "Which dates?", required: true },
      {
        key: "walk_length",
        type: "select",
        label: "For a walk: 30 or 60 minutes?",
        required: false,
        options: ["30 minutes", "60 minutes"],
      },
      { key: "dog_name", type: "text", label: "Your dog's name", required: true },
      { key: "dog_size", type: "text", label: "Your dog's size", required: true },
      { key: "other_dogs", type: "text", label: "Does your dog get along with other dogs?", required: true },
      { key: "where", type: "text", label: "Where are you? A zip code is enough", required: true },
      { key: "email", type: "email", label: "Your email, so I can answer", required: true },
      { key: "phone", type: "tel", label: "Your phone (optional)", required: false },
    ] as {
      key: string;
      type: string;
      label: string;
      required: boolean;
      options?: string[] | null;
      optionsFrom?: string;
    }[],
  },
];

export const TODOS = [
  {
    id: "prices",
    label: "Prices for the 30-minute walk, the 60-minute walk and the stay (the site says to ask for a price until then)",
    href: "/admin/services",
    check: "prices",
  },
  { id: "photos", label: "Photos of you and your two dogs", href: "/admin/page#about", check: "photos" },
  { id: "hours", label: "Confirm your real walk days and hours", href: "/admin/settings#hours", check: null },
  { id: "phone", label: "A phone number, if it should be shown", href: "/admin/settings#phone", check: "phone" },
];

/** Clearly made-up entries so the owner area is not empty the first time. */
export const SAMPLE_ENTRIES = [
  {
    key: "00000000-0000-4000-8000-000000000001",
    step: "New",
    daysAgo: 0,
    seen: false,
    source: "direct",
    a: ["Dog walking", "Next Tuesday and Thursday", "30 minutes", "Sample Biscuit", "Small", "Yes, very friendly", "94610", "sample.biscuit@example.com", ""],
  },
  {
    key: "00000000-0000-4000-8000-000000000002",
    step: "New",
    daysAgo: 1,
    seen: true,
    source: "instagram",
    a: ["Dog stays at my home", "Friday to Sunday, in two weeks", "", "Sample Pepper", "Medium", "Mostly, she is shy at first", "94611", "sample.pepper@example.com", "(510) 555-0100"],
  },
  {
    key: "00000000-0000-4000-8000-000000000003",
    step: "Accepted",
    // Only for one that was agreed: a day this far ahead, so that Coming up is not empty.
    visitInDays: 2,
    daysAgo: 4,
    seen: true,
    source: "direct",
    a: ["Dog walking", "Every weekday next week", "60 minutes", "Sample Mochi", "Large", "Yes", "94602", "sample.mochi@example.com", ""],
  },
  {
    key: "00000000-0000-4000-8000-000000000004",
    step: "Declined",
    daysAgo: 7,
    seen: true,
    source: "direct",
    a: ["Dog stays at my home", "Two weeks in August", "", "Sample Rex", "Large", "Not really", "94705", "sample.rex@example.com", ""],
  },
];
