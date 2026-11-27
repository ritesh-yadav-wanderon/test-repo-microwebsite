import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useBooking } from "@/context/BookingContext";
import { getBookings, type BookingSummary } from "@/repositories";
import BurgerMenu from "@/components/BurgerMenu";
import { useAppNav } from "@/hooks/useAppNav";
import PageSkeleton from "@/components/Skeleton";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import DesktopProfile from "@/components/desktop/DesktopProfile";
import { exitToMainPage } from "@/utils/lastMainPage";
import "./Profile.css";

const P = "/figma/account/";

interface MenuItem {
  label: string;
  icon: string;
  onClick?: () => void;
  /** Logout uses a slightly darker chevron (Figma 10059:19432). */
  chevron?: string;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

/** Mobile Account page — Figma 10059:19252. */
export default function Profile() {
  const { isLoggedIn, authReady, user, logout } = useAuth();
  const { statusOf } = useBooking();
  const nav = useAppNav();
  const isDesktop = useIsDesktop();
  const [menuOpen, setMenuOpen] = useState(false);

  // Gate: once auth is verified, if not logged in, open login and go home.
  useEffect(() => {
    if (!authReady) return;
    if (!isLoggedIn) {
      window.dispatchEvent(
        new CustomEvent("wanderon:open-login", { detail: { redirectTo: "/profile" } })
      );
      nav.replace("/");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isLoggedIn]);

  // While auth is being verified (or during the redirect for logged-out users),
  // show the profile skeleton instead of a blank screen.
  if (!authReady || !isLoggedIn) return <PageSkeleton variant="profile" />;

  if (isDesktop) return <DesktopProfile />;

  const phone = user?.phone ?? "";
  const countryCode = user?.countryCode ?? "+91";
  const name = user?.name;
  const displayName = name ?? `${countryCode} ${phone}`.trim();
  const initial = (name ?? "S").charAt(0).toUpperCase();

  // Next trip that is still on (not cancelled / being cancelled).
  const upcoming = getBookings().find(
    (b) => b.category === "upcoming" && statusOf(b.ref) === "active"
  );

  const openBooking = (b: BookingSummary) => {
    const [pickUpDate, dropDate] = b.dateRange.split(" - ").map((s) => s.trim());
    nav.push(`/bookings/${b.ref}`, {
      state: {
        from: "list",
        ref: b.ref,
        tripTitle: b.tripTitle,
        tripName: b.tripTitle,
        travelers: b.travelers,
        startDate: b.dateRange,
        durationLabel: b.durationLabel,
        pickUp: b.pickUp,
        drop: b.drop,
        pickUpDate: pickUpDate || b.dateRange,
        dropDate: dropDate || "",
        amountPaid: b.amountPaid,
        dueBalance: b.dueBalance,
      },
    });
  };

  const handleLogout = () => {
    logout();
    nav.push("/");
  };

  const groups: MenuGroup[] = [
    {
      title: "Trips & Bookings",
      items: [
        { label: "My bookings", icon: `${P}icon-bookings.svg`, onClick: () => nav.push("/bookings") },
      ],
    },
    {
      title: "Money & Rewards",
      items: [
        { label: "Wallet", icon: `${P}icon-wallet.svg`, onClick: () => nav.push("/wallet") },
        { label: "Coupon", icon: `${P}icon-coupon.svg`, onClick: () => nav.push("/coupons") },
        { label: "Referrals", icon: `${P}icon-referrals.svg`, onClick: () => nav.push("/referrals") },
      ],
    },
    {
      title: "Saved & Engagement",
      items: [
        { label: "Co-travellers", icon: `${P}icon-wallet.svg`, onClick: () => nav.push("/co-travellers") },
        { label: "Notifications", icon: `${P}icon-coupon.svg`, onClick: () => nav.push("/notifications") },
      ],
    },
    {
      title: "Account & Support",
      items: [
        { label: "Help  & Support", icon: `${P}icon-help.svg`, onClick: () => nav.push("/support") },
        { label: "Settings", icon: `${P}icon-settings.svg`, onClick: () => nav.push("/settings") },
        {
          label: "Logout",
          icon: `${P}icon-logout.svg`,
          onClick: handleLogout,
          chevron: `${P}icon-chevron-logout.svg`,
        },
      ],
    },
  ];

  return (
    <div className="prf-page">
      {/* ── Header (Figma 10059:19318) ── */}
      <header className="prf-header">
        <button
          className="prf-header-left"
          type="button"
          onClick={() => exitToMainPage(nav)}
          aria-label="Go back"
        >
          <img src={`${P}icon-arrow-back.svg`} width={24} height={24} alt="" aria-hidden />
          <span className="prf-header-title">Account</span>
        </button>
        <div className="prf-header-right">
          <button
            className="prf-header-bell"
            type="button"
            aria-label="Notifications"
            onClick={() => nav.push("/notifications")}
          >
            <img src={`${P}icon-bell.svg`} width={36} height={36} alt="" aria-hidden />
          </button>
          <button
            className="prf-header-burger"
            type="button"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
          >
            <img src={`${P}icon-burger.svg`} width={33} height={18} alt="" aria-hidden />
          </button>
        </div>
      </header>

      <div className="prf-content">
        {/* ── Greeting ── */}
        <div className="prf-greeting">
          <div className="prf-avatar">
            <span className="prf-avatar-initial">{initial}</span>
            <button
              className="prf-avatar-edit"
              type="button"
              aria-label="Edit profile"
              onClick={() => nav.push("/my-profile")}
            >
              <img src={`${P}icon-edit.svg`} width={24} height={24} alt="" aria-hidden />
            </button>
          </div>
          <p className="prf-name">Hi! {displayName}</p>
        </div>

        {/* ── Wallet + Coupons (Figma 10224:6417) ── */}
        <div className="prf-stats">
          <div className="prf-stat">
            <div className="prf-stat-img prf-stat-img--wallet">
              <img src={`${P}stat-wallet.png`} alt="" aria-hidden loading="lazy" />
            </div>
            <div className="prf-stat-text">
              <p className="prf-stat-value">&#8377;0</p>
              <p className="prf-stat-label">WanderOn wallet</p>
              <p className="prf-stat-note">Expires 27 Dec 2027</p>
            </div>
          </div>
          <div className="prf-stat">
            <div className="prf-stat-img prf-stat-img--gift">
              <img src={`${P}stat-gift.png`} alt="" aria-hidden loading="lazy" />
            </div>
            <div className="prf-stat-text">
              <p className="prf-stat-value">2 New</p>
              <p className="prf-stat-label">Your Coupon</p>
              <p className="prf-stat-note">Applied at checkout</p>
            </div>
          </div>
        </div>

        {/* ── Upcoming trip (Figma 10059:19278) ── */}
        {upcoming && (
          <section className="prf-trip">
            <img className="prf-trip-art" src={`${P}upcoming-art.png`} alt="" aria-hidden loading="lazy" />
            <div className="prf-trip-head">
              <p className="prf-trip-kicker">Upcoming Trip</p>
              <button
                className="prf-trip-open"
                type="button"
                aria-label="Open booking"
                onClick={() => openBooking(upcoming)}
              >
                <img src={`${P}icon-arrow-outward.svg`} width={24} height={24} alt="" aria-hidden />
              </button>
            </div>
            <div className="prf-trip-body">
              <div className="prf-trip-info">
                <p className="prf-trip-title">{upcoming.tripTitle}</p>
                <p className="prf-trip-meta">
                  <img src={`${P}icon-calendar.svg`} width={16} height={16} alt="" aria-hidden />
                  <span>
                    {upcoming.dateRange.replace(" - ", " – ")} · {upcoming.travelers} travellers
                  </span>
                </p>
              </div>
              <button className="prf-trip-pay" type="button" onClick={() => openBooking(upcoming)}>
                Pay Due &#8377;{upcoming.dueBalance}/-
              </button>
            </div>
          </section>
        )}

        {/* ── Grouped menu ── */}
        <div className="prf-menu">
          {groups.map((g) => (
            <div className="prf-menu-group" key={g.title}>
              <p className="prf-menu-title">{g.title}</p>
              <div className="prf-menu-list">
                {g.items.map((item) => (
                  <button key={item.label} type="button" className="prf-row" onClick={item.onClick}>
                    <span className="prf-row-left">
                      <img src={item.icon} width={20} height={20} alt="" aria-hidden loading="lazy" />
                      <span className="prf-row-label">{item.label}</span>
                    </span>
                    <img
                      className="prf-row-chevron"
                      src={item.chevron ?? `${P}icon-chevron.svg`}
                      width={16}
                      height={16}
                      alt=""
                      aria-hidden
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <BurgerMenu isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    </div>
  );
}
