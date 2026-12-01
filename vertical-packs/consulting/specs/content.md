# Content: the files the pages read

The site's words live in Markdown files under `content/` in the built site. Pages read them at build time and render whatever is there. The owner fills one template file (`content/template.md` in this pack), and code splits it into these files. Before the first build, code writes them from the pack's samples for the owner's role (`samples/<role>.md`, the same template shape), each with `sample: true`. The build agent only reads them.

## Files in the built site

```
content/
  site.md                 the person and the links
  home.md                 the home page's own words
  work/<slug>.md          one file per case study
  playbook.md             introduction, steps and principles
  posts/<slug>.md         one file per post (Writing)
  plans/<slug>.md         one file per plan
  contact.md              the contact page's note
```

Each file starts with fields between `---` lines (YAML front matter, every text value written as a quoted string), then the body in Markdown. Every file has `sample: true` or `sample: false`. A page shows a small "Sample" label on anything that comes from a file with `sample: true`. `home.md` and `playbook.md` can mix the owner's words and samples, so they also list the parts that are still samples in `sample_sections` (home: `who`, `outcomes`, `about`, `closing`; playbook: `intro`, `steps`, `principles`), and `site.md` lists sample fields in `sample_fields`; each of those parts shows its own label.

`content/review.json` is written with the files: the placeholders (what is still a sample, links not set) and the claims to confirm (the owner's case study results with a figure). The site does not render it; the review list does.

### site.md

| Field | Example | Notes |
|---|---|---|
| `name` | Jordan Avery | Required |
| `role` | Fractional CFO | Required. Shown under the name |
| `promise` | Finance that keeps up with your growth. | One line, the hero's headline |
| `photo` | `/photo.jpg` or empty | Empty means a type-only hero |
| `booking_link` | `https://...` or empty | Empty means the main button goes to `/contact`, flagged "Set your link" |
| `form_link` | `https://...` or empty | The hosted form's address. Empty means "Set your form" |
| `email`, `linkedin`, `location` | | Each optional. `location` may be "Remote" |
| `button` | Book a call | The main button's words |

### home.md

Fields: `sample`. Body: sections with these `##` headings, each optional.

- `## Who I help` a short paragraph or list
- `## Outcomes` three `###` items, each a title and one or two sentences
- `## About` a short paragraph about the person
- `## Closing` the closing call to action's line

How they work in short, the offer in short and the case study teaser come from the playbook, the plans and the first case study; they are not written twice.

### work/&lt;slug&gt;.md

| Field | Example | Notes |
|---|---|---|
| `title` | Cutting burn ahead of a Series B | Required |
| `client` | Northwind Freight | Shown only when `name_client` is true |
| `name_client` | false | True only when the owner says the client agreed |
| `client_described` | A Series A logistics company | Shown when the client is not named. Required when `name_client` is false |
| `sector` | Logistics | Optional |
| `result` | Monthly burn down by a third in two quarters | One line, shown on the card. A claim when it has a number |
| `order` | 1 | Lower comes first. The first is the home page teaser |

Body: sections under `##` headings the owner names, in the owner's order, kept exactly as written. The samples use `## Context`, `## Problem`, `## What I did` and `## Result`, but any headings work (`## The challenge`, `## Approach`, `## Lessons`). One heading has a fixed meaning: `## What the client said` is shown as a quote, and only holds a real quote, with the person's name and role when the owner may name them. Sections may be long, with paragraphs, lists and `###` subheadings.

### playbook.md

Fields: `sample`. Body: an introduction (the text before the first `##`), then `## Step: <name>` sections in order, then `## Principle: <name>` sections. Any number of each.

### posts/&lt;slug&gt;.md

| Field | Example | Notes |
|---|---|---|
| `title` | Rebuild or refactor? | Required |
| `summary` | A few questions that make the choice clearer. | Optional. One or two sentences for the card |
| `link` | `https://name.substack.com/p/...` or empty | A full https address when the post lives elsewhere. Then the card opens it in a new tab and the post has no page and no body |
| `order` | 1 | Lower comes first. The home page shows the first three |

Body: the post in Markdown, for a post with no link. Same rendering as a case study.

### plans/&lt;slug&gt;.md

| Field | Example | Notes |
|---|---|---|
| `name` | Monthly retainer | Required |
| `price` | $6,000 a month, or On request | Shown exactly as written. Empty means "On request" |
| `length` | Three months minimum | Optional |
| `button` | Book a call | Optional; the main button's words otherwise |
| `order` | 1 | Lower comes first |

Body: `## What's included` as a list, then optional `## Details`.

### contact.md

Fields: `sample`. Body: a short note shown above the booking link and the form.

## Rendering rules

- Markdown in bodies: paragraphs, `###` subheadings, lists, links, bold, italic and block quotes. No raw HTML, no images except `photo`. Links open in the same tab, except links to other sites, which open in a new tab.
- Long text reads as an article: a line length of about 65 to 75 characters, headings with space above, nothing beside the text on desktop except, at most, a short table of contents.
- Counts are open. Pages lay out any number of case studies, steps, principles or plans; the look rules say how the layout changes with the count.
- A file with a broken field (no `title`, a `name_client: true` with no `client`) fails the build with a message that names the file and the field. It is never silently skipped.

## The template

`content/template.md` in this pack is what the owner fills. One file, so it is easy to write in one sitting or paste into from an old site. `content/example.md` is the same template filled for a made-up consultant.

The template's shape:

- `# Site`, `# Home`, `# Work`, `# Playbook`, `# Writing`, `# Plans` and `# Contact` are the parts, in that order.
- Under a part or an item, lines of the form `Field: value` are fields, until the first blank line.
- In Work, each `## Case study: <title>` starts a case study; in Writing, each `## Post: <title>` starts a post (fields `Summary` and `Link`, then the body); in Plans, each `## Plan: <name>` starts a plan; in Playbook, `## Step: <name>` and `## Principle: <name>` start steps and principles.
- A template field becomes the file field of the same name in lower case with underscores (`Name the client` is `name_client`, `Booking link` is `booking_link`); `yes` and `no` become true and false. Order in the template is the order on the site.
- `###` headings inside an item are its body sections (`### Context`, `### What's included`).
- Notes for the owner are written as `<!-- ... -->` comments and are dropped. They do not show in Markdown previews, so the template reads cleanly while it is filled.
- A part or item left empty keeps its sample. Removing a whole case study or plan removes it from the site.

Code turns the template into the files above, word for word, and lists what was filled and what kept a sample. It needs no model.

## Running it

- A new site: `npm run create -- "A consulting website for <name>" --specs vertical-packs/consulting/specs --brief <brief.json> [--content <filled template>]`. Without `--content` the site starts from the samples for the brief's role. Either way, code writes `content/` before the agent starts, and puts it back if the agent changed it.
- New words on a built site: `npm run content -- runs/<run-folder> --template <filled template> [--publish]`. It writes the content files, checks the site still builds, commits, and with `--publish` redeploys and checks every page. It prints counts only, never the words.
- Keep a real consultant's filled template in `briefs/consulting-*`, which git ignores.
