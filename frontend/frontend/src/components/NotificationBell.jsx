import React, { useEffect, useState, useRef } from 'react';
import { Bell, CheckCheck, Clock, ShieldAlert } from "lucide-react";
import { api } from "@/services/api";
import { toast } from "sonner";

const NotificationBell = ({ user }) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      // Check if user is patient or staff
      const patientId = user.user_id;
      const response = await api.notifications.forPatient(patientId);
      
      // Check for new notifications to show toast
      const prevUnread = notifications.filter(n => n.status === 'Unread').map(n => n.notification_id);
      const newUnread = response.filter(n => n.status === 'Unread' && !prevUnread.includes(n.notification_id));
      
      if (newUnread.length > 0) {
        newUnread.forEach(n => {
          toast.info("New Notification", { description: n.message });
        });
      }

      setNotifications(response);
      setUnreadCount(response.filter((n) => n.status === "Unread").length);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  };

  useEffect(() => {
    if (!user) return;
    
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);

    // Close dropdown on click outside
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      clearInterval(interval);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [user]);

  const markAllRead = async () => {
    try {
      await api.notifications.markAllRead(user.user_id);
      setNotifications(prev => prev.map(n => ({ ...n, status: 'Read' })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Mark read failed:", err);
    }
  };

  const markSingleRead = async (id) => {
    try {
      await api.notifications.markRead(id);
      setNotifications(prev => prev.map(n => n.notification_id === id ? { ...n, status: 'Read' } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error("Mark single read failed:", err);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl bg-secondary hover:bg-muted transition-all active:scale-95 group"
      >
        <Bell className={`size-5 transition-colors ${unreadCount > 0 ? 'text-primary fill-primary/10' : 'text-muted-foreground group-hover:text-foreground'}`} />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-critical text-[10px] font-bold text-critical-foreground animate-in zoom-in">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-card border border-border rounded-2xl shadow-glow overflow-hidden z-[60] animate-in slide-in-from-top-2 duration-200">
          <div className="p-4 border-b border-border flex items-center justify-between bg-muted/30">
            <h3 className="font-display font-bold text-sm">Notifications</h3>
            {unreadCount > 0 && (
              <button 
                onClick={markAllRead}
                className="text-[10px] uppercase tracking-wider font-bold text-primary hover:underline flex items-center gap-1"
              >
                <CheckCheck className="size-3" /> Mark all read
              </button>
            )}
          </div>
          
          <div className="max-h-[350px] overflow-y-auto divide-y divide-border scrollbar-thin">
            {notifications.length === 0 ? (
              <div className="p-10 text-center flex flex-col items-center">
                <Bell className="size-8 text-muted-foreground/30 mb-2" />
                <p className="text-xs text-muted-foreground">No notifications yet.</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div 
                  key={n.notification_id} 
                  className={`p-4 flex gap-3 transition-colors hover:bg-muted/30 ${n.status === 'Unread' ? 'bg-primary/5' : ''}`}
                  onClick={() => n.status === 'Unread' && markSingleRead(n.notification_id)}
                >
                  <div className={`size-8 rounded-lg grid place-items-center shrink-0 ${n.status === 'Unread' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                    <ShieldAlert className="size-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm leading-snug ${n.status === 'Unread' ? 'font-semibold' : 'text-muted-foreground'}`}>
                      {n.message}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                      <Clock className="size-3" />
                      {new Date(n.created_at).toLocaleString()}
                    </div>
                  </div>
                  {n.status === 'Unread' && <div className="size-2 rounded-full bg-primary shrink-0 mt-1.5" />}
                </div>
              ))
            )}
          </div>
          
          <div className="p-3 border-t border-border bg-muted/30 text-center">
            <button className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
              View all notification history
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;