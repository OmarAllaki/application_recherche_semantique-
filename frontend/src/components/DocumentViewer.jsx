import { useState, useEffect } from "react";
import { X, Loader2, FileText, Search, Highlighter, ExternalLink, FileSearch } from "lucide-react";
import HighlightText from "./HighlightText";
import api from "../api/axiosConfig";

export default function DocumentViewer({ document, query, onClose, mode = "normal", showChunksOnly = false }) {
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [chunks, setChunks] = useState([]);
  const [activeTab, setActiveTab] = useState("pdf"); // "pdf" | "chunks"
  const [pdfError, setPdfError] = useState(false);

  useEffect(() => {
    const docId = document?.document_id || document?.id;
    let cancelled = false;

    if (docId) {
      (async () => {
        try {
          setLoading(true);
          // Même endpoint pour dataset et non-dataset (le backend résout lui-même le flag)
          const res = await api.get(`/documents/${docId}/content`);
          if (cancelled) return;
          setContent(res.data.content || "");
          setChunks(res.data.chunks || []);
        } catch (err) {
          console.error("Erreur chargement document:", err);
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
    }

    // Réinitialiser l'onglet actif lorsque le document affiché change
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveTab(showChunksOnly ? "chunks" : "pdf");
  }, [document?.document_id, document?.id, document?.is_dataset, showChunksOnly]);

  // Construit l'URL du PDF en fonction du type de document.
  // On préfixe par /api car l'iframe ne passe pas par l'instance axios (pas d'auth header).
  // Le navigateur enverra le cookie / token via une autre solution; mais ici les routes
  // /:id/pdf et /dataset/:filename/pdf sont protégées par le middleware `auth` qui
  // lit le header Authorization → on doit donc passer par api + blob URL pour
  // pouvoir inclure le Bearer token. Voir fetchPdfBlob() ci-dessous.
  const getPdfPath = () => {
    if (!document) return null;
    const isDataset = !!document.is_dataset;
    const filename = document.document_filename || document.filename || document.original_name;
    const docId = document.document_id || document.id;

    if (isDataset && filename) {
      return `/documents/dataset/${encodeURIComponent(filename)}/pdf`;
    }
    if (docId) {
      return `/documents/${docId}/pdf`;
    }
    return null;
  };

  // Construit l'URL absolue du PDF (avec token) pour l'ouvrir dans un nouvel onglet
  const getAbsolutePdfUrl = () => {
    const path = getPdfPath();
    if (!path) return null;
    const token = localStorage.getItem("token");
    // L'API est servie par le même origin grâce au proxy Vite, sinon on préfixe par /api
    return `/api${path}${token ? `?token=${encodeURIComponent(token)}` : ""}`;
  };

  // Récupère le PDF via axios (pour inclure le Bearer token) puis crée une URL blob
  const [pdfBlobUrl, setPdfBlobUrl] = useState(null);
  useEffect(() => {
    let cancelled = false;
    let createdUrl = null;

    const loadPdf = async () => {
      const path = getPdfPath();
      if (!path) {
        setPdfBlobUrl(null);
        return;
      }
      // Ne charge le PDF que si on est sur l'onglet PDF
      if (activeTab !== "pdf" || showChunksOnly) return;

      try {
        setPdfError(false);
        const res = await api.get(path, { responseType: "blob" });
        if (cancelled) return;
        const blob = new Blob([res.data], { type: "application/pdf" });
        createdUrl = URL.createObjectURL(blob);
        setPdfBlobUrl(createdUrl);
      } catch (err) {
        console.error("Erreur chargement PDF:", err);
        if (!cancelled) setPdfError(true);
      }
    };

    loadPdf();

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [document?.document_id, document?.id, document?.document_filename, document?.is_dataset, activeTab, showChunksOnly]);

  if (!document) return null;

  const isSemantic = mode === "semantic";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="glass-card mx-4 flex max-h-[90vh] w-full max-w-6xl flex-col rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/60 bg-gradient-to-r from-slate-50 to-indigo-50/30 px-6 py-4 dark:from-slate-800/60 dark:to-indigo-950/40">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {document.title || document.document_title || document.original_name || "Document"}
              </h2>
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
                {document.is_dataset && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 bg-violet-100 px-2 py-0.5 rounded-full">
                      Dataset
                    </span>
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
          <div className="flex items-center gap-2">
            {getPdfPath() && (
              <a
                href={getAbsolutePdfUrl() || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50"
                title="Ouvrir le PDF dans un nouvel onglet"
              >
                <ExternalLink className="h-5 w-5" />
              </a>
            )}
            <button
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-red-300 hover:text-red-600 hover:bg-red-50"
              title="Fermer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tabs (uniquement si on n'est pas en mode "chunks only") */}
        {!showChunksOnly && (
          <div className="flex items-center gap-2 border-b border-slate-200/60 bg-slate-50/60 px-6 py-2">
            <button
              onClick={() => setActiveTab("pdf")}
              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeTab === "pdf"
                  ? "bg-white text-indigo-600 shadow-sm border border-indigo-200"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <FileText className="h-4 w-4" />
              Aperçu PDF
            </button>
            <button
              onClick={() => setActiveTab("chunks")}
              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeTab === "chunks"
                  ? "bg-white text-indigo-600 shadow-sm border border-indigo-200"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <FileSearch className="h-4 w-4" />
              Extraits ({chunks.length})
            </button>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-hidden bg-gradient-to-b from-white to-slate-50 dark:from-slate-900 dark:to-slate-950">
          {loading ? (
            <div className="flex h-full flex-col items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
              <span className="mt-3 text-slate-500">Chargement du document...</span>
            </div>
          ) : activeTab === "pdf" && !showChunksOnly ? (
            // ONGLET PDF
            pdfBlobUrl ? (
              <iframe
                key={pdfBlobUrl}
                src={pdfBlobUrl}
                title={document.title || document.document_title || "Document PDF"}
                className="h-full w-full"
                onError={() => setPdfError(true)}
              />
            ) : pdfError ? (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                <FileText className="h-12 w-12 text-slate-300 mb-3" />
                <p className="text-slate-600 font-medium mb-1">Impossible d'afficher l'aperçu du PDF</p>
                <p className="text-sm text-slate-500 mb-4">
                  Le fichier n'a pas pu être chargé. Vous pouvez toutefois l'ouvrir dans un nouvel onglet.
                </p>
                <a
                  href={getAbsolutePdfUrl() || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary inline-flex items-center gap-2"
                >
                  <ExternalLink className="h-4 w-4" />
                  Ouvrir le PDF
                </a>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
                <p className="mt-3 text-slate-500">Chargement du PDF...</p>
              </div>
            )
          ) : chunks.length > 0 ? (
            // ONGLET EXTRAITS (CHUNKS)
            <div className="h-full overflow-y-auto px-6 py-6">
              <div className="mb-4 flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-700">
                  {chunks.length} extrait{chunks.length > 1 ? "s" : ""} disponible{chunks.length > 1 ? "s" : ""}
                </span>
              </div>
              <div className="space-y-4">
                {chunks.map((chunk, index) => (
                  <div
                    key={index}
                    className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm hover:border-indigo-300 transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-xs font-semibold text-indigo-600 bg-indigo-100 px-2 py-1 rounded-lg">
                        Extrait #{chunk.chunk_index !== undefined ? chunk.chunk_index : index + 1}
                      </span>
                      {chunk.page_number && (
                        <span className="text-xs text-slate-500">Page {chunk.page_number}</span>
                      )}
                      {chunk.token_count && (
                        <span className="text-xs text-slate-400">{chunk.token_count} tokens</span>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-slate-700">
                      <HighlightText html={chunk.content} query={query} />
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : content ? (
            <div className="h-full overflow-y-auto px-6 py-6">
              <div className="prose prose-slate prose-lg max-w-none">
                <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
                  <HighlightText html={content} query={query} />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
              <FileText className="h-12 w-12 text-slate-300 mb-3" />
              <p className="text-slate-500">
                {document?.is_dataset
                  ? "Ce document du dataset doit d'abord être indexé pour voir son contenu. Cliquez sur le bouton d'indexation."
                  : "Contenu non disponible"}
              </p>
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
