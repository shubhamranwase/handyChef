import {
  generateRecipeMarkdown,
  streamRecipeMarkdown,
  suggestDishes,
  suggestPairings,
  suggestSwap,
} from "../services/geminiService.js";

function cleanStringList(value, limit = 30) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)
    .slice(0, limit);
}

function parseFilters(raw) {
  const obj = raw && typeof raw === "object" ? raw : {};
  return {
    diet: typeof obj.diet === "string" ? obj.diet.trim() : "Any",
    spice: typeof obj.spice === "string" ? obj.spice.trim() : "Medium",
    equipment:
      typeof obj.equipment === "string" ? obj.equipment.trim() : "Any",
    style: typeof obj.style === "string" ? obj.style.trim() : "Indian",
  };
}

function parseRecipeBody(body) {
  if (!Array.isArray(body?.ingredients)) {
    return { error: "Please provide an array of ingredients." };
  }

  const ingredients = cleanStringList(body.ingredients, 30);
  if (ingredients.length === 0) {
    return { error: "Please include at least one ingredient." };
  }

  const pantry = cleanStringList(body.pantry, 30);
  const filters = parseFilters(body.filters);

  const selectedDish =
    body.selectedDish && typeof body.selectedDish.title === "string"
      ? {
        title: body.selectedDish.title.trim().slice(0, 120),
        summary:
          typeof body.selectedDish.summary === "string"
            ? body.selectedDish.summary.trim().slice(0, 240)
            : "",
        missing: cleanStringList(body.selectedDish.missing, 6),
      }
      : null;

  const remixInstruction =
    typeof body.remixInstruction === "string"
      ? body.remixInstruction.trim().slice(0, 200)
      : "";

  return {
    payload: { ingredients, pantry, filters, selectedDish, remixInstruction },
  };
}

function attachAbortSignal(res) {
  const abortController = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });
  return abortController.signal;
}

export async function getDishSuggestions(req, res, next) {
  const { payload, error } = parseRecipeBody(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const signal = attachAbortSignal(res);

  try {
    const dishes = await suggestDishes(payload, { signal });
    return res.json({ dishes });
  } catch (err) {
    if (err.name === "AbortError" || signal.aborted) {
      return undefined;
    }
    return next(err);
  }
}

export async function createRecipe(req, res, next) {
  try {
    const { payload, error } = parseRecipeBody(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const recipe = await generateRecipeMarkdown(payload);
    return res.json({ recipe });
  } catch (err) {
    return next(err);
  }
}

export async function streamRecipe(req, res, next) {
  const { payload, error } = parseRecipeBody(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const signal = attachAbortSignal(res);

  try {
    for await (const token of streamRecipeMarkdown(payload, { signal })) {
      if (res.writableEnded || res.destroyed) break;
      res.write(`data: ${JSON.stringify({ token })}\n\n`);
    }
    if (!res.writableEnded && !res.destroyed) {
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      return res.end();
    }
    return undefined;
  } catch (err) {
    if (err.name === "AbortError" || signal.aborted) {
      return undefined;
    }
    console.error("[handyChef Stream Error]", err);
    if (!res.writableEnded && !res.destroyed) {
      res.write(
        `data: ${JSON.stringify({
          error:
            err.publicMessage ||
            "Failed to stream recipe. Please try again.",
        })}\n\n`
      );
      return res.end();
    }
    return next(err);
  }
}

export async function getIngredientSwap(req, res, next) {
  const ingredient =
    typeof req.body?.ingredient === "string"
      ? req.body.ingredient.trim().slice(0, 80)
      : "";
  if (!ingredient) {
    return res
      .status(400)
      .json({ error: "Please specify which ingredient to substitute." });
  }

  const dishTitle =
    typeof req.body?.dishTitle === "string"
      ? req.body.dishTitle.trim().slice(0, 120)
      : "";
  const ingredients = cleanStringList(req.body?.ingredients, 30);
  const pantry = cleanStringList(req.body?.pantry, 30);
  const filters = parseFilters(req.body?.filters);

  const signal = attachAbortSignal(res);

  try {
    const suggestion = await suggestSwap(
      { ingredient, dishTitle, ingredients, pantry, filters },
      { signal }
    );
    return res.json({ ingredient, suggestion });
  } catch (err) {
    if (err.name === "AbortError" || signal.aborted) {
      return undefined;
    }
    return next(err);
  }
}

export async function getPairingIdeas(req, res, next) {
  const dishTitle =
    typeof req.body?.dishTitle === "string"
      ? req.body.dishTitle.trim().slice(0, 120)
      : "";
  if (!dishTitle) {
    return res.status(400).json({ error: "Please provide a dish title." });
  }

  const filters = parseFilters(req.body?.filters);
  const signal = attachAbortSignal(res);

  try {
    const pairings = await suggestPairings({ dishTitle, filters }, { signal });
    return res.json({ pairings });
  } catch (err) {
    if (err.name === "AbortError" || signal.aborted) {
      return undefined;
    }
    return next(err);
  }
}
