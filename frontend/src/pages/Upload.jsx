import { useState } from "react";
import { CloudUpload, FileText, Loader2, CheckCircle2, File, X, Info } from "lucide-react";
import api from "../api/axiosConfig";
import Toast from "../components/Toast";

const ACCEPTED = ".pdf,.docx,.txt";

export default function Upload() {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const pickFile = (selected) => {
    if (selected) setFile(selected);
  };

  const removeFile = () => {
    setFile(null);
  };

  const upload = async () => {
    if (!file) return;

    const form = new FormData();
    form.append("document", file);
    setLoading(true);

    try {
      await api.post("/documents/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 120000,
      });
      setToast({
        message: "Document uploadé et en cours d'indexation",
        type: "success",
      });
      setFile(null);
    } catch (err) {
      setToast({
        message: err.response?.data?.message || "Erreur lors de l'upload",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getFileIcon = (fileName) => {
    const ext = fileName.split('.').pop().toLowerCase();
    if (ext === 'pdf') return <File className="h-6 w-6 text-red-500" />;
    if (ext === 'docx') return <FileText className="h-6 w-6 text-blue-500" />;
    return <FileText className="h-6 w-6 text-slate-500" />;
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="glass-card rounded-2xl p-6">
        <div className="flex items-start gap-4 mb-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
            <Info className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">Instructions d'upload</h3>
            <p className="mt-1 text-sm text-slate-500">
              Les fichiers sont envoyés au backend Node.js puis indexés automatiquement
              par le service Python RAG (chunking + embeddings).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-100 text-red-600">
              <File className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-700">PDF</p>
              <p className="text-[10px] text-slate-500">Documents PDF</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-700">DOCX</p>
              <p className="text-[10px] text-slate-500">Word documents</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-200 text-slate-600">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-700">TXT</p>
              <p className="text-[10px] text-slate-500">Fichiers texte</p>
            </div>
          </div>
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pickFile(e.dataTransfer.files?.[0]);
        }}
        className={`glass-card relative flex flex-col items-center justify-center border-2 border-dashed p-12 text-center transition-all duration-300 ${
          dragging
            ? "border-indigo-500 bg-indigo-50/80 scale-[1.02]"
            : "border-slate-200 hover:border-indigo-300 hover:bg-slate-50/50"
        } ${file ? "hidden" : ""}`}
      >
        <div className="mb-6 relative">
          <div className="absolute inset-0 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 blur-xl opacity-50 animate-pulse" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-xl shadow-indigo-500/30">
            <CloudUpload className="h-10 w-10" />
          </div>
        </div>

        <h3 className="text-xl font-bold text-slate-900">
          Glissez-déposez votre fichier ici
        </h3>
        <p className="mt-2 text-sm text-slate-500">
          ou cliquez pour parcourir vos fichiers
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
          <span className="px-2 py-1 rounded-full bg-slate-100">PDF</span>
          <span className="px-2 py-1 rounded-full bg-slate-100">DOCX</span>
          <span className="px-2 py-1 rounded-full bg-slate-100">TXT</span>
          <span className="mx-2">•</span>
          <span>Max 20 Mo</span>
        </div>

        <label className="btn-primary mt-8 cursor-pointer px-8 py-3 text-base">
          Parcourir les fichiers
          <input
            type="file"
            accept={ACCEPTED}
            className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
        </label>
      </div>

      {file && (
        <div className="glass-card rounded-2xl p-6 animate-fade-in-up">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">Fichier sélectionné</h3>
            <button
              onClick={removeFile}
              className="text-slate-400 hover:text-red-500 transition-colors"
              title="Supprimer le fichier"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-slate-50 to-indigo-50/50 border border-slate-200">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
              {getFileIcon(file.name)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-slate-900 truncate">{file.name}</p>
              <p className="text-sm text-slate-500">{formatFileSize(file.size)}</p>
            </div>

            <button
              onClick={upload}
              disabled={loading}
              className="btn-primary shrink-0 !bg-gradient-to-r !from-emerald-500 !to-teal-600 !shadow-emerald-500/30 px-6 py-3"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Indexation...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Lancer l'upload
                </>
              )}
            </button>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <Info className="h-3 w-3" />
            <span>L'indexation peut prendre quelques secondes selon la taille du document.</span>
          </div>
        </div>
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
