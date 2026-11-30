# Consulting pack

A static, multi-page website for one independent consultant, usually a fractional executive (CTO, CFO, CEO or CSO): Home, Work with a page per case study, Playbook, Plans and Contact. No owner area, no database, no sign-ups. The booking link and the contact form go to services the owner sets.

Theme first, content as files, like a site generator theme. The interview asks about the person and the look; the first build makes every page in that look and fills it with samples for the owner's role, each marked "Sample". The owner's own words then come in through one template file (`content/template.md`), which code turns into the site's content files word for word, with no model call. Changes after that go through Scout. The build agent never sees the owner's long text, so a site with 20,000 words costs the same to build as one with 2,000.

- `specs/contract.md`: what the site is, its pages, the honesty rules.
- `specs/content.md`: the content files the pages read, and the template's shape.
- `specs/look.md`: the look rules for every direction, the three directions (Editorial, Precise, Ledger) and the checks. Light only and flat in this version.
- `direction.json`: the same directions for code. A test fails if it and look.md differ.
- `content/template.md`: what the owner fills.
- `content/example.md`: the template filled for a made-up consultant.

Status: contract, content format and look. Not yet written: the other specs, the brief example, the role samples, the script that turns a filled template into content files, and the runner wiring. Not buildable yet.

A real consultant's filled template is their own content: keep it in `briefs/consulting-*`, which git ignores.
