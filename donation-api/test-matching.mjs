import { matchCartToNgos } from "./src/lib/matchingEngine.js";

// Simulated /api/demands response (mirrors what the real endpoint returns)
const demands = [
  { id: "d1", ngo_id: "ngo-1", ngo_name: "Hope Foundation", category: "clothing", item_label: "Winter jackets", quantity_needed: 20, priority: "high", ngo_latitude: 17.45, ngo_longitude: 78.47 },
  { id: "d2", ngo_id: "ngo-1", ngo_name: "Hope Foundation", category: "food", item_label: "Rice bags", quantity_needed: 50, priority: "urgent", ngo_latitude: 17.45, ngo_longitude: 78.47 },
  { id: "d3", ngo_id: "ngo-2", ngo_name: "Shelter Trust", category: "books", item_label: "Children's story books", quantity_needed: 30, priority: "medium", ngo_latitude: 17.44, ngo_longitude: 78.39 },
  { id: "d4", ngo_id: "ngo-3", ngo_name: "Care Circle", category: "clothing", item_label: "Kids clothing", quantity_needed: 15, priority: "low", ngo_latitude: 17.50, ngo_longitude: 78.55 }
];

// Simulated donor cart (this is what ItemCart.jsx's onSubmit hands off)
const cart = [
  { id: "item-1", category: "clothing", label: "Winter jacket", quantity: 5 },
  { id: "item-2", category: "food", label: "Rice bag", quantity: 10 }
];

const donorLocation = { latitude: 17.46, longitude: 78.48 }; // close to Hope Foundation

console.log("=== Test 1: cart with clothing + food, donor near Hope Foundation ===");
console.log(JSON.stringify(matchCartToNgos(cart, demands, donorLocation), null, 2));

console.log("\n=== Test 2: no location provided (should still work, neutral proximity) ===");
console.log(JSON.stringify(matchCartToNgos(cart, demands, null), null, 2));

console.log("\n=== Test 3: cart with a category nobody needs (electronics) ===");
const noMatchCart = [{ id: "item-3", category: "electronics", label: "Old laptop", quantity: 1 }];
console.log(JSON.stringify(matchCartToNgos(noMatchCart, demands, donorLocation), null, 2));
