import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import CookbookView from "./components/CookbookView.jsx";
import Header from "./components/Header.jsx";
import { useLocalStorage } from "./hooks/useLocalStorage.js";
import { toast } from "react-toastify";
import { useAuth } from "./context/authContext.js";
import api from "./lib/api.js";
import { getErrorMessage } from "./utils/validation.js";
import HomePage from "./pages/HomePage.jsx";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Profile from "./pages/Profile";
import GuestRoute from "./components/routes/GuestRoute.jsx"
import ProtectedRoute from "./components/routes/ProtectedRoute.jsx"


export default function App() {
  const [activeTab, setActiveTab] = React.useState("kitchen");
  const { isLoggedin } = useAuth();
  const [guestCookbook, setGuestCookbook] = useLocalStorage("handychef.cookbook.v1", []);
  const [remoteCookbook, setRemoteCookbook] = React.useState([]);
  const guestRef = React.useRef(guestCookbook);
  const noteTimersRef = React.useRef({});

  React.useEffect(() => {
    guestRef.current = guestCookbook;
  }, [guestCookbook]);

  React.useEffect(() => {
    const timers = noteTimersRef.current;
    return () => Object.values(timers).forEach(clearTimeout);
  }, []);

  React.useEffect(() => {
    if (!isLoggedin) return undefined;

    let cancelled = false;
    async function loadCookbook() {
      try {
        const pendingGuest = guestRef.current;
        const { data } =
          pendingGuest.length > 0
            ? await api.post("/api/cookbook/sync", { recipes: pendingGuest })
            : await api.get("/api/cookbook");

        if (!cancelled && Array.isArray(data?.recipes)) {
          setRemoteCookbook(data.recipes);
          if (pendingGuest.length > 0) setGuestCookbook([]);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(getErrorMessage(error, "Could not load your cookbook."));
        }
      }
    }

    loadCookbook();
    return () => {
      cancelled = true;
    };
  }, [isLoggedin, setGuestCookbook]);

  const cookbook = isLoggedin ? remoteCookbook : guestCookbook;

  const homePageRef = React.useRef(null);

  async function toggleSaveRecipe({ title, markdown, ingredients }) {
    const existing = cookbook.find((entry) => entry.markdown === markdown);

    if (!isLoggedin) {
      setGuestCookbook((prev) => {
        if (existing) {
          return prev.filter((entry) => entry.markdown !== markdown);
        }
        return [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            title: title || "Saved Recipe",
            markdown,
            ingredients,
            savedAt: new Date().toISOString(),
            madeIt: false,
            note: "",
          },
          ...prev,
        ];
      });
      return;
    }

    try {
      if (existing) {
        await api.delete(`/api/cookbook/${existing.id}`);
        setRemoteCookbook((prev) =>
          prev.filter((entry) => entry.id !== existing.id)
        );
      } else {
        const { data } = await api.post("/api/cookbook", {
          title: title || "Saved Recipe",
          markdown,
          ingredients,
        });
        if (data?.recipe) {
          setRemoteCookbook((prev) =>
            prev.some((entry) => entry.id === data.recipe.id)
              ? prev
              : [data.recipe, ...prev]
          );
        }
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update cookbook."));
    }
  }

  async function deleteCookbookEntry(id) {
    if (!isLoggedin) {
      setGuestCookbook((prev) => prev.filter((entry) => entry.id !== id));
      return;
    }

    const previous = remoteCookbook;
    setRemoteCookbook((prev) => prev.filter((entry) => entry.id !== id));
    try {
      await api.delete(`/api/cookbook/${id}`);
    } catch (error) {
      setRemoteCookbook(previous);
      toast.error(getErrorMessage(error, "Could not delete recipe."));
    }
  }

  async function toggleMadeEntry(id) {
    if (!isLoggedin) {
      setGuestCookbook((prev) =>
        prev.map((entry) =>
          entry.id === id ? { ...entry, madeIt: !entry.madeIt } : entry
        )
      );
      return;
    }

    const target = remoteCookbook.find((entry) => entry.id === id);
    if (!target) return;
    const nextMade = !target.madeIt;

    setRemoteCookbook((prev) =>
      prev.map((entry) =>
        entry.id === id ? { ...entry, madeIt: nextMade } : entry
      )
    );
    try {
      await api.patch(`/api/cookbook/${id}`, { madeIt: nextMade });
    } catch (error) {
      setRemoteCookbook((prev) =>
        prev.map((entry) =>
          entry.id === id ? { ...entry, madeIt: target.madeIt } : entry
        )
      );
      toast.error(getErrorMessage(error, "Could not update recipe status."));
    }
  }

  function updateEntryNote(id, note) {
    if (!isLoggedin) {
      setGuestCookbook((prev) =>
        prev.map((entry) => (entry.id === id ? { ...entry, note } : entry))
      );
      return;
    }

    setRemoteCookbook((prev) =>
      prev.map((entry) => (entry.id === id ? { ...entry, note } : entry))
    );

    clearTimeout(noteTimersRef.current[id]);
    noteTimersRef.current[id] = setTimeout(async () => {
      try {
        await api.patch(`/api/cookbook/${id}`, { note });
      } catch (error) {
        toast.error(getErrorMessage(error, "Could not save note."));
      }
    }, 400);
  }

  function handleOpenSavedRecipe(entry) {
    homePageRef.current?.loadSavedRecipe(entry);
    setActiveTab("kitchen");
  }

  return (
    <Routes>
      <Route path="/" element={
        <div className="min-h-screen p-4">
          <Header
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            savedCount={cookbook.length}
          />

          <div hidden={activeTab !== "kitchen"}>
            <HomePage
              pageRef={homePageRef}
              cookbook={cookbook}
              onToggleSave={toggleSaveRecipe}
            />
          </div>

          {activeTab === "cookbook" && (
            <main className="mx-auto max-w-[800px] px-2 pt-8 pb-12">
              <CookbookView
                recipes={cookbook}
                onOpenRecipe={handleOpenSavedRecipe}
                onDeleteRecipe={deleteCookbookEntry}
                onToggleMade={toggleMadeEntry}
                onUpdateNote={updateEntryNote}
              />
            </main>
          )}
        </div>
      } />

      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/profile" element={<Profile />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
