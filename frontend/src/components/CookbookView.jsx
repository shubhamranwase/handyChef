import { Check, Trash2 } from "lucide-react";

export default function CookbookView({
  recipes,
  onOpenRecipe,
  onDeleteRecipe,
  onToggleMade,
  onUpdateNote,
}) {
  if (recipes.length === 0) {
    return (
      <section className="rounded-card border border-brand-border bg-brand-card px-6 py-10 text-center shadow-card">
        <h2 className="mt-0 mb-2 text-xl font-semibold text-complement">
          Saved Cookbook
        </h2>
        <p className="m-0 text-sm text-ink-muted">
          No saved recipes yet. Generate a recipe and click{" "}
          <strong>Save recipe</strong> to keep it here.
        </p>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-4">
        <h2 className="m-0 text-2xl font-medium text-ink">
          Saved Cookbook ({recipes.length})
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {recipes.map((entry) => (
          <article
            key={entry.id}
            className="flex flex-col gap-3 rounded-card border border-brand-border bg-brand-surface p-5 shadow-card"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div>
                <h3 className="m-0 mb-0.5 text-lg font-bold text-complement">
                  {entry.title}
                </h3>
                <span className="text-xs text-ink-muted">
                  Saved {new Date(entry.savedAt).toLocaleDateString()}
                </span>
              </div>
              <button
                type="button"
                className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  entry.madeIt
                    ? "border-status-ok-text bg-status-ok-bg text-status-ok-text"
                    : "border-complement-border bg-complement-soft text-complement-text hover:border-complement"
                }`}
                onClick={() => onToggleMade(entry.id)}
              >
                {entry.madeIt && <Check className="h-3 w-3" aria-hidden="true" />}
                <span>{entry.madeIt ? "Made it" : "Mark made"}</span>
              </button>
            </div>

            {entry.ingredients?.length > 0 && (
              <p className="m-0 text-sm text-ink-muted">
                {entry.ingredients.join(", ")}
              </p>
            )}

            <textarea
              className="w-full resize-y rounded-xl border border-brand-border bg-brand-surface px-3 py-2 font-sans text-sm text-ink outline-none focus:border-complement"
              rows={2}
              placeholder="Add personal cooking notes..."
              aria-label={`Notes for ${entry.title}`}
              value={entry.note || ""}
              onChange={(e) => onUpdateNote(entry.id, e.target.value)}
            />

            <div className="mt-auto flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                className="btn-primary-yellow rounded-xl px-4 py-2 text-xs"
                onClick={() => onOpenRecipe(entry)}
              >
                Open in Cook Mode
              </button>
              <button
                type="button"
                className="btn-danger-pill inline-flex items-center gap-1"
                onClick={() => onDeleteRecipe(entry.id)}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
