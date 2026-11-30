# Consulting: what this kind of site is

Read this first. This pack describes a website for one independent consultant, usually a fractional executive (CTO, CFO, CEO or CSO), selling their time and judgment to companies. It is not an online store, not a waitlist and not an app. Where any instruction or example says "store" or "shopper", read "site" and "visitor".

## What it is

A static site with several pages. The person is the product: their name, their face (when they supply a photo), their record and their method.

| Page | Path | Holds |
|---|---|---|
| Home | `/` | Hero (name, role, a one-line promise, the main button), who they help, three outcomes, a short about, how they work in short (from the playbook), the offer in short (from the plans), one case study teaser, a closing call to action |
| Work | `/work` | Every case study as a card: title, client (or the client described without a name), sector, the result in one line |
| Case study | `/work/<slug>` | One page per case study, read as an article: context, problem, what they did, result, and what the client said (only when real) |
| Playbook | `/playbook` | Their method: an introduction, the steps in order, then principles. Read as an article |
| Plans | `/plans` | Engagement types: name, what is included, length, price or "On request", a button |
| Contact | `/contact` | The booking link and/or a form, email, LinkedIn, location or "Remote", a short note |

Every page is on by default, so the owner starts with a whole site to explore. The owner can switch off Work, Playbook or Plans by asking the builder (Scout); a page that is off is not built, not in the navigation and not linked from any other page. Home and Contact are always on.

The navigation lists the pages that are on, in the order above, with the main button at the end. The footer repeats them, with the email and LinkedIn.

**The main button** goes to the booking link. Until the owner sets one, it goes to `/contact` and is flagged "Set your link". The contact form posts to a form service the owner sets (a hosted form link); until then the form is shown with a "Set your form" notice and does not send. Neither is ever pointed at a made-up address.

## Content is files, not code

The site is a theme and content, kept apart, like a site generator theme.

- **The words live in content files** in the built site (`content/`, described in `specs/content.md`). Pages read them and render whatever is there: any number of case studies, steps, principles or plans.
- **The first build starts from samples** for the owner's role (a fractional CFO gets CFO samples). The samples are written once by us, in `samples/<role>.md` in this pack, in the same template shape; code turns them into content files with `sample: true` before the agent starts. Every sample is marked "Sample" on the page and listed in the brief's `placeholders`.
- **The owner's own words come in later** through the content template (`content/template.md`). Code turns the filled template into content files, word for word, and the site is rebuilt and published with no model call. A slot the owner left empty keeps its sample, still marked.
- **The build agent never writes content files**: not the samples, not the owner's text. It builds pages that render content files well at any length: one case study or twenty, a two-line plan or a long one.

## Who it is for

An experienced executive who works with several companies part time, and has more to say than a one-page site holds. Often they have an older site, a deck or a document with years of case studies. They want a site that looks as senior as they are, without a designer, and they will edit the words themselves.

The visitor is a founder, CEO or board member deciding whether to book a call. They give it two minutes and want three things: what this person has done, how they work, and how to start.

## What good looks like

- A visitor knows who this is, who they help and how to book a call in about five seconds, on a phone.
- The site looks as senior as the person: calm, confident, plenty of space, type that reads well at length.
- Case studies and the playbook read like good articles: a comfortable line length, clear headings, nothing in the way of the text.
- The look matches the person's tone and role, as chosen in the interview.
- Anything that is not real yet (samples, links not set, a missing photo) is visibly marked and listed in the brief's `placeholders`.

## Honesty rules

- **Client names** appear only when the content says the owner may name them. Otherwise the client is described without a name ("a Series A logistics company").
- **Results with numbers** ("cut monthly burn by a third") are claims. They are shown only from the owner's content, never from samples written as if real, and they are listed in the brief's `claims` with `"confirmed": false` until the owner confirms them.
- **No made-up testimonials, client logos, client counts, credentials, awards or press mentions.** A quote appears only when the owner gave it.
- **No photo the owner did not supply.** The hero is type-only, or shows a marked placeholder.
- **Prices are shown exactly as the owner wrote them**, or as "On request". No price is ever calculated or guessed.

## What it is not

No owner area, no database, no sign-ups or accounts, no payments or checkout, no newsletter, no blog or CMS, no analytics, no page editor, no API routes, no legal text written by the builder.

## Principles

- The brief decides the person, the look and which pages are on. The content files decide the words. These specs decide how everything behaves.
- When the brief is silent, choose a simple default and list it in AGENT_LOG.md under "Decisions on ambiguous points".
- Quiet by default: no pop-ups, no auto-playing media, no fake urgency, no chat widgets.
