# Look: how the site should feel and how to check it

Read this after contract.md. The brief says what the site says; this file says how it should look.

There are three tiers. **Always** rules hold on every site. **The owner's choices** (`look` in the brief, first of all `owner_choices`) come next and win over the taste below. **Taste** is what usually works and why: use it to decide, not as a shape to copy. Two owners from this pack should get two sites that clearly differ.

## Always

- **Contrast:** 4.5:1 for text, 3:1 for large text and for the edges of form fields and buttons. A soft accent (a pale green, a pastel) usually fails behind white text and as text on white. Keep the owner's color for surfaces, shapes and highlights, and use a darker shade of the same hue for buttons and links. Record both hex values.
- **Touch:** buttons, links in a list and form fields are at least 44px tall, with a visible focus ring and a working state.
- **One accent hue**, everything else neutral. Color roles as CSS variables in one place; components use roles, never raw hex.
- **Two fonts at most**, with `next/font`.
- **Text is never part of an image.** Line length 60 to 75 characters. Headlines wrap to at most three lines on a phone.
- **Form text is 16px or more**, so a phone does not zoom in.
- **Icons** from `lucide-react`, one stroke width. No emoji as icons.
- **Motion** is quiet, and there is none when the visitor prefers reduced motion.
- **Honest pictures:** no stock or generated pictures of people, their work, animals, food or places. No drawing that could be taken for the owner.

## Taste: a person, not a company

- **Lead with the person.** These sites win on trust, and trust comes from someone real. Let the about text have room and its own moment on the page. A two-line about text set large, like something they said, feels more human than a small box of text.
- **The services are the heart of the page.** With one to three services, give each one real space, with its limits and price easy to compare. Avoid thin, identical cards with an icon on top: they look like software. Limits are facts a visitor decides on, so show them as short, plain lines, not fine print.
- **The form is the shop counter.** It deserves the most care on the page: a clear heading, what happens next, few questions, big fields, helpful labels. Group the questions about the job before the ones about the customer. Put "what happens next" beside or above it, so nobody wonders.
- **Variety down the page.** No two neighboring sections have the same shape.
- **Fonts follow the feel the owner agreed to.** "Rounded and easy to read" may be Nunito or Figtree; "a soft serif" may be Fraunces with the axes `opsz`, `SOFT` 50 and `WONK` 1 loaded as the variable font. Choose for this business and say why.
- **Warm neutrals** (a hint of the accent's warmth in the background) feel more like a home business than pure white and gray.
- **Room:** section padding of 8rem top and bottom from 768px, 4 to 6rem on a phone. Section headings share one size; a heading in a narrow side column is a step smaller.

## When there are no photos

Most owners start with none, so the first version must look finished without them.

- Never an empty box, a gray placeholder, or "photo coming soon" where a visitor can see it.
- Let type, color and space carry the page. One simple, abstract motif drawn in SVG from the business (a winding path for walks, a table edge for a cook) can give it character. Used once or twice and quietly, it is a signature; repeated everywhere, it is wallpaper.
- Each block with a photo slot has two designed states, with and without. Adding a photo in the owner area must look as good as leaving it out.

## The owner area

Calm, plain and made for a phone held in one hand. Same fonts and colors as the site, less decoration. What is new comes first and looks new. Each step is a clear button with the brief's word on it.

## Checks to run before you finish

Test outcomes, not shapes. Read expected words from the database or the brief, never typed into a check.

1. At 375 by 667 and at 1440 by 900, the headline and the main button are visible without scrolling.
2. At 360, 375 and 768 wide, no page has horizontal scroll, the owner area included.
3. Body text, muted text, button text, links and form labels meet the contrast rule, computed from computed styles.
4. Buttons and form fields are at least 44px tall at 375 wide, and form text is at least 16px.
5. With no photos, the page has no broken image, no empty box and no placeholder text.
6. With a photo in every slot, checks 1 to 3 still pass.
7. In any one screen there is one largest headline.
8. Every image has alt text, or `alt=""` for decoration.
9. No orphan card on the last row of a grid.

In AGENT_LOG.md under "Decisions on ambiguous points", list the fonts, the accent and its darker shade, the motif, and what makes this site different from another one built with this pack.
