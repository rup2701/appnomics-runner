# Look: what differs from the consulting look

Read `specs/look-base.md` first (the consulting pack's look rules, copied into this run) and `specs/taste.md` (the moves we have liked, with reasons). They hold for this site: the Always rules, owner choices first, color pairing, flat (no gradients, no shadows), text width, articles, header layouts, one button style, motion, fonts and the flair rule. Where look-base.md talks about a person, read "the company"; where it talks about case studies, the playbook or plans, read offerings, sections and partners. This file says only what is different.

## The values

`specs/look.json` holds this look's values: the colors (background, text, soft text, hairline, band, and the accent used only when the owner gave none), the fonts and heading weight, the frame and the section spacing. Use them exactly. This file gives the reasons. The Builder's style tile is drawn from the same file, so the tile and the build start from the same look. An owner's adjustments come in the brief (`look.accent`, `look.fonts`, `look.owner_choices`) as changes on top of these values, and win as usual. `look.fonts` names fonts from the look library for display, headings, labels and body, often kept from the company's current site; a font it names replaces the direction's for that role (Satoshi loads from Fontshare, the others from Google Fonts). `look.site_brand` records what the current site uses (fonts, accent, a dark background): a fact, not an instruction; follow `look.fonts` and `look.accent`. A site that was dark is built light for now unless the brief asks otherwise.

- **Colors:** a near-white background (`paper`), near-black text (`ink`) and a softer text color (`inkSoft`), a hairline (`rule`) between plain sections, and a very light neutral `band` behind one or two sections (never the accent). The accent is the owner's brand color; `defaultAccent` only when they gave none.
- **Fonts:** Editorial, as look-base.md says: display and headings in Fraunces at weight 600, labels and body in Inter.

## The page frame

- **A company site sits in a narrower frame than a consulting site:** at most **1340 px** wide and centered, with side padding of 24 px on a phone and 40 px from 768 px wide, inside the 1340 (so content is at most 1260 px). The header, the footer and every section use the same frame; a full-width band (a background color behind a section) runs edge to edge while its content stays in the frame.
- This replaces look-base.md's 1440 frame for company sites only; the consulting pack keeps 1440. Wherever look-base.md checks the frame at 1920 and 2560, check for 1340 here.
- Why: a company site reads as one organization speaking, so a tighter measure keeps it calm and contained; a person-led consulting site uses the width for its editorial scale. Whitecube (the first company build) was tried at 1440, 1240 and 1340; the owner chose 1340 as the in-between: 1240 made the hero too small, and the wide 1440 was close but 1340 worked better.

## Section spacing

- **Every content section has 8rem (128 px) of padding above and below from 768 px wide.** On a phone, use 4rem to 6rem (64 to 96 px). The first section under the header on a page measures its space from the header and may use less.
- Full-width color bands use the same padding inside the band, so the rhythm down the page stays even whether a section has a background or not.
- This is the default; an owner choice in the brief wins as usual. Whitecube was tried at 10rem on its home sections and the owner set 8rem as the default for company sites.

## Direction

- **Each company gets one of three directions**, named in the brief's `look.direction`: **Editorial** (Fraunces display and headings, Inter labels and body, accent used sparingly; a good magazine), **Precise** (Inter display and headings, Space Grotesk labels, Inter body, one confident accent block; a well-made engineering document) or **Ledger** (Inter throughout with tabular numerals, accent sparingly; a well-kept set of books). Their fonts and attitudes are in look-base.md and their values in `specs/look.json` (`directions`). Use the one the brief names; Editorial when it names none.
- The Builder picks the direction from what the owner said (their visual answer, their tone, what the company does) and shows it on the style tile before the build, so two companies do not start from the same look. The owner's visual words, icon style and the sites they admire come in the brief's onboarding (`visual`, `icons`, `inspiration`, see content.md): let them steer the moves the direction leans on. An owner choice in `look.owner_choices` wins as usual.
- The site should feel like an established, approachable small company: senior, calm, warm enough for the people it serves. It should not look like a corporate firm, a SaaS landing page or a website-builder template. `onboarding.tone` and `onboarding.vertical` say more about this company; let them steer type contrast, density and how much air each section has.

## Color

- The accent is `look.accent`, the company's brand color (an owner choice). Check it against the background and against white text: when it fails 3:1 as an accent, or 4.5:1 for body text on it, use the same hue darker and log it under "Owner choices adjusted".
- Body text is a near-black neutral; the background is white or a near-white neutral. One accent; at most one section per page filled with it (Editorial: none, unless the owner chose it).

## Images

- Only pictures listed in `content.images` with `use: true`: the owner's own, or stock the owner chose (shown with its credit, see contract.md). Never a placeholder box, an avatar, a monogram or initials. Partners are their names set in type.
- **Section pictures** (stock or the owner's): flat, no shadow or frame, full width of their column, and **always shown whole**: at their own shape (`height: auto`), or inside a steady frame (3:2 or 16:9) with `object-fit: contain` on a quiet background, never `object-fit: cover`. Many are app screens, mockups and logo strips, and cropping cuts off their edges (content.md, images). The only exception is a photo the design uses on purpose as a background behind text. A stock picture's credit sits in small label type right under it. They support the words beside them; text never sits on top of a picture, except that background.
- **Team photos:** a leader's portrait sits beside or above their bio at a modest size (it supports the words, it does not lead the page). Wider team photos are small and all the same size and shape, square or a gentle 4:5, flat (no shadow, no frame, no rounded card), with the name, role and bio under each. A group heading (a city, a department) starts each group. Many people lay out by count with no orphan row: two to four across on desktop, one or two on a phone.
- **Right-sized pictures.** Every picture is shown through `next/image` with a `sizes` attribute that matches its column at each width (for example two per row: `(min-width: 768px) 50vw, 100vw`), so each device downloads a version close to the size it shows, with `width` and `height` from the file (or `fill` in a sized frame) so nothing shifts. The first picture a visitor sees without scrolling (the hero, when it has one) gets `priority`: preloaded, high priority, never lazy. Every other picture loads lazily, and nothing else is preloaded (not a footer logo). The full-screen gallery view opens the largest saved version, not the small one. Why: on General Creative Services (Dec 7) the full-size pictures held mobile LCP at 4.0 s and PageSpeed flagged a 2400 px drawing shown at 554 px; right-sized pictures and the hero preload brought mobile to 97.
- Small photos copied out of an old slide are soft: never show them larger than about 160 px.
- **Galleries open full screen.** Where the site shows the owner's pictures of their work as a gallery (a gallery page, a grid of project pictures), a click or Enter on a picture opens it full screen, whole (`object-fit: contain`) on a dark backdrop, at the largest saved version of that picture (its `file` in `content.images`; never one fetched from elsewhere). Next and previous buttons and the left and right arrow keys move through that gallery's pictures in order; Escape, a close button and a click on the backdrop close it, and focus goes back to the picture that opened it. Its alt text is shown as a short caption when there is one. While open, focus stays inside it and the page behind does not scroll. On a phone, swipe moves too. It opens only on the visitor's click, never on its own, with no slideshow timer. Single section pictures (beside text) do not open; only galleries. Why: an architecture practice's drawings (General Creative Services, Dec 5) need to be seen whole and large, and the build added next and previous unasked, which the owner loved.
- Where there are few or no pictures, type, rules, space and the accent carry the design. This is where the site must look designed: a large, confident hero; section scale that changes; ruled lists and spec tables where they fit.

## Making it designed, not templated

- **Flair:** one or two signature pieces, each in the hero and at least two other sections (look-base.md, Making it theirs).
- **Section scale varies:** neighbouring sections change shape, size and density. No three sections in a row share a composition, and no two neighbours are the same row of cards. This holds even when the source set them all as cards (content.md, "Variety on a page wins over the hints").
- **Use the width:** a narrow label column beside a wide content column, a ruled list of offerings or partners with the name large on the left and the text on the right, a two-column fact table for contact details and hours.
- **Names as typography:** partner and team names are the design element where a logo or photo would be. Set them large in the display face, with the text beside or under them.
- **Long bios read as articles:** full width of the reading column, generous line height, on the page that holds the team.

## Checks

The checks in look-base.md apply, with these changes:

- Check 4 becomes: every image is a `file` from `content.images` with `use: true`, its alt text is that image's `alt`, there is no empty image box, and no element shows a Sample label.
- Checks 8 and 10 apply to the page that holds long text (bios, sections) and to offerings, partners and people with one item and with eight.
- Checks 9 and 12 apply to the pages and blocks this pack has.
- Added: the company check (`src/company-check.ts`) passes on every built page: every sentence comes from the content or the source, every other piece is marked `data-microcopy` and short, no block in `blocks.off` appears, and every number is in the content.
