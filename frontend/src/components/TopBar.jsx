import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Circle, Moon, Sun, CloudUpload } from "lucide-react";
import api from "../api/axiosConfig";

const titles = {
  "/": "Tableau de bord analytique",
  "/search": "Recherche hybride & sémantique",
  "/upload": "Import & indexation de documents",
  "/chatbot": "Assistant RAG conversationnel",
  "/documents": "Gestion documentaire & Dataset",
  "/conversation-history": "Historique des conversations RAG",
};

export default function TopBar() {
  const { pathname } = useLocation();
  const title = titles[pathname] || "Semantic AI";

  const [isDark, setIsDark] = useState(
    () => document.documentElement.classList.contains("dark")
  );
  const [health, setHealth] = useState({ ok: true, ollama: true, checked: false });

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const res = await api.get("/health", { timeout: 5000 });
        if (!cancelled) {
          setHealth({
            ok: res.data?.status === "OK" && Boolean(res.data?.database),
            ollama: Boolean(res.data?.ai?.ollama),
            checked: true,
          });
        }
      } catch {
        if (!cancelled) setHealth({ ok: false, ollama: false, checked: true });
      }
    };
    check();
    const timer = setInterval(check, 30_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const toggleTheme = () => {
    const root = document.documentElement;
    const next = !root.classList.contains("dark");
    root.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
    setIsDark(next);
  };

  const healthy = health.ok && health.ollama;
  const statusLabel = !health.checked
    ? "Vérification des services..."
    : healthy
      ? "PostgreSQL · pgvector HNSW · Ollama actifs"
      : health.ok
        ? "PostgreSQL actif · Ollama en attente"
        : "Service backend indisponible";

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200/60 bg-white/75 px-6 py-4 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/75">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
          {title}
        </h2>
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Circle
            className={`h-2 w-2 ${
              healthy
                ? "fill-emerald-500 text-emerald-500"
                : "fill-amber-500 text-amber-500"
            }`}
          />
          {statusLabel}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {pathname !== "/upload" && (
          <Link
            to="/upload"
            className="btn-secondary hidden sm:inline-flex !py-2 !px-3.5 !text-xs"
          >
            <CloudUpload className="h-4 w-4" />
            Importer
          </Link>
        )}
        <button
          onClick={toggleTheme}
          aria-label="Changer de thème"
          title={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
          className="icon-btn"
        >
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
      </div>
    </header>
  );
}
