import { useState, useEffect } from "react";
import { X, Loader2, FileText, Search, Highlighter } from "lucide-react";
import HighlightText from "./HighlightText";
import api from "../api/axiosConfig";

export default function DocumentViewer({ document, query, onClose, mode = "normal", showChunksOnly = false }) {
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [chunks, setChunks] = useState([]);

  useEffect(() => {
    const docId = document?.document_id || document?.id;
    if (docId) {
      fetchDocumentContent(docId);
    }
  }, [document?.document_id, document?.id]);

  const fetchDocumentContent = async (docId) => {
    try {
      setLoading(true);
      const res = await api.get(`/documents/${docId}/content`);
      setContent(res.data.content || "");
      setChunks(res.data.chunks || []);
    } catch (err) {
      console.error("Erreur chargement document:", err);
    } finally {
      setLoading(false);
    }
  };

  if (!document) return null;

  const isSemantic = mode === "semantic";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="glass-card mx-4 flex max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/60 bg-gradient-to-r from-slate-50 to-indigo-50/30 px-6 py-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{document.title || document.document_title || "Document"}</h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-slate-500">
                  {document.document_id && `Doc #${document.document_id}`}
                </span>
                {document.page_number && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span className="text-xs text-slate-500">Page {document.page_number}</span>
                  </>
                )}
                {isSemantic && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 bg-indigo-100 px-2 py-0.5 rounded-full">
                      <Highlighter className="h-3 w-3" />
                      Recherche sémantique
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-red-300 hover:text-red-600 hover:bg-red-50"
            title="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto bg-gradient-to-b from-white to-slate-50 px-6 py-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
              <span className="mt-3 text-slate-500">Chargement du document...</span>
            </div>
          ) : showChunksOnly ? (
            chunks.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-sm font-semibold text-slate-700">
                    {chunks.length} chunk{chunks.length > 1 ? 's' : ''} disponible{chunks.length > 1 ? 's' : ''}
                  </span>
                </div>
                {chunks.map((chunk, index) => (
                  <div key={index} className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm hover:border-indigo-300 transition-colors">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-xs font-semibold text-indigo-600 bg-indigo-100 px-2 py-1 rounded-lg">
                        Chunk #{chunk.chunk_index || index + 1}
                      </span>
                      {chunk.token_count && (
                        <span className="text-xs text-slate-400">
                          {chunk.token_count} tokens
                        </span>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-slate-700">
                      <HighlightText html={chunk.content} query={query} />
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16">
                <FileText className="h-12 w-12 text-slate-300 mb-3" />
                <p className="text-slate-500">Aucun chunk disponible</p>
              </div>
            )
          ) : content ? (
            <div className="prose prose-slate prose-lg max-w-none">
              <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
                <HighlightText html={content} query={query} />
              </div>
            </div>
          ) : chunks.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-sm font-semibold text-slate-700">
                  {chunks.length} chunk{chunks.length > 1 ? 's' : ''} disponible{chunks.length > 1 ? 's' : ''}
                </span>
              </div>
              {chunks.map((chunk, index) => (
                <div key={index} className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm hover:border-indigo-300 transition-colors">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xs font-semibold text-indigo-600 bg-indigo-100 px-2 py-1 rounded-lg">
                      Chunk #{chunk.chunk_index || index + 1}
                    </span>
                    {chunk.token_count && (
                      <span className="text-xs text-slate-400">
                        {chunk.token_count} tokens
                      </span>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700">
                    <HighlightText html={chunk.content} query={query} />
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16">
              <FileText className="h-12 w-12 text-slate-300 mb-3" />
              <p className="text-slate-500">Contenu non disponible</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200/60 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-slate-400" />
            <p className="text-xs text-slate-500">
              <span className="font-medium">Recherche:</span> "{query}" ·{" "}
              {isSemantic ? "Les réponses sémantiques sont surlignées" : "Les termes correspondants sont surlignés"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
