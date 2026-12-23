import { useCallback, useEffect, useState } from "react";
import {
  FileText,
  Loader2,
  Pencil,
  RefreshCcw,
  Save,
  Trash2,
  X,
  Eye,
  Upload,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api/axiosConfig";
import Toast from "../components/Toast";
import DocumentViewer from "../components/DocumentViewer";

const PAGE_SIZE = 25;

const statusMeta = {
  READY: {
    label: "Prêt",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  INDEXING: {
    label: "Indexation...",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  ERROR: {
    label: "Erreur",
    className: "bg-red-50 text-red-700 border-red-200",
  },
};

function formatFileSize(value) {
  if (!value) return "—";
  const size = Number(value);
  if (size >= 1024 * 1024) return `${(size / 1024 / 1024).toFixed(2)} Mo`;
  return `${(size / 1024).toFixed(1)} Ko`;
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [docSearch, setDocSearch] = useState("");
  const [datasetDocuments, setDatasetDocuments] = useState([]);
  const [datasetTotal, setDatasetTotal] = useState(0);
  const [datasetQuery, setDatasetQuery] = useState("");
  const [datasetPage, setDatasetPage] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState("");

  const fetchDataset = useCallback(async (page = 0, q = "") => {
    const res = await api.get("/documents/dataset", {
      params: { limit: PAGE_SIZE, offset: page * PAGE_SIZE, q: q || undefined },
    });
    setDatasetDocuments(res.data || []);
    const totalHeader = parseInt(res.headers?.["x-total-count"], 10);
    setDatasetTotal(Number.isFinite(totalHeader) ? totalHeader : (res.data || []).length);
  }, []);

  const loadAll = useCallback(
    async (page = datasetPage, q = datasetQuery) => {
      try {
        const [docsRes] = await Promise.all([
          api.get("/documents"),
          fetchDataset(page, q),
        ]);
        setDocuments(docsRes.data || []);
      } catch (err) {
        console.error("Error fetching documents:", err);
      } finally {
        setLoading(false);
      }
    },
    [datasetPage, datasetQuery, fetchDataset]
  );

  const fetchDocuments = async () => {
    setLoading(true);
    await loadAll();
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [docsRes, dsRes] = await Promise.all([
          api.get("/documents"),
          api.get("/documents/dataset", {
            params: {
              limit: PAGE_SIZE,
              offset: datasetPage * PAGE_SIZE,
              q: datasetQuery || undefined,
            },
          }),
        ]);
        if (!cancelled) {
          setDocuments(docsRes.data || []);
          setDatasetDocuments(dsRes.data || []);
          const totalHeader = parseInt(dsRes.headers?.["x-total-count"], 10);
          setDatasetTotal(
            Number.isFinite(totalHeader) ? totalHeader : (dsRes.data || []).length
          );
        }
      } catch (err) {
        console.error("Error fetching documents:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [datasetPage, datasetQuery]);

  // Rafraîchit automatiquement les statuts tant qu'une indexation est en cours
  const hasIndexing = documents.some((doc) => doc.status === "INDEXING");
  useEffect(() => {
    if (!hasIndexing) return undefined;
    const timer = setInterval(async () => {
      try {
        const res = await api.get("/documents");
        setDocuments(res.data || []);
      } catch {
        /* ignore */
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [hasIndexing]);

  const startEdit = (doc) => {
    setEditingId(doc.id);
    setDraftName(doc.original_name || doc.filename || "");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraftName("");
  };

  const saveEdit = async (docId) => {
    const nextName = draftName.trim();
    if (!nextName) return;
    try {
      const res = await api.patch(`/documents/${docId}`, {
        original_name: nextName,
      });
      setDocuments((prev) =>
        prev.map((doc) => (doc.id === docId ? res.data.document : doc))
      );
      setToast({ type: "success", message: "Nom du document mis à jour." });
      cancelEdit();
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Impossible de modifier le document.",
      });
    }
  };

  const reindexDocument = async (doc) => {
    const key = doc.is_dataset ? doc.filename : doc.id;
    setBusyId(key);
    try {
      if (doc.is_dataset) {
        await api.post(
          `/documents/dataset/${encodeURIComponent(doc.filename)}/index?force=true`,
          null,
          { timeout: 15 * 60 * 1000 }
        );
        await fetchDocuments();
        setToast({ type: "success", message: "Document du dataset indexé avec succès." });
      } else {
        const res = await api.post(`/documents/${doc.id}/reindex`);
        setDocuments((prev) =>
          prev.map((d) => (d.id === doc.id ? res.data.document : d))
        );
        setToast({ type: "success", message: "Réindexation lancée en arrière-plan." });
      }
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "La réindexation a échoué.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const deleteDocument = async (doc) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce document ?")) return;
    const key = doc.is_dataset ? doc.filename : doc.id;
    setBusyId(key);
    try {
      if (doc.is_dataset) {
        await api.delete(`/documents/dataset/${encodeURIComponent(doc.filename)}`);
      } else {
        await api.delete(`/documents/${doc.id}`);
        setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      }
      await fetchDocuments();
      setToast({ type: "success", message: "Document supprimé." });
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Suppression impossible.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleViewPDF = async (doc) => {
    try {
      const urlPath = doc.is_dataset
        ? `/documents/dataset/${encodeURIComponent(doc.filename)}/pdf`
        : `/documents/${doc.id}/pdf`;
      const response = await api.get(urlPath, { responseType: "blob" });
      const url = window.URL.createObjectURL(
        new Blob([response.data], {
          type: response.headers?.["content-type"] || "application/pdf",
        })
      );
      window.open(url, "_blank");
      setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
    } catch {
      setToast({ type: "error", message: "Impossible d'ouvrir le PDF" });
    }
  };

  const filteredDocs = docSearch.trim()
    ? documents.filter((d) =>
        (d.original_name || d.filename || "")
          .toLowerCase()
          .includes(docSearch.trim().toLowerCase())
      )
    : documents;

  const totalDatasetPages = Math.max(1, Math.ceil(datasetTotal / PAGE_SIZE));

  const renderDocumentRow = (doc, isDataset = false) => {
    const status = statusMeta[doc.status] || statusMeta.INDEXING;
    const docId = isDataset ? doc.filename : doc.id;
    const isBusy = busyId === docId;
    const isEditing = editingId === doc.id;

    return (
      <tr
        key={doc.id || doc.filename}
        className="border-t border-slate-100 text-sm text-slate-700 transition hover:bg-slate-50/70"
      >
        <td className="px-5 py-4 align-top">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              {isEditing && !isDataset ? (
                <div className="flex items-center gap-2">
                  <input
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="input-field h-10"
                    placeholder="Nom du document"
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => saveEdit(doc.id)}
                    title="Enregistrer"
                  >
                    <Save className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={cancelEdit}
                    title="Annuler"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <>
                  <p className="truncate font-semibold text-slate-900">
                    {doc.original_name || doc.filename}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {isDataset ? "Corpus Dataset" : `ID #${doc.id}`} ·{" "}
                    {doc.mime_type || "type inconnu"}
                  </p>
                </>
              )}
            </div>
          </div>
        </td>
        <td className="px-5 py-4 align-top">
          <span
            className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
              isDataset && doc.indexed_status !== "READY"
                ? "bg-slate-100 text-slate-600 border-slate-200"
                : status.className
            }`}
          >
            {isDataset
              ? doc.indexed_status === "READY"
                ? "Dataset · indexé"
                : "Disponible"
              : status.label}
          </span>
        </td>
        <td className="px-5 py-4 align-top text-slate-500">
          {formatFileSize(doc.file_size)}
        </td>
        <td className="px-5 py-4 align-top text-slate-500">
          {formatDate(doc.updated_at || doc.created_at)}
        </td>
        <td className="px-5 py-4 align-top">
          <div className="flex justify-end gap-2">
            {!isDataset && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => startEdit(doc)}
                disabled={isBusy || isEditing}
                title="Modifier le nom"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={() => reindexDocument(doc)}
              disabled={isBusy}
              title={isDataset ? "Indexer dans pgvector" : "Réindexer"}
            >
              {isBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCcw className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setSelectedDocument(doc)}
              disabled={isBusy}
              title="Voir les passages (chunks)"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => handleViewPDF(doc)}
              disabled={isBusy}
              title="Ouvrir le PDF"
            >
              <FileText className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-danger"
              onClick={() => deleteDocument(doc)}
              disabled={isBusy}
              title="Supprimer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Bibliothèque documentaire
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Gérez vos documents vectorisés dans PostgreSQL et explorez le corpus PDF
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={fetchDocuments}
            className="btn-secondary"
            disabled={loading}
          >
            <RefreshCcw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Actualiser
          </button>
          <Link to="/upload" className="btn-primary inline-flex items-center gap-2">
            <Upload className="h-4 w-4" />
            Ajouter un document
          </Link>
        </div>
      </div>

      {/* Database Documents */}
      <div className="glass-card overflow-hidden !p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Documents indexés en base ({documents.length})
            </h3>
            <p className="text-sm text-slate-500">
              Fichiers découpés en passages et indexés dans pgvector (HNSW)
            </p>
          </div>
          {documents.length > 0 && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Filtrer mes documents..."
                className="input-field h-10 w-60 pl-9 text-xs"
              />
            </div>
          )}
        </div>

        {filteredDocs.length === 0 && !loading ? (
          <div className="p-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 mx-auto mb-4">
              <FileText className="h-7 w-7" />
            </div>
            <p className="text-base font-semibold text-slate-900 mb-2">
              {documents.length === 0
                ? "Aucun document dans la base"
                : "Aucun document ne correspond au filtre"}
            </p>
            {documents.length === 0 && (
              <>
                <p className="text-sm text-slate-500 mb-4">
                  Uploadez un fichier PDF, DOCX ou TXT pour démarrer
                </p>
                <Link to="/upload" className="btn-primary inline-flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Uploader un document
                </Link>
              </>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead className="bg-slate-50/90 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Document</th>
                  <th className="px-5 py-3 font-semibold">Statut</th>
                  <th className="px-5 py-3 font-semibold">Taille</th>
                  <th className="px-5 py-3 font-semibold">Mis à jour</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocs.map((doc) => renderDocumentRow(doc, false))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dataset Documents */}
      <div className="glass-card overflow-hidden !p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Corpus Dataset (`documents_pdf`) — {datasetTotal} PDF
            </h3>
            <p className="text-sm text-slate-500">
              Cliquez sur l&apos;icône de synchronisation d&apos;une ligne pour l&apos;indexer dans votre espace
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={datasetQuery}
                onChange={(e) => {
                  setDatasetQuery(e.target.value);
                  setDatasetPage(0);
                }}
                placeholder="Rechercher un PDF (ex: doc12)..."
                className="input-field h-10 w-60 pl-9 text-xs"
              />
            </div>
          </div>
        </div>

        {datasetDocuments.length === 0 && !loading ? (
          <div className="p-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 mx-auto mb-4">
              <FileText className="h-7 w-7" />
            </div>
            <p className="text-base font-semibold text-slate-900 mb-2">
              Aucun fichier PDF trouvé
            </p>
            <p className="text-sm text-slate-500">
              Placez des fichiers PDF dans le dossier documents_pdf/
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left">
                <thead className="bg-slate-50/90 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Document</th>
                    <th className="px-5 py-3 font-semibold">Statut</th>
                    <th className="px-5 py-3 font-semibold">Taille</th>
                    <th className="px-5 py-3 font-semibold">Mis à jour</th>
                    <th className="px-5 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {datasetDocuments.map((doc) => renderDocumentRow(doc, true))}
                </tbody>
              </table>
            </div>

            {datasetTotal > PAGE_SIZE && (
              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                <span>
                  Page {datasetPage + 1} sur {totalDatasetPages} ({datasetTotal} fichiers)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={datasetPage === 0}
                    onClick={() => setDatasetPage((p) => Math.max(0, p - 1))}
                    className="icon-btn h-8 w-8"
                    title="Page précédente"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={datasetPage + 1 >= totalDatasetPages}
                    onClick={() =>
                      setDatasetPage((p) => Math.min(totalDatasetPages - 1, p + 1))
                    }
                    className="icon-btn h-8 w-8"
                    title="Page suivante"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {selectedDocument && (
        <DocumentViewer
          document={selectedDocument}
          query=""
          mode="normal"
          onClose={() => setSelectedDocument(null)}
          showChunksOnly={true}
        />
      )}
    </div>
  );
}
