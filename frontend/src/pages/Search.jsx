import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  BrainCircuit,
  ExternalLink,
  File,
  FileSearch,
  FileText,
  Hash,
  Loader2,
  Search as SearchIcon,
  Sparkles,
  TrendingUp,
  X
} from 'lucide-react';
import api from '../api/axiosConfig';
import DashboardLayout from '../layouts/DashboardLayout';

const API_ORIGIN = api.defaults.baseURL.replace('/api', '');

const escapeHtml = (value = '') => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const highlightText = (text, query) => {
  const safeText = escapeHtml(text || '');
  const words = query.split(/\s+/).filter((word) => word.length > 2);
  if (!words.length) return safeText;

  const pattern = new RegExp(`(${words.map(escapeRegExp).join('|')})`, 'gi');
  return safeText.replace(pattern, '<mark class="highlight-fluo">$1</mark>');
};

const fileUrl = (result) => result.file_url ? `${API_ORIGIN}${result.file_url}` : null;

const formatSize = (bytes) => {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const Search = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [mode, setMode] = useState('documents');
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);

  const documentCount = useMemo(
    () => new Set(results.map((result) => result.document_id)).size,
    [results]
  );

  const endpoint = mode === 'documents' ? '/documents/search/documents' : '/documents/search';
  const resultLabel = mode === 'documents' ? 'document' : 'passage';

  const handleSearch = async (event) => {
    event.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setHasSearched(true);
    setError('');
    setResults([]);
    setPreview(null);

    try {
      const response = await api.post(endpoint, { query, limit: mode === 'documents' ? 30 : 60 });
      setResults(response.data?.results || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur pendant la recherche.');
    } finally {
      setLoading(false);
    }
  };

  const openPreview = (result) => {
    setPreview({
      ...result,
      url: fileUrl(result)
    });
  };

  return (
    <DashboardLayout>
      <div className="search-workspace">
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <h4 className="fw-bold mb-1">Recherche RAG professionnelle</h4>
            <p className="text-muted mb-0">
              Cherche par nom de document ou retrouve les paragraphes PDF les plus pertinents avec la recherche sémantique.
            </p>
          </div>
          {hasSearched && !loading && (
            <div className="result-summary">
              <strong>{results.length}</strong> {resultLabel}{results.length > 1 ? 's' : ''}
              <span>{documentCount || results.length} PDF/source{(documentCount || results.length) > 1 ? 's' : ''}</span>
            </div>
          )}
        </div>

        <div className="search-panel mb-4">
          <form onSubmit={handleSearch}>
            <div className="search-mode-cards mb-3">
              <button type="button" className={mode === 'documents' ? 'active' : ''} onClick={() => setMode('documents')}>
                <FileSearch size={20} />
                <span>
                  <strong>Recherche normale</strong>
                  <small>Nom, titre ou description du document</small>
                </span>
              </button>
              <button type="button" className={mode === 'semantic' ? 'active' : ''} onClick={() => setMode('semantic')}>
                <BrainCircuit size={20} />
                <span>
                  <strong>Recherche sémantique</strong>
                  <small>Paragraphes pertinents dans les PDF</small>
                </span>
              </button>
            </div>

            <div className="search-input-row">
              <SearchIcon size={20} className="search-leading-icon" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={mode === 'documents' ? 'Exemple: rapport python, cours IA...' : 'Exemple: expliquer Python, architecture RAG, embeddings...'}
              />
              <button type="submit" disabled={loading || !query.trim()}>
                {loading ? <Loader2 size={18} className="spin" /> : <SearchIcon size={18} />}
                Rechercher
              </button>
            </div>
          </form>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {loading && (
          <div className="loading-state">
            <Loader2 size={34} className="spin text-primary" />
            <p>{mode === 'documents' ? 'Recherche des documents...' : 'Calcul des similarités et extraction des meilleurs paragraphes...'}</p>
          </div>
        )}

        {hasSearched && !loading && results.length === 0 && !error && (
          <div className="empty-results">
            <FileText size={34} />
            <h6>Aucun résultat trouvé</h6>
            <p>Essaie un terme plus précis ou vérifie que tes PDF sont bien indexés.</p>
          </div>
        )}

        {!loading && results.length > 0 && mode === 'documents' && (
          <div className="document-results-grid">
            {results.map((result, index) => {
              const url = fileUrl(result);
              return (
                <article className="document-result-card" key={`${result.document_id}-${index}`}>
                  <div className="document-preview-box">
                    {result.is_pdf && url ? (
                      <iframe src={`${url}#toolbar=0&navpanes=0`} title={result.title || result.file_name} />
                    ) : (
                      <div className="document-preview-fallback">
                        <FileText size={34} />
                        <span>{result.file_name || 'Document'}</span>
                      </div>
                    )}
                  </div>

                  <div className="document-result-body">
                    <div className="d-flex justify-content-between gap-2 align-items-start">
                      <div className="min-w-0">
                        <h6 className="fw-bold mb-1 text-truncate">{result.title || 'Document sans titre'}</h6>
                        <small className="text-muted">{result.file_name}</small>
                      </div>
                      <span className={`badge-modern ${result.status === 'indexed' ? 'success' : 'warning'}`}>{result.status}</span>
                    </div>

                    <p className="document-description">
                      {result.description || result.content || 'Aucune description disponible pour ce document.'}
                    </p>

                    <div className="result-meta">
                      <span><Hash size={13} /> {result.paragraph_count || 0} paragraphes</span>
                      <span><File size={13} /> {formatSize(result.size_bytes)}</span>
                      {result.created_at && <span>{new Date(result.created_at).toLocaleDateString('fr-FR')}</span>}
                    </div>

                    <div className="document-actions">
                      <Link className="btn btn-sm btn-outline-primary" to={`/documents/${result.document_id}?q=${encodeURIComponent(query)}`}>
                        <BookOpen size={15} /> Voir contenu
                      </Link>
                      <button className="btn btn-sm btn-gradient" onClick={() => openPreview(result)} disabled={!url}>
                        <ExternalLink size={15} /> Aperçu PDF
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && results.length > 0 && mode === 'semantic' && (
          <div className="semantic-layout">
            <aside className="semantic-insights">
              <Sparkles size={22} className="text-primary" />
              <h6>Lecture sémantique</h6>
              <p>Les résultats sont classés par similarité. Chaque carte montre le passage du PDF qui répond le mieux à ta recherche.</p>
              <div className="semantic-stat">
                <strong>{results.length}</strong>
                <span>paragraphes analysés</span>
              </div>
              <div className="semantic-stat">
                <strong>{documentCount}</strong>
                <span>documents sources</span>
              </div>
            </aside>

            <div className="results-list">
              {results.map((result, index) => (
                <article className="result-card semantic-result-card" key={`${result.document_id}-${result.id || index}`}>
                  <div className="d-flex flex-wrap justify-content-between gap-3 mb-3">
                    <div className="d-flex align-items-center gap-2 min-w-0">
                      <BookOpen size={18} className="text-primary flex-shrink-0" />
                      <div className="min-w-0">
                        <h6 className="fw-bold mb-0 text-truncate">{result.title || 'Document sans titre'}</h6>
                        {result.file_name && <small className="text-muted">{result.file_name}</small>}
                      </div>
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                      {result.similarity !== undefined && (
                        <span className="badge-modern purple">
                          <TrendingUp size={13} /> {Math.round(result.similarity * 100)}%
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className="paragraph-preview"
                    dangerouslySetInnerHTML={{ __html: highlightText(result.content, query) }}
                  />

                  <div className="result-meta">
                    {result.metadata?.chunk_index !== undefined && (
                      <span><Hash size={13} /> Paragraphe #{Number(result.metadata.chunk_index) + 1}</span>
                    )}
                    {result.document_id && <span><File size={13} /> Document #{result.document_id}</span>}
                    {result.created_at && <span>{new Date(result.created_at).toLocaleDateString('fr-FR')}</span>}
                  </div>

                  <div className="document-actions">
                    <Link className="btn btn-sm btn-outline-primary" to={`/documents/${result.document_id}?q=${encodeURIComponent(query)}&chunk=${encodeURIComponent(result.id || '')}`}>
                      <BookOpen size={15} /> Voir document
                    </Link>
                    <button className="btn btn-sm btn-light" onClick={() => openPreview(result)} disabled={!fileUrl(result)}>
                      <ExternalLink size={15} /> Aperçu PDF
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {preview && (
          <div className="pdf-modal" role="dialog" aria-modal="true">
            <div className="pdf-modal-content">
              <div className="pdf-modal-header">
                <div>
                  <h6 className="fw-bold mb-0">{preview.title || preview.file_name}</h6>
                  <small className="text-muted">{preview.file_name}</small>
                </div>
                <button type="button" onClick={() => setPreview(null)} title="Fermer">
                  <X size={20} />
                </button>
              </div>
              {preview.is_pdf && preview.url ? (
                <iframe src={preview.url} title={preview.title || preview.file_name} />
              ) : (
                <div className="empty-results">
                  <FileText size={34} />
                  <h6>Aperçu PDF indisponible</h6>
                  <p>Ce fichier n'est pas un PDF ou son URL n'est pas disponible.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Search;
