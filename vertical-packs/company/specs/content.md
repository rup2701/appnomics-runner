# Content: the file the pages read

Before you start, code writes `content/company.json` from the brief (`specs/brief.json`, field `content`), word for word. Pages read it at build time and render whatever is there. You never create, edit, move or delete anything in `content/`; a change there is put back after your run.

`content/site.json` is written with it: how visitors get in touch. `visitor_goal` (the main button: `email`, `call`, `visit`, `book` or `form`), `booking_url` (or null), `buttons` (the owner's own button labels, in order, each with a `goal` or a source `page`; often empty) and `contact_form` (null, or `{ "endpoint", "fields": [{ "name", "label", "type", "required", "options" }], "submit" }`). The form posts to the Builder at `endpoint`, which saves each message and emails it to the owner. specs/contract.md says how the button, the booking link and the form behave.

`content/review.json` is written with it: what the source did not give (`not_found`), the mechanical fixes made to the source text (`fixes`), what was dropped as page furniture (`dropped`) and the blocks that are off. The site does not render it; the owner's check list does.

## content/company.json

Every text value is the company's own wording. Paragraph lists (`text`, `bio`) are arrays of paragraphs, in order. Empty lists and `null` mean the source did not give it: leave that part out.

| Field | Holds | Notes |
|---|---|---|
| `name` | Whitecube Learning Solutions | Required. The wordmark in the header |
| `legal_name` | Whitecube Learning Solutions Pvt Ltd | Optional. The footer's copyright line uses it, else `name` |
| `intro` | `{ "kicker": "Welcome to", "heading": "...", "text": ["..."] }` | The hero. `kicker` and `heading` are optional. Type-only unless an image has `use: true` and `role: "hero"` |
| `offerings` | `{ "heading": "What we do", "items": [{ "name", "text": [] }], "shape": { ... } }` | Services or products the company offers. Any count. `shape` as for sections |
| `sections` | `[{ "heading", "text": [], "items": [{ "name", "text": [] }], "from": "/what-we-do", "shape": { "kind": "cards", "count": 3, "columns": 3, "icons": true } }]` | Other sections of the source about the company and its work, each kept whole. Block id `story`. `items` are the cards inside a section on the source page (packages, steps, case studies, the questions of a FAQ), in order, each with its own words; show them inside their section, never as sections of their own. A section may have only `items` and no `text`, and a card may have a name and no text. `from` is the source page: sections from the same page belong together. `shape` is optional: how the section looked on the source page (see "The source's shapes" below) |
| `team` | `{ "heading": "About Us", "label": "Founders", "people": [{ "name", "role", "bio": [], "photo" }], "groups": [{ "heading": "Delhi Team", "people": [...] }], "groups_heading": "Meet our team of Expertise" }` | `people` are the leaders (founders); `groups` are the wider team, each group in order, with the same person fields. `role` may be null: then no role is shown. `photo` is a path such as `/team/anil-joshi.jpg` from `images`, or null: then no image and no empty box. `summary` is a short line for the home page that the owner chose from the person's own bio, word for word; show it under the name on Home, and the whole bio on the page that holds the team. `label` comes from the owner's onboarding and may be used as a section label |
| `partners` | `{ "heading": "Our Product Partners", "items": [{ "name", "text": [], "link" }] }` | Names set in type. `link` only when given |
| `careers` | `{ "heading", "subheading", "text": [], "roles": [], "apply_email" }` | `apply_email` is where applications go (a `mailto:` link). Roles empty: no Careers page |
| `contact` | `{ "heading", "sections": [{ "heading", "text": [] }], "email", "phone", "address", "hours": [], "socials": [{ "network", "url" }], "form" }` | Show what is there; leave out what is null or empty. `form` is the current site's contact form as the reader found it; render the form from `content/site.json`, which uses it |
| `proof` | `{ "results": [], "clients": [], "quotes": [] }` | Only real items from the source or the owner. Empty: block `proof` is off |
| `images` | `[{ "src", "file", "role", "use", "alt", "place", "license", "credit" }]` | Only `use: true` images may appear, from their `file` (a path under `public/`, already in the app). `src` is where the image came from. Use `alt` as the alt text (an empty alt is fine for a picture that only decorates). `place` says where it goes: a page path from the current site (`/`, `/about`), with the `note` naming the heading it sat under there ("A picture from the site, under the heading \"Our Work\""), or where the owner wants it (for example `what-we-do/top`). Put each picture on that page, with the section of that heading: a picture with the name of a card (its alt matches a card or project name) goes on that card. Pictures from the site are the owner's own work, so show them whole: full width of their card or column at their own shape (`height: auto`), or `object-fit: contain` inside a fixed frame. Many are app screens and product mockups, and cropping cuts off their edges, so never `object-fit: cover`, except for a photo the design uses on purpose as a background behind text. A `role: "stock"` image (chosen by the owner) shows its `credit` small under it |

Source text can also come from the owner's own images: a team slide with names and bios baked into the picture. Such text is copied word for word into the content and kept in the brief's `source.pages` with the image's address and a note, so the check still compares every sentence with the source.

## The brief's onboarding inputs

What the owner (or an interview, later) tells us beyond the site. They steer structure, tone and direction and are never shown as sentences.

| Input | Required | When it is missing |
|---|---|---|
| `vertical` | Yes | The mapper uses the reader's own word for the business; with none, the brief is refused |
| `visitor_goal` (`email`, `call`, `visit`, `book`, `form`) | Yes | `email` when the site gives an email, else `call` with a phone, else `visit` |
| `language` | Yes | `en`, the only language in this version |
| `serves` | No | Nothing changes on the page; the design takes its cues from the vertical alone |
| `tone` | No | "professional and approachable", recorded with `tone_assumed: true` |
| `brand_color` | No | Editorial's default accent, chosen from the intent and logged |
| `visual` | No | The owner's own words about colors, fonts, icons or look ("clean and modern, simple line icons"). Steers the direction and its moves; never shown as a sentence |
| `icons` (`line`, `filled`, `photos`, `illustrations`, `type`) | No | `line` when the site has icons at all; `type` means no icons or graphics, type carries the design |
| `inspiration` | No | Sites or brands the owner admires, as links or names. Take cues from their look (type, density, color use), never their words, pictures or layout |
| `proof_available` and `content.proof` | No | Empty: block `proof` is off, and results, clients and quotes go in `not_found` |
| `team_label` | No | The source heading is used; no label such as "Founders" is written |
| team, partners, offerings, contact | From the source | A part the source does not have is left out and goes in `not_found` |

## Rendering rules

- Paragraphs are plain text: no Markdown, no HTML. Render each as its own paragraph.
- Long text reads well: about 65 to 75 characters a line, as `look-base.md` says.
- **The source's shapes.** A section (or `offerings`) may carry `shape`, read by code from the source page's markup: `kind` is `cards` (a row of cards) or `accordion` (panels that open and close, usually questions); `count` is how many; `columns` is how many sat side by side on a wide screen, when the markup said; `icons`, `pictures` and `bullets` say that most cards carried an icon, a picture or a bullet list (plan features). It is a hint about what the owner's visitors are used to, not a layout to copy: choose the best layout for the content and the look, and say in AGENT_LOG.md under "Design choices" when you chose a different shape and why. Two things to keep unless there is a good reason: an `accordion` stays one that opens and closes (a long FAQ flattened into a wall of text reads worse), and `bullets` stay a list, not a run-on paragraph. `icons: true` means icons fit there if the look uses icons (`onboarding.icons`); pick icons that suit each card, never the source's icon files. A section with no `shape` gives no hint.
- **Variety on a page wins over the hints.** Source sites often set every section as the same row of cards. Keep each page varied: when several sections on a page came as cards, give them different forms (a grid, a ruled list with the name large on the left, a two-column table, a bento with one large card, a numbered sequence, a split with a label column), so no two neighbouring sections look alike and no page is a stack of card rows. Why: a page that changes shape keeps a visitor reading; the same card row again and again reads as a template (look.md, "Section scale varies").
- Counts are open: any number of offerings, people, partners and sections, and any number of cards in a section, lays out cleanly. Up to 60 sections can come from a big site; group them by `from`.
- A missing required field (`name`) fails the build with a message naming the file and the field.

## Running it

- A new site: `npm run create -- "A company website for <name>" --specs vertical-packs/company/specs --brief briefs/company-<name>.json`. Code writes `content/` and copies the consulting look rules into `specs/` before the agent starts.
- The check on a built run: `npm run company-check -- runs/<run-folder>`. `npm run deploy` runs it before deploying a company site and stops when it fails.
