import { useState } from "react";
import DesktopNotifications from "@/components/desktop/DesktopNotifications";
import MobileAccountHeader from "@/components/MobileAccountHeader";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import {
  getNotifications,
  NOTIFICATION_FILTERS,
  type Notification,
  type NotificationFilterKey,
} from "@/repositories";
import "./Notifications.css";

const N = "/figma/notifications/";

/* Waving-hand emoji (Figma 5077:36825 "Component 116"). */
const WAVE_ICON = "/figma/desktop-notifications/icon-wave.svg";

export interface NotificationsViewProps {
  onBack: () => void;
  onExit: () => void;
}

/** Mobile Notifications screen — profile segment (Figma 3626:9518). */
export function NotificationsView({ onBack, onExit }: NotificationsViewProps) {
  const [filter, setFilter] = useState<NotificationFilterKey>("all");
  const isDesktop = useIsDesktop();

  // Desktop renders the account shell + feed panel (Figma 6978:33258).
  if (isDesktop) return <DesktopNotifications />;

  const notifications: Notification[] = getNotifications();
  const visible =
    filter === "all" ? notifications : notifications.filter((n) => n.category === filter);

  return (
    <div className="ntf-page">
      <MobileAccountHeader title="Notifications" right="close" onBack={onBack} onClose={onExit} />

      {/* Category filter chips */}
      <div className="ntf-filters" role="tablist" aria-label="Notification categories">
        {NOTIFICATION_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={filter === f.key}
            className={`ntf-chip${filter === f.key ? " ntf-chip--active" : ""}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="ntf-list">
        {visible.length === 0 ? (
          <p className="ntf-empty">No notifications here yet.</p>
        ) : (
          visible.map((n) => (
            <article className="ntf-card" key={n.id}>
              {n.thumb ? (
                <div className="ntf-card-row">
                  <img className="ntf-thumb" src={n.thumb} alt="" loading="lazy" />
                  <div className="ntf-card-texts">
                    <h3 className="ntf-card-title">{n.title}</h3>
                    {n.body.map((line, i) => (
                      <p className="ntf-card-body" key={i}>
                        {line}
                      </p>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="ntf-card-head">
                    {n.wave && (
                      <img className="ntf-wave" src={WAVE_ICON} width={24} height={24} alt="" aria-hidden />
                    )}
                    <h3 className="ntf-card-title">{n.title}</h3>
                  </div>
                  {n.body.map((line, i) => (
                    <p className="ntf-card-body" key={i}>
                      {line}
                    </p>
                  ))}
                </>
              )}
              {n.unread && (
                <img loading="lazy" className="ntf-dot" src={`${N}dot.svg`} width={6} height={6} alt="" aria-hidden />
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
}

