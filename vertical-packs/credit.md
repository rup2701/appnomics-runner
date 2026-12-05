# Footer credit: Powered by Appnomics

Every site built from every pack carries one small credit at the very bottom of its footer. It is copied into each run as `specs/credit.md`.

- **Exactly:** a link that says `Powered by Appnomics`, nothing more, to `https://appnomics.dev`, opening in a new tab:
  `<a href="https://appnomics.dev" target="_blank" rel="noopener" data-credit data-microcopy>Powered by Appnomics</a>`
- **Where:** the last line of the footer, below the copyright line, on every page (it lives in the shared footer). On its own line or at the far end of the copyright row.
- **How it looks:** quiet. The footer's smallest label size, the soft text color, normal weight, no logo, no icon, no accent color, no underline until hover. It must never compete with the company's own footer, and it meets the same contrast rules as the rest of the footer.
- **Never** add a location, a slogan or any other words to it ("built in California" belongs on appnomics.dev, not on a customer's site: a visitor could read it as a fact about the company).
- **Off:** when the brief has `"credit": false`, leave it out. When the owner asks for it to be removed in a change, remove it and set `"credit": false` in `specs/brief.json`, so the checks know it is off on purpose. Nothing else changes.
