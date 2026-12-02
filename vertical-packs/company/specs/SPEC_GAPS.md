# Open points in the company pack

These are known gaps, not mistakes. The builder records its own choices in AGENT_LOG.md.

| # | Gap | Default in this version |
| --- | --- | --- |
| 1 | An interview | None. The brief comes from the company's site and a few onboarding inputs. After the build, Scout lists what it could not find and offers to add it as a normal change. |
| 2 | Images | Only the owner's own, listed in `content.images` with `use: true`. The files are prepared before the build (downloaded, cropped from an old slide) and put in the app's `public/`; the mapper does not yet pick or crop them by itself, and does not match a photo to a person. Stock pictures are never used. |
| 3 | Forms | None. Email links. A hosted form link and the Appnomics form service are later (PARKING_LOT.md). |
| 4 | Dark mode, more directions | Light only, Editorial by default. A warmer direction is judged from builds first. |
| 5 | Multiple languages | English only. |
| 6 | Legal pages, cookie notice | Not written by the builder. The site sets no cookies. |
| 7 | Testimonials, results, client logos | Only real items from the source or the owner; none are ever samples. |
| 8 | Taste across packs | `taste.md` is copied from the consulting pack into each run. A shared folder is a separate change. |
