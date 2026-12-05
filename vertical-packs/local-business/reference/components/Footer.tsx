import { footerColumns, type Content } from "../lib/content";

/** FooterRestaurant01: Contact, Hours and Follow columns on a light surface. A column with nothing in it is not drawn. */
/** credit: the Powered by Appnomics line (specs/credit.md); false only when the brief turns it off. */
export function Footer({ c, year, credit = true }: { c: Content; year: number; credit?: boolean }) {
  return (
    <footer className="rb-foot" id="contact">
      <div className="rb-container">
        <div className="rb-foot-cols">
          {footerColumns(c).map((col) => (
            <div key={col.title}>
              <h3>{col.title}</h3>
              {col.lines.map((l) => (l.href ? <a key={l.text} href={l.href} {...(l.href.startsWith("https://") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{l.text}</a> : <p key={l.text}>{l.text}</p>))}
            </div>
          ))}
        </div>
        <div className="rb-foot-bottom">
          <p>© {year} {c.name}</p>
          {credit && <p className="rb-foot-credit"><a href="https://appnomics.dev" target="_blank" rel="noopener" data-credit data-microcopy>Powered by Appnomics</a></p>}
        </div>
      </div>
    </footer>
  );
}
