import "./PackagingChecklist.css";

const CHECKLIST = {
  electronics: [
    "Remove batteries if possible",
    "Wrap with bubble wrap",
    "Include charger if available",
    "Pack in a sturdy box",
  ],

  clothing: [
    "Wash and fold neatly",
    "Pack in a clean bag",
    "Separate by size if possible",
  ],

  books: [
    "Stack neatly",
    "Tie or box together",
    "Keep dry",
  ],

  food: [
    "Check expiry date",
    "Seal properly",
    "Avoid damaged packaging",
  ],

  utensils: [
    "Clean before packing",
    "Wrap sharp edges",
  ],

  furniture: [
    "Disassemble if possible",
    "Protect corners",
  ],

  other: [
    "Pack carefully",
    "Label fragile items if needed",
  ],
};

export default function PackagingChecklist({ items }) {

  const category =
    items?.[0]?.category?.toLowerCase() || "other";

  const tips = CHECKLIST[category] || CHECKLIST.other;

  return (
    <div className="packaging-card">

      <div className="packaging-header">

        <div className="packaging-icon">
          📦
        </div>

        <div>
          <h2>Packaging Checklist</h2>

          <p>
            Please prepare your donation before pickup.
          </p>
        </div>

      </div>

      <div className="packaging-category">
        {category.toUpperCase()}
      </div>

      <div className="packaging-list">

        {tips.map((tip, index) => (

          <div
            className="packaging-item"
            key={index}
          >
            <div className="packaging-check">
              ✓
            </div>

            <span>{tip}</span>

          </div>

        ))}

      </div>

    </div>
  );
}