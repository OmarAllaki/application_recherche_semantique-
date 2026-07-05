import { useEffect, useState } from "react";
import { FileText, Trash2, Loader2, Upload } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api/axiosConfig";

const statusColors = {
  INDEXING: "bg-amber-50 text-amber-700",
  READY: "bg-emerald-50 text-emerald-700",
  ERROR: "bg-red-50 text-red-700",
};

export default function DocumentView() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDocs = async () => {
    try {
      const res = await api.get("/documents");
      setDocs(res.data);
    } catch {
      setDocs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const remove = async (id) => {
    await api.delete(`/documents/${id}`);
    setDocs((prev) => prev.filter((doc) => doc.id !== id));
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Chargement des documents...
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <p className="text-slate-500">
        {docs.length} document{docs.length !== 1 ? "s" : ""} dans votre
        bibliothèque.
      </p>

      {docs.length === 0 ? (
        <div className="glass-card py-16 text-center">
          <FileText className="mx-auto mb-4 h-12 w-12 text-slate-300" />
          <p className="font-medium text-slate-700">Aucun document</p>
          <p className="mt-1 text-sm text-slate-500">
            Uploadez votre premier fichier pour commencer.
          </p>
          <Link to="/upload" className="btn-primary mt-6 inline-flex">
            <Upload className="h-4 w-4" />
            Uploader un document
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="glass-card flex items-center justify-between gap-4 p-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900">
                    {doc.original_name || doc.filename}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        statusColors[doc.status] || statusColors.INDEXING
                      }`}
                    >
                      {doc.status || "INDEXING"}
                    </span>
                    <span className="text-xs text-slate-400">
                      {doc.file_size
                        ? `${(doc.file_size / 1024).toFixed(1)} Ko`
                        : "—"}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => remove(doc.id)}
                className="rounded-xl p-2.5 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                title="Supprimer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
