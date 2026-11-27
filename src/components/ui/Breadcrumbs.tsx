import { Fragment } from "react";
import AppLink from "./AppLink";
import "./Breadcrumbs.css";

export interface Crumb {
  label: string;
  /** Omit for the current page (rendered as plain text). */
  to?: string;
}

/** "⌂ > Section > Current page" trail — same look as the desktop trip page
 *  (Figma 10948:66319). The home icon always links to "/". */
export default function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav className={`bcr${className ? ` ${className}` : ""}`} aria-label="Breadcrumb">
      <AppLink to="/" className="bcr-home" aria-label="Home">
        <img src="/figma/desktop-pdp/icon-home.svg" width={12} height={13} alt="" aria-hidden />
      </AppLink>
      {items.map((c, i) => {
        const last = i === items.length - 1;
        return (
          <Fragment key={`${c.label}-${i}`}>
            <span className="bcr-sep" aria-hidden>&gt;</span>
            {c.to && !last ? (
              <AppLink to={c.to} className="bcr-link">
                {c.label}
              </AppLink>
            ) : (
              <span className="bcr-current" aria-current={last ? "page" : undefined}>
                {c.label}
              </span>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}
