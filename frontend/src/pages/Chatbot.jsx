import { useState, useRef, useEffect } from "react";
import {
  Loader2,
  Send,
  Bot,
  User,
  Sparkles,
  Filter,
  Copy,
  Check,
  RotateCcw,
} from "lucide-react";
import api from "../api/axiosConfig";
import HighlightText from "../components/HighlightText";

const INITIAL_MESSAGE = {
  role: "ai",
  text: "Bonjour ! Je suis votre assistant RAG hybride (fusion sémantique pgvector HNSW + plein texte RRF). Posez une question sur votre corpus ou ciblez des documents précis ci-dessus.",
};

const SUGGESTIONS = [
  "Fais une synthèse des sujets principaux de mes documents.",
  "Quelles technologies ou méthodes sont mentionnées dans le corpus ?",
  "Quels sont les points clés à retenir ?",
];

export default function Chatbot() {
  const [question, setQuestion] = useState("");
  const [documents, setDocuments] = useState([]);
  const [selectedDocumentIds, setSelectedDocumentIds] = useState([]);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    api
      .get("/documents")
      .then((res) => setDocuments((res.data || []).filter((doc) => doc.status === "READY")))
      .catch(() => setDocuments([]));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const toggleDocument = (documentId) => {
    setSelectedDocumentIds((prev) =>
      prev.includes(documentId)
        ? prev.filter((id) => id !== documentId)
        : [...prev, documentId]
    );
  };

  const askQuestion = async (rawQuestion) => {
    const userMessage = rawQuestion.trim();
    if (!userMessage || loading) return;

    setQuestion("");
    setMessages((prev) => [...prev, { role: "user", text: userMessage }]);
    setLoading(true);

    try {
      const res = await api.post("/ask", {
        question: userMessage,
        document_ids: selectedDocumentIds.length ? selectedDocumentIds : undefined,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: res.data.answer,
          answerHtml: res.data.answer_html,
          sources: res.data.sources || [],
          documentAnswers: res.data.document_answers || [],
          cached: Boolean(res.data.cached),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text:
            err.response?.data?.message ||
            "Impossible de contacter le service RAG.",
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const send = (e) => {
    e?.preventDefault();
    askQuestion(question);
  };

  const copyMessage = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text || "");
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 2000);
    } catch {
      /* clipboard denied */
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col animate-fade-in-up">
      <div className="mb-4 glass-card p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Filter className="h-4 w-4 text-indigo-500" />
            Périmètre documentaire ({selectedDocumentIds.length || "Tous"} / {documents.length})
          </div>
          {selectedDocumentIds.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedDocumentIds([])}
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              Réinitialiser la sélection
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
          {documents.length === 0 ? (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
              Aucun document prêt pour le moment
            </span>
          ) : (
            documents.map((doc) => {
              const active = selectedDocumentIds.includes(doc.id);
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => toggleDocument(doc.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-600"
                  }`}
                >
                  {doc.original_name || doc.filename}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="glass-card flex flex-1 flex-col overflow-hidden !p-0">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-500" />
            <span className="text-sm font-semibold text-slate-700">
              Session RAG Hybride (Ollama GPU)
            </span>
          </div>
          {messages.length > 1 && (
            <button
              type="button"
              onClick={() => setMessages([INITIAL_MESSAGE])}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Nouvelle session
            </button>
          )}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  message.role === "user"
                    ? "bg-indigo-100 text-indigo-600"
                    : "bg-violet-100 text-violet-600"
                }`}
              >
                {message.role === "user" ? (
                  <User className="h-4 w-4" />
                ) : (
                  <Bot className="h-4 w-4" />
                )}
              </div>

              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  message.role === "user"
                    ? "bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20"
                    : message.error
                      ? "border border-red-100 bg-red-50 text-red-700"
                      : "border border-slate-100 bg-slate-50 text-slate-800"
                }`}
              >
                <div className="whitespace-pre-wrap">
                  {message.answerHtml ? (
                    <HighlightText html={message.answerHtml} />
                  ) : (
                    message.text
                  )}
                </div>

                {message.role === "ai" && index > 0 && !message.error && (
                  <div className="mt-2 flex items-center justify-end gap-2">
                    {message.cached && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Cache instantané
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => copyMessage(message.text, index)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700"
                    >
                      {copiedIdx === index ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          Copié
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copier
                        </>
                      )}
                    </button>
                  </div>
                )}

                {message.documentAnswers?.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-slate-200/60 pt-2">
                    <p className="text-xs font-semibold text-slate-500">
                      Synthèses par document ({message.documentAnswers.length})
                    </p>
                    {message.documentAnswers.map((doc) => (
                      <div
                        key={doc.document_id}
                        className="rounded-lg bg-white/80 px-3 py-2 text-xs text-slate-600"
                      >
                        <p className="font-semibold text-indigo-600">
                          {doc.document_title || `Document #${doc.document_id}`}
                        </p>
                        <HighlightText
                          html={doc.answer_html || doc.answer}
                          className="mt-1 block"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {message.sources?.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-slate-200/60 pt-2">
                    <p className="text-xs font-semibold text-slate-500">
                      Extraits sources ({Math.min(3, message.sources.length)})
                    </p>
                    {message.sources.slice(0, 3).map((source, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-slate-200/60 bg-white/60 px-2.5 py-1.5 text-xs text-slate-500"
                      >
                        <div className="mb-0.5 flex items-center justify-between text-[11px] font-medium text-indigo-600">
                          <span>
                            {source.document_title || `Doc #${source.document_id}`}
                            {source.page_number ? ` · p.${source.page_number}` : ""}
                          </span>
                          {typeof source.similarity === "number" && (
                            <span>{Math.round(source.similarity * 100)}%</span>
                          )}
                        </div>
                        <p className="line-clamp-2">
                          <HighlightText
                            html={source.content_html || source.content}
                          />
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {messages.length === 1 && !loading && (
            <div className="pt-2">
              <p className="mb-2 text-xs font-medium text-slate-400">
                Questions suggérées :
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => askQuestion(s)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-left text-xs text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-violet-500" />
              Recherche hybride RRF et génération de la réponse sourcées...
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <form onSubmit={send} className="flex gap-2 border-t border-slate-100 p-4">
          <input
            className="input-field flex-1"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Posez votre question en langage naturel..."
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="btn-primary px-5"
          >
            <Send className="h-4 w-4" />
            Envoyer
          </button>
        </form>
      </div>
    </div>
  );
}
