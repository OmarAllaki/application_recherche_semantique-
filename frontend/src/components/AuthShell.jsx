import { BrainCircuit, CheckCircle2 } from 'lucide-react';

export default function AuthShell({ eyebrow, title, subtitle, children }) {
  return (
    <main className="min-h-screen bg-[#eef3f8] text-slate-950">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden overflow-hidden bg-slate-950 text-white lg:block">
          <img className="absolute inset-0 h-full w-full object-cover opacity-45" src="/icons.svg" alt="" aria-hidden="true" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(20,184,166,0.34),transparent_30%),linear-gradient(135deg,rgba(15,23,42,0.96),rgba(15,23,42,0.78))]" />
          <div className="relative flex h-full flex-col justify-between p-12">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-lg bg-teal-400 text-slate-950">
                <BrainCircuit size={24} />
              </div>
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-200">RAG Workspace</p>
                <p className="text-sm text-slate-300">Semantic Search Console</p>
              </div>
            </div>

            <div className="max-w-xl">
              <h1 className="text-5xl font-semibold leading-tight tracking-normal">
                Pilote tes documents, ton index vectoriel et tes recherches IA depuis un seul espace.
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-8 text-slate-200">
                Une interface propre pour charger les sources, suivre l'ingestion, questionner le corpus et garder la base sous controle.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4 text-sm">
              {['Upload PDF/DOCX/TXT', 'Recherche semantique', 'Sources citees'].map((item) => (
                <div key={item} className="rounded-lg border border-white/10 bg-white/10 p-4 backdrop-blur">
                  <CheckCircle2 className="mb-3 text-teal-200" size={18} />
                  <span className="text-slate-100">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
            <div className="mb-8">
              <div className="mb-5 grid h-12 w-12 place-items-center rounded-lg bg-slate-950 text-white lg:hidden">
                <BrainCircuit size={24} />
              </div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">{eyebrow}</p>
              <h2 className="mt-2 text-3xl font-semibold text-slate-950">{title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">{subtitle}</p>
            </div>
            {children}
          </div>
        </section>
      </div>
    </main>
  );
}
