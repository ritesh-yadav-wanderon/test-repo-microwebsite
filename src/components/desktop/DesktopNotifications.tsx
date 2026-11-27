import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAppNav } from "@/hooks/useAppNav";
import PageSkeleton from "@/components/Skeleton";
import EndMark from "@/components/ui/EndMark";
import { ProfileHeader, ProfileRail, AccountBreadcrumbs } from "./DesktopProfile";
import {
  getNotifications,
  NOTIFICATION_FILTERS,
  type NotificationFilterKey,
} from "@/repositories";
import "./DesktopProfile.css";
import "./DesktopNotifications.css";

const N = "/figma/notifications/";
const DN = "/figma/desktop-notifications/";

/** Desktop Notifications — account shell + feed panel. Figma 6978:33258. */
export default function DesktopNotifications() {
  const { isLoggedIn, authReady } = useAuth();
  const nav = useAppNav();
  const [filter, setFilter] = useState<NotificationFilterKey>("all");
  /** Notifications opened in this session (clears their unread dot). */
  const [read, setRead] = useState<ReadonlySet<string>>(() => new Set());

  useEffect(() => {
    if (!authReady) return;
    if (!isLoggedIn) {
      window.dispatchEvent(
        new CustomEvent("wanderon:open-login", { detail: { redirectTo: "/notifications" } })
      );
      nav.replace("/");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isLoggedIn]);

  if (!authReady || !isLoggedIn) return <PageSkeleton variant="profile" />;

  const notifications = getNotifications();
  const visible =
    filter === "all" ? notifications : notifications.filter((n) => n.category === filter);

  const markRead = (id: string) =>
    setRead((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));

  return (
    <div className="dpr dntf">
      <ProfileHeader />

      <div className="dpr-body">
        <ProfileRail />

        <div className="dntf-panel">
          <AccountBreadcrumbs />
          <div className="dntf-heading">
            <h1 className="dntf-title">Notifications</h1>
            <p className="dntf-subtitle">Channel preferences are managed in Settings.</p>
          </div>

          <div className="dntf-feed">
            <div className="dntf-chips" role="tablist" aria-label="Notification categories">
              {NOTIFICATION_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.key}
                  className={`dntf-chip${filter === f.key ? " dntf-chip--active" : ""}`}
                  onClick={() => setFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {visible.length === 0 ? (
              <p className="dntf-empty">No notifications here yet.</p>
            ) : (
              <div className="dntf-list">
                {visible.map((n) => {
                  const unread = n.unread && !read.has(n.id);
                  const texts = (
                    <>
                      <div className="dntf-card-head">
                        {n.wave && (
                          <img src={`${DN}icon-wave.svg`} width={24} height={24} alt="" aria-hidden />
                        )}
                        <h3 className="dntf-card-title">{n.title}</h3>
                      </div>
                      <div className="dntf-card-body">
                        {n.body.map((line, i) => (
                          <p key={i}>{line}</p>
                        ))}
                      </div>
                    </>
                  );
                  return (
                    <article
                      key={n.id}
                      className={`dntf-card${n.thumb ? " dntf-card--thumb" : ""}${
                        n.wave ? " dntf-card--wave" : ""
                      }`}
                      onClick={() => markRead(n.id)}
                    >
                      {n.thumb ? (
                        <>
                          <img className="dntf-thumb" src={n.thumb} alt="" loading="lazy" />
                          <div className="dntf-card-texts">{texts}</div>
                        </>
                      ) : (
                        texts
                      )}
                      {unread && (
                        <img
                          className="dntf-dot"
                          src={`${N}dot.svg`}
                          width={6}
                          height={6}
                          alt="Unread"
                        />
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
          {/* Grey sign-off closes the content column, not the page */}
          <EndMark variant="watermark" />
        </div>
      </div>
      <footer className="dpr-footer">
        <p>&copy; WANDERON EXPERIENCES PVT LTD, All rights reserved.</p>
      </footer>
    </div>
  );
}
