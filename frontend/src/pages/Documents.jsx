import { useEffect, useState } from "react";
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
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api/axiosConfig";
import Toast from "../components/Toast";
import DocumentViewer from "../components/DocumentViewer";

const statusMeta = {
  READY: {
    label: "Prêt",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  INDEXING: {
    label: "Indexation",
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
  const [datasetDocuments, setDatasetDocuments] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);

  const fetchDocuments = async () => {
    try {
      const docsRes = await api.get("/documents");
      setDocuments(docsRes.data || []);
      
      // Get dataset documents from documents_pdf folder
      console.log("Fetching dataset documents...");
      const datasetRes = await api.get("/documents/dataset");
      console.log("Dataset response:", datasetRes.data);
      setDatasetDocuments(datasetRes.data || []);
    } catch (err) {
      console.error("Error fetching documents:", err);
      setDocuments([]);
      setDatasetDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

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
    setBusyId(doc.id);
    try {
      if (doc.is_dataset) {
        await api.post(`/documents/dataset/${doc.id}/index`);
      } else {
        const res = await api.post(`/documents/${doc.id}/reindex`);
        setDocuments((prev) =>
          prev.map((d) => (d.id === doc.id ? res.data.document : d))
        );
      }
      await fetchDocuments();
      setToast({ type: "success", message: "Document réindexé avec succès." });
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
    setBusyId(doc.id);
    try {
      if (doc.is_dataset) {
        await api.delete(`/documents/dataset/${doc.id}`);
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

  const handleViewDocument = (doc) => {
    setSelectedDocument(doc);
  };

  const handleCloseViewer = () => {
    setSelectedDocument(null);
  };

  const handleViewPDF = async (doc) => {
    try {
      let response;
      if (doc.is_dataset) {
        // For dataset documents, serve directly from backend
        response = await api.get(`/documents/dataset/${doc.id}/pdf`, {
          responseType: 'blob',
        });
      } else {
        // For database documents
        response = await api.get(`/documents/${doc.id}/pdf`, {
          responseType: 'blob',
        });
      }
      const url = window.URL.createObjectURL(new Blob([response.data]));
      window.open(url, '_blank');
    } catch (err) {
      console.error("Error viewing PDF:", err);
      setToast({
        type: "error",
        message: "Impossible d'ouvrir le PDF",
      });
    }
  };

  const renderDocumentRow = (doc, isDataset = false) => {
    const status = statusMeta[doc.status] || statusMeta.INDEXING;
    const isBusy = busyId === doc.id;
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
                    {isDataset ? "Dataset" : `ID #${doc.id}`} · {doc.mime_type || "type inconnu"}
                  </p>
                </>
              )}
            </div>
          </div>
        </td>
        <td className="px-5 py-4 align-top">
          <span
            className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${status.className}`}
          >
            {isDataset ? "Dataset" : status.label}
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
              title="Réindexer"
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
              onClick={() => handleViewDocument(doc)}
              disabled={isBusy}
              title="Voir les chunks"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => handleViewPDF(doc)}
              disabled={isBusy}
              title="Voir le PDF"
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
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Documents</h2>
          <p className="mt-1 text-sm text-slate-500">
            Gestion de vos documents indexés et du dataset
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
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Documents de la base de données
            </h3>
            <p className="text-sm text-slate-500">
              Documents que vous avez ajoutés et indexés
            </p>
          </div>
        </div>

        {documents.length === 0 && !loading ? (
          <div className="p-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 mx-auto mb-4">
              <FileText className="h-7 w-7" />
            </div>
            <p className="text-base font-semibold text-slate-900 mb-2">
              Aucun document dans la base
            </p>
            <p className="text-sm text-slate-500 mb-4">
              Uploadez un fichier pour commencer
            </p>
            <Link to="/upload" className="btn-primary inline-flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Uploader un document
            </Link>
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
                {documents.map((doc) => renderDocumentRow(doc, false))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dataset Documents */}
      <div className="glass-card overflow-hidden !p-0">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Documents du dataset (documents_pdf)
            </h3>
            <p className="text-sm text-slate-500">
              {datasetDocuments.length > 0 
                ? `${datasetDocuments.length} documents disponibles (affichage limité à 100)`
                : "Documents du dossier dataset disponibles pour l'indexation"
              }
            </p>
          </div>
        </div>

        {datasetDocuments.length === 0 && !loading ? (
          <div className="p-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 mx-auto mb-4">
              <FileText className="h-7 w-7" />
            </div>
            <p className="text-base font-semibold text-slate-900 mb-2">
              Aucun document dans le dataset
            </p>
            <p className="text-sm text-slate-500">
              Ajoutez des fichiers PDF dans le dossier documents_pdf
            </p>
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
                {datasetDocuments.map((doc) => renderDocumentRow(doc, true))}
              </tbody>
            </table>
          </div>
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
          onClose={handleCloseViewer}
          showChunksOnly={true}
        />
      )}
    </div>
  );
}
