import { ChevronDown, ChevronUp } from "lucide-react";
import { DEFAULT_FILTERS, FILTER_GROUPS } from "../utils/constants.js";

export default function FilterBar({
  filters,
  isOpen,
  onToggleOpen,
  onChangeFilter,
  onResetFilters,
}) {
  const activeCount = Object.keys(DEFAULT_FILTERS).filter(
    (key) => filters[key] !== DEFAULT_FILTERS[key]
  ).length;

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
        <span>Preferences</span>
        <span className="ml-auto rounded-full border border-complement-border bg-complement-soft px-2.5 py-0.5 text-xs font-medium text-complement-text">
          {filters.style}
          {activeCount > 0 ? ` · ${activeCount}` : ""}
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
          aria-label="Preferences"
        >
          <div className="flex flex-col gap-3">
            {FILTER_GROUPS.map((group) => (
              <div key={group.key} className="flex flex-col gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  {group.label}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {group.options.map((option) => {
                    const selected = filters[group.key] === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          selected
                            ? "border-complement bg-complement text-brand-surface"
                            : "border-brand-border bg-brand-surface text-ink hover:border-complement hover:bg-complement-soft"
                        }`}
                        onClick={() => onChangeFilter(group.key, option)}
                        aria-pressed={selected}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {activeCount > 0 && (
            <div className="mt-3 flex justify-end border-t border-brand-border pt-2.5">
              <button
                type="button"
                className="cursor-pointer bg-transparent px-1 py-0.5 text-xs text-ink-muted underline hover:text-complement"
                onClick={onResetFilters}
              >
                Reset preferences
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
