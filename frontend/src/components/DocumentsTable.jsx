import { useState } from 'react';

import api from '../api/axiosConfig';
import DocumentEditModal from './DocumentEditModal';
import IndexToast from './IndexToast';

const DocumentsTable = ({ documents, refreshData }) => {
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const [indexingId, setIndexingId] = useState(null);
  const [toast, setToast] = useState({ type: 'success', message: '' });

  const indexSingleDoc = async (id) => {
    if (!window.confirm('Indexer ce document ?')) return;
    try {
      setIndexingId(id);
      await api.post(`/documents/${id}/index`);
      setToast({ type: 'success', message: 'Indexation relancée (en arrière-plan).' });
      refreshData();
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.details ||
        err.response?.data?.message ||
        'Indexation impossible.';
      setToast({ type: 'error', message: msg });
    } finally {
      setIndexingId(null);
    }
  };

  const deleteDoc = async (id) => {
    if (!window.confirm('Supprimer ce document ?')) return;
    await api.delete(`/documents/${id}`);
    refreshData();
  };

  const saveEdit = async (updatedDoc) => {
    if (!updatedDoc?.id) return;
    setSaving(true);
    try {
      await api.put(`/documents/${updatedDoc.id}`, { filename: updatedDoc.filename });
      setEditing(null);
      refreshData();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative">
      <div className="absolute right-4 top-0 z-10">
        <IndexToast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast({ type: 'success', message: '' })}
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-4">Nom du fichier</th>
              <th className="p-4">Statut</th>
              <th className="p-4">Chunks</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>

          <tbody>
            {documents.map((doc) => (
              <tr key={doc.id} className="border-t">
                <td className="p-4">{doc.filename}</td>
                <td className="p-4 text-green-600 font-medium">{doc.status || 'pending'}</td>
                <td className="p-4 text-gray-600">{doc.chunk_count ?? doc.chunkCount ?? '-'}</td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => setEditing({ ...doc })}
                      className="text-teal-700 hover:underline"
                    >
                      Modifier
                    </button>

                    <button
                      onClick={() => indexSingleDoc(doc.id)}
                      className="rounded-lg bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={indexingId === doc.id || !doc?.id}
                    >
                      {indexingId === doc.id ? 'Indexation...' : 'Indexer'}
                    </button>

                    <button
                      onClick={() => deleteDoc(doc.id)}
                      className="text-red-600 hover:underline"
                    >
                      Supprimer
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {editing && (
          <DocumentEditModal
            document={editing}
            setDocument={setEditing}
            onClose={() => !saving && setEditing(null)}
            onSubmit={(e) => {
              e?.preventDefault?.();
              saveEdit(editing);
            }}
          />
        )}
      </div>
    </div>
  );
};

export default DocumentsTable;

