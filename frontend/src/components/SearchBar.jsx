import { useState } from "react";
import { Loader2, Search, Brain, Sparkles } from "lucide-react";

const EXAMPLES = {
  normal: ["Python programmation", "intelligence artificielle", "base de données", "algorithme"],
  semantic: [
    "Quels sont les objectifs principaux présentés dans ces documents ?",
    "Comment fonctionne l'architecture technique décrite ?",
    "Résume les points clés et conclusions",
  ],
};

export default function SearchBar({
  onSearch,
  loading = false,
  mode,
  onModeChange,
}) {
  const [query, setQuery] = useState("");

  const switchMode = (nextMode) => {
    setQuery("");
    onModeChange(nextMode);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim() || loading) return;
    onSearch(query.trim(), mode);
  };

  const runExample = (sample) => {
    setQuery(sample);
    if (!loading) onSearch(sample, mode);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 rounded-xl bg-slate-100 p-1.5">
        <button
          type="button"
          onClick={() => switchMode("normal")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
            mode === "normal"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <Search className="h-4 w-4" />
          Recherche lexicale (Full-Text GIN)
        </button>
        <button
          type="button"
          onClick={() => switchMode("semantic")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
            mode === "semantic"
              ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <Brain className="h-4 w-4" />
          Recherche sémantique (pgvector HNSW + RAG)
        </button>
      </div>

      <p className="text-xs text-slate-500">
        {mode === "normal"
          ? "Recherche plein texte PostgreSQL (tsvector + trigrammes) classée par pertinence lexicale instantanée."
          : "Recherche par similarité vectorielle cosinus (768 dimensions, index HNSW) avec synthèse IA par document."}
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
              ? "Ex : Python architecture données..."
              : "Ex : Quels sont les concepts principaux abordés dans mes documents ?"
          }
          className="input-field flex-1 border-0 bg-transparent shadow-none focus:shadow-none"
        />
        <button type="submit" disabled={loading || !query.trim()} className="btn-primary shrink-0 px-6">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Recherche...
            </>
          ) : (
            <>
              <Search className="h-4 w-4" />
              Rechercher
            </>
          )}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          Suggestions :
        </span>
        {EXAMPLES[mode].map((sample) => (
          <button
            key={sample}
            type="button"
            disabled={loading}
            onClick={() => runExample(sample)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-50"
          >
            {sample}
          </button>
        ))}
      </div>
    </div>
  );
}
