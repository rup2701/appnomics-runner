# Consulting pack

A static, multi-page website for one independent consultant, usually a fractional executive (CTO, CFO, CEO or CSO): Home, Work with a page per case study, Playbook, Plans and Contact. No owner area, no database, no sign-ups. The booking link and the contact form go to services the owner sets.

Theme first, content as files, like a site generator theme. The interview asks about the person and the look; the first build makes every page in that look and fills it with samples for the owner's role, each marked "Sample". The owner's own words then come in through one template file (`content/template.md`), which code turns into the site's content files word for word, with no model call. Changes after that go through Scout. The build agent never sees the owner's long text, so a site with 20,000 words costs the same to build as one with 2,000.

- `specs/contract.md`: what the site is, its pages, the honesty rules.
- `specs/content.md`: the content files the pages read, and the template's shape.
- `specs/look.md`: the look rules for every direction, the three directions (Editorial, Precise, Ledger) and the checks. Light only and flat in this version.
- `direction.json`: the same directions for code. A test fails if it and look.md differ.
- `specs/stack.json`, `requirements.json`, `experience.json`, `domain-model.json`, `edges.json`, `SPEC_GAPS.md`: the build's decisions, features, pages, content rules, edge cases and known gaps.
- `brief.example.json`: the brief for a made-up fractional CTO: the person, the look with the owner's choices in their own words, and which pages are on.
- `samples/cto.md`: the samples a fractional CTO's site starts from, in the template's shape. Code turns them into content files before the first build; no figures, named clients, quotes or prices.
- `content/template.md`: what the owner fills.
- `content/example.md`: the template filled for a made-up consultant.

Status: specs, brief example, CTO samples, the content script (`src/consulting-content.ts`, `npm run content`) and the runner wiring (a static kind, content files written by code before the agent starts and put back if changed, a deploy check of every page). The first test build was approved on 30 Nov 2026 after three change runs, which this pack now carries as taste, not rules: `specs/taste.md` holds the moves we liked with their reasons (split headers, spec tables, centered navigation, outline buttons, square markers and more), and `specs/look.md` checks outcomes, not shapes. The site is designed from the intent in the brief (`should_feel`, `should_not_look_like`), and AGENT_LOG.md explains each choice. RP own choices (centered header, outline buttons, green) live in the example brief as owner choices. Writing (posts on the site or linked elsewhere) is in the pack. CFO samples (`samples/cfo.md`) were added on 1 Dec 2026 and tried on a CFO test build, whose liked moves are in taste.md. Samples for CEO and CSO come later, and the Builder does not offer this pack yet.

How to run it is in `specs/content.md`, under Running it.

A real consultant's filled template is their own content: keep it in `briefs/consulting-*`, which git ignores.
