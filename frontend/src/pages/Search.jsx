import { useState } from "react";
import { Loader2, Search as SearchIcon, Brain, FileText, Zap } from "lucide-react";
import api from "../api/axiosConfig";
import SearchBar from "../components/SearchBar";
import ResultCard from "../components/ResultCard";
import DocumentAnswerCard from "../components/DocumentAnswerCard";
import DocumentViewer from "../components/DocumentViewer";

export default function Search() {
  const [mode, setMode] = useState("normal");
  const [results, setResults] = useState([]);
  const [documentAnswers, setDocumentAnswers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [meta, setMeta] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);

  const handleSearch = async (searchQuery, searchMode) => {
    const started = performance.now();
    setLoading(true);
    setError("");
    setQuery(searchQuery);
    setResults([]);
    setDocumentAnswers([]);
    setMeta(null);

    try {
      const res = await api.post("/search", {
        query: searchQuery,
        mode: searchMode,
      });

      setResults(res.data.results || []);
      setDocumentAnswers(res.data.document_answers || []);
      setMeta({
        elapsedMs: Math.round(performance.now() - started),
        cached: Boolean(res.data.cached),
      });
    } catch (err) {
      setError(err.response?.data?.message || "Erreur de recherche");
    } finally {
      setLoading(false);
    }
  };

  const handleModeChange = (newMode) => {
    setMode(newMode);
    setResults([]);
    setDocumentAnswers([]);
    setQuery("");
    setError("");
    setMeta(null);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <SearchBar
        mode={mode}
        onModeChange={handleModeChange}
        onSearch={handleSearch}
        loading={loading}
        initialQuery={query}
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {loading && (
        <div className="glass-card flex items-center gap-3 p-5 text-sm text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          {mode === "semantic"
            ? "Calcul de l'embedding, recherche HNSW pgvector et génération des synthèses IA..."
            : "Recherche plein texte PostgreSQL en cours..."}
        </div>
      )}

      {!loading && query && results.length === 0 && !error && (
        <div className="glass-card flex flex-col items-center justify-center py-16 text-center">
          <SearchIcon className="mb-3 h-10 w-10 text-slate-300" />
          <p className="font-medium text-slate-700">
            Aucun passage trouvé pour &quot;{query}&quot;
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Essayez le mode sémantique ou reformulez avec d&apos;autres mots-clés.
          </p>
        </div>
      )}

      {mode === "semantic" && documentAnswers.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-violet-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Synthèses RAG par document ({documentAnswers.length})
              </h2>
            </div>
            {meta && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                <Zap className="h-3.5 w-3.5" />
                {meta.elapsedMs} ms{meta.cached ? " · cache" : ""}
              </span>
            )}
          </div>
          <div className="space-y-4">
            {documentAnswers.map((doc) => (
              <DocumentAnswerCard
                key={doc.document_id}
                docAnswer={doc}
                onViewDocument={setSelectedDocument}
                query={query}
              />
            ))}
          </div>
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-slate-400" />
              <p className="text-sm font-medium text-slate-600">
                {results.length} passage{results.length > 1 ? "s" : ""} pertinent
                {results.length > 1 ? "s" : ""} — termes surlignés
              </p>
            </div>
            {meta && mode === "normal" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <Zap className="h-3.5 w-3.5" />
                {meta.elapsedMs} ms{meta.cached ? " · cache" : ""}
              </span>
            )}
          </div>
          {results.map((result, index) => (
            <ResultCard
              key={`${result.document_id}-${result.chunk_index}-${index}`}
              result={result}
              onViewDocument={setSelectedDocument}
              query={query}
            />
          ))}
        </div>
      )}

      {selectedDocument && (
        <DocumentViewer
          document={selectedDocument}
          query={query}
          mode={mode}
          onClose={() => setSelectedDocument(null)}
        />
      )}
    </div>
  );
}
