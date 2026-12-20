import React from "react";
import ReactMarkdown from "react-markdown";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  FileText,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  Sun,
} from "lucide-react";
import { useWakeLock } from "../hooks/useWakeLock.js";
import { fetchIngredientSwap, fetchPairingIdeas } from "../services/api.js";
import {
  formatClock,
  parseRecipeMarkdown,
  playTimerChime,
  scaleIngredientText,
} from "../utils/recipeParser.js";

const SCALE_OPTIONS = [1, 2, 4];

export default function RecipeDisplay({
  recipe,
  isStreaming,
  sectionRef,
  ownedItems,
  filters,
  isSaved,
  onToggleSave,
  onRemix,
  busy,
}) {
  const [scale, setScale] = React.useState(1);
  const [plainView, setPlainView] = React.useState(false);
  const [checkedIngredients, setCheckedIngredients] = React.useState({});
  const [checkedSteps, setCheckedSteps] = React.useState({});
  const [timers, setTimers] = React.useState({});
  const [swaps, setSwaps] = React.useState({});
  const [pairings, setPairings] = React.useState({
    loading: false,
    items: [],
    error: "",
  });
  const [copiedMissing, setCopiedMissing] = React.useState(false);

  const wakeLock = useWakeLock();

  const parsed = React.useMemo(
    () =>
      isStreaming
        ? { isStructured: false }
        : parseRecipeMarkdown(recipe, ownedItems),
    [recipe, isStreaming, ownedItems]
  );

  const hasRunningTimers = React.useMemo(
    () => Object.values(timers).some((t) => t.running && t.remaining > 0),
    [timers]
  );

  React.useEffect(() => {
    if (!hasRunningTimers) return undefined;

    const interval = setInterval(() => {
      let chimeNeeded = false;
      setTimers((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const [id, timer] of Object.entries(prev)) {
          if (!timer.running || timer.remaining <= 0) continue;
          changed = true;
          const remaining = timer.remaining - 1;
          if (remaining === 0) {
            chimeNeeded = true;
            next[id] = { ...timer, remaining: 0, running: false, done: true };
          } else {
            next[id] = { ...timer, remaining };
          }
        }
        return changed ? next : prev;
      });
      if (chimeNeeded) {
        playTimerChime();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [hasRunningTimers]);

  function toggleIngredientCheck(id) {
    setCheckedIngredients((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleStepCheck(id) {
    setCheckedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleTimer(timerKey, durationSeconds) {
    setTimers((prev) => {
      const current = prev[timerKey];
      if (!current || current.done || current.remaining === 0) {
        return {
          ...prev,
          [timerKey]: {
            remaining: durationSeconds,
            total: durationSeconds,
            running: true,
            done: false,
          },
        };
      }
      return {
        ...prev,
        [timerKey]: { ...current, running: !current.running },
      };
    });
  }

  function resetTimer(timerKey, durationSeconds) {
    setTimers((prev) => ({
      ...prev,
      [timerKey]: {
        remaining: durationSeconds,
        total: durationSeconds,
        running: false,
        done: false,
      },
    }));
  }

  async function handleSwapIngredient(ing) {
    setSwaps((prev) => ({
      ...prev,
      [ing.id]: { loading: true, text: "", error: "" },
    }));

    try {
      const res = await fetchIngredientSwap({
        ingredient: ing.rest || ing.raw,
        dishTitle: parsed.title,
        ingredients: ownedItems,
        filters,
      });
      setSwaps((prev) => ({
        ...prev,
        [ing.id]: { loading: false, text: res.suggestion, error: "" },
      }));
    } catch (err) {
      setSwaps((prev) => ({
        ...prev,
        [ing.id]: {
          loading: false,
          text: "",
          error: err.message || "Could not load swap.",
        },
      }));
    }
  }

  async function handlePairings() {
    setPairings({ loading: true, items: [], error: "" });
    try {
      const res = await fetchPairingIdeas({
        dishTitle: parsed.title || "this dish",
        filters,
      });
      setPairings({ loading: false, items: res.pairings || [], error: "" });
    } catch (err) {
      setPairings({
        loading: false,
        items: [],
        error: err.message || "Could not load serving ideas.",
      });
    }
  }

  async function copyMissingItems() {
    const missing = parsed.ingredients
      .filter((item) => item.isExtra)
      .map((item) => scaleIngredientText(item, scale));
    if (missing.length === 0) return;

    try {
      await navigator.clipboard.writeText(missing.join("\n"));
      setCopiedMissing(true);
      setTimeout(() => setCopiedMissing(false), 1800);
    } catch {
      // Ignore clipboard unavailability
    }
  }

  const showCookMode = !isStreaming && parsed.isStructured && !plainView;
  const extraCount = parsed.ingredients
    ? parsed.ingredients.filter((i) => i.isExtra).length
    : 0;
  const completedSteps = parsed.steps
    ? parsed.steps.filter((s) => checkedSteps[s.id]).length
    : 0;

  return (
    <div className="mt-5 flex justify-center">
      <section
        className="w-full rounded-card border border-brand-border border-t-[5px] border-t-complement bg-brand-surface p-6 shadow-card sm:p-8"
        ref={sectionRef}
        aria-live="polite"
      >
        {isStreaming && (
          <div className="mb-2 flex justify-end">
            <span className="rounded-full border border-complement-border bg-complement-soft px-3 py-1 text-xs font-semibold text-complement-text">
              Streaming...
            </span>
          </div>
        )}

        {!isStreaming && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5 border-b border-brand-border pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isSaved
                    ? "border-complement bg-complement text-brand-surface"
                    : "border-complement-border bg-brand-surface text-complement-text hover:border-complement hover:bg-complement-soft"
                }`}
                onClick={() => onToggleSave(parsed.title || "Saved Recipe")}
              >
                {isSaved ? (
                  <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isSaved ? "Saved" : "Save recipe"}</span>
              </button>

              {wakeLock.supported && (
                <button
                  type="button"
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    wakeLock.active
                      ? "border-complement bg-complement text-brand-surface"
                      : "border-complement-border bg-brand-surface text-complement-text hover:border-complement hover:bg-complement-soft"
                  }`}
                  onClick={wakeLock.toggle}
                  aria-pressed={wakeLock.active}
                >
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {wakeLock.active ? "Screen awake: On" : "Keep screen awake"}
                  </span>
                </button>
              )}

              {parsed.isStructured && (
                <button
                  type="button"
                  className="btn-surface-pill inline-flex items-center gap-1.5"
                  onClick={() => setPlainView((prev) => !prev)}
                >
                  {plainView ? (
                    <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{plainView ? "Cook mode" : "Plain text"}</span>
                </button>
              )}
            </div>

            {showCookMode && (
              <div
                className="inline-flex items-center gap-1 rounded-full border border-complement-border bg-complement-soft py-1 pl-3 pr-1.5"
                role="group"
                aria-label="Scale servings"
              >
                <span className="mr-1 text-xs font-semibold text-complement-text">
                  Scale:
                </span>
                {SCALE_OPTIONS.map((factor) => (
                  <button
                    key={factor}
                    type="button"
                    className={`cursor-pointer rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                      scale === factor
                        ? "bg-complement text-brand-surface"
                        : "bg-transparent text-complement-text hover:bg-brand-surface"
                    }`}
                    onClick={() => setScale(factor)}
                    aria-pressed={scale === factor}
                  >
                    {factor}x
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {showCookMode ? (
          <div>
            <header className="mb-6 rounded-control border border-brand-border bg-brand-card px-5 py-4">
              <h2 className="m-0 mb-2 text-2xl font-bold text-complement">
                {parsed.title}
              </h2>
              <div className="flex flex-wrap gap-2">
                {parsed.prepTime && (
                  <span className="rounded-full border border-brand-border bg-brand-surface px-3 py-0.5 text-xs font-semibold text-complement">
                    Prep: {parsed.prepTime}
                  </span>
                )}
                {parsed.cookTime && (
                  <span className="rounded-full border border-brand-border bg-brand-surface px-3 py-0.5 text-xs font-semibold text-complement">
                    Cook: {parsed.cookTime}
                  </span>
                )}
                <span className="rounded-full border border-brand-border bg-brand-surface px-3 py-0.5 text-xs font-semibold text-complement">
                  Servings: {parsed.servings * scale}
                </span>
              </div>
            </header>

            <div className="mb-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="m-0 text-lg font-semibold text-complement">
                  Ingredients
                </h3>
                {extraCount > 0 && (
                  <button
                    type="button"
                    className="inline-flex cursor-pointer items-center gap-1 bg-transparent px-1 py-0.5 text-xs text-ink-muted underline hover:text-complement"
                    onClick={copyMissingItems}
                  >
                    {copiedMissing ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {copiedMissing
                        ? "Copied!"
                        : `Copy ${extraCount} extra ${extraCount === 1 ? "item" : "items"}`}
                    </span>
                  </button>
                )}
              </div>

              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {parsed.ingredients.map((ing) => {
                  const checked = Boolean(checkedIngredients[ing.id]);
                  const swapState = swaps[ing.id];
                  return (
                    <li
                      key={ing.id}
                      className={`rounded-control border border-brand-border px-4 py-2.5 transition-colors ${
                        checked ? "bg-brand-bg" : "bg-brand-surface"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <label className="flex flex-1 cursor-pointer items-start gap-2.5 text-[0.96rem] leading-normal">
                          <input
                            type="checkbox"
                            className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-complement"
                            checked={checked}
                            onChange={() => toggleIngredientCheck(ing.id)}
                          />
                          <span
                            className={
                              checked ? "text-ink-muted line-through" : ""
                            }
                          >
                            {scaleIngredientText(ing, scale)}
                          </span>
                        </label>

                        {ing.isExtra && (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="rounded-full border border-brand-primary bg-brand-card px-2.5 py-0.5 text-[0.72rem] font-semibold text-complement">
                              Extra
                            </span>
                            <button
                              type="button"
                              className="btn-complement-soft px-2.5 py-0.5"
                              onClick={() => handleSwapIngredient(ing)}
                              disabled={swapState?.loading}
                            >
                              {swapState?.loading ? "..." : "Swap"}
                            </button>
                          </div>
                        )}
                      </div>

                      {swapState?.text && (
                        <p className="mt-2 ml-6 rounded-xl border border-complement-border bg-complement-soft px-3 py-2 text-sm leading-snug text-complement-text">
                          Swap: {swapState.text}
                        </p>
                      )}
                      {swapState?.error && (
                        <p className="mt-1.5 text-sm text-status-danger-text">
                          {swapState.error}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="mb-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="m-0 text-lg font-semibold text-complement">
                  Instructions
                </h3>
                <span className="text-xs font-semibold text-ink-muted">
                  {completedSteps} of {parsed.steps.length} done
                </span>
              </div>

              <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
                {parsed.steps.map((step, index) => {
                  const checked = Boolean(checkedSteps[step.id]);
                  return (
                    <li
                      key={step.id}
                      className={`rounded-control border border-brand-border p-4 transition-colors ${
                        checked ? "bg-brand-bg" : "bg-brand-surface"
                      }`}
                    >
                      <label className="flex flex-1 cursor-pointer items-start gap-2.5 text-[0.96rem] leading-normal">
                        <input
                          type="checkbox"
                          className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-complement"
                          checked={checked}
                          onChange={() => toggleStepCheck(step.id)}
                        />
                        <span className="font-bold text-complement">
                          {index + 1}.
                        </span>
                        <span
                          className={
                            checked ? "text-ink-muted line-through" : ""
                          }
                        >
                          {step.text}
                        </span>
                      </label>

                      {step.durations.length > 0 && (
                        <div className="mt-2.5 ml-6 flex flex-wrap gap-2">
                          {step.durations.map((dur) => {
                            const key = `${step.id}-${dur.id}`;
                            const t = timers[key];
                            const remaining = t ? t.remaining : dur.seconds;
                            const running = Boolean(t?.running);
                            const done = Boolean(t?.done);

                            return (
                              <div
                                key={key}
                                className="inline-flex items-center gap-1"
                              >
                                <button
                                  type="button"
                                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tabular-nums transition-colors ${
                                    done
                                      ? "border-status-ok-text bg-status-ok-bg text-status-ok-text"
                                      : running
                                        ? "border-complement bg-brand-primary text-complement"
                                        : "border-complement bg-complement-soft text-complement"
                                  }`}
                                  onClick={() => toggleTimer(key, dur.seconds)}
                                >
                                  {done ? (
                                    <Check className="h-3 w-3" aria-hidden="true" />
                                  ) : running ? (
                                    <Pause className="h-3 w-3" aria-hidden="true" />
                                  ) : (
                                    <Play className="h-3 w-3" aria-hidden="true" />
                                  )}
                                  <span>{formatClock(remaining)}</span>
                                  <span className="font-semibold opacity-90">
                                    {done
                                      ? "Done"
                                      : running
                                        ? "Pause"
                                        : "Start"}
                                  </span>
                                </button>
                                {t && (
                                  <button
                                    type="button"
                                    className="btn-surface-pill inline-flex items-center gap-1 px-2.5 py-1"
                                    onClick={() =>
                                      resetTimer(key, dur.seconds)
                                    }
                                    aria-label={`Reset ${dur.label} timer`}
                                  >
                                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                                    <span>Reset</span>
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>

            {parsed.notes.length > 0 && (
              <div className="mb-4 rounded-control border border-brand-border bg-brand-card px-4 py-3 text-sm leading-normal">
                <strong className="text-complement">Notes:</strong>{" "}
                {parsed.notes.join(" ")}
              </div>
            )}
          </div>
        ) : (
          <div className="recipe-markdown">
            <ReactMarkdown>{recipe}</ReactMarkdown>
          </div>
        )}

        {!isStreaming && (
          <div className="mt-5 border-t border-brand-border pt-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-complement-soft px-4 py-2"
                disabled={busy}
                onClick={() =>
                  onRemix(
                    parsed.title,
                    "Make this recipe healthier with less oil and balanced nutrition while keeping the core ingredients."
                  )
                }
              >
                Make it healthier
              </button>
              <button
                type="button"
                className="btn-complement-soft px-4 py-2"
                disabled={busy}
                onClick={() =>
                  onRemix(
                    parsed.title,
                    "Make this recipe spicier with bolder heat and aromatics."
                  )
                }
              >
                Make it spicier
              </button>
              <button
                type="button"
                className="btn-complement-soft px-4 py-2"
                disabled={busy || pairings.loading}
                onClick={handlePairings}
              >
                {pairings.loading
                  ? "Finding pairings..."
                  : "What to serve with this?"}
              </button>
            </div>

            {pairings.error && (
              <p className="mt-2 text-sm text-status-danger-text">
                {pairings.error}
              </p>
            )}
            {pairings.items.length > 0 && (
              <div className="mt-3.5 rounded-control border border-brand-border bg-brand-card px-4 py-3 text-sm">
                <strong className="text-complement">Serve with:</strong>
                <ul className="mt-1.5 mb-0 list-disc space-y-1 pl-5">
                  {pairings.items.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
