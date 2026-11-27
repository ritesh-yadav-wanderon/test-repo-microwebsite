import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAppNav } from "@/hooks/useAppNav";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import PageSkeleton from "@/components/Skeleton";
import EndMark from "@/components/ui/EndMark";
import MobileAccountHeader from "@/components/MobileAccountHeader";
import { ProfileHeader, ProfileRail, AccountBreadcrumbs } from "@/components/desktop/DesktopProfile";
import "@/components/desktop/DesktopProfile.css";
import "./Referrals.css";

const R = "/figma/referrals/";

interface ReferralReward {
  id: string;
  date: string;
  amount: number;
}

/** Fixture data — Figma 6964:32166. */
const REFERRAL_LINK = "https://wanderon.in/referral";
const REFERRALS_EARNED = 3;
const REWARDS: ReferralReward[] = [
  { id: "r1", date: "13 July 2026", amount: 2000 },
  { id: "r2", date: "13 July 2026", amount: 1000 },
  { id: "r3", date: "13 July 2026", amount: 500 },
];

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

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

/** Copies the referral link and flags "Copied" for a moment. */
function useCopyLink() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const onCopy = async () => {
    if (!(await copyText(REFERRAL_LINK))) return;
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  };
  return { copied, onCopy };
}

/** Right-hand content of the Referral page — Figma 6964:32166. */
function ReferralsPanel() {
  const { copied, onCopy } = useCopyLink();
  const total = REWARDS.reduce((s, r) => s + r.amount, 0);

  return (
    <div className="rfr-panel">
      <div className="rfr-heading">
        <h1 className="rfr-title">Referral</h1>
        <p className="rfr-subtitle">Your friend gets a discount, you get wallet credit when they book.</p>
      </div>

      <div className="rfr-stats">
        <div className="rfr-card rfr-stat">
          <img className="rfr-stat-img" src={`${R}referrals-earned.png`} width={71} height={71} alt="" aria-hidden />
          <div className="rfr-stat-text">
            <span className="rfr-stat-label">Referrals Earned</span>
            <span className="rfr-stat-value">{REFERRALS_EARNED}</span>
          </div>
        </div>
        <div className="rfr-card rfr-stat rfr-stat--rewards">
          <div className="rfr-stat-text">
            <span className="rfr-stat-label">Rewards</span>
            <span className="rfr-stat-value">{inr(total)}</span>
          </div>
          <span className="rfr-stat-note">Credited to wallet</span>
        </div>
      </div>

      <div className="rfr-card rfr-share">
        <div className="rfr-share-body">
          <h2 className="rfr-share-title">Give ₹2,000, get ₹2,500</h2>
          <p className="rfr-share-desc">
            Share your unique link. Once your friend completes their first booking, your reward lands in your
            wallet automatically.
          </p>
        </div>
        <div className="rfr-share-row">
          <input
            className="rfr-link"
            type="text"
            value={REFERRAL_LINK}
            readOnly
            aria-label="Your referral link"
            onFocus={(e) => e.currentTarget.select()}
          />
          <button className="rfr-copy" type="button" onClick={onCopy} aria-live="polite">
            <span>{copied ? "Copied" : "Copy"}</span>
            <img src={`${R}icon-copy-white.svg`} width={20} height={20} alt="" aria-hidden />
          </button>
        </div>
      </div>

      <section className="rfr-card rfr-rewards" aria-label="Referral rewards">
        <div className="rfr-rewards-head">
          <h2 className="rfr-rewards-title">Referral Rewards</h2>
          <span className="rfr-rewards-note">Credited to wallet</span>
        </div>
        <ul className="rfr-rewards-list">
          {REWARDS.map((r) => (
            <li key={r.id} className="rfr-reward">
              <div className="rfr-reward-left">
                <span className="rfr-reward-avatar" aria-hidden>
                  <img src={`${R}icon-user.svg`} width={17} height={17} alt="" />
                </span>
                <span className="rfr-reward-detail">Date: {r.date} | Credited to your wallet</span>
              </div>
              <span className="rfr-reward-amt">+{inr(r.amount)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Mobile Referral content — Figma 10079:22887. */
function ReferralsMobile() {
  const { copied, onCopy } = useCopyLink();

  return (
    <div className="rfm-body">
      <div className="rfm-card rfm-stat">
        <img className="rfm-stat-img" src={`${R}referrals-earned.png`} width={71} height={71} alt="" aria-hidden />
        <div className="rfm-stat-text">
          <span className="rfm-stat-label">Referrals Earned</span>
          <span className="rfm-stat-value">{REFERRALS_EARNED}</span>
        </div>
      </div>

      <div className="rfm-share">
        <div className="rfm-share-head">
          <h2 className="rfm-share-title">Give ₹2,000, get ₹2,500</h2>
          <p className="rfm-share-desc">
            Share your unique link. Once your friend completes their first booking, your reward lands in your
            wallet automatically.
          </p>
        </div>
        <div className="rfm-share-actions">
          <input
            className="rfm-link"
            type="text"
            value={REFERRAL_LINK}
            readOnly
            aria-label="Your referral link"
            onFocus={(e) => e.currentTarget.select()}
          />
          <button className="rfm-copy" type="button" onClick={onCopy} aria-live="polite">
            <span>{copied ? "Copied" : "Copy"}</span>
            <img src={`${R}icon-copy-white.svg`} width={20} height={20} alt="" aria-hidden />
          </button>
        </div>
      </div>

      <section className="rfm-card rfm-rewards" aria-label="Referral rewards">
        <h2 className="rfm-rewards-head">Referral Rewards</h2>
        <ul className="rfm-rewards-list">
          {REWARDS.map((r) => (
            <li key={r.id} className="rfm-reward">
              <div className="rfm-reward-left">
                <span className="rfm-reward-avatar" aria-hidden>
                  <img src={`${R}icon-user.svg`} width={17.0688} height={17.0688} alt="" />
                </span>
                <span className="rfm-reward-detail">Date: {r.date} | Credited to wallet</span>
              </div>
              <span className="rfm-reward-amt">+{inr(r.amount)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Referral page (/referrals). Desktop: account shell + panel. Mobile: Figma 10079:22886. */
export default function Referrals() {
  const { isLoggedIn, authReady } = useAuth();
  const nav = useAppNav();
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (!authReady) return;
    if (!isLoggedIn) {
      window.dispatchEvent(
        new CustomEvent("wanderon:open-login", { detail: { redirectTo: "/referrals" } })
      );
      nav.replace("/");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isLoggedIn]);

  if (!authReady || !isLoggedIn) return <PageSkeleton variant="profile" />;

  if (isDesktop) {
    return (
      <div className="dpr rfr-page">
        <ProfileHeader />
        <div className="dpr-body">
          <ProfileRail />
          <div className="dpr-content">
            <AccountBreadcrumbs />
            <ReferralsPanel />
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
    <div className="rfm">
      <MobileAccountHeader title="Account / Referral" right="menu" />
      <ReferralsMobile />
    </div>
  );
}
