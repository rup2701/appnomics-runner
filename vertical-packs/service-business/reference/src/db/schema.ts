import {
  pgTable,
  text,
  integer,
  boolean,
  date,
  jsonb,
  timestamp,
  uuid,
  serial,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export type LinkItem = { label: string; url: string };
export type NavItem = { label: string; target: string; style?: "button" };
export type Answer = { key: string; label: string; value: string };

export const site = pgTable("site", {
  id: integer("id").primaryKey().default(1),
  name: text("name").notNull(),
  oneLiner: text("one_liner").notNull().default(""),
  voice: text("voice").notNull().default("I"),
  hours: text("hours"),
  areaShown: text("area_shown"),
  address: text("address"),
  phone: text("phone"),
  notifyEmail: text("notify_email"),
  showEmail: boolean("show_email").notNull().default(false),
  links: jsonb("links").$type<LinkItem[]>().notNull().default([]),
  nav: jsonb("nav").$type<NavItem[]>().notNull().default([]),
  credit: boolean("credit").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const blocks = pgTable("blocks", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  position: integer("position").notNull(),
  visible: boolean("visible").notNull().default(true),
  content: jsonb("content").$type<Record<string, unknown>>().notNull().default({}),
});

export const images = pgTable("images", {
  id: uuid("id").primaryKey().defaultRandom(),
  url: text("url").notNull(),
  alt: text("alt").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const services = pgTable("services", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  text: text("text").notNull().default(""),
  limits: jsonb("limits").$type<string[]>().notNull().default([]),
  price: text("price"),
  imageId: uuid("image_id").references(() => images.id, { onDelete: "set null" }),
  position: integer("position").notNull(),
  visible: boolean("visible").notNull().default(true),
});

export const intakes = pgTable("intakes", {
  id: text("id").primaryKey(),
  kind: text("kind").notNull(),
  calledOne: text("called_one").notNull(),
  calledMany: text("called_many").notNull(),
  steps: jsonb("steps").$type<string[]>().notNull(),
  submitLabel: text("submit_label").notNull(),
  confirmNote: text("confirm_note").notNull().default(""),
  successMessage: text("success_message").notNull(),
  privacyNote: text("privacy_note").notNull().default(""),
  position: integer("position").notNull().default(0),
});

export const formFields = pgTable(
  "form_fields",
  {
    id: serial("id").primaryKey(),
    intakeId: text("intake_id")
      .notNull()
      .references(() => intakes.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    label: text("label").notNull(),
    type: text("type").notNull(),
    required: boolean("required").notNull().default(true),
    options: jsonb("options").$type<string[] | null>(),
    optionsFrom: text("options_from"),
    position: integer("position").notNull(),
  },
  (t) => [uniqueIndex("form_fields_intake_key").on(t.intakeId, t.key)],
);

export const entries = pgTable(
  "entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    intakeId: text("intake_id").notNull(),
    answers: jsonb("answers").$type<Answer[]>().notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    step: text("step").notNull(),
    seenAt: timestamp("seen_at", { withTimezone: true }),
    note: text("note"),
    source: text("source").notNull().default("direct"),
    isSample: boolean("is_sample").notNull().default(false),
    submissionKey: uuid("submission_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("entries_submission_key").on(t.submissionKey),
    index("entries_intake_created").on(t.intakeId, t.createdAt),
    index("entries_email").on(t.email),
  ],
);

export const entryEvents = pgTable(
  "entry_events",
  {
    id: serial("id").primaryKey(),
    entryId: uuid("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    fromStep: text("from_step"),
    toStep: text("to_step").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("entry_events_entry").on(t.entryId)],
);

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rateEvents = pgTable(
  "rate_events",
  {
    id: serial("id").primaryKey(),
    bucket: text("bucket").notNull(),
    key: text("key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("rate_events_lookup").on(t.bucket, t.key, t.createdAt)],
);

export const problems = pgTable("problems", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const todos = pgTable("todos", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  href: text("href").notNull(),
  check: text("check"),
  dismissed: boolean("dismissed").notNull().default(false),
  position: integer("position").notNull(),
});

/** A day the owner put on the list for something a customer asked for. Private: the site never shows it. */
export const visits = pgTable(
  "visits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entryId: uuid("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    /** The last day, for something that lasts several days. */
    endDay: date("end_day", { mode: "string" }),
    /** "14:30", or null when the time is not settled. */
    time: text("time"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("visits_day").on(t.day), index("visits_entry").on(t.entryId)],
);

/** What the owner adds about a customer. The rest comes from what the customer sent, matched by email. */
export const customers = pgTable("customers", {
  email: text("email").primaryKey(),
  name: text("name"),
  note: text("note"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** What we understood about the business, once the owner has changed it. Until then it comes from the brief. */
export const business = pgTable("business", {
  id: integer("id").primaryKey().default(1),
  understood: jsonb("understood").$type<string[]>().notNull(),
  care: jsonb("care").$type<string[]>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
