import { Heart } from "lucide-react";
import { CATEGORY_META } from "../lib/categoryMeta.js";
import "./Hero.css";

const ORBIT_CATEGORIES = ["clothing", "books", "electronics", "furniture", "utensils", "food"];

/**
 * HeroBand - the start screen's signature visual: a bold dark band with
 * donation category icons tilted and floating around a central heart,
 * tying the app's recurring category-tag motif into the very first thing
 * a donor sees.
 */
export default function HeroBand() {
  return (
    <div className="hero-band">
      <div className="hero-band__glow" />
      <span className="hero-band__brand">Regive</span>
      <div className="hero">
        {ORBIT_CATEGORIES.map((cat, i) => {
          const meta = CATEGORY_META[cat];
          const Icon = meta.icon;
          return (
            <div key={cat} className={`hero__icon hero__icon--${i + 1}`}>
              <div className="hero__icon-inner" style={{ background: meta.tint, color: meta.color }}>
                <Icon size={22} strokeWidth={2.25} />
              </div>
            </div>
          );
        })}
        <div className="hero__center">
          <Heart size={28} strokeWidth={2.25} color="#16332C" fill="#16332C" fillOpacity={0.12} />
        </div>
      </div>
    </div>
  );
}
