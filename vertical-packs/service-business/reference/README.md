# Ready-made parts of a service business site

These files come from a finished site (Jackie's Walks, a made-up dog walker) that passed its browser tests. The owner area and everything behind it are driven by the brief, so they work the same for a cook, a tutor or a dog walker. **Copy them as written** into the app, keeping the paths, and spend your effort on the public page.

## Copy, then set these for the business

| File | What to set |
| --- | --- |
| `package.json` | `name`. Keep the versions: Tailwind is held at 4.1.18 because newer ones do not build on Node 22.6. |
| `src/seed/brief-data.ts` | Every value, from `specs/brief.json`. The shape stays. The file here is an example. Samples are clearly made up, and none when the brief has no form. |
| `src/lib/time.ts` | The time zone of the business. |
| `src/lib/honeypot.ts` | A new random name for the hidden field. |
| `src/lib/intake.ts` | The messages use "I". A team says "we". |
| `e2e/site.spec.ts` | The words and questions of this business, and a check for each care rule that can be checked. The flows stay. |

Then `npm install`, `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`.

## Yours to design

There is no home page, layout, styles, header, hero, services, about or footer here, on purpose. `specs/look.md` says what they should do, and two sites from this pack must not look alike. The components in `src/components/ui`, `src/components/admin` and the form use color roles, so your `src/app/globals.css` must define all of these in `@theme`: `bg surface tint tint-strong ink muted accent primary primary-hover on-primary line field danger danger-tint`, plus the fonts `--font-sans` and `--font-display`, and the class `.hp-field` (off-screen, not `display: none`).

`getPublicPage()` in `src/lib/data.ts` gives the page everything it may show, and only that. `IntakeForm` is the working form: put it in your own section. `ChooseService` is a button on a service that opens the form with that service chosen.

If the brief needs something these files do not do, change them, and say what and why in AGENT_LOG.md.
