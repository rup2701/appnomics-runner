# Ready-made parts of a service business site

These files come from a finished site (Jackie's Walks, a made-up dog walker) that passed its browser tests. The owner area and everything behind it are driven by the brief, so they work the same for a cook, a tutor or a dog walker. **Copy them as written** into the app, keeping the paths, and spend your effort on the public page.

## Copy, then set these for the business

| File | What to set |
| --- | --- |
| `package.json` | `name`. Keep the versions: Tailwind is held at 4.1.18 because newer ones do not build on Node 22.6. |
| `src/seed/brief-data.ts` | Every value, from `specs/brief.json`. The shape stays. The file here is an example. Samples are clearly made up, and none when the brief has no form. |
| `src/seed/business-data.ts` | What the owner sees under My business. `BUSINESS`: the business in three to five lines, and the brief's `care` rules, both said to the owner as "you". `BRIEF_DOC`: the brief as a document, in plain words, with the parts this brief has. `approved` is null when the brief gives no date. |
| `src/seed/research-data.ts` | Leave it `null`. Only when the run gives you research on similar businesses does it go here, with its links. Never write research yourself. |
| `src/lib/time.ts` | The time zone of the business. |
| `src/lib/honeypot.ts` | A new random name for the hidden field. |
| `src/lib/intake.ts` | The messages use "I". A team says "we". |
| `e2e/site.spec.ts` | The words and questions of this business, and a check for each care rule that can be checked. The flows stay. |

Then `npm install`, `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`.

## The owner area

Every site has these, whatever `owner.areas` in the brief lists. They read the brief's words from the database, so there is nothing to write for them:

- **Home**: the next step, what waits for the owner, what is coming up, and what is still to add.
- **The list of what customers send**, under the brief's word for it, or Inbox when there are two kinds.
- **Coming up**: the days the owner agreed on. A day is added on the order or request itself once the owner has said yes. It is the owner's own list: the site never shows it, and it is not a calendar customers can book.
- **Customers**: everyone who sent something, matched by email, with a private note.
- **My business**: what we understood, the care rules, and the documents.
- **Edit site**: page, services, form and settings.

`src/lib/business.ts` reads the brief's steps to tell which ones mean the owner said yes. The first step never does, and neither do words such as "Declined" or "Quoted". Check that it is right for this brief's steps, and change the words there when it is not. A waitlist gets no days and asks for no answer. A site without a form has no list, no Coming up and no Customers.

## Yours to design

There is no home page, layout, styles, header, hero, services, about or footer here, on purpose. `specs/look.md` says what they should do, and two sites from this pack must not look alike. The components in `src/components/ui`, `src/components/admin` and the form use color roles, so your `src/app/globals.css` must define all of these in `@theme`: `bg surface tint tint-strong ink muted accent primary primary-hover on-primary line field danger danger-tint`, plus the fonts `--font-sans` and `--font-display`, and the class `.hp-field` (off-screen, not `display: none`).

`getPublicPage()` in `src/lib/data.ts` gives the page everything it may show, and only that. `IntakeForm` is the working form: put it in your own section. `ChooseService` is a button on a service that opens the form with that service chosen.

If the brief needs something these files do not do, change them, and say what and why in AGENT_LOG.md.
