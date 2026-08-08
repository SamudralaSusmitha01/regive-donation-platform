import { useState } from "react";
import {
  UserCircle2,
  Mail,
  Phone,
  MapPin,
  Camera,
  Save
} from "lucide-react";

import "./MyProfile.css";

export default function MyProfile({ onBack }) {
 const [profile, setProfile] = useState({
  name: "",
  email: "",
  phone: "",
  address: ""
});
const handleSave = () => {
  localStorage.setItem("donorProfile", JSON.stringify(profile));
  alert("Profile updated successfully!");
};

  return (
    <div className="profile-page">

      <div className="profile-card">

        {/* Header */}
        <div className="profile-header">

          <div className="profile-avatar">

            <UserCircle2 size={95} />

            <button className="camera-btn">
              <Camera size={18} />
            </button>

          </div>

          <h1>My Profile</h1>

          <p>
            Manage your personal information and donation account.
          </p>

        </div>

        {/* Personal Details */}

        <div className="profile-section">

          <h3>Personal Information</h3>

          <div className="profile-input-group">

            <label>Full Name</label>

            <div className="profile-input">
              <UserCircle2 size={18} />
              <input
                value={profile.name}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    name: e.target.value
                  })
                }
              />
            </div>

          </div>

          <div className="profile-input-group">

            <label>Email</label>

            <div className="profile-input">
              <Mail size={18} />
              <input
                value={profile.email}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    email: e.target.value
                  })
                }
              />
            </div>

          </div>

          <div className="profile-input-group">

            <label>Phone Number</label>

            <div className="profile-input">
              <Phone size={18} />
              <input
                value={profile.phone}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    phone: e.target.value
                  })
                }
              />
            </div>

          </div>

          <div className="profile-input-group">

            <label>Address</label>

            <div className="profile-input">
              <MapPin size={18} />
              <input
                value={profile.address}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    address: e.target.value
                  })
                }
              />
            </div>

          </div>

        </div>

        {/* Donation Statistics */}

        <div className="profile-stats">

          <div className="stat-card">
            <h2>18</h2>
            <span>Total Donations</span>
          </div>

          <div className="stat-card">
            <h2>42</h2>
            <span>People Helped</span>
          </div>

          <div className="stat-card">
            <h2>7</h2>
            <span>NGOs Supported</span>
          </div>

        </div>

        {/* Buttons */}

        <div className="profile-buttons">

          <button
            className="profile-back-btn"
            onClick={onBack}
          >
            Back
          </button>

         <button
  className="profile-save-btn"
  onClick={handleSave}
>
  <Save size={18} />
  Save Changes
</button>

        </div>

      </div>

    </div>
  );
}