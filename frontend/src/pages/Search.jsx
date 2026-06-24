import { useEffect, useState } from 'react';
import api from '../api/axiosConfig';

export default function Search() {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('semantic'); // semantic | name
  const [docs, setDocs] = useState([]);
  const [filterDocId, setFilterDocId] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/documents').then(({ data }) => setDocs(data)).catch(() => {});
  }, []);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      if (type === 'name') {
        const { data } = await api.get('/documents');
        const q = query.toLowerCase();
        let filtered = data.filter((d) => (d.filename || '').toLowerCase().includes(q));
        if (filterDocId) filtered = filtered.filter((d) => d.id === filterDocId);
        setResults(
          filtered.map((d) => ({
            source_name: d.filename,
            content: d.filename,
          }))
        );
      } else {
        const body = { query, topK: 6 };
        if (filterDocId) body.filterDocId = filterDocId;
        const { data } = await api.post('/search', body);
        setResults(data.results || []);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex gap-4 mb-6">
        <input
          className="flex-1 p-3 border rounded-xl shadow-sm"
          placeholder="Rechercher dans vos documents..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select onChange={(e) => setType(e.target.value)} value={type} className="p-3 border rounded-xl">
          <option value="semantic">Recherche Sémantique (RAG)</option>
          <option value="name">Par Nom</option>
        </select>
        <select
          value={filterDocId}
          onChange={(e) => setFilterDocId(e.target.value)}
          className="p-3 border rounded-xl"
        >
          <option value="">Tous les documents</option>
          {docs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.filename}
            </option>
          ))}
        </select>
        <button onClick={handleSearch} className="bg-blue-600 text-white px-6 py-2 rounded-xl">
          Chercher
        </button>
      </div>

      <div className="mt-4">
        {loading && <p className="text-gray-500">Recherche en cours...</p>}
        {!loading && results.length === 0 && <p className="text-gray-500">Aucun résultat.</p>}

        {!loading && results.length > 0 && (
          <div className="space-y-3">
            {results.map((r, idx) => (
              <div key={idx} className="p-4 bg-white border border-gray-100 rounded-xl">
                <div className="text-sm text-gray-600">{r.source_name || 'Source'}</div>
                <div className="mt-2 text-gray-800 text-sm whitespace-pre-wrap">{r.content}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

