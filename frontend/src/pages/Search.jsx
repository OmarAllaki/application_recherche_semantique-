import { useState } from "react";
import { Loader2, Search as SearchIcon, Brain, FileText } from "lucide-react";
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
  const [selectedDocument, setSelectedDocument] = useState(null);

  const handleSearch = async (searchQuery, searchMode) => {
    setLoading(true);
    setError("");
    setQuery(searchQuery);
    setResults([]);
    setDocumentAnswers([]);

    try {
      const res = await api.post("/search", {
        query: searchQuery,
        mode: searchMode,
      });

      setResults(res.data.results || []);
      setDocumentAnswers(res.data.document_answers || []);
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
  };

  const handleViewDocument = (result) => {
    setSelectedDocument(result);
  };

  const handleCloseViewer = () => {
    setSelectedDocument(null);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <SearchBar
        mode={mode}
        onModeChange={handleModeChange}
        onSearch={handleSearch}
        loading={loading}
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-2 text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          {mode === "semantic"
            ? "Analyse sémantique et génération des réponses..."
            : "Recherche en cours..."}
        </div>
      )}

      {!loading && query && results.length === 0 && !error && (
        <div className="glass-card flex flex-col items-center justify-center py-16 text-center">
          <SearchIcon className="mb-3 h-10 w-10 text-slate-300" />
          <p className="font-medium text-slate-700">
            Aucun résultat pour &quot;{query}&quot;
          </p>
        </div>
      )}

      {mode === "semantic" && documentAnswers.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-violet-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Réponses par document ({documentAnswers.length})
            </h2>
          </div>
          <p className="text-sm text-slate-500">
            L&apos;IA a trouvé des réponses dans{" "}
            {documentAnswers.length} document
            {documentAnswers.length > 1 ? "s" : ""} différent
            {documentAnswers.length > 1 ? "s" : ""}.
          </p>
          <div className="space-y-4">
            {documentAnswers.map((doc) => (
              <DocumentAnswerCard 
                key={doc.document_id} 
                docAnswer={doc} 
                onViewDocument={handleViewDocument}
                query={query}
              />
            ))}
          </div>
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-slate-400" />
            <p className="text-sm font-medium text-slate-600">
              {results.length} passage{results.length > 1 ? "s" : ""} trouvé
              {results.length > 1 ? "s" : ""} — termes surlignés
            </p>
          </div>
          {results.map((result, index) => (
            <ResultCard 
              key={`${result.document_id}-${result.chunk_index}-${index}`} 
              result={result} 
              onViewDocument={handleViewDocument}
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
          onClose={handleCloseViewer}
        />
      )}
    </div>
  );
}
