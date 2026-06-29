import React, { useState, useEffect, useRef } from 'react';
import { Search, X, FileText, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const SearchBar = ({ onClose, isOpen }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      loadRecentSearches();
    }
  }, [isOpen]);

  const loadRecentSearches = () => {
    try {
      const saved = localStorage.getItem('recent_searches');
      if (saved) setRecentSearches(JSON.parse(saved));
    } catch { /* ignore */ }
  };

  const saveRecentSearch = (q) => {
    if (!q.trim()) return;
    const updated = [q, ...recentSearches.filter(s => s !== q)].slice(0, 10);
    setRecentSearches(updated);
    localStorage.setItem('recent_searches', JSON.stringify(updated));
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    saveRecentSearch(query);
    navigate(`/search?q=${encodeURIComponent(query)}`);
    onClose();
  };

  const handleInputChange = async (e) => {
    const value = e.target.value;
    setQuery(value);
    if (value.length > 2) {
      setLoading(true);
      try {
        const response = await api.post('/documents/search', { query: value, limit: 5 });
        setResults(response.data.results || []);
      } catch { setResults([]); }
      setLoading(false);
    } else {
      setResults([]);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[200] flex items-start justify-center pt-20 animate-fade-in">
      <div className="w-full max-w-2xl mx-4">
        <div className="bg-white/5 rounded-2xl border border-white/10 p-2">
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <Search size={20} className="text-white/30 ml-2" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={handleInputChange}
              placeholder="Rechercher dans vos documents..."
              className="flex-1 bg-transparent border-0 text-white placeholder-white/30 outline-none text-lg py-3"
            />
            <button type="submit" className="btn-gradient text-sm py-2 px-4">
              Rechercher
            </button>
            <button onClick={onClose} className="p-2 text-white/30 hover:text-white/60">
              <X size={20} />
            </button>
          </form>
        </div>

        {/* Résultats rapides */}
        {query.length > 2 && (
          <div className="mt-2 bg-white/5 rounded-xl border border-white/10 p-2 max-h-60 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 size={24} className="animate-spin text-indigo-400" />
              </div>
            ) : results.length > 0 ? (
              results.map((r, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-lg cursor-pointer"
                  onClick={() => {
                    navigate(`/documents/${r.document_id}`);
                    onClose();
                  }}
                >
                  <FileText size={16} className="text-indigo-400" />
                  <div>
                    <div className="text-white text-sm">{r.title || 'Document'}</div>
                    <div className="text-white/30 text-xs truncate max-w-md">{r.content?.slice(0, 100)}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-white/30 text-center py-4 text-sm">Aucun résultat</div>
            )}
          </div>
        )}

        {/* Recherches récentes */}
        {query.length === 0 && recentSearches.length > 0 && (
          <div className="mt-2 bg-white/5 rounded-xl border border-white/10 p-3">
            <p className="text-white/30 text-xs uppercase font-semibold mb-2">Récentes</p>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((s, i) => (
                <button
                  key={i}
                  className="px-3 py-1 bg-white/5 rounded-full text-white/50 text-sm hover:bg-white/10"
                  onClick={() => setQuery(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchBar;