import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Circle, Moon, Sun } from "lucide-react";

const titles = {
  "/": "Dashboard",
  "/search": "Recherche sémantique",
  "/upload": "Upload de documents",
  "/chatbot": "Assistant RAG",
  "/documents": "Mes documents",
  "/conversation-history": "Historique du chatbot",
  "/chunks": "Visualisation des Chunks",
};

export default function TopBar() {
  const { pathname } = useLocation();
  const title = titles[pathname] || "Semantic AI";

  const [isDark, setIsDark] = useState(
    () => document.documentElement.classList.contains("dark")
  );

  const toggleTheme = () => {
    const root = document.documentElement;
    const next = !root.classList.contains("dark");
    root.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
    setIsDark(next);
  };

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200/60 bg-white/70 px-6 py-4 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/70">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
          {title}
        </h2>
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Circle className="h-2 w-2 fill-emerald-500 text-emerald-500" />
          Service RAG connecté
        </div>
      </div>

      <button
        onClick={toggleTheme}
        aria-label="Changer de thème"
        title={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
        className="icon-btn"
      >
        {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>
    </header>
  );
}
