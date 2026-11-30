# Look: how a consulting site looks and how it is checked

The site must look as senior as the person. Text is the main event: case studies and the playbook are read, not skimmed, so type and space matter more than decoration. The brief names one of three directions (below); `direction.json` holds the same list for code, and a test fails if the two differ.

## Rules for every direction

- **Light only.** No dark mode in this version. Text on the background meets WCAG AA (4.5:1 for body text, 3:1 for large text and for the accent against the background).
- **Flat.** No gradients and no shadows anywhere: not on cards, buttons, images or the header. Depth comes from fills, hairlines (1 px rules or borders) and space.
- **One accent color**, from the brief. How much of it is used is set by the direction.
- **Space.** Sections are separated by at least 96 px on desktop and 64 px on a phone. Content is at most 1200 px wide, with at least 24 px side margins on a phone.
- **Articles.** Case study pages and the playbook use an article layout: body text 18 to 20 px with a line height of at least 1.6, a line length of 65 to 75 characters, headings with clear space above. No table of contents in this version. Nothing sits beside the text on desktop.
- **The hero** has two kinds. **Portrait**: the owner's photo beside the name, role and promise on desktop and above them on a phone, only when the owner supplied a photo. **Type only**: the name and promise large, with who they help under them, when there is no photo. Never a placeholder box or a stock face.
- **Samples** carry a small "Sample" label, in the flow of the content and never over it.
- **Icons**, when used, are lucide outline icons with no box behind them.
- **Motion** is limited to hover and focus states (150 to 200 ms). Nothing moves on scroll. `prefers-reduced-motion` turns all of it off.

## Layout by count

- **Work:** 1 case study is one wide card; 2 or 3 are equal cards in a row; 4 or more put the first as a wide featured card, then the rest in a grid of 2 or 3 columns.
- **Plans:** 1 to 3 plans are side-by-side cards; 4 or more are a list, one plan per row. "On request" is set in the same size and weight as a price.
- **Playbook steps:** up to 5 steps are a track, numbered, side by side on desktop; 6 or more are a numbered list. On a phone, always a list.
- **Outcomes on the home page:** shown as written, up to three. More than three in the content shows the first three.

## The three directions

### Editorial

For writing-led consultants, advisors and CEOs.

- **Type:** a serif for headings (Fraunces, weight 600), a sans for text (Inter). Headings in sentence case.
- **Accent:** sparingly: the main button, links and one marker under a key word in the hero. No accent fills on sections or cards.
- **Feel:** a good magazine. Hairline rules between sections, generous margins, pull quotes in the serif at a large size for "What the client said".
- **Case studies:** the title leads, with the result as a standfirst under it.

### Precise

For CTOs, AI and engineering consultants. Follows the sample page RP approved.

- **Type:** a grotesk for headings (Space Grotesk, weight 600), a sans for text (Inter), a mono for labels (JetBrains Mono), labels in capitals with letter spacing.
- **Fills and hairlines:** sections and cards are flat fills (the background, or a light neutral) separated by hairlines.
- **A solid accent block is allowed:** one section or one large card filled with the accent, with text that meets contrast on it. At most one per page.
- **The square motif:** solid squares in the accent or the text color, used as markers, bullets or a small grid of squares. It appears in the hero and in at least two other sections on the home page, each marked with `data-motif`.
- **Type scale changes between sections:** section headings do not all share one size. At least two clearly different heading sizes on the home page (the larger at least 1.5 times the smaller), so the page has rhythm.
- **One wide block beside a narrow one:** at least one section on the home page is split into a wide column and a narrow column (about two thirds and one third), for example the about text beside the key facts, or the outcomes beside a large label. On a phone they stack.
- **Results lead the case studies:** on the Work cards and at the top of each case study page, the result line comes first and largest, before the title.

### Ledger

For CFOs, finance and operations consultants.

- **Type:** a neutral sans for headings and text (Inter, headings weight 600), tabular numerals everywhere (`font-variant-numeric: tabular-nums`).
- **Accent:** sparingly: the main button, links and the result figures. No accent fills on sections or cards.
- **Feel:** quiet and ordered. Ruled lines, numbers lined up, plans shown with the price aligned on one line, key facts in a two-column table (label, value).
- **Case studies:** the title leads, with the result line under it in the accent, figures in tabular numerals.

## Checks

1. No `box-shadow` other than `none`, and no gradient (`linear-gradient`, `radial-gradient`, `conic-gradient`) in any computed style on any page.
2. Body text and the accent meet the contrast rules above on every page.
3. The site has no dark mode: no `prefers-color-scheme: dark` styles.
4. On case study and playbook pages at 1440 wide, the body text's line length is between 60 and 80 characters.
5. No table of contents on article pages.
6. The hero has the owner's photo or is type-only; there is no empty image box and no image the owner did not supply.
7. Every element from a sample content file shows a "Sample" label, and the label's box does not overlap the content.
8. The navigation lists exactly the pages that are on; no page links to a page that is off.
9. Work, Plans and the playbook steps follow the layout by count above, for the counts in the content.
10. Precise only: the square motif (`data-motif`) appears in the hero and in at least two other home page sections; at most one solid accent block per page; at least two heading sizes on the home page with a ratio of at least 1.5; at least one section with a wide and a narrow column at 1440; on Work cards and case study pages the result comes before the title.
11. Editorial and Ledger only: no section or card has the accent as its background.
12. At 390 wide no page scrolls sideways, and every button and link is at least 44 px tall.
