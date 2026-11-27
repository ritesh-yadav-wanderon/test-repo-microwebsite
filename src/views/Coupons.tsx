import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAppNav } from "@/hooks/useAppNav";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import PageSkeleton from "@/components/Skeleton";
import EndMark from "@/components/ui/EndMark";
import MobileAccountHeader from "@/components/MobileAccountHeader";
import { ProfileHeader, ProfileRail, AccountBreadcrumbs } from "@/components/desktop/DesktopProfile";
import "@/components/desktop/DesktopProfile.css";
import "./Coupons.css";

const C = "/figma/coupons/";
const M = "/figma/m-account-1/";

type CouponStatus = "available" | "used" | "expired";

interface Coupon {
  id: string;
  status: CouponStatus;
  /** Locked coupons render the "Unlock Now" card until revealed. */
  locked?: boolean;
  heading: string;
  offer: string;
  validity: string;
  code: string;
  terms: string;
}

/** Fixture data — Figma 6964:31696. */
const COUPONS: Coupon[] = [
  {
    id: "c1",
    status: "available",
    heading: "Welcome to the community",
    offer: "Extra 10% off on you first trip",
    validity: "21 August 2026 - 31 December 2026",
    code: "COUPON10",
    terms: "Min. order ₹25,000 · Valid till 31 Dec 2026 · T&C",
  },
  {
    id: "c2",
    status: "available",
    heading: "Welcome to the community",
    offer: "15% off on Domestic group trips",
    validity: "21 August 2026 - 31 December 2026",
    code: "DOMESTIC15",
    terms: "Min. order ₹25,000 · Valid till 31 Dec 2026 · T&C",
  },
  {
    id: "c3",
    status: "available",
    locked: true,
    heading: "Surprise reward",
    offer: "Flat ₹2,000 off on International trips",
    validity: "21 August 2026 - 31 December 2026",
    code: "WANDER2000",
    terms: "Min. order ₹60,000 · Valid till 31 Dec 2026 · T&C",
  },
  {
    id: "c4",
    status: "available",
    locked: true,
    heading: "Surprise reward",
    offer: "Extra 5% off on Weekend trips",
    validity: "21 August 2026 - 31 December 2026",
    code: "WEEKEND5",
    terms: "Min. order ₹8,000 · Valid till 31 Dec 2026 · T&C",
  },
  {
    id: "c5",
    status: "used",
    heading: "Festive offer",
    offer: "₹1,500 off on Group trips",
    validity: "01 March 2026 - 30 June 2026",
    code: "FESTIVE1500",
    terms: "Used on 14 May 2026 · Booking WO-482913",
  },
];

const TABS: { key: CouponStatus; label: string }[] = [
  { key: "available", label: "Available" },
  { key: "used", label: "Used" },
  { key: "expired", label: "Expired" },
];

const EMPTY_TEXT: Record<CouponStatus, string> = {
  available: "No coupons available right now.",
  used: "You haven't used any coupons yet.",
  expired: "No expired coupons.",
};

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

function CouponCard({
  c,
  copied,
  onCopy,
}: {
  c: Coupon;
  copied: boolean;
  onCopy: (c: Coupon) => void;
}) {
  const used = c.status !== "available";
  return (
    <article className={`cpn-card${used ? " cpn-card--used" : ""}`}>
      <img className="cpn-card-bg" src={`${C}ticket.svg`} alt="" aria-hidden />
      <div className="cpn-card-top">
        <div className="cpn-card-offer">
          <span className="cpn-card-icon">
            <img src={`${C}icon-percent.svg`} width={31} height={31} alt="" aria-hidden />
          </span>
          <div className="cpn-card-offer-text">
            <p className="cpn-card-heading">{c.heading}</p>
            <p className="cpn-card-desc">{c.offer}</p>
          </div>
        </div>
        <p className="cpn-card-valid">
          <span>Valid till: </span>
          <strong>{c.validity}</strong>
        </p>
      </div>
      <p className="cpn-card-label">
        {c.status === "used" ? "Used" : c.status === "expired" ? "Expired" : "Copy Code"}
      </p>
      <button
        type="button"
        className="cpn-card-code"
        onClick={() => onCopy(c)}
        disabled={used}
        aria-label={used ? `Coupon code ${c.code}` : `Copy coupon code ${c.code}`}
      >
        <img src={`${C}icon-copy.svg`} width={22} height={22} alt="" aria-hidden />
        <span>{c.code}</span>
        {copied && <span className="cpn-card-copied">Copied!</span>}
      </button>
      <p className="cpn-card-terms">{c.terms}</p>
    </article>
  );
}

function LockedCard({ onUnlock }: { onUnlock: () => void }) {
  return (
    <button type="button" className="cpn-locked" onClick={onUnlock} aria-label="Unlock coupon">
      <img className="cpn-locked-bg" src={`${C}ticket-locked.svg`} alt="" aria-hidden />
      <span className="cpn-locked-pattern" aria-hidden />
      <span className="cpn-locked-cta">
        <img src={`${C}gift-1.svg`} width={58} height={58} alt="" aria-hidden />
        <span>Unlock Now</span>
      </span>
    </button>
  );
}

/** Tab, unlock and copy state — shared by desktop and mobile. */
function useCouponsState() {
  const [tab, setTab] = useState<CouponStatus>("available");
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const count = (s: CouponStatus) => COUPONS.filter((c) => c.status === s).length;
  const visible = COUPONS.filter((c) => c.status === tab);

  const onCopy = async (c: Coupon) => {
    if (!(await copyText(c.code))) return;
    setCopiedId(c.id);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopiedId(null), 1800);
  };

  const unlock = (id: string) => setUnlocked((u) => [...u, id]);
  const isLocked = (c: Coupon) => !!c.locked && !unlocked.includes(c.id);

  return { tab, setTab, count, visible, copiedId, onCopy, unlock, isLocked };
}

/** Right-hand content of the Coupons page — Figma 6964:31609. */
function CouponsPanel() {
  const { tab, setTab, count, visible, copiedId, onCopy, unlock, isLocked } = useCouponsState();

  return (
    <div className="cpn-panel">
      <div className="cpn-heading">
        <h1 className="cpn-title">Coupons</h1>
        <p className="cpn-subtitle">Eligibility is checked again at checkout before the discount applies.</p>
      </div>

      <div className="cpn-chips" role="tablist" aria-label="Coupon status">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`cpn-chip${tab === t.key ? " cpn-chip--active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label} ({count(t.key)})
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="cpn-empty">{EMPTY_TEXT[tab]}</p>
      ) : (
        <div className="cpn-grid">
          {visible.map((c) =>
            isLocked(c) ? (
              <LockedCard key={c.id} onUnlock={() => unlock(c.id)} />
            ) : (
              <CouponCard key={c.id} c={c} copied={copiedId === c.id} onCopy={onCopy} />
            )
          )}
        </div>
      )}
    </div>
  );
}

/** Mobile coupon ticket — Figma 6763:16945. */
function CouponCardMobile({
  c,
  copied,
  onCopy,
}: {
  c: Coupon;
  copied: boolean;
  onCopy: (c: Coupon) => void;
}) {
  const used = c.status !== "available";
  return (
    <article className={`cpm-card${used ? " cpm-card--used" : ""}`}>
      <img className="cpm-card-bg" src={`${M}coupon-ticket.svg`} width={384} height={208} alt="" aria-hidden />
      <div className="cpm-card-top">
        <div className="cpm-card-offer">
          <span className="cpm-card-icon">
            <img src={`${M}coupon-percent.svg`} width={28} height={28} alt="" aria-hidden />
          </span>
          <div className="cpm-card-offer-text">
            <p className="cpm-card-heading">{c.heading}</p>
            <p className="cpm-card-desc">{c.offer}</p>
          </div>
        </div>
        <p className="cpm-card-valid">
          <span>Valid till: </span>
          <strong> {c.validity}</strong>
        </p>
      </div>
      <p className="cpm-card-label">
        {c.status === "used" ? "Used" : c.status === "expired" ? "Expired" : "Copy Code"}
      </p>
      <button
        type="button"
        className="cpm-card-code"
        onClick={() => onCopy(c)}
        disabled={used}
        aria-label={used ? `Coupon code ${c.code}` : `Copy coupon code ${c.code}`}
      >
        <img src={`${M}coupon-copy.svg`} width={20} height={20} alt="" aria-hidden />
        <span className="cpm-card-code-text">{c.code}</span>
        {copied && <span className="cpm-card-copied">Copied!</span>}
      </button>
    </article>
  );
}

/** Mobile locked "Unlock Now" ticket — Figma 6763:16969. */
function LockedCardMobile({ onUnlock }: { onUnlock: () => void }) {
  return (
    <button type="button" className="cpm-locked" onClick={onUnlock} aria-label="Unlock coupon">
      <img className="cpm-locked-bg" src={`${M}coupon-ticket-locked.svg`} width={384} height={239} alt="" aria-hidden />
      <span className="cpm-locked-pattern" aria-hidden />
      <span className="cpm-locked-cta">
        <img src={`${M}coupon-gift.svg`} width={61} height={61} alt="" aria-hidden />
        <span>Unlock Now</span>
      </span>
    </button>
  );
}

/** Mobile Coupons content — Figma 6763:16738. */
function CouponsMobile() {
  const { tab, setTab, count, visible, copiedId, onCopy, unlock, isLocked } = useCouponsState();

  return (
    <div className="cpm-body">
      <div className="cpm-chips" role="tablist" aria-label="Coupon status">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`cpm-chip${tab === t.key ? " cpm-chip--active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label} ({count(t.key)})
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="cpm-empty">{EMPTY_TEXT[tab]}</p>
      ) : (
        <div className="cpm-list">
          {visible.map((c) =>
            isLocked(c) ? (
              <LockedCardMobile key={c.id} onUnlock={() => unlock(c.id)} />
            ) : (
              <CouponCardMobile key={c.id} c={c} copied={copiedId === c.id} onCopy={onCopy} />
            )
          )}
        </div>
      )}

      <div className="cpm-end" aria-hidden>
        <img src="/figma/event/footer-heart.svg" width={40} height={40} alt="" />
        <p className="cpm-end-line cpm-end-line--medium">Life&rsquo;s a Trip,</p>
        <p className="cpm-end-line">Let&rsquo;s Make Yours Epic!</p>
      </div>
    </div>
  );
}

/** Coupons page (/coupons). Desktop: account shell + panel. Mobile: Figma 6763:16737. */
export default function Coupons() {
  const { isLoggedIn, authReady } = useAuth();
  const nav = useAppNav();
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (!authReady) return;
    if (!isLoggedIn) {
      window.dispatchEvent(
        new CustomEvent("wanderon:open-login", { detail: { redirectTo: "/coupons" } })
      );
      nav.replace("/");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isLoggedIn]);

  if (!authReady || !isLoggedIn) return <PageSkeleton variant="profile" />;

  if (isDesktop) {
    return (
      <div className="dpr cpn-page">
        <ProfileHeader />
        <div className="dpr-body">
          <ProfileRail />
          <div className="dpr-content">
            <AccountBreadcrumbs />
            <CouponsPanel />
            <EndMark variant="watermark" />
          </div>
        </div>
        <footer className="dpr-footer">
          <p>&copy; WANDERON EXPERIENCES PVT LTD, All rights reserved.</p>
        </footer>
      </div>
    );
  }

  return (
    <div className="cpm">
      <MobileAccountHeader title="Account / Coupons" right="close" />
      <CouponsMobile />
    </div>
  );
}
