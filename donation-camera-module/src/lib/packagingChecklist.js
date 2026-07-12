// Packaging checklist generator (Module 3, Weeks 5-6).
// Maps each item category to donor-facing prep instructions.

export const PACKAGING_TIPS = {
  clothing: [
    "Wash or dry-clean items before donating",
    "Fold neatly and pack in a bag or box",
    "Pair up shoes and tie laces together"
  ],
  food: [
    "Check expiry dates - only donate unexpired items",
    "Keep items in their original, sealed packaging",
    "Box items so they don't shift during transport"
  ],
  books: [
    "Wipe off dust or covers",
    "Stack books flat in a sturdy box",
    "Remove any personal notes or bookmarks"
  ],
  electronics: [
    "Wipe the device and remove personal data if applicable",
    "Include chargers/cables if you have them",
    "Wrap in cloth or bubble wrap to prevent scratches"
  ],
  furniture: [
    "Wipe down surfaces",
    "Disassemble if possible for easier transport",
    "Keep screws/hardware in a labeled bag taped to the item"
  ],
  utensils: [
    "Wash and dry thoroughly before packing",
    "Wrap breakables (glass, ceramic) in newspaper or cloth",
    "Group sets together with a rubber band or string"
  ],
  other: [
    "Clean the item if possible",
    "Pack securely for transport",
    "Label the box with a general description"
  ]
};

/**
 * Builds a de-duplicated checklist for a donor's confirmed cart, grouped
 * by the categories actually present (skips categories with no tips).
 */
export function buildPackagingChecklist(items) {
  const categories = [...new Set(items.map((i) => i.category))];
  return categories
    .filter((c) => PACKAGING_TIPS[c])
    .map((category) => ({
      category,
      tips: PACKAGING_TIPS[category]
    }));
}
