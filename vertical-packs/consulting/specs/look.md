# Look: how a consulting site looks and how it is checked

The site must look as senior as the person, and like them, not like a template and not like a corporate firm. Text is the main event: case studies and the playbook are read, not skimmed, so type and space matter more than decoration.

This file has four kinds of guidance, and they are worded differently on purpose:

- **Must** (the Always rules and the checks): these protect visitors and owners and are tested.
- **The owner's choices**: what the owner asked for. They win over everything except Always.
- **The intent**: what this site should feel like and should not look like, from the interview (the brief's `look`). It decides the design for this person.
- **Taste** (`specs/taste.md`, and the directions below): what we have liked before and why. It informs choices; it never requires a shape. Two consultants with different intents should get clearly different sites.

## The owner's choices come first

Three kinds of rule, in this order:

1. **Always.** A small set of rules that protect the visitor and the owner. They hold whatever is asked:
   - Text meets WCAG AA contrast (4.5:1 for body text, 3:1 for large text, and 3:1 for the accent against the background it sits on).
   - Colors work together (see "Color pairing" below).
   - The honesty rules in `contract.md`: no made-up clients, quotes, numbers or photos.
   - Every button and link is at least 44 px tall, and no page scrolls sideways on a phone.
2. **The owner's choices.** Anything the owner asked for in the interview or later through Scout: fonts, colors, the feel, a site they like, a layout they want. These are recorded in the brief with the owner's own words (`look.owner_choices`, see `brief.example.json`) and they win over the intent, the direction and taste.
3. **The intent, the direction and taste.** Whatever the owner did not choose comes from the intent, the direction the design brief picked, and `specs/taste.md`, in that order.

**Never reject a choice.** When an owner's choice would break an "Always" rule, use the nearest version that keeps it (the same hue a shade darker to pass contrast, the nearest color that pairs) and say so in plain words: what they asked, what was used and why. Record it in AGENT_LOG.md under "Owner choices adjusted". Never drop a choice silently and never refuse it.

**Not in this version** is different from a rule: dark mode and a table of contents on articles are not built yet. When an owner asks for one, say it is not in this version yet, and record the request in AGENT_LOG.md under "Asked for, not in this version".

## Color pairing

- The background is light in this version (white or a near-white neutral). Text is a near-black neutral.
- The accent is the owner's color when they gave one; otherwise choose one that fits the intent. If it fails 3:1 against the background, it is darkened in the same hue until it passes.
- A second color is allowed when the owner asks for one. It must pair with the accent on the color wheel: analogous (within 30 degrees of hue), complementary (180 degrees, plus or minus 15), split complementary (150 or 210, plus or minus 15) or triadic (120 or 240, plus or minus 15). Neutrals (low saturation) pair with anything. A second color that does not pair is moved to the nearest hue that does, and the owner is told.
- Colors from the owner's logo or existing site count as the owner's choice.

## Defaults for every site

These are about reading comfort and honesty, so they hold unless the owner asks for something else.

- **Flat.** No gradients and no shadows: not on cards, buttons, images or the header. Depth comes from fills, hairlines (1 px rules or borders) and space.
- **Right-sized pictures.** Every picture is shown through `next/image` with a `sizes` attribute that matches its column at each width (for example two per row: `(min-width: 768px) 50vw, 100vw`), so each device downloads a version close to the size it shows, with `width` and `height` from the file (or `fill` in a sized frame) so nothing shifts. The first picture a visitor sees without scrolling (the hero, when it has one) gets `priority`: preloaded, high priority, never lazy. Every other picture loads lazily, and nothing else is preloaded (not a footer logo). The full-screen gallery view opens the largest saved version, not the small one. Why: on General Creative Services (Dec 7) the full-size pictures held mobile LCP at 4.0 s and PageSpeed flagged a 2400 px drawing shown at 554 px; right-sized pictures and the hero preload brought mobile to 97.
- **One accent color.**
- **The page frame** is at most 1440 px wide and centered, with side padding of 24 px on a phone and 40 px from 768 px wide, inside the 1440 (so content is at most 1360 px). The header, the footer and every section use the same frame. Person-led sites use the width: see taste.md.
- **Space.** Sections breathe: every content section has 8rem (128 px) of padding above and below from 768 px wide, the same on wide screens, and 4rem to 6rem (64 to 96 px) on a phone. Full-width color bands use the same padding inside the band, so the rhythm down the page stays even. The first section under the header on a page measures its space from the header and may use less. This is the same as the company pack; an owner choice in the brief wins as usual. See "Generous section padding" in taste.md.
- **Neighbouring sections are told apart**, so the space reads as rhythm and not as emptiness: a 1 px hairline between plain sections, and one or two sections on a very light neutral band (never the accent color), full width with the content still in the frame. A band has no hairline beside it. See taste.md.
- **Text width.** Running text (Markdown bodies, the about, notes) is at most about 70 characters a line at any font size, however wide the frame.
- **Articles.** Case study pages, the playbook and posts use an article layout: body text 18 to 20 px with a line height of at least 1.6, a line length of 65 to 75 characters, headings with clear space above. Nothing sits beside the text on desktop.
- **The header** is one of two layouts, chosen from the intent or by the owner. **Split**: the name on the left, the links and the main button on the right. **Centered**: three columns, the name on the left, the links centered on the page, the main button on the right. On a phone both collapse to the name and a menu button.
- **Buttons** use one style everywhere on the site (the main button in the header, hero and closing, plan buttons, the contact form, the Read links on posts, the not-found links), chosen from the intent or by the owner. **Solid**: filled with the accent, white text. **Outline**: transparent background, a 2 px solid border and text in the main text color, in normal case (not capitals). On hover and keyboard focus an outline button fills with the main text color and its text turns white, and the focus outline still shows. On an accent block the border and text are white. Both styles are at least 44 px tall. A disabled button (the form with no form link) keeps its style with faded text and border, a not-allowed cursor and no hover fill.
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

**Fraunces is loaded as the variable font with its three axes**, or its headings come out in the sharp display cut: with next/font/google, `Fraunces({ subsets: ['latin'], display: 'swap', axes: ['opsz', 'SOFT', 'WONK'] })`, with no fixed `weight` list (the axes exist only on the variable font; the heading weight, 600, is set in CSS). Headings start at `font-variation-settings: 'SOFT' 50, 'WONK' 1`, and the optical size follows the type size by itself: warm without being playful, as the owner chose on Whitecube (Dec 1); opsz alone was too sharp and SOFT 100 too playful. An owner choice wins (SOFT 0 sharper, up to 100 softer).

## Any count lays out cleanly

Pages lay out any number of case studies, plans, steps, outcomes and posts without an orphan row, an empty box or a squeezed card. How is a design choice: a featured first item, a ruled list, a grid or a track can all work. The home page shows at most three outcomes and the first three posts; the full pages show everything.

## Making it theirs

This is where the site stops being a template.

1. **Start from the intent.** Read the brief's `look`: `should_feel`, `should_not_look_like`, `feel_in_owner_words`, the personality, the role and the sites they like. Every choice below should be explainable from these.
2. **Choose each home section's composition from the intent and the content.** Use `specs/taste.md` for what has worked and why, never as a list to copy. A move that suits a calm technical advisor may be wrong for a warm, people-first CEO coach.
3. **Pick one or two signature pieces (flair)** that say something about this person, and repeat each in at least three places, so it reads as a signature and not an accident. Never more than two, and no third decorative idea competing with them. The owner may name their own (an owner choice with the part `flair`).
4. **Vary the rhythm.** Neighbouring sections should not all share one composition: a page of identical card rows is the cookie-cutter look this pack exists to avoid.
5. **Write down why.** Add a section to AGENT_LOG.md headed "Design choices": the intent in one line, the signature pieces and where they appear, each home section's composition and why it fits this person, and how the site avoids what it should not look like.

## The three directions

Starting points the design brief picks from what the owner said about the feel of the site, their role and the sites they like. A direction sets default fonts and an attitude; it leans on certain moves but requires none of them. Any part of it gives way to the owner's choices and the intent.

### Editorial

For writing-led consultants, advisors and CEOs.

- **Fonts:** display Fraunces (weight 600), headings Fraunces (weight 600), labels Inter, body Inter. Headings in sentence case.
- **Accent:** sparingly: the main button, links and a marker or two. No accent fills on sections or cards.
- **Feel:** a good magazine.
- **Leans on:** hairline rules, generous margins, large pull quotes, titles before results.

### Precise

For CTOs, AI and engineering consultants. Grew from the sample page RP approved.

- **Fonts:** display Inter (weight 600), headings Inter (weight 600), labels Space Grotesk, body Inter.
- **Accent:** used with confidence in one place. A solid accent block is allowed: one section or one large card filled with the accent, with text that meets contrast on it.
- **Feel:** a well-made engineering document: exact, calm, structured.
- **Leans on:** flat fills and hairlines, big jumps in type size, a wide block beside a narrow one, results lead the case studies, square markers.

### Ledger

For CFOs, finance and operations consultants.

- **Fonts:** display Inter (weight 600), headings Inter (weight 600), labels Inter, body Inter. Tabular numerals everywhere (`font-variant-numeric: tabular-nums`).
- **Accent:** sparingly: the main button, links and the result figures. No accent fills on sections or cards.
- **Feel:** quiet and ordered, like a well-kept set of books.
- **Leans on:** ruled lines, numbers lined up, prices on one line, key facts in a two-column table, titles before results.

## Checks

Checks 1 to 4 are "Always" and hold whatever the owner chose. The rest check outcomes, not shapes: when the owner's choice overrides one, the check is skipped for that point and AGENT_LOG.md names the choice. No check requires a particular composition.

1. Body text, large text and the accent meet the contrast rules above on every page.
2. A second color, when there is one, pairs with the accent as "Color pairing" says.
3. At 390 wide no page scrolls sideways, and every button and link is at least 44 px tall.
4. The hero has the owner's photo or is type-only; there is no empty image box and no image the owner did not supply. Every element from a sample content file shows a "Sample" label, and the label's box does not overlap the content.
5. Every owner choice in the brief's `look.owner_choices` is on the site, or is listed in AGENT_LOG.md under "Owner choices adjusted" with the reason.
6. No `box-shadow` other than `none`, and no gradient (`linear-gradient`, `radial-gradient`, `conic-gradient`) in any computed style on any page.
7. The fonts used for each role are the owner's, or the direction's defaults; at most three families unless the owner chose more.
8. On case study, playbook and post pages at 1440 wide, the body text's line length is between 60 and 80 characters.
9. The navigation lists exactly the pages that are on; no page links to a page that is off.
10. With the counts in the content, and with one item and with eight, Work, Plans, the playbook steps and Writing have no orphan row, no empty box and no overflow.
11. One largest headline per screen, and the home page's section headings do not all share one size.
12. At most one section or card per page has the accent as its background; in Editorial and Ledger none does, unless the owner chose it.
13. At 1920 and 2560 wide the header, footer and sections sit in a frame at most 1440 px wide, centered; side padding is 24 px at 390 and 40 px from 768.
14. The header follows its chosen layout at 1440 (for Centered, the links' center is within a few pixels of the page's center) and collapses to a menu button at 390.
15. Every button uses the one chosen style; for Outline, the computed background is transparent, the border is 2 px solid in the text color, `text-transform` is none, and hover and keyboard focus fill it.
16. AGENT_LOG.md has a "Design choices" section that covers the intent, every home section's composition and why, and the signature pieces; there are at most two signature pieces and each appears in at least three places.
17. No three home sections in a row share the same composition.
