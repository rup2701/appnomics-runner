# Open points in the consulting pack

These are known gaps, not mistakes. The builder records its own choices in AGENT_LOG.md.

| # | Gap | Default in this version |
| --- | --- | --- |
| 1 | Dark mode | Not built. Light only. An owner who asks is told it is not in this version yet, and the request is logged. |
| 2 | A table of contents on long articles | Not built. |
| 3 | Receiving messages | Not built in the site. The contact form posts to a hosted form service the owner sets. |
| 4 | Booking | Not built. The main button opens the owner's booking link. |
| 5 | Payments | Not built. Engagements are agreed on a call. |
| 6 | A newsletter or CMS | Not built. Posts are content files (Writing); a post that lives on Substack or elsewhere is a link. Reading the owner's feed at build time is for later (PARKING_LOT.md). |
| 7 | An owner screen for editing | Not built on purpose. Words change through the content template; everything else through Scout. |
| 8 | Images in case studies and posts | Not built. Only the owner's photo is used. |
| 9 | Legal pages (privacy, terms) | Not written by the builder. |
| 10 | Visit analytics | Not built. |
| 11 | Custom domain | Not built. The site uses the address the host assigns, which the owner can change. |
| 12 | Multiple languages | Not built. |
| 13 | Samples for CFO, CEO and CSO | Only CTO samples in this version (`samples/cto.md`). Other roles start from the CTO samples until theirs are written. |
| 14 | Acceptance checks as executable tests | The `verification` arrays are prose. The builder writes the Playwright checks, one per edge. |
| 15 | Flair for Editorial and Ledger | Not set yet. Only Precise has default flair (the square motif and uppercase labels), because only pieces tried on a real build and approved enter the flair library. Until then Editorial and Ledger use the owner's flair or none. |
| 16 | Testimonials | Not built. Never with samples; parked with the owner's choice of placeholder or hidden (PARKING_LOT.md). |
