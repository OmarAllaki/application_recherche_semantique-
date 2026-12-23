import { FileText, Layers, Eye } from "lucide-react";
import HighlightText from "./HighlightText";

export default function DocumentAnswerCard({ docAnswer, onViewDocument, query }) {
  return (
    <div className="glass-card overflow-hidden !p-0">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-violet-50 px-5 py-4 dark:from-indigo-950/40 dark:to-violet-950/40">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">
              {docAnswer.document_title}
            </h3>
            <p className="text-xs text-slate-500">
              {docAnswer.passage_count} passage
              {docAnswer.passage_count > 1 ? "s" : ""} trouvé
              {docAnswer.passage_count > 1 ? "s" : ""}
            </p>
          </div>
        </div>
        {onViewDocument && (
          <button
            onClick={() => onViewDocument(docAnswer)}
            className="icon-btn"
            title="Voir le document"
          >
            <Eye className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="space-y-4 p-5">
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-indigo-600">
            <Layers className="h-3.5 w-3.5" />
            Réponse RAG
          </div>
          <p className="text-sm leading-relaxed text-slate-700">
            <HighlightText html={docAnswer.answer_html || docAnswer.answer} query={query} />
          </p>
        </div>

        {docAnswer.passages?.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Passages sources
            </p>
            {docAnswer.passages.map((passage, i) => (
              <div
                key={i}
                className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-600"
              >
                <HighlightText html={passage.snippet_html || passage.snippet} query={query} />
                {passage.page_number && (
                  <span className="mt-1 block text-xs text-slate-400">
                    Page {passage.page_number}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
