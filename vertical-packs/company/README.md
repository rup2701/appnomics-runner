# Company pack

A static, multi-page website for a small company: what it offers, its products or product partners, its team, how to join and how to reach it. No owner area, no database, no sign-ups.

It is built from the company's existing website. Code reads the site (the Builder's website reader), the owner confirms the site is theirs, and a small mapper turns what was read into a brief (`brief.example.json` shows the shape). The words are the company's own, copied as written; the pack decides the pages, the order and the design. Nothing is invented: a section with no source content is left out.

It reuses the consulting pack for the look: the rules in `consulting/specs/look.md` and `consulting/specs/taste.md` are copied into each run as `specs/look-base.md` and `specs/taste.md`, and this pack's `specs/look.md` says only what differs (Editorial by default, the company's brand color, text-only team and partners).

- `interview.md`: the interview guide. Scout (the model) holds the conversation from it after the read: it starts from what the site says, asks only the gaps, passes on what the build cannot do, and shows a review that code checks and writes. The Builder copies it in with `npm run sync:site-pack`.
- `specs/contract.md`: what the site is, the pages, the honesty rules (verbatim words, microcopy, no samples on the site).
- `specs/content.md`: the content file the pages read (`content/company.json`) and the brief it comes from.
- `specs/look.md`: what differs from the consulting look.
- `specs/stack.json`, `requirements.json`, `experience.json`, `domain-model.json`, `edges.json`, `SPEC_GAPS.md`: decisions, features, pages, rules, edge cases and known gaps.
- `brief.example.json`: the brief for a made-up company, Larkfield Learning.

The check: `src/company-check.ts` reads the built pages and fails on any sentence that is not in the source or the content (pack microcopy excepted), any Sample label, any block that is off, and any number that is not in the content. `npm run deploy` runs it before deploying a company site; `npm run company-check -- runs/<run>` runs it on its own.

A real company's brief is its own content: keep it in `briefs/company-*`, which git ignores.
