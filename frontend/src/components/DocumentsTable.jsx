import { useMemo, useState } from "react";
import {
  FileText,
  Loader2,
  Pencil,
  RefreshCcw,
  Save,
  Trash2,
  X,
  Eye,
} from "lucide-react";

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

export default function DocumentsTable({
  documents,
  busyId,
  onDelete,
  onReindex,
  onRename,
  onViewDocument,
}) {
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState("");

  const rows = useMemo(() => documents || [], [documents]);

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
    await onRename(docId, nextName);
    cancelEdit();
  };

  if (!rows.length) {
    return (
      <div className="glass-card flex flex-col items-center justify-center gap-3 py-14 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <FileText className="h-7 w-7" />
        </div>
        <div>
          <p className="text-base font-semibold text-slate-900">
            Aucun document indexé
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Uploadez un fichier puis relancez l’indexation si nécessaire.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden !p-0">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Bibliothèque documentaire
          </h3>
          <p className="text-sm text-slate-500">
            Modifier, supprimer et réindexer les documents sans quitter le dashboard.
          </p>
        </div>
      </div>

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
            {rows.map((doc) => {
              const status = statusMeta[doc.status] || statusMeta.INDEXING;
              const isBusy = busyId === doc.id;
              const isEditing = editingId === doc.id;

              return (
                <tr
                  key={doc.id}
                  className="border-t border-slate-100 text-sm text-slate-700 transition hover:bg-slate-50/70"
                >
                  <td className="px-5 py-4 align-top">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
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
                              ID #{doc.id} · {doc.mime_type || "type inconnu"}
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
                      {status.label}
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
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => startEdit(doc)}
                        disabled={isBusy || isEditing}
                        title="Modifier le nom"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => onReindex(doc.id)}
                        disabled={isBusy}
                        title="Réindexer"
                      >
                        {isBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCcw className="h-4 w-4" />
                        )}
                      </button>
                      {onViewDocument && (
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => onViewDocument(doc)}
                          disabled={isBusy}
                          title="Voir les chunks"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        onClick={() => onDelete(doc.id)}
                        disabled={isBusy}
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
