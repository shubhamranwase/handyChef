import { X } from "lucide-react";

export default function IngredientList({
  ingredients,
  deleteIngredient,
  clearIngredients,
  onFindDishes,
  onDirectRecipe,
  busy,
}) {
  return (
    <section className="pt-8">
      <div className="mx-auto max-w-[600px]">
        <div className="mb-3.5 flex items-center justify-between gap-3">
          <h2 className="m-0 text-2xl font-medium text-ink">
            Ingredients on hand ({ingredients.length})
          </h2>
          <button
            type="button"
            className="btn-surface-pill"
            onClick={clearIngredients}
            disabled={busy}
          >
            Clear all
          </button>
        </div>

        <ul className="m-0 flex max-h-[280px] list-none flex-col gap-2 overflow-y-auto p-0 pr-1">
          {ingredients.map((ingredient) => (
            <li
              key={ingredient.id}
              className="flex items-center justify-between gap-3 rounded-control border border-brand-border bg-brand-surface px-4 py-3 shadow-soft"
            >
              <span className="break-words text-base font-medium text-ink">
                {ingredient.name}
              </span>
              <button
                type="button"
                className="btn-danger-pill inline-flex items-center justify-center px-3 py-1.5"
                aria-label={`Remove ${ingredient.name}`}
                onClick={() => deleteIngredient(ingredient.id)}
                disabled={busy}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {ingredients.length >= 2 ? (
        <div className="mt-6 flex justify-center">
          <div className="flex w-full flex-col items-center justify-between gap-5 rounded-card border border-brand-border bg-brand-card px-7 py-5 text-center shadow-card sm:flex-row sm:text-left">
            <div>
              <h3 className="m-0 mb-1 text-2xl font-semibold text-complement">
                Ready for a Recipe?
              </h3>
              <p className="m-0 text-base text-ink-muted">
                Compare 3 dish ideas or generate a recipe right away.
              </p>
            </div>
            <div className="flex w-full shrink-0 flex-col items-center gap-2.5 sm:w-auto sm:flex-row">
              <button
                type="button"
                className="btn-primary-yellow w-full whitespace-nowrap sm:w-auto"
                onClick={onFindDishes}
                disabled={busy}
              >
                Find Dishes
              </button>
              <button
                type="button"
                className="btn-surface-pill w-full whitespace-nowrap rounded-control px-5 py-3 text-sm sm:w-auto"
                onClick={onDirectRecipe}
                disabled={busy}
              >
                Quick Recipe
              </button>
            </div>
          </div>
        </div>
      ) : (
        <p className="mx-auto mt-4 max-w-[440px] rounded-control border border-complement-border bg-complement-soft px-4 py-2.5 text-center text-sm text-complement-text">
          Add at least 1 more ingredient to unlock recipe generation.
        </p>
      )}
    </section>
  );
}
