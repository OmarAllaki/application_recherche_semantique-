import { useState, useRef, useEffect } from "react";
import { Loader2, Send, Bot, User, Sparkles, Filter } from "lucide-react";
import api from "../api/axiosConfig";
import HighlightText from "../components/HighlightText";

export default function Chatbot() {
  const [question, setQuestion] = useState("");
  const [documents, setDocuments] = useState([]);
  const [selectedDocumentIds, setSelectedDocumentIds] = useState([]);
  const [messages, setMessages] = useState([
    {
      role: "ai",
      text: "Bonjour ! Je suis votre assistant RAG. Posez-moi une question sur vos documents indexés ou ciblez un document précis.",
    },
  ]);
  const [loading, setLoading] = useState(false);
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

  const send = async (e) => {
    e?.preventDefault();
    if (!question.trim() || loading) return;

    const userMessage = question.trim();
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

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col animate-fade-in-up">
      <p className="mb-4 text-slate-500">
        Posez des questions en langage naturel — l&apos;IA cherche dans vos
        documents puis génère une réponse par document si nécessaire.
      </p>

      <div className="mb-4 glass-card p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Filter className="h-4 w-4 text-indigo-500" />
          Portée du chatbot
        </div>
        <p className="mb-3 text-sm text-slate-500">
          Sélectionnez un ou plusieurs documents pour limiter la réponse. Si rien
          n’est sélectionné, le chatbot cherche dans tous les documents prêts.
        </p>
        <div className="flex flex-wrap gap-2">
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
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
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
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3">
          <Sparkles className="h-4 w-4 text-violet-500" />
          <span className="text-sm font-medium text-slate-700">
            Conversation RAG
          </span>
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
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  message.role === "user"
                    ? "bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20"
                    : message.error
                      ? "border border-red-100 bg-red-50 text-red-700"
                      : "border border-slate-100 bg-slate-50 text-slate-800"
                }`}
              >
                <p className="whitespace-pre-wrap">
                  {message.answerHtml ? (
                    <HighlightText html={message.answerHtml} />
                  ) : (
                    message.text
                  )}
                </p>

                {message.documentAnswers?.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-slate-200/60 pt-2">
                    <p className="text-xs font-semibold text-slate-500">
                      Réponses par document ({message.documentAnswers.length})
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
                  <div className="mt-3 space-y-1 border-t border-slate-200/60 pt-2">
                    <p className="text-xs font-semibold text-slate-500">
                      Sources
                    </p>
                    {message.sources.slice(0, 3).map((source, i) => (
                      <p
                        key={i}
                        className="line-clamp-2 text-xs text-slate-500"
                      >
                        •{" "}
                        <HighlightText
                          html={source.content_html || source.content}
                        />
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-violet-500" />
              L&apos;IA analyse vos documents...
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <form className="flex gap-2 border-t border-slate-100 p-4">
          <input
            className="input-field flex-1"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Posez votre question..."
            disabled={loading}
            onKeyDown={(e) => e.key === "Enter" && send(e)}
          />
          <button
            type="button"
            onClick={send}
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
