import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

export default function NotificationBell({ ngoId }) {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
    try {
      const res = await fetch(
        `${API}/notifications?ngoId=${ngoId}`
      );

      const data = await res.json();

      setNotifications(data.notifications || []);
    } catch (err) {
      console.error(err);
    }
  }

  async function markRead(id) {

    await fetch(
      `${API}/notifications/${id}/read`,
      {
        method: "PATCH"
      }
    );

    loadNotifications();
  }

  const unread = notifications.filter(n => !n.is_read).length;

  return (
    <div className="notification-wrapper">

      <button
        className="notification-btn"
        onClick={() => setOpen(!open)}
      >
        🔔

        {unread > 0 &&
          <span className="notification-count">
            {unread}
          </span>}
      </button>

      {open && (

        <div className="notification-dropdown">

          <h3>Notifications</h3>

          {notifications.length === 0 && (
            <p>No Notifications</p>
          )}

          {notifications.map(n => (

            <div
              key={n.id}
              className={`notification-card ${n.is_read ? "" : "unread"}`}
              onClick={() => markRead(n.id)}
            >

              <h4>{n.title}</h4>

              <p>{n.message}</p>

              <small>
                {new Date(n.sent_at).toLocaleString()}
              </small>

            </div>

          ))}

        </div>

      )}

    </div>
  );
}