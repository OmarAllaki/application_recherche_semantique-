import { X } from 'lucide-react';

export default function DocumentEditModal({ document, setDocument, onClose, onSubmit }) {
  if (!document) return null;

  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-slate-950/45 px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Modifier le document</h2>
            <p className="mt-1 text-sm text-slate-500">Renommer la source dans PostgreSQL.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Nom du fichier</span>
          <input
            className="h-11 w-full rounded-lg border border-slate-300 px-4 outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
            value={document.filename}
            onChange={(event) => setDocument((doc) => ({ ...doc, filename: event.target.value }))}
          />
        </label>

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="h-10 rounded-lg border border-slate-200 px-4 font-semibold text-slate-700 hover:bg-slate-50">
            Annuler
          </button>
          <button className="h-10 rounded-lg bg-slate-950 px-4 font-semibold text-white hover:bg-slate-800">
            Enregistrer
          </button>
        </div>
      </form>
    </div>
  );
}
