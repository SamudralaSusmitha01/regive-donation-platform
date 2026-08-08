// import { useEffect } from "react";
// import "./Settings.css";
// import { fetchSettings, saveSettings } from "../lib/settingsApi";

// export default function Settings({
//   settings,
//   setSettings,
//   onBack,
//   onLogout,
// }) {
//   useEffect(() => {
//     if (!settings.email) return;

//     const loadSettings = async () => {
//       try {
//         const data = await fetchSettings(settings.email);

//         if (data) {
//           setSettings((prev) => ({
//             ...prev,
//             language: data.language || "English",
//             notifications: data.notifications,
//             darkMode: data.dark_mode,
//           }));
//         }
//       } catch (err) {
//         console.error(err);
//       }
//     };

//     loadSettings();
//   }, []);

//  const handleSave = async () => {
//   try {
//     await saveSettings(settings);

//     setSettings({
//       ...settings,
//       darkMode: Boolean(settings.darkMode),
//       notifications: Boolean(settings.notifications)
//     });

//     alert("Settings saved successfully!");
//   } catch (err) {
//     console.error(err);
//     alert("Failed to save settings.");
//   }
// };

//   const openTranslator = () => {
//     const combo = document.querySelector(".goog-te-combo");

//     if (combo) {
//       combo.style.display = "block";
//       combo.focus();
//       combo.click();
//     } else {
//       alert("Google Translator is loading...");
//     }
//   };

  

//   return (
//     <div className="settings-page">
//       <div className="settings-card">
//         <button className="back-btn" onClick={onBack}>
//           ← Back
//         </button>

//         <h2>⚙ Settings</h2>

//         <p className="subtitle">
//           Manage your account preferences
//         </p>

//         <div className="settings-list">

//           <div className="setting-item">
//             <span>🔒 Change Password</span>

//             <button onClick={() => onChangePassword()}>
//   Change
// </button>
//           </div>

//           <div className="setting-item">
//             <span>🌐 Language</span>

//             <button onClick={openTranslator}>
//               Change Language
//             </button>
//           </div>

//           <div className="setting-item">
//             <span>🔔 Notifications</span>

//             <input
//               type="checkbox"
//               checked={settings.notifications}
//               onChange={(e) =>
//                 setSettings({
//                   ...settings,
//                   notifications: e.target.checked,
//                 })
//               }
//             />
//           </div>

//           <div className="setting-item">
//             <span>🌙 Dark Mode</span>

//             <input
//               type="checkbox"
//               checked={settings.darkMode}
//               onChange={(e) =>
//                 setSettings({
//                   ...settings,
//                   darkMode: e.target.checked,
//                 })
//               }
//             />
//           </div>

//         </div>

//         <button
//           className="save-btn"
//           onClick={handleSave}
//         >
//           Save Settings
//         </button>

//         <button
//           className="logout-btn"
//           onClick={onLogout}
//         >
//           Logout
//         </button>
//       </div>
//     </div>
//   );
// }


import { useEffect } from "react";
import "./Settings.css";
import {
  fetchSettings,
  saveSettings,
} from "../lib/settingsApi";

export default function Settings({
  settings,
  setSettings,
  onBack,
  onLogout,
}) {
  // Load settings from backend
  useEffect(() => {
    if (!settings.email) return;

    const loadSettings = async () => {
      try {
        const data = await fetchSettings(settings.email);

        if (data) {
          setSettings((prev) => ({
            ...prev,
            email: data.email,
            language: data.language || "English",
            notifications: Boolean(data.notifications),
            darkMode: Boolean(data.dark_mode),
          }));
        }
      } catch (err) {
        console.error("Failed to load settings:", err);
      }
    };

    loadSettings();
  }, []);

  // Save settings to backend
  const handleSave = async () => {
    try {
      await saveSettings({
        email: settings.email,
        language: settings.language,
        notifications: Boolean(settings.notifications),
        darkMode: Boolean(settings.darkMode),
      });

      alert("Settings saved successfully!");
    } catch (err) {
      console.error("Failed to save settings:", err);
      alert("Failed to save settings.");
    }
  };

  // Google Translate
 const openTranslator = () => {
  const combo = document.querySelector(".goog-te-combo");

  if (!combo) {
    alert("Google Translator is still loading. Please try again.");
    return;
  }

  combo.style.display = "block";
  combo.focus();
  combo.click();
};

  // Change Password
  const handleChangePassword = () => {
    alert("Change Password feature will be connected next.");
  };

  return (
    <div className="settings-page">

      <div className="settings-card">

        {/* Back */}

        <button
          className="back-btn"
          onClick={onBack}
        >
          ← Back
        </button>

        <h2>⚙ Settings</h2>

        <p className="subtitle">
          Manage your account preferences
        </p>

        <div className="settings-list">

          {/* Change Password */}

          <div className="setting-item">

            <span>
              🔒 Change Password
            </span>

            <button
              type="button"
              onClick={handleChangePassword}
            >
              Change
            </button>

          </div>

          {/* Language */}

          <div className="setting-item">

            <span>
              🌐 Language
            </span>

            <button
              type="button"
              onClick={openTranslator}
            >
              Change Language
            </button>

          </div>

          {/* Notifications */}

          <div className="setting-item">

            <span>
              🔔 Notifications
            </span>

            <input
              type="checkbox"
              checked={Boolean(settings.notifications)}
              onChange={(e) => {
                setSettings((prev) => ({
                  ...prev,
                  notifications: e.target.checked,
                }));
              }}
            />

          </div>

          {/* Dark Mode */}

          <div className="setting-item">

            <span>
              🌙 Dark Mode
            </span>

           <input
  type="checkbox"
  checked={false}
  disabled
 />

          </div>

        </div>

        {/* Save */}

        <button
          type="button"
          className="save-btn"
          onClick={handleSave}
        >
          Save Settings
        </button>

        {/* Logout */}

        <button
          type="button"
          className="logout-btn"
          onClick={onLogout}
        >
          Logout
        </button>

      </div>

    </div>
  );
}