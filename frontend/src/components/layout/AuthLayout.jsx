import Header from "../Header.jsx";

export default function AuthLayout({ onBack, children }) {
  return (
    <div
      className="flex min-h-dvh flex-col p-4"
      style={{
        backgroundColor: "var(--color-surface-page)",
        backgroundImage:
          "radial-gradient(at 15% 15%, var(--palette-cobalt-glow) 0px, transparent 50%), radial-gradient(at 85% 85%, var(--palette-gold-glow) 0px, transparent 50%)",
      }}
    >
      <Header showBack onBack={onBack} showTabs={false} showProfile={false} />
      <main className="mx-auto flex w-full max-w-[800px] flex-1 flex-col items-center justify-center px-2 py-4">
        {children}
      </main>
    </div>
  );
}
