import { useLocation } from "react-router-dom";
import { Bell, Circle } from "lucide-react";

const titles = {
  "/": "Dashboard",
  "/search": "Recherche sémantique",
  "/upload": "Upload de documents",
  "/chatbot": "Assistant RAG",
  "/documents": "Mes documents",
  "/chunks": "Visualisation des Chunks",
};

export default function TopBar() {
  const { pathname } = useLocation();
  const title = titles[pathname] || "Semantic AI";

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200/60 bg-white/70 px-6 py-4 backdrop-blur-xl">
      <div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
          <Circle className="h-2 w-2 fill-emerald-500 text-emerald-500" />
          Service RAG connecté
        </div>
      </div>

      <button className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-indigo-200 hover:text-indigo-600">
        <Bell className="h-4 w-4" />
      </button>
    </header>
  );
}
