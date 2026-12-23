import { useEffect, useState } from "react";
import {
  History,
  Loader2,
  MessageSquareText,
  Search,
  Trash2,
  Copy,
  Check,
  BookOpen,
} from "lucide-react";
import api from "../api/axiosConfig";
import Toast from "../components/Toast";

function formatDate(value) {
  return new Date(value).toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function ConversationHistory() {
  const [history, setHistory] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/conversations");
        setHistory(res.data || []);
      } catch {
        setHistory([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const copyAnswer = async (id, answer) => {
    try {
      await navigator.clipboard.writeText(answer || "");
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      /* ignore */
    }
  };

  const deleteOne = async (id) => {
    try {
      await api.delete(`/conversations/${id}`);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      setToast({ type: "success", message: "Conversation supprimée." });
    } catch {
      setToast({ type: "error", message: "Impossible de supprimer cet échange." });
    }
  };

  const clearAll = async () => {
    if (!confirm("Effacer tout l'historique des conversations ?")) return;
    try {
      await api.delete("/conversations");
      setHistory([]);
      setToast({ type: "success", message: "Historique vidé." });
    } catch {
      setToast({ type: "error", message: "Impossible de vider l'historique." });
    }
  };

  const q = filter.trim().toLowerCase();
  const visible = q
    ? history.filter(
        (h) =>
          h.question?.toLowerCase().includes(q) ||
          h.answer?.toLowerCase().includes(q)
      )
    : history;

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Chargement de l’historique des conversations...
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="section-header-card flex-wrap justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-600">
            <History className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Historique du chatbot ({history.length})
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Retrouvez, filtrez et copiez toutes les réponses générées par l&apos;assistant RAG.
            </p>
          </div>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filtrer l'historique..."
                className="input-field h-10 w-56 pl-9 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={clearAll}
              className="btn-secondary h-10 px-3.5 text-xs text-red-600 hover:border-red-200 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" />
              Tout effacer
            </button>
          </div>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center gap-3 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <MessageSquareText className="h-7 w-7" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">
              {history.length === 0
                ? "Aucune conversation enregistrée"
                : "Aucun échange ne correspond à votre filtre"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {history.length === 0
                ? "Posez une question dans le chatbot pour commencer à construire l’historique."
                : "Essayez un autre mot-clé."}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((item) => (
            <div key={item.id} className="glass-card conversation-card p-5">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-violet-500">
                      Question
                    </p>
                    {item.sources_count > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-600">
                        <BookOpen className="h-3 w-3" />
                        {item.sources_count} source{item.sources_count > 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-slate-900">
                    {item.question}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                    {formatDate(item.created_at)}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyAnswer(item.id, item.answer)}
                    className="icon-btn h-8 w-8"
                    title="Copier la réponse"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteOne(item.id)}
                    className="icon-btn icon-btn-danger h-8 w-8"
                    title="Supprimer cet échange"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                  Réponse IA
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                  {item.answer}
                </p>
              </div>
            </div>
          ))}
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
