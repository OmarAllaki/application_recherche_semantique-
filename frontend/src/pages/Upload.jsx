import { useState } from 'react';
import { UploadCloud, FileText, FileSpreadsheet, FileArchive } from 'lucide-react';
import api from '../api/axiosConfig';

export default function Upload() {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const allowed = ['pdf', 'doc', 'docx', 'txt'];

  const handleUpload = async () => {
    if (!file) return;

    const name = file.name || '';
    const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
    if (!allowed.includes(ext)) {
      setStatus('Format non supporté. Utilise .pdf, .doc, .docx ou .txt');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setLoading(true);
    setStatus('Envoi en cours...');
    try {
      // backend route réelle
      await api.post('/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setStatus('Upload réussi ! Indexation en arrière-plan.');
      setFile(null);
    } catch (err) {
      setStatus(err.response?.data?.error || 'Erreur lors de l\'upload.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Uploader un document</h2>
          <p className="mt-2 text-sm text-slate-600">
            Support : <span className="font-semibold">PDF</span>, <span className="font-semibold">DOC/DOCX</span>, <span className="font-semibold">TXT</span>.
          </p>
        </div>
        <div className="grid h-11 w-11 place-items-center rounded-xl bg-slate-950 text-white">
          <UploadCloud size={18} />
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <input
          type="file"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="block w-full text-sm"
          accept=".pdf,.doc,.docx,.txt"
        />

        <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1 border border-slate-200">
            <FileText size={14} /> PDF
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1 border border-slate-200">
            <FileSpreadsheet size={14} /> DOC/DOCX
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1 border border-slate-200">
            <FileArchive size={14} /> TXT
          </span>
        </div>
      </div>

      <button
        onClick={handleUpload}
        disabled={loading || !file}
        className="mt-5 w-full rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? 'Upload...' : 'Envoyer'}
      </button>

      {status && <p className="mt-4 text-sm font-medium">{status}</p>}
    </div>
  );
}
