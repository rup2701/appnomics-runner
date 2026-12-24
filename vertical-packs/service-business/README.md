# Service business pack

A website and an owner area for someone who does something for other people and has no website yet: cooking, cleaning, tutoring, repairs, dog walking. What customers send (an order, an inquiry, a visit request) and the steps the owner takes it through come from the business, and so does the owner area. A waitlist is added when places are limited or the business is not open yet.

It starts from the waitlist pack (`../site`): the one-page site, the form, the owner sign-in, the list and the email for each entry. The parts about testing an idea (sign-up goals, early access perks) are left out. Shared code stays shared; only the guide, the brief and the specs are this pack's own.

Status: the interview guide, the example briefs and the first `specs/` are written. The first site, Jackie's Walks, is live at jackies-walks.appnomics.live. The build agent did its groundwork and the rest was finished by hand, so the pack has not yet built a whole site by itself. The Builder has no build button for it yet.

- `interview.md`: the guide Scout follows.
- `brief.example.json`: a dog walker. Jackie's Walks is made up.
- `brief.example.cooking.json`: a home cook who takes orders and keeps a waitlist. Nadia's Kitchen is made up.
- `specs/`: what the build agent reads, adapted from the waitlist pack.
- `reference/`: the owner area, form, database and tests of the first site, copied into every build as they are. The public page is not in it, so each site gets its own.
