import "./Profile.css";

export default function Profile({ donor, onBack }) {
  return (
    <div className="profile-page">

      <div className="profile-card">

        <button className="back-btn" onClick={onBack}>
          ← Back
        </button>

        <div className="profile-header">

          <div className="profile-avatar">
            👤
          </div>

          <h2>My Profile</h2>

          <p>Manage your personal information</p>

        </div>

        <div className="profile-info">

          <div className="info-box">
            <label>Name</label>
            <input
              type="text"
              value={donor?.name || ""}
              readOnly
            />
          </div>

          <div className="info-box">
            <label>Email</label>
            <input
              type="email"
              value={donor?.email || ""}
              readOnly
            />
          </div>

          <div className="info-box">
            <label>Phone</label>
            <input
              type="text"
              value={donor?.phone || ""}
              readOnly
            />
          </div>

          <div className="info-box">
            <label>Address</label>
            <textarea
              rows="3"
              value={donor?.address || ""}
              readOnly
            />
          </div>

        </div>

        <button className="edit-btn">
          Edit Profile
        </button>

      </div>

    </div>
  );
}