import { useState, useEffect } from "react";
import { useAppNav } from "@/hooks/useAppNav";
import { DEST_REGIONS } from "@/repositories";
import { useAuth } from "@/context/AuthContext";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { openLoginSheet } from "@/utils/login";
import Sheet from "@/components/ui/Sheet";
import "./BurgerMenu.css";
import CtaButton from "@/components/ui/CtaButton";

interface BurgerMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

const M = "/figma/menu/";

const NAV_ITEMS = [
  { label: "Find your trip",            icon: `${M}icon-find-trip.svg`,    to: "/search",        subView: null },
  { label: "Destinations",             icon: `${M}icon-destinations.svg`, to: null,             subView: "destinations" as const },
  { label: "Upcoming Community Trips", icon: `${M}icon-community.svg`,    to: "/trips",         subView: null },
  { label: "Bike Trips",               icon: `${M}icon-bike.svg`,         to: null,             subView: "bike-trips" as const },
  { label: "Categories",              icon: `${M}icon-categories.svg`,   to: null,             subView: "categories" as const },
  { label: "Compare",                 icon: "/figma/nav2/icon-compare.svg",             to: "/compare",  subView: null },
  { label: "Events",                  icon: `${M}icon-events.svg`,       to: "/events",        subView: null },
  { label: "MICE",                    icon: `${M}icon-mice.svg`,         to: "/mice",          subView: null },
  { label: "Blogs",                   icon: `${M}icon-blogs.svg`,        to: "/blog",          subView: null },
];

const BIKE_ITEMS = [
  { label: "Ladakh Bike Trips",   trending: true  },
  { label: "Spiti Bike Trips",    trending: true  },
  { label: "Meghalaya Bike Trip", trending: false },
  { label: "Bhutan Bike Trip",    trending: false },
  { label: "All Bike Trips",      trending: false },
];

const ABOUT_GROUP1 = [
  { label: "About Us",                    to: "/about-us" },
  { label: "How it works",               to: "/how-it-works" },
  { label: "Cancellation Policy",        to: "/cancellation-policy" },
  { label: "Privacy Policy",            to: "/privacy-policy" },
  { label: "Customer Success & Support", to: "/support" },
  { label: "Investor Relations",         to: "/investor-relations" },
];
const ABOUT_GROUP2 = [
  { label: "Careers", to: "/careers" },
];

const CATEGORY_GROUP1 = [
  { label: "Weekend Trips",    slug: "weekend-trips" },
  { label: "Adventure",        slug: "adventure" },
  { label: "Luxury",           slug: "luxury" },
  { label: "Culture",          slug: "culture" },
  { label: "Festivals",        slug: "festivals" },
  { label: "Wellness",         slug: "wellness" },
  { label: "Romantic Escapes", slug: "romantic-escapes" },
];
const CATEGORY_GROUP2 = [
  { label: "Friends", slug: "friends" },
  { label: "Family",  slug: "family" },
  { label: "Solo",    slug: "solo" },
  { label: "Couple",  slug: "couple" },
];

type SubView = "bike-trips" | "about" | "categories" | "destinations" | null;

export default function BurgerMenu({ isOpen, onClose }: BurgerMenuProps) {
  const nav = useAppNav();
  const { isLoggedIn, logout } = useAuth();
  const isDesktop = useIsDesktop();
  const [subView, setSubView] = useState<SubView>(null);
  const [expandedRegion, setExpandedRegion] = useState<string>("india");

  useEffect(() => {
    if (!isOpen) {
      setSubView(null);
      setExpandedRegion("india");
    }
  }, [isOpen]);



  function go(to: string) {
    onClose();
    nav.push(to);
  }

  return (
    <Sheet
      isOpen={isOpen}
      overlayClassName="bm-overlay"
      panelClassName="bm-panel"
      ariaLabel="Navigation menu"
      closeOnOverlayClick={false}
    >

      {/* Header */}
      <div className="bm-header">
        <button className="bm-close" type="button" aria-label="Close menu" onClick={onClose}>
          <img loading="lazy" src={`${M}icon-close.svg`} width={30} height={30} alt="" aria-hidden />
        </button>
      </div>

      {/* Nav list */}
      <div className="bm-content">
        <div className="bm-nav-group">
          {NAV_ITEMS.map((item) =>
            item.subView ? (
              <button
                key={item.label}
                type="button"
                className="bm-item"
                onClick={() => setSubView(item.subView as SubView)}
              >
                <span className="bm-item-left">
                  <img loading="lazy" src={item.icon} width={20} height={20} alt="" aria-hidden />
                  <span className="bm-item-label">{item.label}</span>
                </span>
                <img loading="lazy" src={`${M}icon-arrow-forward.svg`} width={16} height={16} alt="" aria-hidden />
              </button>
            ) : (
              <button
                key={item.label}
                type="button"
                className="bm-item"
                onClick={() => go(item.to!)}
              >
                <span className="bm-item-left">
                  <img loading="lazy" src={item.icon} width={20} height={20} alt="" aria-hidden />
                  <span className="bm-item-label">{item.label}</span>
                </span>
                <img loading="lazy" src={`${M}icon-arrow-forward.svg`} width={16} height={16} alt="" aria-hidden />
              </button>
            )
          )}
        </div>

        <div className="bm-sep" />

        <button
          type="button"
          className="bm-item bm-item--about"
          onClick={() => setSubView("about")}
        >
          <span className="bm-item-left">
            <span className="bm-item-label">About WanderOn</span>
          </span>
          <img loading="lazy" src={`${M}icon-arrow-forward.svg`} width={16} height={16} alt="" aria-hidden />
        </button>
      </div>

      {/* CTA */}
      <div className="bm-cta-wrap">
        {isLoggedIn ? (
          <>
            <CtaButton className="bm-cta bm-cta--account" onClick={() => go("/profile")}>
              <img loading="lazy" src="/figma/page-header/icon-account.svg" width={40} height={40} alt="" aria-hidden />
              <span>My Account</span>
            </CtaButton>
            <button
              className="bm-logout"
              type="button"
              onClick={() => {
                logout();
                go("/");
              }}
            >
              Log out
            </button>
          </>
        ) : (
          <CtaButton
            className="bm-cta"
            onClick={() => {
              onClose();
              // Menu logins land in the account area: My Bookings on desktop,
              // the Account menu on mobile.
              openLoginSheet(isDesktop ? "/bookings" : "/profile");
            }}
          >
            <img loading="lazy" src={`${M}person.svg`} width={11} height={11} alt="" aria-hidden />
            <span>Log In or Sign Up</span>
          </CtaButton>
        )}
      </div>

      {/* ── Bike Trips sub-panel ── */}
      <div
        className={`bm-subpanel${subView === "bike-trips" ? " bm-subpanel--open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Bike Trips"
      >
        <div className="bm-subheader">
          <div className="bm-subheader-left">
            <button className="bm-back" type="button" aria-label="Back" onClick={() => setSubView(null)}>
              <img loading="lazy" src={`${M}icon-arrow-back.png`} width={24} height={24} alt="" aria-hidden />
            </button>
            <span className="bm-subheader-title">Bike Trips</span>
          </div>
          <button className="bm-close" type="button" aria-label="Close menu" onClick={onClose}>
            <img loading="lazy" src={`${M}icon-close.svg`} width={30} height={30} alt="" aria-hidden />
          </button>
        </div>
        <div className="bm-sub-content">
          {BIKE_ITEMS.map((item) => (
            <div key={item.label} className="bm-sub-item">
              <span className="bm-sub-label">{item.label}</span>
              {item.trending && (
                <div className="bm-trending">
                  <img loading="lazy" src={`${M}trending-sparkle-left.png`} width={12} height={8} alt="" aria-hidden />
                  <span className="bm-trending-text">Trending</span>
                  <img loading="lazy" src={`${M}trending-sparkle-right.png`} width={12} height={8} alt="" aria-hidden />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── About WanderOn sub-panel ── */}
      <div
        className={`bm-subpanel${subView === "about" ? " bm-subpanel--open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="About WanderOn"
      >
        <div className="bm-subheader">
          <div className="bm-subheader-left">
            <button className="bm-back" type="button" aria-label="Back" onClick={() => setSubView(null)}>
              <img loading="lazy" src={`${M}icon-arrow-back.png`} width={24} height={24} alt="" aria-hidden />
            </button>
            <span className="bm-subheader-title">About WanderOn</span>
          </div>
          <button className="bm-close" type="button" aria-label="Close menu" onClick={onClose}>
            <img loading="lazy" src={`${M}icon-close.svg`} width={30} height={30} alt="" aria-hidden />
          </button>
        </div>
        <div className="bm-sub-content">
          {ABOUT_GROUP1.map((item) => (
            <button key={item.to} type="button" className="bm-sub-item" onClick={() => go(item.to)}>
              <span className="bm-sub-label">{item.label}</span>
            </button>
          ))}
          <div className="bm-sep" />
          {ABOUT_GROUP2.map((item) => (
            <button key={item.to} type="button" className="bm-sub-item" onClick={() => go(item.to)}>
              <span className="bm-sub-label">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── All Categories sub-panel ── */}
      <div
        className={`bm-subpanel${subView === "categories" ? " bm-subpanel--open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="All Categories"
      >
        <div className="bm-subheader">
          <div className="bm-subheader-left">
            <button className="bm-back" type="button" aria-label="Back" onClick={() => setSubView(null)}>
              <img loading="lazy" src={`${M}icon-arrow-back.png`} width={24} height={24} alt="" aria-hidden />
            </button>
            <span className="bm-subheader-title">All Categories</span>
          </div>
          <button className="bm-close" type="button" aria-label="Close menu" onClick={onClose}>
            <img loading="lazy" src={`${M}icon-close.svg`} width={30} height={30} alt="" aria-hidden />
          </button>
        </div>
        <div className="bm-sub-content">
          {CATEGORY_GROUP1.map((item) => (
            <button
              key={item.slug}
              type="button"
              className="bm-sub-item"
              onClick={() => go(`/search?category=${item.slug}`)}
            >
              <span className="bm-sub-label">{item.label}</span>
            </button>
          ))}
          <div className="bm-sep" />
          {CATEGORY_GROUP2.map((item) => (
            <button
              key={item.slug}
              type="button"
              className="bm-sub-item"
              onClick={() => go(`/search?category=${item.slug}`)}
            >
              <span className="bm-sub-label">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Destinations sub-panel ── */}
      <div
        className={`bm-subpanel${subView === "destinations" ? " bm-subpanel--open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Destinations"
      >
        <div className="bm-subheader">
          <div className="bm-subheader-left">
            <button className="bm-back" type="button" aria-label="Back" onClick={() => setSubView(null)}>
              <img loading="lazy" src={`${M}icon-arrow-back.png`} width={24} height={24} alt="" aria-hidden />
            </button>
            <span className="bm-subheader-title">Destinations</span>
          </div>
          <button className="bm-close" type="button" aria-label="Close menu" onClick={onClose}>
            <img loading="lazy" src={`${M}icon-close.svg`} width={30} height={30} alt="" aria-hidden />
          </button>
        </div>
        <div className="bm-dest-content">
          {DEST_REGIONS.map((region, i) => (
            <div key={region.slug} className="bm-dest-region">
              {expandedRegion === region.slug ? (
                <div className="bm-dest-expanded">
                  <div className="bm-dest-region-header--expanded">
                    <span className="bm-dest-region-label">{region.label}</span>
                  </div>
                  <button className="bm-sub-item" type="button" onClick={() => go(`/search?destination=${region.slug}`)}>
                    <span className="bm-sub-label">{region.allLabel}</span>
                  </button>
                  {region.items.map((dest) => (
                    <button key={dest.slug} className="bm-sub-item" type="button" onClick={() => go(`/search?destination=${dest.slug}`)}>
                      <span className="bm-sub-label">{dest.label}</span>
                      {dest.trending && (
                        <div className="bm-trending">
                          <img loading="lazy" src={`${M}trending-sparkle-left.png`} width={12} height={8} alt="" aria-hidden />
                          <span className="bm-trending-text">Trending</span>
                          <img loading="lazy" src={`${M}trending-sparkle-right.png`} width={12} height={8} alt="" aria-hidden />
                        </div>
                      )}
                    </button>
                  ))}
                  {/* Every region ends with a link to all of its trips. */}
                  <button className="bm-sub-item" type="button" onClick={() => go(`/search?destination=${region.slug}`)}>
                    <span className="bm-dest-see-more">see all {region.label} trips</span>
                  </button>
                </div>
              ) : (
                <button
                  className="bm-dest-region-collapsed"
                  type="button"
                  onClick={() => setExpandedRegion(region.slug)}
                >
                  <span className="bm-dest-region-label">{region.label}</span>
                  <img loading="lazy" src={`${M}icon-arrow-forward.svg`} width={16} height={16} alt="" aria-hidden />
                </button>
              )}
              {i < DEST_REGIONS.length - 1 && <div className="bm-dest-sep" />}
            </div>
          ))}
        </div>
      </div>

    </Sheet>
  );
}
