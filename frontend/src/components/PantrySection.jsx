import React from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";

export default function PantrySection({
  pantry,
  isOpen,
  onToggleOpen,
  onToggleStaple,
  onAddStaple,
  onRemoveStaple,
  onResetStaples,
}) {
  const [newStaple, setNewStaple] = React.useState("");

  const activeCount = pantry.filter((item) => item.active).length;

  function handleAdd(event) {
    event.preventDefault();
    if (!newStaple.trim()) return;
    onAddStaple(newStaple);
    setNewStaple("");
  }

  return (
    <section
      className={`relative rounded-control border bg-brand-surface shadow-soft transition-colors ${
        isOpen ? "z-30 border-complement" : "border-brand-border"
      }`}
    >
      <button
        type="button"
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-control bg-transparent px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-complement-soft"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
      >
        <span>Pantry staples</span>
        <span className="ml-auto rounded-full border border-complement-border bg-complement-soft px-2.5 py-0.5 text-xs font-medium text-complement-text">
          {activeCount}/{pantry.length}
        </span>
        <span className="text-ink-muted" aria-hidden="true">
          {isOpen ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </span>
      </button>

      {isOpen && (
        <div
          className="absolute left-0 right-0 top-[calc(100%+0.45rem)] z-30 max-h-[290px] overflow-y-auto overscroll-contain rounded-control border border-complement-border bg-brand-surface p-4 shadow-popover"
          role="region"
          aria-label="Pantry staples"
        >
          <div className="flex max-h-[180px] flex-wrap gap-2 overflow-y-auto pr-1">
            {pantry.map((item) => (
              <div
                key={item.name}
                className={`inline-flex items-center overflow-hidden rounded-full border transition-colors ${
                  item.active
                    ? "border-complement bg-complement-soft"
                    : "border-brand-border bg-brand-surface"
                }`}
              >
                <button
                  type="button"
                  className={`cursor-pointer bg-transparent py-1.5 pl-3 pr-2 text-xs ${
                    item.active
                      ? "font-semibold text-complement"
                      : "font-medium text-ink-muted"
                  }`}
                  onClick={() => onToggleStaple(item.name)}
                  aria-pressed={item.active}
                >
                  {item.name}
                </button>
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center bg-transparent py-1.5 pl-0.5 pr-2 text-ink-muted hover:text-status-danger-text"
                  onClick={() => onRemoveStaple(item.name)}
                  aria-label={`Remove ${item.name} from pantry`}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-3 border-t border-brand-border pt-3">
            <form className="flex w-full items-center gap-1.5" onSubmit={handleAdd}>
              <input
                type="text"
                className="min-w-0 flex-1 rounded-xl border border-brand-border bg-brand-surface px-3 py-1.5 text-sm text-ink outline-none focus:border-complement"
                placeholder="Add staple (e.g. Ghee)..."
                aria-label="Add pantry staple"
                value={newStaple}
                onChange={(e) => setNewStaple(e.target.value)}
              />
              <button
                type="submit"
                className="shrink-0 cursor-pointer rounded-xl bg-complement px-3.5 py-1.5 text-xs font-semibold text-brand-surface transition-colors hover:bg-complement-hover"
              >
                Add
              </button>
            </form>
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                className="cursor-pointer bg-transparent px-1 py-0.5 text-xs text-ink-muted underline hover:text-complement"
                onClick={onResetStaples}
              >
                Reset defaults
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
