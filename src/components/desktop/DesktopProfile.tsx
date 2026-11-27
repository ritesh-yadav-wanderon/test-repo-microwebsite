import { useEffect, useState } from "react";
import { useAppNav } from "@/hooks/useAppNav";
import { useAuth } from "@/context/AuthContext";
import EndMark from "@/components/ui/EndMark";
import AppLink from "@/components/ui/AppLink";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import "./DesktopProfile.css";

const DA = "/figma/desktop-account/";
const PF = "/figma/desktop-profile-form/";

const INIT = {
  firstName: "Shivam",
  middleName: "",
  lastName: "Trivedi",
  whatsapp: "9401269681",
  altPhone: "",
  email: "shivam.trivedi@wanderon.in",
};

interface MenuItem {
  label: string;
  icon: string;
  /** Route this row opens; also used to highlight the active row. */
  to?: string;
  onClick?: () => void;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

/** "+91 9812345210" → "+9198 ***** 210" (Figma 7334:26904). */
function maskPhone(countryCode: string, phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 6) return `${countryCode} ${phone}`.trim();
  return `${countryCode}${digits.slice(0, 2)} ***** ${digits.slice(-3)}`;
}

/** Page title per account route — drives the breadcrumb trail. */
const ACCOUNT_PAGES: Record<string, string> = {
  "/my-profile": "My Profile",
  "/bookings": "My Bookings",
  "/wallet": "Wallet",
  "/coupons": "Coupons",
  "/referrals": "Referrals",
  "/co-travellers": "Co-Travellers",
  "/notifications": "Notifications",
  "/settings": "My Preferences",
  "/support": "Help & Support",
};

/** Header shared by the desktop account pages (Figma 9070:24311). The
 *  WanderOn logo keeps the brand connection and returns to the home page. */
export function ProfileHeader() {
  return (
    <header className="dpr-header">
      <AppLink to="/" className="dpr-header-logo" aria-label="WanderOn home">
        <img src="/figma/brand/logo-wanderon.png" width={50} height={50} alt="WanderOn" />
      </AppLink>
      <span className="dpr-header-title">My Account</span>
    </header>
  );
}

/** "⌂ > My Account > <page>" trail at the top of the account content column. */
export function AccountBreadcrumbs() {
  const nav = useAppNav();
  const page = ACCOUNT_PAGES[nav.pathname];
  return (
    <Breadcrumbs
      className="dpr-crumbs"
      items={page ? [{ label: "My Account", to: "/profile" }, { label: page }] : [{ label: "My Account" }]}
    />
  );
}

/** Left rail (user card + grouped account menu) shared by the desktop
 *  account pages — Figma 7334:26898. */
export function ProfileRail() {
  const nav = useAppNav();
  const { user, logout } = useAuth();

  // Warm the allied account-page chunks so rail navigation renders instantly
  // instead of suspending into the loading skeleton.
  useEffect(() => {
    import("../../views/Profile");
    import("../../views/MyProfile");
    import("../../views/MyBookings");
    import("../../views/MyBooking");
    import("../../views/Support");
  }, []);

  const name = user?.name ?? "Shivam Trivedi";
  const initial = name.charAt(0).toUpperCase();
  const phone = user?.phone ? maskPhone(user.countryCode ?? "+91", user.phone) : "";

  const handleLogout = () => {
    logout();
    nav.push("/");
  };

  const groups: MenuGroup[] = [
    {
      title: "Trips & Bookings",
      items: [
        { label: "My bookings", icon: `${DA}icon-bookings.svg`, to: "/bookings" },
      ],
    },
    {
      title: "Money & Rewards",
      items: [
        { label: "Wallet", icon: `${DA}icon-payments.svg`, to: "/wallet" },
        { label: "Coupon", icon: `${DA}icon-coupon.svg`, to: "/coupons" },
        { label: "Referrals", icon: `${DA}icon-referrals.svg`, to: "/referrals" },
      ],
    },
    {
      title: "Saved & Engagement",
      items: [
        { label: "Manage Co-Travellers", icon: `${DA}icon-cotravellers.svg`, to: "/co-travellers" },
        { label: "Notifications", icon: `${DA}icon-notifications.svg`, to: "/notifications" },
      ],
    },
    {
      title: "Account & Support",
      items: [
        { label: "My Profile", icon: `${DA}icon-profile.svg`, to: "/my-profile" },
        { label: "My Preferences", icon: `${DA}icon-preferences.svg`, to: "/settings" },
        { label: "Help  & Support", icon: `${DA}icon-help.svg`, to: "/support" },
        { label: "Logout", icon: `${DA}icon-logout.svg`, onClick: handleLogout },
      ],
    },
  ];

  // /bookings/:ref keeps "My bookings" highlighted.
  const isActive = (to?: string) =>
    !!to && (nav.pathname === to || nav.pathname.startsWith(`${to}/`));

  return (
    <aside className="dpr-rail">
      <div className="dpr-user">
        <div className="dpr-avatar">
          <span>{initial}</span>
        </div>
        <div className="dpr-user-text">
          <p className="dpr-name">{name}</p>
          {phone && <p className="dpr-phone-masked">{phone}</p>}
        </div>
      </div>

      <nav className="dpr-menu" aria-label="Account">
        {groups.map((g) => (
          <div className="dpr-menu-group" key={g.title}>
            <p className="dpr-menu-title">{g.title}</p>
            {g.items.map((item) => (
              <button
                key={item.label}
                type="button"
                className={`dpr-menu-row${isActive(item.to) ? " dpr-menu-row--active" : ""}`}
                aria-current={isActive(item.to) ? "page" : undefined}
                onClick={item.onClick ?? (item.to ? () => nav.push(item.to!) : undefined)}
              >
                <span className="dpr-menu-left">
                  <img src={item.icon} width={20} height={20} alt="" aria-hidden loading="lazy" />
                  <span className="dpr-menu-label">{item.label}</span>
                </span>
                <img
                  loading="lazy"
                  className="dpr-menu-chevron"
                  src={`${DA}icon-chevron.svg`}
                  width={16}
                  height={16}
                  alt=""
                  aria-hidden
                />
              </button>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}

/** Desktop Profile page — Figma 6978:33538. Account shell on the left, the
 *  profile title, email-confirmation prompt and personal-information form on
 *  the right. (Meal preferences and address fields are intentionally omitted.) */
export default function DesktopProfile() {
  const [form, setForm] = useState(INIT);
  const [showEmailPrompt, setShowEmailPrompt] = useState(true);

  const set = (key: keyof typeof INIT) => (v: string) =>
    setForm((f) => ({ ...f, [key]: v }));

  return (
    <div className="dpr">
      <ProfileHeader />

      <div className="dpr-body">
        <ProfileRail />

        {/* ── Personal information ─────────────────────────── */}
        <div className="dpr-main">
          <AccountBreadcrumbs />
          <div className="dpr-main-heading">
            <h1 className="dpr-main-title">Profile</h1>
            <p className="dpr-main-subtitle">Fill this once we reuse it on every future booking.</p>
          </div>

          {showEmailPrompt && (
            <section className="dpr-confirm" aria-label="Confirm your email address">
              <div className="dpr-confirm-row">
                <img src={`${PF}icon-email.svg`} width={20} height={22.5} alt="" aria-hidden />
                <div className="dpr-confirm-text">
                  <p className="dpr-confirm-title">Confirm your email address</p>
                  <p className="dpr-confirm-sub">We&rsquo;ll send a code to your inbox.</p>
                </div>
                <button
                  type="button"
                  className="dpr-confirm-close"
                  aria-label="Dismiss"
                  onClick={() => setShowEmailPrompt(false)}
                >
                  <img src={`${PF}icon-close.svg`} width={18} height={19.862} alt="" aria-hidden />
                </button>
              </div>
              <button type="button" className="dpr-confirm-btn">Confirm email</button>
            </section>
          )}

          <section className="dpr-card">
            <div className="dpr-card-head">
              <img loading="lazy" src={`${PF}icon-person.svg`} width={20} height={20} alt="" aria-hidden />
              <span>Personal Information</span>
            </div>

            <div className="dpr-form">
              <div className="dpr-row">
                <div className="dpr-field">
                  <input
                    id="dpr-fn"
                    className="dpr-input"
                    placeholder=" "
                    value={form.firstName}
                    onChange={(e) => set("firstName")(e.target.value)}
                  />
                  <label htmlFor="dpr-fn" className="dpr-flabel">First Name*</label>
                </div>
                <div className="dpr-field">
                  <input
                    id="dpr-mn"
                    className="dpr-input"
                    placeholder=" "
                    value={form.middleName}
                    onChange={(e) => set("middleName")(e.target.value)}
                  />
                  <label htmlFor="dpr-mn" className="dpr-flabel">Middle Name</label>
                </div>
                <div className="dpr-field">
                  <input
                    id="dpr-ln"
                    className="dpr-input"
                    placeholder=" "
                    value={form.lastName}
                    onChange={(e) => set("lastName")(e.target.value)}
                  />
                  <label htmlFor="dpr-ln" className="dpr-flabel">Last Name</label>
                </div>
              </div>

              <div className="dpr-field">
                <input
                  id="dpr-email"
                  className="dpr-input"
                  type="email"
                  placeholder=" "
                  value={form.email}
                  onChange={(e) => set("email")(e.target.value)}
                />
                <label htmlFor="dpr-email" className="dpr-flabel">Email address*</label>
              </div>

              {/* WhatsApp + alternate number share one row */}
              <div className="dpr-row dpr-row--phones">
                <div className="dpr-phone">
                  <button className="dpr-phone-code" type="button">
                    <span>IN +91</span>
                    <img loading="lazy" src={`${PF}icon-chevron.svg`} width={8} height={6} alt="" aria-hidden />
                  </button>
                  <div className="dpr-field dpr-field--grow">
                    <input
                      id="dpr-whatsapp"
                      className="dpr-input dpr-input--trail2"
                      placeholder=" "
                      inputMode="tel"
                      value={form.whatsapp}
                      onChange={(e) => set("whatsapp")(e.target.value)}
                    />
                    <label htmlFor="dpr-whatsapp" className="dpr-flabel">WhatsApp Number*</label>
                    <span className="dpr-field-icon" aria-hidden>
                      <img loading="lazy" src={`${PF}icon-verified.svg`} width={16} height={16} alt="" />
                      <img loading="lazy" src={`${PF}icon-dropdown.svg`} width={24} height={24} alt="" />
                    </span>
                  </div>
                </div>

                <div className="dpr-phone">
                  <button className="dpr-phone-code" type="button">
                    <span>IN +91</span>
                    <img loading="lazy" src={`${PF}icon-chevron.svg`} width={8} height={6} alt="" aria-hidden />
                  </button>
                  <div className="dpr-field dpr-field--grow">
                    <input
                      id="dpr-alt"
                      className="dpr-input"
                      placeholder=" "
                      inputMode="tel"
                      value={form.altPhone}
                      onChange={(e) => set("altPhone")(e.target.value)}
                    />
                    <label htmlFor="dpr-alt" className="dpr-flabel">Alternate Number (optional)</label>
                  </div>
                </div>
              </div>

            </div>
          </section>

          <button className="dpr-save" type="button">Save Details</button>
          {/* Grey sign-off closes the content column, not the page */}
          <EndMark variant="watermark" />
        </div>
      </div>

      {/* Same minimal footer as the desktop booking page */}
      <footer className="dpr-footer">
        <p>&copy; WANDERON EXPERIENCES PVT LTD, All rights reserved.</p>
      </footer>
    </div>
  );
}
