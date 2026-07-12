import { getCategoryMeta } from "../lib/categoryMeta.js";
import "./CategoryTag.css";

/**
 * CategoryTag - the app's signature visual motif: a small icon+color tag
 * for a donation category, styled like a real thrift-store/donation tag.
 * Used consistently in the cart, match results, packaging checklist, and
 * the NGO portal's demand registry.
 */
export default function CategoryTag({ category, size = "md" }) {
  const meta = getCategoryMeta(category);
  const Icon = meta.icon;

  return (
    <span
      className={`category-tag category-tag--${size}`}
      style={{ color: meta.color, background: meta.tint }}
    >
      <Icon size={size === "sm" ? 12 : 14} strokeWidth={2.25} />
      {meta.label}
    </span>
  );
}
