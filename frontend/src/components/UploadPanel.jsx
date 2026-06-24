import { FilePlus2, Loader2, UploadCloud } from 'lucide-react';
import { formatBytes } from '../utils/format';

export default function UploadPanel({ fileInputRef, selectedFile, setSelectedFile, uploading, onUpload }) {
  return (
    <section id="Ingestion" className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-teal-50 text-teal-700">
          <FilePlus2 size={20} />
        </div>
        <div>
          <h2 className="text-lg font-semibold">Ajouter un document</h2>
          <p className="text-sm text-slate-500">PDF, DOCX ou TXT selon ton worker.</p>
        </div>
      </div>

      <form onSubmit={onUpload} className="mt-5 space-y-4">
        <label className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center hover:border-teal-500 hover:bg-teal-50/40">
          <UploadCloud className="mb-3 text-teal-700" size={30} />
          <span className="font-semibold text-slate-900">{selectedFile ? selectedFile.name : 'Choisir un fichier'}</span>
          <span className="mt-2 text-sm text-slate-500">{selectedFile ? formatBytes(selectedFile.size) : 'Le document sera ajoute a la queue ingestion.'}</span>
          <input ref={fileInputRef} className="hidden" type="file" onChange={(event) => setSelectedFile(event.target.files?.[0] || null)} />
        </label>

        <button disabled={!selectedFile || uploading} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-slate-950 font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50">
          {uploading ? <Loader2 className="animate-spin" size={18} /> : <UploadCloud size={18} />}
          Envoyer au backend
        </button>
      </form>
    </section>
  );
}
