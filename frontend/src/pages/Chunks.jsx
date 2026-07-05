import { useState, useEffect } from "react";
import { Loader2, FileText, Search, ChevronRight, Layers, Info } from "lucide-react";
import api from "../api/axiosConfig";
import DocumentsTable from "../components/DocumentsTable";

export default function Chunks() {
  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [chunks, setChunks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingChunks, setLoadingChunks] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await api.get("/documents");
      setDocuments(res.data || []);
    } catch (err) {
      console.error("Erreur chargement documents:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchChunks = async (documentId) => {
    try {
      setLoadingChunks(true);
      const res = await api.get(`/chunks/document/${documentId}`);
      setChunks(res.data.chunks || []);
    } catch (err) {
      console.error("Erreur chargement chunks:", err);
      setChunks([]);
    } finally {
      setLoadingChunks(false);
    }
  };

  const handleSelectDocument = (doc) => {
    setSelectedDocument(doc);
    setSearchTerm("");
    fetchChunks(doc.id);
  };

  const filteredChunks = chunks.filter(chunk =>
    chunk.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    chunk.chunk_index?.toString().includes(searchTerm)
  );

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="glass-card rounded-2xl p-6">
        <div className="flex items-start gap-4 mb-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">Visualisation des Chunks</h3>
            <p className="mt-1 text-sm text-slate-500">
              Sélectionnez un document pour voir ses chunks (segments de texte) utilisés pour la recherche sémantique.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <div className="glass-card rounded-2xl p-6">
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <FileText className="h-4 w-4 text-indigo-600" />
              Documents
            </h3>
            
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              </div>
            ) : documents.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-sm">
                Aucun document disponible
              </div>
            ) : (
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {documents.map((doc) => (
                  <button
                    key={doc.id}
                    onClick={() => handleSelectDocument(doc)}
                    className={`w-full text-left p-3 rounded-xl transition-all duration-200 ${
                      selectedDocument?.id === doc.id
                        ? "bg-gradient-to-r from-indigo-600/20 to-violet-600/20 border border-indigo-500/30"
                        : "bg-slate-50 hover:bg-slate-100 border border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-sm">
                        <FileText className="h-4 w-4 text-slate-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {doc.original_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {doc.status === 'ready' ? 'Prêt' : doc.status}
                        </p>
                      </div>
                      {selectedDocument?.id === doc.id && (
                        <ChevronRight className="h-4 w-4 text-indigo-600" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="glass-card rounded-2xl p-6">
            {!selectedDocument ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 mb-4">
                  <FileText className="h-8 w-8 text-slate-400" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Sélectionnez un document
                </h3>
                <p className="text-sm text-slate-500 max-w-sm">
                  Choisissez un document dans la liste pour voir ses chunks et leur contenu.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                      <Layers className="h-4 w-4 text-indigo-600" />
                      Chunks de {selectedDocument.original_name}
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                      {chunks.length} chunk{chunks.length > 1 ? 's' : ''} trouvé{chunks.length > 1 ? 's' : ''}
                    </p>
                  </div>
                </div>

                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Rechercher dans les chunks..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="input-field pl-10"
                    />
                  </div>
                </div>

                {loadingChunks ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                    <span className="ml-2 text-slate-500">Chargement des chunks...</span>
                  </div>
                ) : filteredChunks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Info className="h-10 w-10 text-slate-300 mb-3" />
                    <p className="text-slate-500">
                      {searchTerm ? "Aucun chunk ne correspond à votre recherche" : "Aucun chunk disponible pour ce document"}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                    {filteredChunks.map((chunk, index) => (
                      <div
                        key={chunk.id || index}
                        className="rounded-xl bg-gradient-to-r from-slate-50 to-indigo-50/30 border border-slate-200 p-4 hover:border-indigo-300 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-indigo-600 bg-indigo-100 px-2 py-1 rounded-lg">
                            Chunk #{chunk.chunk_index || index + 1}
                          </span>
                          {chunk.token_count && (
                            <span className="text-xs text-slate-500">
                              {chunk.token_count} tokens
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {chunk.content || "Contenu non disponible"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
