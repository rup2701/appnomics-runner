# Look: how a consulting site looks and how it is checked

The site must look as senior as the person, and like them. Text is the main event: case studies and the playbook are read, not skimmed, so type and space matter more than decoration.

The look starts from what the owner told Scout in the interview: how they want the site to feel, fonts and colors they use or like, sites they admire. The directions below are starting points that fill in what the owner did not say. They are not walls.

## The owner's choices come first

Three kinds of rule, in this order:

1. **Always.** A small set of rules that protect the visitor and the owner. They hold whatever is asked:
   - Text meets WCAG AA contrast (4.5:1 for body text, 3:1 for large text, and 3:1 for the accent against the background it sits on).
   - Colors work together (see "Color pairing" below).
   - The honesty rules in `contract.md`: no made-up clients, quotes, numbers or photos.
   - Every button and link is at least 44 px tall, and no page scrolls sideways on a phone.
2. **The owner's choices.** Anything the owner asked for in the interview or later through Scout: fonts, colors, the feel, a site they like, a layout they want. These are recorded in the brief with the owner's own words (`look.owner_choices`, see `brief.example.json`) and they win over the direction's defaults.
3. **The direction's defaults.** Whatever the owner did not choose comes from the direction the design brief picked.

**Never reject a choice.** When an owner's choice would break an "Always" rule, use the nearest version that keeps it (the same hue a shade darker to pass contrast, the nearest color that pairs) and say so in plain words: what they asked, what was used and why. Record it in AGENT_LOG.md under "Owner choices adjusted". Never drop a choice silently and never refuse it.

**Not in this version** is different from a rule: dark mode and a table of contents on articles are not built yet. When an owner asks for one, say it is not in this version yet, and record the request in AGENT_LOG.md under "Asked for, not in this version".

## Color pairing

- The background is light in this version (white or a near-white neutral). Text is a near-black neutral.
- The accent is the owner's color when they gave one. If it fails 3:1 against the background, it is darkened in the same hue until it passes.
- A second color is allowed when the owner asks for one. It must pair with the accent on the color wheel: analogous (within 30 degrees of hue), complementary (180 degrees, plus or minus 15), split complementary (150 or 210, plus or minus 15) or triadic (120 or 240, plus or minus 15). Neutrals (low saturation) pair with anything. A second color that does not pair is moved to the nearest hue that does, and the owner is told.
- Colors from the owner's logo or existing site count as the owner's choice.

## Defaults for every direction

These hold unless the owner asks for something else.

- **Flat.** No gradients and no shadows: not on cards, buttons, images or the header. Depth comes from fills, hairlines (1 px rules or borders) and space.
- **One accent color**, used as the direction says.
- **Space.** Sections are separated by at least 96 px on desktop and 64 px on a phone. Content is at most 1200 px wide, with at least 24 px side margins on a phone.
- **Articles.** Case study pages and the playbook use an article layout: body text 18 to 20 px with a line height of at least 1.6, a line length of 65 to 75 characters, headings with clear space above. Nothing sits beside the text on desktop.
- **The hero** has two kinds. **Portrait**: the owner's photo beside the name, role and promise on desktop and above them on a phone, only when the owner supplied a photo. **Type only**: the name and promise large, with who they help under them, when there is no photo. Never a placeholder box or a stock face.
- **Samples** carry a small "Sample" label, in the flow of the content and never over it.
- **Icons**, when used, are lucide outline icons with no box behind them.
- **Motion** is limited to hover and focus states (150 to 200 ms). Nothing moves on scroll. `prefers-reduced-motion` turns all of it off.

## Fonts

A site has four font roles. Each direction fills them with defaults; the owner's fonts replace any of them.

| Role | What it sets |
|---|---|
| Display | The hero headline |
| Headings | Section headings and article headings |
| Labels | Small headings, eyebrows, labels, key facts |
| Body | Text, lists, buttons |

**Inter is the default** wherever a direction or the owner does not name a font.

The font library: Inter, Inter Tight, Manrope, Space Grotesk, Satoshi, Fraunces, Newsreader, Source Serif 4. An owner may name a font outside the library: use it when it is free to use on the web (Google Fonts or Fontshare). Otherwise use the nearest font in the library and say so. Satoshi comes from Fontshare, not Google Fonts; load it from there or self-host it under its license.

At most three families on one site, unless the owner asks for more. A pairing such as a serif display with sans headings and body is fine.

## Layout by count

- **Work:** 1 case study is one wide card; 2 or 3 are equal cards in a row; 4 or more put the first as a wide featured card, then the rest in a grid of 2 or 3 columns.
- **Plans:** 1 to 3 plans are side-by-side cards; 4 or more are a list, one plan per row. "On request" is set in the same size and weight as a price.
- **Playbook steps:** up to 5 steps are a track, numbered, side by side on desktop; 6 or more are a numbered list. On a phone, always a list.
- **Outcomes on the home page:** shown as written, up to three. More than three in the content shows the first three.

## The three directions

The design brief picks one from what the owner said about the feel of the site, their role and the sites they like. Any part of it gives way to the owner's choices.

### Editorial

For writing-led consultants, advisors and CEOs.

- **Fonts:** display Fraunces (weight 600), headings Fraunces (weight 600), labels Inter, body Inter. Headings in sentence case.
- **Accent:** sparingly: the main button, links and one marker under a key word in the hero. No accent fills on sections or cards.
- **Feel:** a good magazine. Hairline rules between sections, generous margins, pull quotes in the display font at a large size for "What the client said".
- **Case studies:** the title leads, with the result as a standfirst under it.

### Precise

For CTOs, AI and engineering consultants. Follows the sample page RP approved.

- **Fonts:** display Inter (weight 600), headings Inter (weight 600), labels Space Grotesk, body Inter. Labels in capitals with letter spacing.
- **Fills and hairlines:** sections and cards are flat fills (the background, or a light neutral) separated by hairlines.
- **A solid accent block is allowed:** one section or one large card filled with the accent, with text that meets contrast on it. At most one per page.
- **The square motif:** solid squares in the accent or the text color, used as markers, bullets or a small grid of squares. It appears in the hero and in at least two other sections on the home page, each marked with `data-motif`.
- **Type scale changes between sections:** section headings do not all share one size. At least two clearly different heading sizes on the home page (the larger at least 1.5 times the smaller), so the page has rhythm.
- **One wide block beside a narrow one:** at least one section on the home page is split into a wide column and a narrow column (about two thirds and one third), for example the about text beside the key facts, or the outcomes beside a large label. On a phone they stack.
- **Results lead the case studies:** on the Work cards and at the top of each case study page, the result line comes first and largest, before the title.

### Ledger

For CFOs, finance and operations consultants.

- **Fonts:** display Inter (weight 600), headings Inter (weight 600), labels Inter, body Inter. Tabular numerals everywhere (`font-variant-numeric: tabular-nums`).
- **Accent:** sparingly: the main button, links and the result figures. No accent fills on sections or cards.
- **Feel:** quiet and ordered. Ruled lines, numbers lined up, plans shown with the price aligned on one line, key facts in a two-column table (label, value).
- **Case studies:** the title leads, with the result line under it in the accent, figures in tabular numerals.

## Checks

Checks 1 to 4 are "Always" and hold whatever the owner chose. The rest check the defaults: when the owner's choice overrides one, the check is skipped for that point and AGENT_LOG.md names the choice.

1. Body text, large text and the accent meet the contrast rules above on every page.
2. A second color, when there is one, pairs with the accent as "Color pairing" says.
3. At 390 wide no page scrolls sideways, and every button and link is at least 44 px tall.
4. The hero has the owner's photo or is type-only; there is no empty image box and no image the owner did not supply. Every element from a sample content file shows a "Sample" label, and the label's box does not overlap the content.
5. Every owner choice in the brief's `look.owner_choices` is on the site, or is listed in AGENT_LOG.md under "Owner choices adjusted" with the reason.
6. No `box-shadow` other than `none`, and no gradient (`linear-gradient`, `radial-gradient`, `conic-gradient`) in any computed style on any page.
7. The fonts used for each role are the owner's, or the direction's defaults; at most three families unless the owner chose more.
8. On case study and playbook pages at 1440 wide, the body text's line length is between 60 and 80 characters.
9. The navigation lists exactly the pages that are on; no page links to a page that is off.
10. Work, Plans and the playbook steps follow the layout by count above, for the counts in the content.
11. Precise only: the square motif (`data-motif`) appears in the hero and in at least two other home page sections; at most one solid accent block per page; at least two heading sizes on the home page with a ratio of at least 1.5; at least one section with a wide and a narrow column at 1440; on Work cards and case study pages the result comes before the title.
12. Editorial and Ledger only: no section or card has the accent as its background.
