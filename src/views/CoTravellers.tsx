import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAppNav } from "@/hooks/useAppNav";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import PageSkeleton from "@/components/Skeleton";
import EndMark from "@/components/ui/EndMark";
import { ProfileHeader, ProfileRail, AccountBreadcrumbs } from "@/components/desktop/DesktopProfile";
import "@/components/desktop/DesktopProfile.css";
import MobileAccountHeader from "@/components/MobileAccountHeader";
import CoTravellerModal, { type TravellerDetails } from "@/components/CoTravellerModal";
import { useCoTravellers, travellerFullName } from "@/hooks/useCoTravellers";
import "./CoTravellers.css";

const CT = "/figma/co-travellers/";

function ageFrom(dob: string) {
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  if (now < new Date(now.getFullYear(), d.getMonth(), d.getDate())) age -= 1;
  return age;
}

const fullName = travellerFullName;

/** Content panel — desktop Figma 6964:32520; mobile (`mobile`) Figma 6750:15557,
 *  which drops the heading and uses a plain "+ Add New Traveller" button. */
function CoTravellersPanel({ mobile = false }: { mobile?: boolean }) {
  const { user } = useAuth();
  // Saved in the browser and shared with the booking pages.
  const { travellers, add, update, remove } = useCoTravellers();
  /** null = modal closed, "new" = adding, otherwise the id being edited. */
  const [editing, setEditing] = useState<string | null>(null);

  // Prefill for "Mark as Self" from the signed-in account.
  const [selfFirst, ...selfRest] = (user?.name ?? "").split(" ");
  const self: Partial<TravellerDetails> = {
    firstName: selfFirst ?? "",
    lastName: selfRest.join(" "),
    countryCode: user?.countryCode ?? "+91",
    whatsapp: user?.phone ?? "",
  };

  const save = (d: TravellerDetails) => {
    if (editing === "new") {
      add(d, d.isSelf ? "Self" : undefined);
    } else if (editing) {
      const current = travellers.find((t) => t.id === editing);
      update(editing, { ...d, relation: d.isSelf ? "Self" : current?.relation });
    }
    setEditing(null);
  };

  const editingTraveller = travellers.find((t) => t.id === editing);

  return (
    <div className={`ctv-panel${mobile ? " ctv-panel--mobile" : ""}`}>
      {!mobile && (
        <div className="ctv-heading">
          <h1 className="ctv-title">Co-travellers</h1>
          <p className="ctv-subtitle">Save traveller details once and reuse them on every booking.</p>
        </div>
      )}

      {travellers.length > 0 ? (
        <div className="ctv-grid">
          {travellers.map((t) => {
            const name = fullName(t);
            const age = ageFrom(t.dob);
            const meta = [age !== null ? `${age} yrs` : null, t.relation ?? t.gender].filter(Boolean).join(" · ");
            return (
              <article key={t.id} className="ctv-card">
                <div className="ctv-card-info">
                  <span className="ctv-avatar" aria-hidden>
                    <img src={`${CT}icon-person.svg`} width={17.0688} height={17.0688} alt="" />
                  </span>
                  <div className="ctv-card-texts">
                    <p className="ctv-card-name">{name}</p>
                    <p className="ctv-card-meta">{meta}</p>
                  </div>
                </div>
                <div className="ctv-card-actions">
                  <button
                    type="button"
                    className="ctv-pill ctv-pill--delete"
                    aria-label={`Delete ${name}`}
                    onClick={() => remove(t.id)}
                  >
                    Delete
                    <img src={`${CT}icon-delete.svg`} width={12} height={12} alt="" aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="ctv-pill ctv-pill--edit"
                    aria-label={`Edit ${name}`}
                    onClick={() => setEditing(t.id)}
                  >
                    Edit
                    <img src={`${CT}icon-edit.svg`} width={12} height={12} alt="" aria-hidden />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="ctv-empty">No co-travellers saved yet.</p>
      )}

      {mobile ? (
        <button type="button" className="ctv-madd" onClick={() => setEditing("new")}>
          + Add New Traveller
        </button>
      ) : (
        <button type="button" className="ctv-add" onClick={() => setEditing("new")}>
          <span className="ctv-add-icon" aria-hidden>
            <img src={`${CT}icon-people-add-20.svg`} width={20} height={20} alt="" />
          </span>
          <span className="ctv-add-label">Add Co-Travellers</span>
        </button>
      )}

      <CoTravellerModal
        key={editing ?? "closed"}
        open={editing !== null}
        initial={editingTraveller}
        self={self}
        // Mobile sheet title (Figma 10224:19182): this traveller's position.
        title={`Traveller ${
          editing && editing !== "new"
            ? travellers.findIndex((t) => t.id === editing) + 1
            : travellers.length + 1
        }: Personal Details`}
        onSave={save}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}

/** Co-travellers account page (/co-travellers). Desktop: Figma 6964:32419. */
export default function CoTravellers() {
  const { isLoggedIn, authReady } = useAuth();
  const nav = useAppNav();
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (!authReady) return;
    if (!isLoggedIn) {
      window.dispatchEvent(
        new CustomEvent("wanderon:open-login", { detail: { redirectTo: "/co-travellers" } })
      );
      nav.replace("/");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isLoggedIn]);

  if (!authReady || !isLoggedIn) return <PageSkeleton variant="profile" />;

  if (isDesktop) {
    return (
      <div className="dpr ctv-page">
        <ProfileHeader />
        <div className="dpr-body">
          <ProfileRail />
          <div className="dpr-content">
            <AccountBreadcrumbs />
            <CoTravellersPanel />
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
    <div className="ctv-mpage">
      <MobileAccountHeader title="Account / Co-travellers" onBack={() => nav.push("/profile")} />
      <div className="ctv-mbody">
        <CoTravellersPanel mobile />
      </div>
      <EndMark variant="mobile" />
    </div>
  );
}
