import { useEffect, useState } from "react";
import { History, Loader2, MessageSquareText } from "lucide-react";
import api from "../api/axiosConfig";

function formatDate(value) {
  return new Date(value).toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function ConversationHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await api.get("/conversations");
        setHistory(res.data || []);
      } catch {
        setHistory([]);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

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
      <div className="section-header-card">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-600">
          <History className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Historique du chatbot
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Chaque question posée au chatbot RAG et sa réponse sont conservées ici.
          </p>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center gap-3 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <MessageSquareText className="h-7 w-7" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">
              Aucune conversation enregistrée
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Posez une question dans le chatbot pour commencer à construire l’historique.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((item) => (
            <div key={item.id} className="glass-card conversation-card p-5">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-violet-500">
                    Question
                  </p>
                  <h2 className="mt-1 text-base font-semibold text-slate-900">
                    {item.question}
                  </h2>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                  {formatDate(item.created_at)}
                </span>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                  Réponse
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                  {item.answer}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
