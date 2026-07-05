import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Search,
  Upload,
  MessageCircle,
  FileText,
  LogOut,
  Sparkles,
  ChevronRight,
  Layers,
} from "lucide-react";

const navItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard, description: "Vue d'ensemble" },
  { name: "Recherche", path: "/search", icon: Search, description: "Rechercher dans vos documents" },
  { name: "Upload", path: "/upload", icon: Upload, description: "Ajouter des documents" },
  { name: "Chat RAG", path: "/chatbot", icon: MessageCircle, description: "Assistant IA" },
  { name: "Historique", path: "/documents", icon: FileText, description: "Vos documents" },
  { name: "Chunks", path: "/chunks", icon: Layers, description: "Visualiser les chunks" },
];

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const initials = (user.name || user.email || "U")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside className="relative flex h-full w-[280px] shrink-0 flex-col bg-gradient-to-b from-[#0c0f1a] to-[#0a0c14] text-white border-r border-white/5">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-10 top-0 h-40 w-40 rounded-full bg-indigo-600/20 blur-3xl animate-pulse" />
        <div className="absolute bottom-20 -right-10 h-32 w-32 rounded-full bg-violet-600/15 blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      <div className="relative border-b border-white/5 px-6 py-6">
        <Link to="/" className="block">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-xl shadow-indigo-500/40">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Semantic AI</h1>
              <p className="text-[11px] font-medium uppercase tracking-wider text-indigo-400">
                Recherche & RAG
              </p>
            </div>
          </div>
        </Link>
      </div>

      <nav className="relative flex flex-1 flex-col gap-2 px-4 py-6 overflow-y-auto">
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          Menu Principal
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`group relative flex items-center gap-3 rounded-xl px-4 py-3 transition-all duration-200 ${
                active
                  ? "bg-gradient-to-r from-indigo-600/20 to-violet-600/20 text-white shadow-lg shadow-indigo-500/10 border border-indigo-500/30"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon size={20} strokeWidth={active ? 2.5 : 2} className={active ? "text-indigo-400" : ""} />
              <div className="flex-1">
                <span className="text-sm font-medium">{item.name}</span>
                <p className="text-[10px] text-slate-500 group-hover:text-slate-400 transition-colors">
                  {item.description}
                </p>
              </div>
              {active && <ChevronRight size={16} className="text-indigo-400" />}
            </Link>
          );
        })}
      </nav>

      <div className="relative border-t border-white/5 p-4">
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-white/5 to-white/[0.02] px-4 py-3 border border-white/5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold shadow-lg shadow-indigo-500/30">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {user.name || "Utilisateur"}
            </p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
        </div>

        <button
          onClick={logout}
          className="group flex w-full items-center gap-3 rounded-xl px-4 py-3 text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all duration-200"
        >
          <LogOut size={20} strokeWidth={2} />
          <span className="text-sm font-medium">Déconnexion</span>
        </button>
      </div>
    </aside>
  );
}
