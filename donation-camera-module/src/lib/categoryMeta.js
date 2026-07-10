import { Shirt, Apple, BookOpen, Laptop, Sofa, UtensilsCrossed, Package } from "lucide-react";

export const CATEGORY_META = {
  clothing: { label: "Clothing", icon: Shirt, color: "var(--cat-clothing)", tint: "var(--cat-clothing-tint)" },
  food: { label: "Food", icon: Apple, color: "var(--cat-food)", tint: "var(--cat-food-tint)" },
  books: { label: "Books", icon: BookOpen, color: "var(--cat-books)", tint: "var(--cat-books-tint)" },
  electronics: { label: "Electronics", icon: Laptop, color: "var(--cat-electronics)", tint: "var(--cat-electronics-tint)" },
  furniture: { label: "Furniture", icon: Sofa, color: "var(--cat-furniture)", tint: "var(--cat-furniture-tint)" },
  utensils: { label: "Utensils", icon: UtensilsCrossed, color: "var(--cat-utensils)", tint: "var(--cat-utensils-tint)" },
  other: { label: "Other", icon: Package, color: "var(--cat-other)", tint: "var(--cat-other-tint)" }
};

export function getCategoryMeta(category) {
  return CATEGORY_META[category] || CATEGORY_META.other;
}
