import { useState } from "react";
import { useAppNav } from "@/hooks/useAppNav";
import BurgerMenu from "@/components/BurgerMenu";
import "./MobileAccountHeader.css";

const P = "/figma/account/";

/**
 * Mobile account-area header (Figma 10059:19318 and the "Account / …" pages):
 * back arrow + title on the left; on the right either the bell + burger menu
 * (`right="menu"`, default) or a close ✕ (`right="close"`) — follow the frame.
 */
export default function MobileAccountHeader({
  title,
  suffix,
  onBack,
  right = "menu",
  onClose,
}: {
  /** e.g. "Account", "Account / Wallet", "My Bookings / WON457896" */
  title: string;
  /** Trailing part shown in 14px medium (e.g. the booking ref "WON457896"). */
  suffix?: string;
  /** Defaults to the Account page (/profile). */
  onBack?: () => void;
  right?: "menu" | "close" | "none";
  /** Close action for `right="close"` (defaults to onBack). */
  onClose?: () => void;
}) {
  const nav = useAppNav();
  const [menuOpen, setMenuOpen] = useState(false);
  const back = onBack ?? (() => nav.push("/profile"));

  return (
    <>
      <header className="mah">
        <button className="mah-left" type="button" onClick={back} aria-label="Go back">
          <img src={`${P}icon-arrow-back.svg`} width={24} height={24} alt="" aria-hidden />
          <span className="mah-title">
            {title}
            {suffix && <span className="mah-suffix"> {suffix}</span>}
          </span>
        </button>
        {right === "menu" && (
          <div className="mah-right">
            <button className="mah-bell" type="button" aria-label="Notifications" onClick={() => nav.push("/notifications")}>
              <img src={`${P}icon-bell.svg`} width={36} height={36} alt="" aria-hidden />
            </button>
            <button className="mah-burger" type="button" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
              <img src={`${P}icon-burger.svg`} width={33} height={18} alt="" aria-hidden />
            </button>
          </div>
        )}
        {right === "close" && (
          <button className="mah-close" type="button" aria-label="Close" onClick={onClose ?? back}>
            {/* 30px close from the design system (Figma icon-close) */}
            <img src="/figma/co-traveller-modal/icon-close.svg" width={30} height={30} alt="" aria-hidden />
          </button>
        )}
      </header>
      {right === "menu" && <BurgerMenu isOpen={menuOpen} onClose={() => setMenuOpen(false)} />}
    </>
  );
}
