import { Loader2, Search } from 'lucide-react';

export default function SearchPanel({ query, setQuery, searching, ragAnswer, semanticResults, onSearch }) {
  return (
    <section id="Recherche IA" className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <h2 className="text-xl font-semibold text-slate-950">Recherche semantique</h2>
          <p className="mt-1 text-sm text-slate-500">Pose une question au corpus et compare avec les passages les plus proches.</p>
        </div>
      </div>

      <form onSubmit={onSearch} className="mt-5 flex flex-col gap-3 md:flex-row">
        <input
          className="h-12 flex-1 rounded-lg border border-slate-300 px-4 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
          placeholder="Ex: Quels documents parlent de vectorisation ?"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button className="flex h-12 items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60" disabled={searching}>
          {searching ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />}
          Rechercher
        </button>
      </form>

      {(ragAnswer || semanticResults.length > 0) && (
        <div className="mt-6 grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
            <p className="mb-3 text-sm font-semibold text-slate-700">Reponse IA</p>
            <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
              {ragAnswer?.answer || "Ollama n'a pas renvoye de reponse, mais les resultats semantiques restent visibles."}
            </p>
          </div>
          <div className="space-y-3">
            {[...(ragAnswer?.sources || []), ...semanticResults].slice(0, 6).map((source, index) => (
              <article key={`${source.source_name}-${index}`} className="rounded-lg border border-slate-200 p-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900">{source.source_name || 'Source'}</p>
                  {source.similarity && <span className="rounded-full bg-teal-50 px-2 py-1 text-xs font-semibold text-teal-700">{Math.round(source.similarity * 100)}%</span>}
                </div>
                <p className="line-clamp-3 text-sm leading-6 text-slate-600">{source.content}</p>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
