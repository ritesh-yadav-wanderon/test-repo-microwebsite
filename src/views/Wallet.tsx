import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAppNav } from "@/hooks/useAppNav";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import PageSkeleton from "@/components/Skeleton";
import EndMark from "@/components/ui/EndMark";
import { ProfileHeader, ProfileRail, AccountBreadcrumbs } from "@/components/desktop/DesktopProfile";
import "@/components/desktop/DesktopProfile.css";
import "./Wallet.css";

const W = "/figma/wallet/";
const P = "/figma/account/";

interface WalletActivity {
  id: string;
  title: string;
  detail: string;
  amount: number;
}

/** Fixture data — Figma 6964:31455 ("Recent activity"). */
const INITIAL_BALANCE = 14100;
const EXPIRING_SOON = 4000;
const INITIAL_ACTIVITY: WalletActivity[] = [
  { id: "a1", title: "Payment received", detail: "Date: 13 July 2026 | Paid via: UPI", amount: 24000 },
  {
    id: "a2",
    title: "Wallet credit added",
    detail: "Date: 13 July 2026 | Credited From: Credit Voucher-WOC12314 | Expiry of Credit: 12 Dec 2028",
    amount: 4000,
  },
  {
    id: "a3",
    title: "Ananya booked using your referral",
    detail: "Date: 13 July 2026 | Credited to your wallet",
    amount: 4000,
  },
  { id: "a4", title: "Payment received", detail: "Date: 13 July 2026 | Paid via: UPI", amount: 24000 },
  { id: "a5", title: "Payment received", detail: "Date: 13 July 2026 | Paid via: UPI", amount: 24000 },
];

/** Demo voucher accepted by the "Add to Wallet" form (no voucher API yet). */
const DEMO_VOUCHERS: Record<string, { pin: string; amount: number }> = {
  WOC50000: { pin: "1234", amount: 500 },
};

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const todayLabel = () =>
  new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** Right-hand content of the Wallet page — Figma 6964:31277. */
function WalletPanel() {
  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const [activity, setActivity] = useState(INITIAL_ACTIVITY);
  const [code, setCode] = useState("");
  const [pin, setPin] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [redeemed, setRedeemed] = useState<string[]>([]);

  const addVoucher = (e: FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    const p = pin.trim();
    if (!c || !p) {
      setMsg({ ok: false, text: "Enter both the voucher code and PIN." });
      return;
    }
    const v = DEMO_VOUCHERS[c];
    if (!v || v.pin !== p) {
      setMsg({ ok: false, text: "We couldn't verify this voucher. Check the code and PIN and try again." });
      return;
    }
    if (redeemed.includes(c)) {
      setMsg({ ok: false, text: "This voucher has already been added to your wallet." });
      return;
    }
    setRedeemed((r) => [...r, c]);
    setBalance((b) => b + v.amount);
    setActivity((a) => [
      {
        id: `v-${c}`,
        title: "Wallet credit added",
        detail: `Date: ${todayLabel()} | Credited From: Credit Voucher-${c}`,
        amount: v.amount,
      },
      ...a,
    ]);
    setCode("");
    setPin("");
    setMsg({ ok: true, text: `${inr(v.amount)} added to your wallet.` });
  };

  return (
    <div className="wlt-panel">
      <div className="wlt-heading">
        <h1 className="wlt-title">Wallet Money</h1>
        <p className="wlt-subtitle">Company-credited balance, applied automatically at checkout.</p>
      </div>

      <div className="wlt-balance-wrap">
        <div className="wlt-card wlt-balance">
          <span className="wlt-balance-img" aria-hidden>
            <img src={`${P}stat-wallet.png`} alt="" />
          </span>
          <div className="wlt-balance-text">
            <span className="wlt-balance-label">Wallet balance</span>
            <span className="wlt-balance-value">{inr(balance)}</span>
          </div>
        </div>
        <p className="wlt-expiry">
          <img src={`${W}icon-info.svg`} width={16} height={16} alt="" aria-hidden />
          <span>₹{EXPIRING_SOON}/- about to expire in next 90 days.</span>
        </p>
      </div>

      <form className="wlt-card wlt-voucher" onSubmit={addVoucher} noValidate>
        <img className="wlt-voucher-img" src={`${W}voucher.png`} alt="" aria-hidden />
        <div className="wlt-voucher-body">
          <div>
            <h2 className="wlt-voucher-title">Got a voucher? Add it to your wallet.</h2>
            <p className="wlt-voucher-desc">
              Enter your voucher or credit note code to add the amount to your WanderOn Wallet.
            </p>
          </div>
          <div className="wlt-voucher-row">
            <input
              className="wlt-input"
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setMsg(null);
              }}
              placeholder="Enter voucher or credit note code"
              aria-label="Voucher or credit note code"
              autoComplete="off"
            />
            <input
              className="wlt-input"
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setMsg(null);
              }}
              placeholder="Enter the voucher PIN"
              aria-label="Voucher PIN"
              autoComplete="off"
            />
            <button className="wlt-add" type="submit">
              Add to Wallet
            </button>
          </div>
          {msg && (
            <p className={`wlt-msg${msg.ok ? " wlt-msg--ok" : ""}`} role="status">
              {msg.text}
            </p>
          )}
        </div>
      </form>

      <section className="wlt-card wlt-activity" aria-label="Recent activity">
        <h2 className="wlt-activity-head">Recent activity</h2>
        <ul className="wlt-activity-list">
          {activity.map((a) => (
            <li key={a.id} className="wlt-activity-row">
              <div className="wlt-activity-text">
                <p className="wlt-activity-title">{a.title}</p>
                <p className="wlt-activity-detail">{a.detail}</p>
              </div>
              <span className="wlt-activity-amt">+{inr(a.amount)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Wallet page (/wallet). Desktop: account shell + panel. Mobile: header + panel. */
export default function Wallet() {
  const { isLoggedIn, authReady } = useAuth();
  const nav = useAppNav();
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (!authReady) return;
    if (!isLoggedIn) {
      window.dispatchEvent(
        new CustomEvent("wanderon:open-login", { detail: { redirectTo: "/wallet" } })
      );
      nav.replace("/");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isLoggedIn]);

  if (!authReady || !isLoggedIn) return <PageSkeleton variant="profile" />;

  if (isDesktop) {
    return (
      <div className="dpr wlt-page">
        <ProfileHeader />
        <div className="dpr-body">
          <ProfileRail />
          <div className="dpr-content">
            <AccountBreadcrumbs />
            <WalletPanel />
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
    <div className="wlt-m">
      <header className="wlt-m-header">
        <button className="wlt-m-back" type="button" onClick={() => nav.push("/profile")} aria-label="Go back">
          <img src={`${P}icon-arrow-back.svg`} width={24} height={24} alt="" aria-hidden />
          <span className="wlt-m-title">Wallet</span>
        </button>
      </header>
      <WalletPanel />
    </div>
  );
}
