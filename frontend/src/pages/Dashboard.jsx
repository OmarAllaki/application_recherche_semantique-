import { useEffect, useState } from "react";
import {
  FileText,
  MessageSquare,
  RefreshCcw,
  Upload,
  Clock,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api/axiosConfig";
import StatCard from "../components/StatCard";
import Toast from "../components/Toast";
import DocumentsTable from "../components/DocumentsTable";
import DocumentViewer from "../components/DocumentViewer";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [toast, setToast] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const fetchDashboard = async () => {
    try {
      const [statsRes, docsRes] = await Promise.all([
        api.get("/documents/stats"),
        api.get("/documents"),
      ]);

      setStats(statsRes.data);
      setDocuments(docsRes.data || []);
    } catch {
      setStats({
        documents: { total: 0, ready: 0, indexing: 0, error: 0 },
        conversations: 0,
      });
      setDocuments([]);
    } finally {
      setLoadingDocs(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const renameDocument = async (id, originalName) => {
    try {
      const res = await api.patch(`/documents/${id}`, {
        original_name: originalName,
      });
      setDocuments((prev) =>
        prev.map((doc) => (doc.id === id ? res.data.document : doc))
      );
      setToast({ type: "success", message: "Nom du document mis à jour." });
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Impossible de modifier le document.",
      });
      throw err;
    }
  };

  const reindexDocument = async (id) => {
    setBusyId(id);
    try {
      const res = await api.post(`/documents/${id}/reindex`);
      setDocuments((prev) =>
        prev.map((doc) => (doc.id === id ? res.data.document : doc))
      );
      await fetchDashboard();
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

  const deleteDocument = async (id) => {
    setBusyId(id);
    try {
      await api.delete(`/documents/${id}`);
      setDocuments((prev) => prev.filter((doc) => doc.id !== id));
      await fetchDashboard();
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

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Stats Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="animate-fade-in-up" style={{ animationDelay: '0ms' }}>
          <StatCard
            title="Documents indexés"
            value={stats?.documents?.total ?? "—"}
            icon={FileText}
            color="indigo"
            trend={
              stats?.documents?.ready
                ? `${stats.documents.ready} prêt(s)`
                : "Uploadez votre premier fichier"
            }
          />
        </div>
        <div className="animate-fade-in-up" style={{ animationDelay: '100ms' }}>
          <StatCard
            title="Conversations"
            value={stats?.conversations ?? "—"}
            icon={MessageSquare}
            color="emerald"
            trend="Historique chatbot"
          />
        </div>
        <div className="animate-fade-in-up" style={{ animationDelay: '200ms' }}>
          <StatCard
            title="En cours d'indexation"
            value={stats?.documents?.indexing ?? "—"}
            icon={Clock}
            color="amber"
            trend="Traitement en cours"
          />
        </div>
        <div className="animate-fade-in-up" style={{ animationDelay: '300ms' }}>
          <StatCard
            title="Erreurs"
            value={stats?.documents?.error ?? "—"}
            icon={FileText}
            color="red"
            trend="Documents en erreur"
          />
        </div>
      </div>

      {/* Documents Section */}
      <div className="space-y-4 animate-fade-in-up" style={{ animationDelay: '500ms' }}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Documents</h2>
            <p className="mt-1 text-sm text-slate-500">
              Gestion de vos documents indexés
            </p>
          </div>
          <button
            type="button"
            onClick={fetchDashboard}
            className="btn-secondary"
            disabled={loadingDocs}
          >
            <RefreshCcw className={`h-4 w-4 ${loadingDocs ? "animate-spin" : ""}`} />
            Actualiser
          </button>
        </div>

        {documents.length === 0 && !loadingDocs ? (
          <div className="glass-card rounded-2xl p-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 mx-auto mb-4">
              <FileText className="h-8 w-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Aucun document
            </h3>
            <p className="text-sm text-slate-500 mb-6">
              Commencez par uploader votre premier document pour utiliser la recherche sémantique
            </p>
            <Link to="/upload" className="btn-primary inline-flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Uploader un document
            </Link>
          </div>
        ) : (
          <DocumentsTable
            documents={documents}
            busyId={busyId}
            onDelete={deleteDocument}
            onReindex={reindexDocument}
            onRename={renameDocument}
            onViewDocument={handleViewDocument}
          />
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
