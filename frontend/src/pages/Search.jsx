import React, { useState } from 'react';
import { 
  Search as SearchIcon, 
  Loader2, 
  FileText, 
  Sparkles, 
  TrendingUp, 
  BookOpen, 
  Hash,
  File,
  Clock,
  Eye,
  ChevronRight,
  Filter,
  XCircle
} from 'lucide-react';
import api from '../api/axiosConfig';
import DashboardLayout from '../layouts/DashboardLayout';

const Search = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchMode, setSearchMode] = useState('exact'); // 'exact' ou 'semantic'
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [showDocument, setShowDocument] = useState(false);

  // Fonction pour surligner les mots-clés en jaune
  const highlightText = (text, searchTerm) => {
    if (!searchTerm || !text) return text;
    
    const words = searchTerm.split(' ').filter(w => w.length > 2);
    if (words.length === 0) return text;
    
    let highlighted = text;
    words.forEach(word => {
      const regex = new RegExp(`(${word})`, 'gi');
      highlighted = highlighted.replace(regex, '<mark class="highlight">$1</mark>');
    });
    return highlighted;
  };

  const truncateText = (text, maxLength = 350) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setHasSearched(true);
    setShowDocument(false);
    setSelectedDocument(null);

    try {
      if (searchMode === 'exact') {
        const response = await api.post('/documents/search/exact', { query });
        setResults(response.data.results || []);
      } else {
        const response = await api.post('/documents/search', { query });
        setResults(response.data.results || []);
      }
    } catch (error) {
      console.error('Erreur:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const viewDocument = (result) => {
    setSelectedDocument(result);
    setShowDocument(true);
  };

  const closeDocument = () => {
    setShowDocument(false);
    setSelectedDocument(null);
  };

  return (
    <DashboardLayout>
      <div className="mb-4">
        <h4 className="fw-bold">🔍 Recherche</h4>
        <p className="text-muted small">Choisissez entre recherche par document ou recherche sémantique</p>
      </div>

      {/* Formulaire */}
      <div className="card-modern p-4 mb-4">
        <form onSubmit={handleSearch}>
          <div className="d-flex flex-wrap gap-2 mb-3">
            <div className="btn-group" role="group">
              <button
                type="button"
                className={`btn ${searchMode === 'exact' ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setSearchMode('exact')}
              >
                <File size={16} className="me-1" />
                Par document
              </button>
              <button
                type="button"
                className={`btn ${searchMode === 'semantic' ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setSearchMode('semantic')}
              >
                <Sparkles size={16} className="me-1" />
                Recherche sémantique
              </button>
            </div>
          </div>

          <div className="d-flex gap-2">
            <div className="flex-grow-1 position-relative">
              <SearchIcon size={18} className="position-absolute top-50 start-0 translate-middle-y ms-3 text-muted" />
              <input 
                type="text" 
                className="input-modern ps-5" 
                placeholder={searchMode === 'exact' ? "Rechercher un document par son nom..." : "Rechercher un concept dans les documents..."} 
                value={query} 
                onChange={(e) => setQuery(e.target.value)} 
              />
            </div>
            <button type="submit" className="btn btn-gradient px-4" disabled={loading}>
              {loading ? <Loader2 size={18} className="spinner-border spinner-border-sm" /> : <SearchIcon size={18} />}
              <span className="ms-2">Rechercher</span>
            </button>
          </div>
        </form>
      </div>

      {/* Résultats */}
      {hasSearched && (
        <div>
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Recherche en cours...</span>
              </div>
              <p className="text-muted mt-2">Recherche en cours...</p>
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-5">
              <div className="bg-light rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3" style={{ width: 64, height: 64 }}>
                <FileText size={28} className="text-muted" />
              </div>
              <h6 className="fw-bold">Aucun résultat trouvé</h6>
              <p className="text-muted small">
                {searchMode === 'exact' 
                  ? `Aucun document ne contient "${query}" dans son titre` 
                  : `Aucun paragraphe ne correspond à "${query}"`}
              </p>
            </div>
          ) : (
            <div>
              <div className="d-flex align-items-center gap-2 mb-3">
                <Sparkles size={16} className="text-primary" />
                <span className="text-muted small fw-semibold">
                  {results.length} résultat{results.length > 1 ? 's' : ''} trouvé{results.length > 1 ? 's' : ''}
                  {searchMode === 'exact' && ' (recherche par document)'}
                  {searchMode === 'semantic' && ' (recherche sémantique)'}
                </span>
              </div>

              {/* Mode exact : Affichage des documents */}
              {searchMode === 'exact' && (
                <div className="row g-3">
                  {results.map((result, index) => (
                    <div key={result.document_id || index} className="col-12">
                      <div 
                        className="card-modern animate-fade-in-up"
                        style={{ animationDelay: `${index * 80}ms` }}
                      >
                        <div className="card-body">
                          <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                            <div className="d-flex align-items-center gap-2">
                              <BookOpen size={18} className="text-primary" />
                              <span className="fw-semibold text-primary fs-6">
                                {result.title || 'Document sans titre'}
                              </span>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                              {result.match_count !== undefined && (
                                <span className="badge-modern success">
                                  {result.match_count} occurrence{result.match_count > 1 ? 's' : ''}
                                </span>
                              )}
                              <span className="badge-modern info">
                                <Clock size={12} className="me-1" />
                                {new Date(result.created_at).toLocaleDateString('fr-FR')}
                              </span>
                            </div>
                          </div>

                          {/* Extrait */}
                          <div className="bg-light rounded-3 p-3 my-2">
                            <p className="mb-0 text-muted small lh-base">
                              <span className="fw-semibold text-dark">📄 Extrait :</span>{' '}
                              {truncateText(result.content || 'Aucun extrait disponible', 300)}
                            </p>
                          </div>

                          {/* Métadonnées */}
                          <div className="d-flex flex-wrap gap-3 mt-2">
                            {result.file_name && (
                              <span className="text-muted small d-flex align-items-center gap-1">
                                <File size={14} />
                                {result.file_name}
                              </span>
                            )}
                            {result.size_bytes && (
                              <span className="text-muted small">
                                {(result.size_bytes / 1024).toFixed(1)} KB
                              </span>
                            )}
                          </div>

                          {/* Bouton Voir le document */}
                          <div className="mt-3">
                            <button 
                              className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1"
                              onClick={() => viewDocument(result)}
                            >
                              <Eye size={16} />
                              Voir le document
                              <ChevronRight size={16} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Mode sémantique : Affichage des paragraphes */}
              {searchMode === 'semantic' && (
                <div className="row g-3">
                  {results.map((result, index) => (
                    <div key={result.id || index} className="col-12">
                      <div 
                        className="card-modern animate-fade-in-up"
                        style={{ animationDelay: `${index * 80}ms` }}
                      >
                        <div className="card-body">
                          <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                            <div className="d-flex align-items-center gap-2">
                              <BookOpen size={16} className="text-primary" />
                              <span className="fw-semibold text-primary">
                                {result.title || 'Document sans titre'}
                              </span>
                            </div>
                            {result.similarity !== undefined && (
                              <span className="badge-modern purple d-flex align-items-center gap-1">
                                <TrendingUp size={14} />
                                {(result.similarity * 100).toFixed(1)}%
                              </span>
                            )}
                          </div>

                          {/* Paragraphe avec surlignage */}
                          <div className="bg-light rounded-3 p-3 my-2" style={{ borderLeft: '4px solid #6366f1' }}>
                            <p 
                              className="mb-0 small lh-base"
                              dangerouslySetInnerHTML={{ 
                                __html: highlightText(result.content, query) 
                              }}
                            />
                          </div>

                          {/* Métadonnées */}
                          <div className="d-flex flex-wrap gap-3 mt-2">
                            {result.metadata && result.metadata.chunk_index !== undefined && (
                              <span className="text-muted small d-flex align-items-center gap-1">
                                <Hash size={12} />
                                Paragraphe #{result.metadata.chunk_index + 1}
                              </span>
                            )}
                            {result.document_id && (
                              <button 
                                className="btn btn-link btn-sm p-0 text-primary text-decoration-none d-flex align-items-center gap-1"
                                onClick={() => viewDocument(result)}
                              >
                                <Eye size={14} />
                                Voir dans le document
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal d'affichage du document */}
      {showDocument && selectedDocument && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0">
                <div className="d-flex align-items-center gap-2">
                  <FileText size={20} className="text-primary" />
                  <h5 className="modal-title fw-bold">{selectedDocument.title || 'Document'}</h5>
                </div>
                <button type="button" className="btn-close" onClick={closeDocument}></button>
              </div>
              <div className="modal-body">
                {selectedDocument.content && (
                  <div className="bg-light rounded-3 p-4">
                    <p 
                      className="mb-0 lh-base"
                      dangerouslySetInnerHTML={{ 
                        __html: highlightText(selectedDocument.content, query) 
                      }}
                    />
                  </div>
                )}
                {selectedDocument.file_name && (
                  <div className="mt-3 d-flex gap-3">
                    <span className="text-muted small d-flex align-items-center gap-1">
                      <File size={14} />
                      {selectedDocument.file_name}
                    </span>
                    {selectedDocument.size_bytes && (
                      <span className="text-muted small">
                        {(selectedDocument.size_bytes / 1024).toFixed(1)} KB
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="modal-footer border-0">
                <button className="btn btn-secondary" onClick={closeDocument}>
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Search;