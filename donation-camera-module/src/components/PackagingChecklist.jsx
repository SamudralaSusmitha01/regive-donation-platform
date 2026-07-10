import { buildPackagingChecklist } from "../lib/packagingChecklist.js";
import CategoryTag from "./CategoryTag.jsx";

/**
 * PackagingChecklist
 *
 * Shows prep instructions grouped by the categories in the donor's cart.
 */
export default function PackagingChecklist({ items }) {
  const checklist = buildPackagingChecklist(items);
  if (checklist.length === 0) return null;

  return (
    <div style={{ textAlign: "left", marginTop: 22 }}>
      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          fontWeight: 500,
          textTransform: "uppercase",
          letterSpacing: "0.02em",
          color: "var(--color-ink-soft)",
          marginBottom: 10
        }}
      >
        How to prepare your items
      </div>
      {checklist.map(({ category, tips }) => (
        <div key={category} style={{ marginBottom: 14 }}>
          <div style={{ marginBottom: 6 }}>
            <CategoryTag category={category} size="sm" />
          </div>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {tips.map((tip, i) => (
              <li key={i} style={{ fontSize: 13, color: "var(--color-ink-soft)", marginBottom: 3, lineHeight: 1.5 }}>
                {tip}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
