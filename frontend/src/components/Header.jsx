import { ArrowLeft, ArrowRight, BookMarked, UtensilsCrossed } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext";
import ProfileMiniView from "./profile/ProfileMiniView";

export default function Header({
  activeTab,
  onChangeTab,
  savedCount = 0,
  showBack = false,
  onBack,
  showTabs = true,
  showProfile = true,
}) {
  const navigate = useNavigate();
  const { isLoggedin } = useAuth();

  return (
    <div className="mx-auto flex w-full items-center justify-between gap-3">
      {/* Left edge: Back button (empty spacer on desktop so pill stays centered) */}
      <div
        className={`w-11 shrink-0 justify-start ${showBack ? "flex" : "hidden sm:flex"
          }`}
      >
        {showBack && (
          <button
            type="button"
            onClick={onBack || (() => navigate(-1))}
            aria-label="Go back"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-brand-border bg-brand-surface text-ink shadow-card transition-colors hover:border-complement hover:bg-complement-soft hover:text-complement"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <header
        className={`mx-auto flex min-h-16 flex-wrap items-center gap-3 rounded-full border border-brand-border bg-brand-surface py-3 pl-3 pr-6 shadow-card ${showTabs
            ? "min-w-0 max-w-[960px] flex-1 justify-between"
            : "w-fit flex-none justify-center"
          }`}
      >
        <button
          type="button"
          onClick={() => {
            if (onChangeTab) onChangeTab("kitchen");
            navigate("/");
          }}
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

        {showTabs && (
          <nav className="flex items-center gap-2" aria-label="Main navigation">
            <button
              type="button"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${activeTab === "kitchen"
                  ? "border-complement bg-complement text-brand-surface"
                  : "border-brand-border bg-brand-surface text-ink hover:border-complement hover:bg-complement-soft"
                }`}
              onClick={() => onChangeTab?.("kitchen")}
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
              onClick={() => onChangeTab?.("cookbook")}
            >
              <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cookbook{savedCount > 0 ? ` (${savedCount})` : ""}</span>
            </button>
          </nav>
        )}
      </header>

      {/* Right edge: Login pill for guests, ProfileMiniView when signed in */}
      <div
        className={`shrink-0 justify-end ${showProfile ? "flex" : showBack ? "flex w-11" : "hidden sm:flex w-11"
          }`}
      >
        {showProfile &&
          (isLoggedin ? (
            <ProfileMiniView />
          ) : (
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="btn-interactive group inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-primary-500 px-5 py-2.5 text-sm font-semibold text-content-inverse shadow-card hover:bg-primary-600 sm:text-base"
            >
              Login
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          ))}
      </div>
    </div>
  );
}
