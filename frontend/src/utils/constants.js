export const DEFAULT_PANTRY = [
  { name: "Salt", active: true },
  { name: "Cooking Oil", active: true },
  { name: "Turmeric", active: true },
  { name: "Cumin", active: true },
  { name: "Red Chili Powder", active: true },
  { name: "Garlic", active: true },
];

export const DEFAULT_FILTERS = {
  diet: "Any",
  spice: "Medium",
  equipment: "Any",
  style: "Indian",
};

export const FILTER_GROUPS = [
  {
    key: "diet",
    label: "Diet",
    options: ["Any", "Veg", "Vegan", "High-Protein", "No Onion/Garlic"],
  },
  {
    key: "spice",
    label: "Spice",
    options: ["Mild", "Medium", "Spicy"],
  },
  {
    key: "equipment",
    label: "Setup",
    options: [
      "Any",
      "Single Pan",
      "Pressure Cooker",
      "Air Fryer",
      "Under 20 min",
    ],
  },
  {
    key: "style",
    label: "Style",
    options: [
      "Indian",
      "North Indian",
      "South Indian",
      "Street Food",
      "Indo-Chinese",
      "Global",
    ],
  },
];

export const STARTER_COMBOS = [
  {
    label: "Paneer, Tomato, Onion",
    items: ["Paneer", "Tomato", "Onion", "Ginger"],
  },
  {
    label: "Eggs, Rice, Spring Onion",
    items: ["Eggs", "Cooked Rice", "Spring Onion", "Soy Sauce"],
  },
  {
    label: "Potatoes, Peas, Green Chili",
    items: ["Potatoes", "Green Peas", "Green Chili", "Coriander"],
  },
];
