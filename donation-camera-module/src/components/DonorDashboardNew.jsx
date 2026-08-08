import "./DonorPortal.css";
import {
  Bell,
  User,
  LogOut,
  Plus,
  HeartHandshake
} from "lucide-react";

export default function DonorPortal() {

  return (

    <div className="portal">

      {/* Top Navigation */}

      <nav className="portal-nav">

        <div className="portal-logo">

          <HeartHandshake size={32}/>

          <div>

            <h2>ReGive</h2>

            <span>Donor Portal</span>

          </div>

        </div>

        <div className="portal-right">

          <Bell className="nav-icon"/>

          <User className="nav-icon"/>

          <button className="logout-btn">

            <LogOut size={18}/>

            Logout

          </button>

        </div>

      </nav>

      {/* Hero */}

      <section className="hero-card">

        <div>

          <h1>

            Welcome Back 👋

          </h1>

          <p>

            Manage all your donations from one place.

          </p>

        </div>

        <button className="donate-btn">

          <Plus size={20}/>

          Donate Item

        </button>

      </section>

    </div>

  );

}