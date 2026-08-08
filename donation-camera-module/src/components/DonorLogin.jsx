import { useState } from "react";
import { Eye, EyeOff, HeartHandshake } from "lucide-react";
import { donorLogin } from "../lib/api";
import "./DonorLogin.css";
import GoogleTranslate from "./GoogleTranslate";

export default function DonorLogin({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      setError("Please enter email and password");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await donorLogin(email, password);

      localStorage.setItem(
        "regive_donor",
        JSON.stringify(result.donor)
      );

      onLogin();

    } catch (err) {
      setError(err.message || "Login Failed");
    } finally {
      setLoading(false);
    }
  };
return (
  <div className="login-page">

    {/* Navbar */}

    <nav className="login-navbar">

      <div className="logo">

        <HeartHandshake size={34} />

        <div>
          <h2>ReGive</h2>
          <span>AI Donation Platform</span>
        </div>

      </div>

      <div className="language-wrapper">
  <GoogleTranslate />
</div>

    </nav>

    {/* Main */}

    <div className="login-container">

      {/* Left */}

      <div className="login-left">

        <h1>
          Welcome Back 👋
        </h1>

        <p>
          Login to continue your donation journey.
        </p>

        <form onSubmit={handleSubmit}>

          <label>Email</label>

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e)=>setEmail(e.target.value)}
          />

          <label>Password</label>

          <div className="password-box">

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e)=>setPassword(e.target.value)}
            />

            <button
              type="button"
              className="eye-btn"
              onClick={()=>setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff/> : <Eye/>}
            </button>

          </div>

          <div className="forgot">

            <button type="button">
              Forgot Password?
            </button>

          </div>

          {error &&

            <div className="error-box">
              {error}
            </div>

          }

          <button
            type="submit"
            className="login-btn"
            disabled={loading}
          >

            {loading ? "Signing In..." : "Login"}

          </button>

          <p className="register">

            New Donor?

            <button type="button">

              Register

            </button>

          </p>

        </form>

      </div>

      {/* Right */}

      <div className="login-right">

        <h2>Donate Smarter</h2>

        <h3>Connect with verified NGOs</h3>

        <p>

          ReGive uses AI to match your donation with NGOs
          that need it the most.

        </p>

      </div>

    </div>

  </div>
);
}