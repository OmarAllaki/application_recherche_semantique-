import HighlightText from "./HighlightText";
import { Eye } from "lucide-react";

export default function ResultCard({ result, onViewDocument, query }) {
  return (
    <div className="glass-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-semibold text-indigo-600">{result.title || "Document"}</h3>
          {result.document_id && (
            <p className="mt-0.5 text-xs text-slate-400">
              Doc #{result.document_id}
              {result.page_number ? ` · Page ${result.page_number}` : ""}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-600">
            {result.score?.toFixed?.(3) ?? "—"}
          </span>
          {onViewDocument && result.document_id && (
            <button
              onClick={() => onViewDocument(result)}
              className="icon-btn"
              title="Voir le document"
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
