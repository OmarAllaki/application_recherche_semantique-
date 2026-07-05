import { useState } from "react";
import { Loader2, Search, Brain } from "lucide-react";

export default function SearchBar({ onSearch, loading = false, mode, onModeChange }) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim() || loading) return;
    onSearch(query.trim(), mode);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => onModeChange("normal")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
            mode === "normal"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <Search className="h-4 w-4" />
          Recherche normale
        </button>
        <button
          type="button"
          onClick={() => onModeChange("semantic")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
            mode === "semantic"
              ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <Brain className="h-4 w-4" />
          Recherche sémantique
        </button>
      </div>

      <p className="text-sm text-slate-500">
        {mode === "normal"
          ? "Comme Google : recherche par mots-clés exacts dans vos documents."
          : "IA vectorielle : comprend le sens de votre question et génère des réponses par document."}
      </p>

      <form
        onSubmit={handleSubmit}
        className="glass-card flex flex-col gap-3 p-2 sm:flex-row"
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            mode === "normal"
              ? "Ex : Python 1991 création"
              : "Ex : Quand Python a-t-il été créé ?"
          }
          className="input-field flex-1 border-0 bg-transparent shadow-none focus:shadow-none"
        />
        <button type="submit" disabled={loading} className="btn-primary shrink-0 px-6">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Recherche...
            </>
          ) : (
            "Rechercher"
          )}
        </button>
      </form>
    </div>
  );
}
