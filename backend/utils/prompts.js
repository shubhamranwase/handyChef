function formatFilterLines(filters = {}) {
  const constraints = [];
  if (filters.style && filters.style !== "Any") {
    constraints.push(`Cuisine / Style: ${filters.style}`);
  } else {
    constraints.push("Cuisine / Style: Prefer Indian home cooking if natural");
  }
  if (filters.diet && filters.diet !== "Any") {
    constraints.push(`Dietary rule: Strictly ${filters.diet}`);
  }
  if (filters.spice && filters.spice !== "Medium") {
    constraints.push(`Spice level: ${filters.spice}`);
  }
  if (filters.equipment && filters.equipment !== "Any") {
    constraints.push(`Cooking constraint: ${filters.equipment}`);
  }
  return constraints.join("\n- ");
}

export function buildDishesMessages({ ingredients, pantry = [], filters = {} }) {
  const system = `You suggest practical home-cooked dishes based on available ingredients.
Return ONLY valid JSON matching this schema, with no markdown fences or extra text:
{
  "dishes": [
    {
      "id": 1,
      "title": "Dish Name",
      "summary": "One short sentence describing the dish.",
      "prepTime": "20 min",
      "matchPercent": 85,
      "missing": ["optional extra item"]
    }
  ]
}
Rules:
- Provide exactly 3 distinct, realistic dishes.
- Prioritize the main ingredients provided and assume listed pantry staples are available.
- Keep "missing" short (0 to 3 items max).
- Strictly respect these preferences:
- ${formatFilterLines(filters)}`;

  const pantryText =
    pantry.length > 0 ? `\nPantry staples available: ${pantry.join(", ")}` : "";

  const user = `Main ingredients: ${ingredients.join(", ")}${pantryText}
Suggest 3 dishes.`;

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

export function buildRecipeMessages({
  ingredients,
  pantry = [],
  filters = {},
  selectedDish = null,
  remixInstruction = "",
}) {
  const system = `You are a practical home-cooking recipe writer.
Write a clear, accurate recipe in Markdown using the user's ingredients and available pantry staples.
Respect these constraints:
- ${formatFilterLines(filters)}
- Keep extra unmentioned ingredients minimal.
- Follow this EXACT Markdown structure so the app can parse timings and quantities:
# Dish Title
Prep: 10 min | Cook: 20 min | Servings: 2

## Ingredients
- 200 g Paneer
- 1 tbsp Cooking Oil
- 2 tbsp Cream (extra)

## Instructions
1. First step with explicit timings like "simmer for 8 minutes" whenever waiting is needed.
2. Second step.

## Notes
Optional short serving or storage tip.

Formatting rules:
- Use standard numbers or simple fractions (1/2, 1/4, 1.5) at the start of ingredient bullets; avoid vague words like "some" before quantities.
- Append " (extra)" ONLY to ingredients the user did NOT list in Main ingredients or Pantry staples.
- Keep Servings as a single integer.`;

  const pantryText =
    pantry.length > 0 ? `\nPantry staples on hand: ${pantry.join(", ")}` : "";
  const dishText = selectedDish?.title
    ? `\nDish: ${selectedDish.title}${selectedDish.summary ? ` (${selectedDish.summary})` : ""}`
    : "";
  const remixText = remixInstruction
    ? `\nRemix request: ${remixInstruction}`
    : "";

  const user = `Main ingredients: ${ingredients.join(", ")}${pantryText}${dishText}${remixText}`;

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

export function buildSwapMessages({
  ingredient,
  dishTitle = "",
  ingredients = [],
  pantry = [],
  filters = {},
}) {
  const system = `You give practical, concise ingredient substitutions for home cooks.
Reply in 1 to 2 short plain-text sentences (no markdown bullets or headings). Suggest 1 or 2 realistic substitutes with approximate amounts.`;

  const available = [...ingredients, ...pantry].filter(Boolean);
  const availableText =
    available.length > 0
      ? ` User already has: ${available.slice(0, 20).join(", ")}.`
      : "";
  const dishText = dishTitle ? ` in "${dishTitle}"` : "";
  const dietText =
    filters?.diet && filters.diet !== "Any"
      ? ` Dietary rule: ${filters.diet}.`
      : "";

  return [
    { role: "system", content: system },
    {
      role: "user",
      content: `What can I substitute for "${ingredient}"${dishText}?${availableText}${dietText}`,
    },
  ];
}

export function buildPairingMessages({ dishTitle, filters = {} }) {
  const system = `You suggest practical side dishes, breads, condiments, or drinks that pair well with a meal.
Return 3 short bullet points in plain text (one line each: "- Item: brief reason"). Keep suggestions realistic for home cooking.`;

  const dietText =
    filters?.diet && filters.diet !== "Any"
      ? ` Respect dietary preference: ${filters.diet}.`
      : "";

  return [
    { role: "system", content: system },
    {
      role: "user",
      content: `What should I serve with "${dishTitle}"?${dietText}`,
    },
  ];
}
