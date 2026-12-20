import React from "react";
import CookbookView from "./components/CookbookView.jsx";
import Header from "./components/Header.jsx";
import { useLocalStorage } from "./hooks/useLocalStorage.js";
import HomePage from "./pages/HomePage.jsx";

export default function App() {
  const [activeTab, setActiveTab] = React.useState("kitchen");
  const [cookbook, setCookbook] = useLocalStorage("handychef.cookbook.v1", []);
  const homePageRef = React.useRef(null);

  function toggleSaveRecipe({ title, markdown, ingredients }) {
    setCookbook((prev) => {
      const exists = prev.some((entry) => entry.markdown === markdown);
      if (exists) {
        return prev.filter((entry) => entry.markdown !== markdown);
      }
      const newEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: title || "Saved Recipe",
        markdown,
        ingredients,
        savedAt: new Date().toISOString(),
        madeIt: false,
        note: "",
      };
      return [newEntry, ...prev];
    });
  }

  function deleteCookbookEntry(id) {
    setCookbook((prev) => prev.filter((entry) => entry.id !== id));
  }

  function toggleMadeEntry(id) {
    setCookbook((prev) =>
      prev.map((entry) =>
        entry.id === id ? { ...entry, madeIt: !entry.madeIt } : entry
      )
    );
  }

  function updateEntryNote(id, note) {
    setCookbook((prev) =>
      prev.map((entry) => (entry.id === id ? { ...entry, note } : entry))
    );
  }

  function handleOpenSavedRecipe(entry) {
    homePageRef.current?.loadSavedRecipe(entry);
    setActiveTab("kitchen");
  }

  return (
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
  );
}
