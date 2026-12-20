import { RefreshCw } from "lucide-react";

export default function DishPicker({
  dishes,
  selectedTitle,
  onSelectDish,
  onRefresh,
  busy,
}) {
  return (
    <section className="mt-6" aria-label="Dish suggestions">
      <div className="mb-3.5 flex items-center justify-between">
        <h2 className="m-0 text-xl font-semibold text-complement">
          Pick a dish
        </h2>
        <button
          type="button"
          className="btn-surface-pill inline-flex items-center gap-1.5"
          onClick={onRefresh}
          disabled={busy}
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh ideas</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        {dishes.map((dish) => {
          const isSelected = selectedTitle === dish.title;
          return (
            <button
              key={dish.id}
              type="button"
              className={`flex cursor-pointer flex-col items-start gap-2 rounded-card border p-5 text-left shadow-soft transition-all disabled:cursor-wait disabled:opacity-70 ${
                isSelected
                  ? "border-complement bg-brand-card shadow-card"
                  : "border-brand-border bg-brand-surface hover:-translate-y-0.5 hover:border-complement hover:shadow-card"
              }`}
              onClick={() => onSelectDish(dish)}
              disabled={busy}
            >
              <div className="flex w-full items-center justify-between gap-1.5">
                <span className="rounded-full bg-brand-card px-2.5 py-0.5 text-xs font-semibold text-complement">
                  {dish.prepTime}
                </span>
                <span className="rounded-full border border-complement-border bg-complement-soft px-2.5 py-0.5 text-xs font-semibold text-complement-text">
                  {dish.matchPercent}% match
                </span>
              </div>
              <h3 className="m-0 mt-1 text-base font-bold text-ink">
                {dish.title}
              </h3>
              {dish.summary && (
                <p className="m-0 text-sm leading-snug text-ink-muted">
                  {dish.summary}
                </p>
              )}
              {dish.missing.length > 0 ? (
                <p className="m-0 mt-auto pt-1.5 text-xs font-medium text-complement-text">
                  Needs: {dish.missing.join(", ")}
                </p>
              ) : (
                <p className="m-0 mt-auto pt-1.5 text-xs font-semibold text-status-ok-text">
                  Ready with what you have
                </p>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
