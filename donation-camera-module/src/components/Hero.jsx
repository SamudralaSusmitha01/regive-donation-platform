import { Camera, ArrowRight, HeartHandshake } from "lucide-react";
import "./Hero.css";

export default function HeroBand({ onOpenCamera }) {
  return (
    <section className="hero">

      <div className="hero-left">

        <div className="hero-badge">
          ❤️ AI Powered Donation Platform
        </div>

        <h1>
          Give Your Items
          <br />
          A Second Life.
        </h1>

        <p>
          ReGive connects donors with verified NGOs using AI.
          Donate clothes, books, food, electronics and much more
          with just one photo.
        </p>

        <div className="hero-buttons">

          <button
            className="hero-primary"
            onClick={onOpenCamera}
          >
            <Camera size={20}/>
            Open Camera
          </button>

          <button
  className="hero-secondary"
  onClick={() =>
    document
      .getElementById("live-requests")
      ?.scrollIntoView({ behavior: "smooth" })
  }
>
  Learn More
  <ArrowRight size={18} />
</button>

        </div>

      </div>

      <div className="hero-right">

        <div className="hero-card">

          <HeartHandshake
            size={70}
            color="#4F46E5"
          />

          <h2>Donate Smarter</h2>

          <p>

            AI automatically detects donated items
            and matches them with NGOs that need them most.

          </p>

        </div>

      </div>

    </section>
  );
}