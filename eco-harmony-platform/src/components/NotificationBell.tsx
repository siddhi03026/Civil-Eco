import { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { getToken } from "@/lib/auth-store";
import { toast } from "sonner";

export interface AppNotification {
  _id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await apiRequest<{ unreadCount: number; notifications: AppNotification[] }>(
        "/notifications",
        { token }
      );
      setItems(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // Ignore silent polling errors
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 30_000);
    return () => clearInterval(timer);
  }, []);

  const markRead = async (id: string) => {
    const token = getToken();
    if (!token) return;
    try {
      await apiRequest(`/notifications/${id}/read`, { method: "PUT", token });
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    const token = getToken();
    if (!token) return;
    try {
      await apiRequest("/notifications/read-all", { method: "PUT", token });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success("All notifications marked as read");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update notifications");
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) loadNotifications();
        }}
        className="p-2 rounded-lg hover:bg-muted relative"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-primary text-[10px] font-bold text-primary-foreground flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-border bg-card shadow-glow z-50 overflow-hidden">
          <div className="p-3.5 border-b border-border flex items-center justify-between">
            <span className="font-semibold text-sm">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
            {items.length === 0 && (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No notifications yet.
              </div>
            )}
            {items.map((n) => (
              <button
                key={n._id}
                type="button"
                onClick={() => {
                  if (!n.isRead) markRead(n._id);
                }}
                className={`w-full text-left p-3.5 hover:bg-secondary/60 transition-colors ${
                  !n.isRead ? "bg-primary-soft/40" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-medium text-xs">{n.title}</div>
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-primary shrink-0 mt-1" />}
                </div>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{n.message}</p>
                <div className="text-[10px] text-muted-foreground mt-1.5">
                  {new Date(n.createdAt).toLocaleString()}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
