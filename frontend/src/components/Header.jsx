import { BookMarked, UtensilsCrossed } from "lucide-react";

export default function Header({ activeTab, onChangeTab, savedCount }) {
  return (
      <header className="mx-auto flex min-h-16 max-w-[960px] flex-wrap items-center justify-between gap-3 rounded-full border border-brand-border bg-brand-surface py-3 pl-3 pr-4 shadow-card">
        <button
          type="button"
          onClick={() => onChangeTab("kitchen")}
          className="flex cursor-pointer items-center gap-3.5 border-0 bg-transparent p-0 text-left focus:outline-none"
        >
          <img
            src={`${import.meta.env.BASE_URL}favicon.svg`}
            alt="handyChef logo"
            className="block h-10 w-10 shrink-0 rounded-full object-contain"
          />
          <span className="text-[1.35rem] font-semibold leading-none tracking-tight text-ink">
            handy<span className="font-bold text-complement">Chef</span>
          </span>
        </button>

        <nav className="flex items-center gap-2" aria-label="Main navigation">
          <button
            type="button"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${activeTab === "kitchen"
              ? "border-complement bg-complement text-brand-surface"
              : "border-brand-border bg-brand-surface text-ink hover:border-complement hover:bg-complement-soft"
              }`}
            onClick={() => onChangeTab("kitchen")}
          >
            <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kitchen</span>
          </button>
          <button
            type="button"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${activeTab === "cookbook"
              ? "border-complement bg-complement text-brand-surface"
              : "border-brand-border bg-brand-surface text-ink hover:border-complement hover:bg-complement-soft"
              }`}
            onClick={() => onChangeTab("cookbook")}
          >
            <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cookbook{savedCount > 0 ? ` (${savedCount})` : ""}</span>
          </button>
        </nav>
      </header>
      );
}
