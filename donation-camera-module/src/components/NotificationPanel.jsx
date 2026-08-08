import { Bell } from "lucide-react";
import "./NotificationPanel.css";

const STATUS_MESSAGES = {
  draft: {
    title: "Donation Created",
    message: "Your donation has been created successfully."
  },

  submitted: {
    title: "Donation Submitted",
    message: "We're searching for the best NGO match."
  },

  matched: {
    title: "NGO Matched",
    message: "A matching NGO has been found."
  },

  packaging_notified: {
    title: "Packaging Reminder",
    message: "Please prepare your donation before pickup."
  },

  pickup_scheduled: {
    title: "Pickup Scheduled",
    message: "Your pickup has been scheduled."
  },

  collected: {
    title: "Donation Collected",
    message: "The NGO has collected your donation."
  },

  delivered: {
    title: "Donation Delivered",
    message: "Your donation has reached the NGO."
  },

  acknowledged: {
    title: "Thank You!",
    message: "Your donation has been successfully completed."
  }
};

export default function NotificationPanel({ submissions = [] }) {

  const notifications = submissions
    .map((sub) => ({
      ...STATUS_MESSAGES[sub.status],
      date: sub.created_at,
      ngo: sub.ngoName
    }))
    .filter(Boolean)
    .reverse();

  if (notifications.length === 0) return null;

  return (
    <div className="notification-card">

      <div className="notification-title">
        <Bell size={20} />
        Notifications
      </div>

      {notifications.map((n, index) => (

        <div
          className="notification-item"
          key={index}
        >
          <div className="notification-heading">
            {n.title}
          </div>

          <div className="notification-message">
            {n.message}
          </div>

          {n.ngo && (
            <div className="notification-ngo">
              NGO : {n.ngo}
            </div>
          )}

          <div className="notification-date">
            {new Date(n.date).toLocaleString()}
          </div>

        </div>

      ))}

    </div>
  );
}