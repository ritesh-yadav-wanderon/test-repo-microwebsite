import { Fragment, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAppNav } from "@/hooks/useAppNav";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import PageSkeleton from "@/components/Skeleton";
import EndMark from "@/components/ui/EndMark";
import PillSwitch from "@/components/ui/PillSwitch";
import { ProfileHeader, ProfileRail, AccountBreadcrumbs } from "@/components/desktop/DesktopProfile";
import "@/components/desktop/DesktopProfile.css";
import "./Settings.css";

const P = "/figma/account/";

type PrefKey = "emailOffers" | "whatsappSms" | "push";
type Prefs = Record<PrefKey, boolean>;

const PREF_ROWS: { key: PrefKey; title: string; desc: string }[] = [
  { key: "emailOffers", title: "Email offers", desc: "Trip drops, sale alerts and curated itineraries." },
  { key: "whatsappSms", title: "WhatsApp / SMS updates", desc: "Payment reminders and trip logistics." },
  { key: "push", title: "Push notifications", desc: "Real-time alerts in your browser." },
];

/** Defaults match the Figma frame (only Push is on). */
const DEFAULT_PREFS: Prefs = { emailOffers: false, whatsappSms: false, push: true };
const STORAGE_KEY = "wanderon_comm_prefs";

function loadPrefs(): Prefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const saved = JSON.parse(raw) as Partial<Prefs>;
    return {
      emailOffers: typeof saved.emailOffers === "boolean" ? saved.emailOffers : DEFAULT_PREFS.emailOffers,
      whatsappSms: typeof saved.whatsappSms === "boolean" ? saved.whatsappSms : DEFAULT_PREFS.whatsappSms,
      push: typeof saved.push === "boolean" ? saved.push : DEFAULT_PREFS.push,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function savePrefs(prefs: Prefs) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* storage unavailable — keep in-memory state only */
  }
}

/** iOS-style switch (Figma instance "Frame 1171281135"). */
function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: () => void }) {
  return <PillSwitch on={on} label={label} onChange={onChange} className="stg-switch" />;
}

/** Right-hand content panel — Figma 6978:34347. Shared by desktop and mobile.
 *  Mounted only after auth is ready (client-side), so reading storage in the
 *  state initialiser cannot cause a hydration mismatch. */
function SettingsPanel() {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);

  const toggle = (key: PrefKey) =>
    setPrefs((p) => {
      const next = { ...p, [key]: !p[key] };
      savePrefs(next);
      return next;
    });

  return (
    <div className="stg-panel">
      <div className="stg-heading">
        <h1 className="stg-title">Settings</h1>
        <p className="stg-subtitle">Security, communication and privacy preferences.</p>
      </div>

      <section className="stg-card" aria-labelledby="stg-communication">
        <h2 className="stg-card-title" id="stg-communication">
          Communication
        </h2>
        {PREF_ROWS.map((row) => (
          <Fragment key={row.key}>
            <hr className="stg-rule" />
            <div className="stg-row">
              <div className="stg-row-texts">
                <p className="stg-row-title">{row.title}</p>
                <p className="stg-row-desc">{row.desc}</p>
              </div>
              <Toggle on={prefs[row.key]} label={row.title} onChange={() => toggle(row.key)} />
            </div>
          </Fragment>
        ))}
      </section>
    </div>
  );
}

/** Settings / "My Preferences" account page (/settings). Desktop: Figma 6978:34246. */
export default function Settings() {
  const { isLoggedIn, authReady } = useAuth();
  const nav = useAppNav();
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (!authReady) return;
    if (!isLoggedIn) {
      window.dispatchEvent(
        new CustomEvent("wanderon:open-login", { detail: { redirectTo: "/settings" } })
      );
      nav.replace("/");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isLoggedIn]);

  if (!authReady || !isLoggedIn) return <PageSkeleton variant="profile" />;

  if (isDesktop) {
    return (
      <div className="dpr stg-page">
        <ProfileHeader />
        <div className="dpr-body">
          <ProfileRail />
          <div className="dpr-content">
            <AccountBreadcrumbs />
            <SettingsPanel />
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
    <div className="stg-mpage">
      <header className="stg-mheader">
        <button
          type="button"
          className="stg-mheader-back"
          aria-label="Back"
          onClick={() => nav.push("/profile")}
        >
          <img src={`${P}icon-arrow-back.svg`} width={24} height={24} alt="" aria-hidden />
          <span className="stg-mheader-title">Settings</span>
        </button>
      </header>
      <div className="stg-mbody">
        <SettingsPanel />
      </div>
      <EndMark variant="mobile" />
    </div>
  );
}
