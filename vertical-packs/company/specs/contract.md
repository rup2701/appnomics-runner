# Company: what this kind of site is

Read this first. This pack describes a website for a small company: what it offers, its products or the products it partners on, the people who run it, how to join, and how to reach it. It is not an online store, not a waitlist and not an app. Where any instruction or example says "store" or "shopper", read "site" and "visitor".

## What it is

A static site with a few pages, rebuilt from the company's existing website. The words are the company's own, copied as written into `content/company.json` by code before you start (`specs/content.md`). You decide the pages, their order, the grouping and the design. The goal is a site that reads better than the original and looks designed, not templated, with exactly the same facts.

## The words: copied, never written

- **Body text comes only from `content/company.json`.** Names, offering and partner descriptions, bios, the intro, careers text, contact details and every other sentence are shown exactly as written there: same words, same spelling, same order inside a paragraph. Do not shorten, reword, correct, summarize, translate or merge them.
- **Never join facts into a new sentence.** Two facts from two places stay two pieces of text. A line such as "We serve K-12 and higher education" is a new claim even when both facts are true. The brief's `onboarding` steers your choices (structure, tone, direction); it is never shown as a sentence.
- **Microcopy is yours to write**, and only microcopy: navigation labels, section labels and eyebrows, button and link text, the footer's labels, the not-found message, and short labels such as "Email", "Hours" or "LinkedIn". Put `data-microcopy` on the element that holds each piece. A microcopy piece is at most eight words, holds no digits (the footer year excepted) and states no fact about the company: no claims, no numbers, no descriptions of what they do.
- **Long text may be split for layout** at paragraph boundaries (a bio's first paragraph on the home page, the rest on the About page), never inside a sentence.
- A source heading may be used as a section heading or dropped in favour of a microcopy label; it is never reworded.

## Pages

Your call, from the content. Rules:

- **A page with no source content is not built**, not in the navigation and not linked.
- A page needs enough content to stand alone (a rough guide: about 150 words, or three or more items). Content too short for its own page goes on Home.
- **No Careers page unless `careers.roles` lists roles.** Otherwise a short join-us block (the careers text from the content and a button to `careers.apply_email`) goes wherever it fits best.
- Home and Contact are always built when there is a contact method. Contact holds the contact sections, the booking button and the contact form when `content/site.json` has them, email, phone, hours, address and social links that exist, and nothing that does not.
- Typical result for a small company: Home, About (the team in full), What we do (offerings, the other sections about the work, partners in full), Contact. Merge or split as the content needs, and write why in AGENT_LOG.md under "Design choices".

The navigation lists the pages that are built, with the main button at the end. The footer repeats them with the email, the social links and a copyright line (the legal name from the content and the current year). Below it, the credit in `specs/credit.md`.

**The main button** follows `visitor_goal` in `content/site.json`: `email` opens `mailto:` the contact email; `call` opens `tel:` the phone; `visit` goes to `/contact`; `book` opens `booking_url` in a new tab (with no booking link it goes to `/contact`); `form` goes to the form on `/contact` (`/contact#message`). With no email and no phone, `email` and `call` go to `/contact`. Its words are short microcopy that fit this company and where the button leads, for example "Get started", "Book a consultation" or "Contact us".

**The owner's buttons** (`buttons` in `content/site.json`) win over that when there are any: they are the call-to-action buttons, in order, and the first is the main button (in the navigation, the opening and the closing section). Each `label` is shown exactly as written, never reworded; mark it `data-microcopy`. A button with a `goal` opens it as the main button does above. A button with a `page` opens the built page that holds that source page's content (content items carry `from`, the source path); with `page: null`, it opens the built page or section that best fits its label. The second button is the quieter one beside the first (a text link or an outlined button), never a second filled one.

**Booking and the contact form** come from `content/site.json`, written by code; never invent or edit them.
- `booking_url`: when set, a "Book a call" button (or similar microcopy) on Contact opens it in a new tab, whatever the main button is.
- `contact_form`: when set, Contact has a form with exactly its `fields`, in order: each field's `label` shown as written (the current site's own words, or Name, Email and Message), its `type` (`text`, `email`, `tel`, `select` with its `options` in order, `textarea`), `required` as given, and `name` as the key it is sent under. The button says `submit` when given, else short microcopy such as "Send". Default labels (Name, Email, Message), the button and the thank-you are microcopy: mark them with `data-microcopy`. Add one more text input named `website`, hidden from people and screen readers (off-screen, `tabindex="-1"`, `autocomplete="off"`, `aria-hidden="true"`): it catches bots and is sent empty.
- The form sends with `fetch` to `contact_form.endpoint` as JSON, `{ "fields": { "<name>": "<value>", ... }, "website": "" }`, and stays on the page. While sending, the button is disabled. On a 200 answer, replace the form with a short thank-you (microcopy, for example "Thanks, your message is on its way."). On any other answer, show the `error` from the JSON answer above the button (or "Something went wrong. Please email us instead." with the email link when there is one) and keep what the visitor typed. Labels sit above their fields, errors are announced (`role="alert"`), and the form works with the keyboard alone.
- With `contact_form` null there is no form, and no empty box or "coming soon" in its place.

## Blocks

Mark each section of a page with `data-block` and one of these ids, so the check can find it: `intro`, `offerings`, `story`, `partners`, `team`, `careers`, `contact`, `proof`. Give each section its own `id` too, short and unique on its page, from what it holds (`id="work"`, `id="how-we-work"`, `id="contact"`), so a change can be shown to the owner as a picture of that section. The brief's `blocks.off` lists blocks that have no source content; none of them may appear on any page, with any wording. In this version `proof` (results, clients, quotes) is always off unless `content.proof` has items.

## Honesty rules

- **Nothing invented.** No made-up results, numbers, client names or logos, testimonials, awards, certifications, team members, roles, photos, addresses, phone numbers, hours or prices.
- **A section with no source content is left out**, not filled and not shown as a placeholder on the site.
- **No samples on the site.** The built site never shows the word "Sample", a sample label or sample text. (Samples exist only in the Builder's style tile and preview.)
- **Images:** only images listed in `content.images` with `use: true`, from their `file` path. Team photos appear only where a person has a `photo`. Without images the hero is type-only, partners are their names set in type, and people are text only. Never a placeholder box, an avatar or initials in a circle.
- **Stock pictures** appear only when the owner chose them: `role: "stock"`, a license that allows any site (`license`), and a `credit` shown small under the picture, so a visitor never takes a model for the company's own students or staff. The alt text describes the picture, not the company. A stock picture never stands for a person, a client or a result.
- **Links** only from the content: the contact email, the phone, social links, partner links when given. Never a made-up address.

## What it is not

No owner area, no database, no forms of your own that send (the one contact form posts to the Builder's address in `content/site.json`; careers use email links), no newsletter, no blog, no CMS, no analytics, no API routes, no cookie banner, no legal text written by the builder.

## Principles

- The content decides the words. You decide the structure and the design. These specs decide how everything behaves.
- When the brief is silent, choose a simple default and list it in AGENT_LOG.md under "Decisions on ambiguous points".
- Quiet by default: no pop-ups, no carousels, no auto-playing media, no chat widgets, no "Show more" toggles (show the whole text). A gallery picture the visitor clicks opens full screen (specs/look.md, Images): that is the visitor's own choice, not a pop-up.
