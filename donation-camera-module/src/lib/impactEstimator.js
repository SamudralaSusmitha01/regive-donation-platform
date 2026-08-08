const CATEGORY_IMPACT = {
  clothing: {
    people: 2,
    waste: 0.8,
    carbon: 3
  },

  food: {
    people: 4,
    waste: 1.5,
    carbon: 2
  },

  books: {
    people: 1,
    waste: 0.6,
    carbon: 1.8
  },

  electronics: {
    people: 1,
    waste: 4,
    carbon: 10
  },

  furniture: {
    people: 3,
    waste: 12,
    carbon: 18
  },

  utensils: {
    people: 2,
    waste: 1.2,
    carbon: 2.5
  },

  other: {
    people: 1,
    waste: 1,
    carbon: 2
  }
};

export function estimateImpact(items) {
  let people = 0;
  let waste = 0;
  let carbon = 0;

  for (const item of items) {
    const factor =
      CATEGORY_IMPACT[item.category] || CATEGORY_IMPACT.other;

    const qty = item.quantity || 1;

    people += factor.people * qty;
    waste += factor.waste * qty;
    carbon += factor.carbon * qty;
  }

  const score = Math.min(
    100,
    Math.round(
      people * 5 +
      waste * 2 +
      carbon
    )
  );

  return {
    people,
    waste: waste.toFixed(1),
    carbon: carbon.toFixed(1),
    score
  };
}