import React from "react";
import DishPicker from "../components/DishPicker.jsx";
import FilterBar from "../components/FilterBar.jsx";
import IngredientList from "../components/IngredientList.jsx";
import PantrySection from "../components/PantrySection.jsx";
import RecipeDisplay from "../components/RecipeDisplay.jsx";
import { useLocalStorage } from "../hooks/useLocalStorage.js";
import { fetchDishSuggestions, streamRecipe } from "../services/apiService.js";
import {
  DEFAULT_FILTERS,
  DEFAULT_PANTRY,
  STARTER_COMBOS,
} from "../utils/constants.js";

export default function HomePage({
  pageRef,
  cookbook = [],
  onToggleSave,
}) {
  const [ingredients, setIngredients] = React.useState([]);
  const [inputValue, setInputValue] = React.useState("");
  const [pantry, setPantry] = useLocalStorage(
    "handychef.pantry.v1",
    DEFAULT_PANTRY
  );
  const [filters, setFilters] = useLocalStorage(
    "handychef.filters.v1",
    DEFAULT_FILTERS
  );

  const [dishes, setDishes] = React.useState([]);
  const [selectedDish, setSelectedDish] = React.useState(null);
  const [recipe, setRecipe] = React.useState("");
  const [recipeKey, setRecipeKey] = React.useState(0);
  const [loadingMode, setLoadingMode] = React.useState(null); // "dishes" | "recipe" | null
  const [error, setError] = React.useState("");
  const [lastAction, setLastAction] = React.useState(null);
  const [openDrawer, setOpenDrawer] = React.useState(null); // "pantry" | "filters" | null

  const controlsRef = React.useRef(null);
  const dishesRef = React.useRef(null);
  const recipeRef = React.useRef(null);
  const abortRef = React.useRef(null);
  const nextId = React.useRef(1);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  React.useImperativeHandle(pageRef, () => ({
    loadSavedRecipe(entry) {
      if (!entry?.markdown) return;
      abortRef.current?.abort();
      setLoadingMode(null);
      setError("");
      setDishes([]);
      setSelectedDish({ title: entry.title });
      if (Array.isArray(entry.ingredients) && entry.ingredients.length > 0) {
        setIngredients(
          entry.ingredients.map((name) => ({
            id: nextId.current++,
            name,
          }))
        );
      }
      setRecipe(entry.markdown);
      setRecipeKey((k) => k + 1);
      setTimeout(() => {
        recipeRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    },
  }));

  React.useEffect(() => {
    if (!openDrawer) return undefined;

    function handlePointerDown(event) {
      if (controlsRef.current && !controlsRef.current.contains(event.target)) {
        setOpenDrawer(null);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpenDrawer(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openDrawer]);

  function addIngredients(names) {
    setIngredients((prev) => {
      const existing = new Set(prev.map((item) => item.name.toLowerCase()));
      const additions = [];
      for (const rawName of names) {
        const clean = rawName.trim();
        if (!clean || existing.has(clean.toLowerCase())) continue;
        existing.add(clean.toLowerCase());
        additions.push({ id: nextId.current++, name: clean });
      }
      return additions.length > 0 ? [...prev, ...additions] : prev;
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!inputValue.trim()) return;
    const items = inputValue
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    addIngredients(items);
    setInputValue("");
    setError("");
  }

  function deleteIngredient(id) {
    setIngredients((prev) => prev.filter((ing) => ing.id !== id));
  }

  function clearIngredients() {
    abortRef.current?.abort();
    setIngredients([]);
    setDishes([]);
    setSelectedDish(null);
    setRecipe("");
    setError("");
    setLoadingMode(null);
  }

  function toggleStaple(name) {
    setPantry((prev) =>
      prev.map((item) =>
        item.name === name ? { ...item, active: !item.active } : item
      )
    );
  }

  function addStaple(rawName) {
    const clean = rawName.trim();
    if (!clean) return;
    setPantry((prev) => {
      if (prev.some((item) => item.name.toLowerCase() === clean.toLowerCase())) {
        return prev;
      }
      return [...prev, { name: clean, active: true }];
    });
  }

  function removeStaple(name) {
    setPantry((prev) => prev.filter((item) => item.name !== name));
  }

  function resetStaples() {
    setPantry(DEFAULT_PANTRY);
  }

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function resetFilters() {
    setFilters(DEFAULT_FILTERS);
  }

  const activePantryNames = React.useMemo(
    () => pantry.filter((item) => item.active).map((item) => item.name),
    [pantry]
  );

  const ownedItems = React.useMemo(
    () => [...ingredients.map((ing) => ing.name), ...activePantryNames],
    [ingredients, activePantryNames]
  );

  function buildPayload(dish = null, remixInstruction = "") {
    const ingredientNames = ingredients.map((ing) => ing.name);
    return {
      ingredients:
        ingredientNames.length > 0 ? ingredientNames : activePantryNames,
      pantry: activePantryNames,
      filters,
      selectedDish: dish,
      remixInstruction,
    };
  }

  async function findDishes() {
    if (ingredients.length < 2) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoadingMode("dishes");
    setError("");
    setDishes([]);
    setSelectedDish(null);
    setRecipe("");
    setLastAction(() => findDishes);

    try {
      const results = await fetchDishSuggestions(buildPayload(), {
        signal: controller.signal,
      });
      setDishes(results);
      setTimeout(() => {
        dishesRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Could not load dish ideas. Please try again.");
    } finally {
      setLoadingMode(null);
    }
  }

  async function generateRecipe(dish = null, remixInstruction = "") {
    if (ingredients.length < 2 && !remixInstruction) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoadingMode("recipe");
    setError("");
    setRecipe("");
    setRecipeKey((k) => k + 1);
    setSelectedDish(dish);
    setLastAction(() => () => generateRecipe(dish, remixInstruction));

    let hasScrolled = false;
    try {
      await streamRecipe(buildPayload(dish, remixInstruction), {
        signal: controller.signal,
        onToken(partialText) {
          setRecipe(partialText);
          if (!hasScrolled) {
            hasScrolled = true;
            setTimeout(() => {
              recipeRef.current?.scrollIntoView({ behavior: "smooth" });
            }, 60);
          }
        },
      });
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Could not load recipe. Please try again.");
    } finally {
      setLoadingMode(null);
    }
  }

  const busy = loadingMode !== null;
  const isSaved = Boolean(
    recipe && cookbook.some((entry) => entry.markdown === recipe)
  );

  return (
    <main className="mx-auto max-w-[800px] px-2 pt-8 pb-12">
      <form
        className="mx-auto flex max-w-[600px] flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center"
        onSubmit={handleSubmit}
      >
        <input
          type="text"
          className="w-full flex-1 rounded-card border border-brand-border bg-brand-surface px-5 py-4 text-base text-ink shadow-soft outline-none transition-all focus:border-complement/50 focus:ring-1"
          placeholder="e.g. Paneer, Onion, Garlic..."
          aria-label="Add ingredients"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
        />
        <button
          type="submit"
          className="w-full cursor-pointer whitespace-nowrap rounded-card bg-complement px-6 py-4 text-base font-semibold text-brand-surface shadow-soft transition-all hover:bg-complement-hover active:scale-[0.97] sm:w-auto sm:min-w-[175px]"
        >
          + Add ingredient
        </button>
      </form>

      <div
        className="mx-auto mt-4 grid max-w-[600px] grid-cols-1 items-start gap-3 sm:grid-cols-2"
        ref={controlsRef}
      >
        <PantrySection
          pantry={pantry}
          isOpen={openDrawer === "pantry"}
          onToggleOpen={() =>
            setOpenDrawer((prev) => (prev === "pantry" ? null : "pantry"))
          }
          onToggleStaple={toggleStaple}
          onAddStaple={addStaple}
          onRemoveStaple={removeStaple}
          onResetStaples={resetStaples}
        />
        <FilterBar
          filters={filters}
          isOpen={openDrawer === "filters"}
          onToggleOpen={() =>
            setOpenDrawer((prev) => (prev === "filters" ? null : "filters"))
          }
          onChangeFilter={updateFilter}
          onResetFilters={resetFilters}
        />
      </div>

      {ingredients.length === 0 && (
        <div className="mt-7 flex flex-col items-center gap-2.5">
          <span className="text-sm font-medium text-ink-muted">
            Sample ingredients:
          </span>
          <div className="flex flex-wrap justify-center gap-2">
            {STARTER_COMBOS.map((combo) => (
              <button
                key={combo.label}
                type="button"
                className="btn-complement-soft px-4 py-2 text-sm"
                onClick={() => addIngredients(combo.items)}
              >
                {combo.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {ingredients.length > 0 && (
        <IngredientList
          ingredients={ingredients}
          deleteIngredient={deleteIngredient}
          clearIngredients={clearIngredients}
          onFindDishes={findDishes}
          onDirectRecipe={() => {
            setDishes([]);
            generateRecipe(null);
          }}
          busy={busy}
        />
      )}

      {error && (
        <div className="mt-5 flex justify-center">
          <div
            className="flex w-full items-center justify-between gap-4 rounded-control border border-status-danger-border bg-status-danger-bg px-5 py-3.5 text-sm text-status-danger-text"
            role="alert"
          >
            <span>{error}</span>
            {lastAction && (
              <button
                type="button"
                className="cursor-pointer whitespace-nowrap rounded-xl border border-status-danger-text bg-brand-surface px-3.5 py-1.5 font-semibold text-status-danger-text hover:bg-status-danger-hover"
                onClick={() => lastAction()}
              >
                Retry
              </button>
            )}
          </div>
        </div>
      )}

      {loadingMode === "dishes" && (
        <div className="my-6 flex items-center justify-center gap-3.5 font-medium text-complement">
          <div
            className="h-8 w-8 animate-spin rounded-full border-4 border-brand-primary border-t-complement"
            aria-hidden="true"
          ></div>
          <p className="m-0">Finding dishes...</p>
        </div>
      )}

      {dishes.length > 0 && (
        <div ref={dishesRef}>
          <DishPicker
            dishes={dishes}
            selectedTitle={selectedDish?.title || ""}
            onSelectDish={(dish) => generateRecipe(dish)}
            onRefresh={findDishes}
            busy={busy}
          />
        </div>
      )}

      {loadingMode === "recipe" && !recipe && (
        <div className="my-6 flex items-center justify-center gap-3.5 font-medium text-complement">
          <div
            className="h-8 w-8 animate-spin rounded-full border-4 border-brand-primary border-t-complement"
            aria-hidden="true"
          ></div>
          <p className="m-0">Loading recipe...</p>
        </div>
      )}

      {recipe && (
        <RecipeDisplay
          key={recipeKey}
          sectionRef={recipeRef}
          recipe={recipe}
          isStreaming={loadingMode === "recipe"}
          ownedItems={ownedItems}
          filters={filters}
          isSaved={isSaved}
          onToggleSave={(title) =>
            onToggleSave?.({
              title,
              markdown: recipe,
              ingredients: ingredients.map((ing) => ing.name),
            })
          }
          onRemix={(currentTitle, instruction) =>
            generateRecipe({ title: currentTitle }, instruction)
          }
          busy={busy}
        />
      )}
    </main>
  );
}
