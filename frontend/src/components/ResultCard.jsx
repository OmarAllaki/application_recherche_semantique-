import HighlightText from "./HighlightText";
import { Eye, FileText } from "lucide-react";

export default function ResultCard({ result, onViewDocument, query }) {
  const score = typeof result.score === "number" ? result.score : null;
  const pct =
    score !== null && score >= 0 && score <= 1
      ? `${Math.round(score * 100)}% pertinent`
      : score?.toFixed?.(3) ?? "—";

  return (
    <div className="glass-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-indigo-600">
              {result.title || "Document"}
            </h3>
            {result.document_id && (
              <p className="mt-0.5 text-xs text-slate-400">
                Doc #{result.document_id}
                {result.page_number ? ` · Page ${result.page_number}` : ""}
                {typeof result.chunk_index === "number"
                  ? ` · Passage #${result.chunk_index + 1}`
                  : ""}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-600">
            {pct}
          </span>
          {onViewDocument && result.document_id && (
            <button
              onClick={() => onViewDocument(result)}
              className="icon-btn"
              title="Inspecter le document et ses passages"
            >
              <Eye className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        <HighlightText html={result.snippet_html || result.snippet} query={query} />
      </p>
    </div>
  );
}
