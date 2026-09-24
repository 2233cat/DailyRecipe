import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Check } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../auth/auth-context";
import { useCatalogStore } from "../recipes/model/catalog-store";
import {
  getNotificationPreference,
  listNotifications,
  markNotificationRead,
  syncPantryReminders,
} from "./api/notification-repository";
import { listPantryLots } from "../pantry/api/pantry-repository";
import styles from "./NotificationCenter.module.css";

export function NotificationCenter() {
  const { configured, user } = useAuth();
  const locale = useCatalogStore((state) => state.locale);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const lastSyncKey = useRef("");
  const notificationKey = useMemo(
    () => ["notifications", user?.id ?? "guest"] as const,
    [user?.id],
  );
  const pantryKey = useMemo(() => ["pantry-lots", user?.id ?? "guest"] as const, [user?.id]);
  const preferenceKey = useMemo(
    () => ["notification-preference", user?.id ?? "guest"] as const,
    [user?.id],
  );
  const notificationsQuery = useQuery({
    queryKey: notificationKey,
    queryFn: listNotifications,
    enabled: configured && Boolean(user),
  });
  const preferenceQuery = useQuery({
    queryKey: preferenceKey,
    queryFn: getNotificationPreference,
    enabled: configured && Boolean(user),
  });
  const pantryQuery = useQuery({
    queryKey: pantryKey,
    queryFn: listPantryLots,
    enabled: configured && Boolean(user),
  });
  const markRead = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKey });
    },
  });

  useEffect(() => {
    if (!user || !preferenceQuery.data || !pantryQuery.data) return;
    const syncKey = `${user.id}:${JSON.stringify(preferenceQuery.data)}:${pantryQuery.data
      .map((lot) => `${lot.id}:${lot.actualExpiryDate}`)
      .join("|")}`;
    if (lastSyncKey.current === syncKey) return;
    lastSyncKey.current = syncKey;

    void syncPantryReminders(pantryQuery.data, preferenceQuery.data)
      .then(() => queryClient.invalidateQueries({ queryKey: notificationKey }))
      .catch(() => {
        lastSyncKey.current = "";
      });
  }, [notificationKey, pantryQuery.data, preferenceQuery.data, queryClient, user]);

  useEffect(() => {
    if (!open) return;

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  if (!configured || !user) return null;

  const notifications = notificationsQuery.data ?? [];
  const unreadCount = notifications.filter((notification) => !notification.readAt).length;

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        className={styles.trigger}
        type="button"
        aria-label={locale === "en" ? "Notifications" : "通知"}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <Bell aria-hidden="true" />
        {unreadCount > 0 ? <span className={styles.badge}>{unreadCount}</span> : null}
      </button>

      {open ? (
        <div
          className={styles.menu}
          role="menu"
          aria-label={locale === "en" ? "Notifications" : "通知"}
        >
          {notifications.length === 0 ? (
            <p className={styles.empty}>
              {locale === "en" ? "No notifications yet." : "暂时没有新通知。"}
            </p>
          ) : (
            notifications.map((notification) => (
              <button
                className={styles.item}
                data-unread={!notification.readAt}
                key={notification.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  if (!notification.readAt) markRead.mutate(notification.id);
                }}
              >
                <span>
                  <strong>{notification.title}</strong>
                  <small>{notification.body}</small>
                </span>
                {notification.readAt ? <Check aria-hidden="true" /> : null}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
