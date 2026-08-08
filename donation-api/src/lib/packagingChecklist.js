const checklist = {
  clothing: [
    "Wash and dry all clothes.",
    "Fold neatly.",
    "Pack in a clean plastic bag.",
    "Separate damaged clothes."
  ],

  books: [
    "Keep books dry.",
    "Pack in a cardboard box.",
    "Tie the box securely.",
    "Separate torn books."
  ],

  food: [
    "Check expiry date.",
    "Seal food properly.",
    "Avoid opened packets.",
    "Pack fragile items separately."
  ],

  electronics: [
    "Remove batteries if possible.",
    "Wrap with bubble wrap.",
    "Include charger if available.",
    "Pack in a sturdy box."
  ],

  furniture: [
    "Clean before donation.",
    "Disassemble if possible.",
    "Wrap sharp edges.",
    "Secure loose parts."
  ],

  utensils: [
    "Wash thoroughly.",
    "Dry completely.",
    "Wrap glass items separately.",
    "Pack safely."
  ],

  other: [
    "Pack safely.",
    "Label the package.",
    "Protect fragile items."
  ]
};

export function generateChecklist(items) {

  const result = {};

  items.forEach(item => {

    if (!result[item.category]) {

      result[item.category] =
        checklist[item.category] || checklist.other;

    }

  });

  return result;
}