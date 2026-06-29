import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { 
  FileText, 
  ArrowLeft, 
  Download, 
  Edit, 
  Trash2,
  Clock,
  CheckCircle,
  AlertCircle,
  Copy,
  Printer,
  Hash,
  Calendar,
  HardDrive,
  Search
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

const DocumentView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const chunkRefs = useRef({});
  const [document, setDocument] = useState(null);
  const [chunks, setChunks] = useState([]);
  const [highlightQuery, setHighlightQuery] = useState(searchParams.get('q') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const targetChunkId = searchParams.get('chunk');

  useEffect(() => {
    fetchDocument();
  }, [id]);

  useEffect(() => {
    setHighlightQuery(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    if (!chunks.length) return;
    const target = targetChunkId ? chunkRefs.current[targetChunkId] : null;
    const firstMatch = !target && highlightQuery
      ? chunks.find((chunk) => (chunk.content || '').toLowerCase().includes(highlightQuery.toLowerCase().split(/\s+/)[0] || ''))
      : null;
    const node = target || (firstMatch ? chunkRefs.current[firstMatch.id] : null);
    node?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [chunks, highlightQuery, targetChunkId]);

  const fetchDocument = async () => {
    try {
      const response = await api.get(`/documents/${id}`);
      setDocument(response.data.document);
      setChunks(response.data.chunks || []);
    } catch (error) {
      console.error('Erreur chargement:', error);
      setError('Document non trouvé');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      indexed: { icon: CheckCircle, class: 'badge-modern success', label: 'Indexé' },
      pending: { icon: Clock, class: 'badge-modern warning', label: 'En cours' },
      failed: { icon: AlertCircle, class: 'badge-modern danger', label: 'Échec' },
    };
    const s = map[status] || map.pending;
    const Icon = s.icon;
    return <span className={s.class}><Icon size={14} className="me-1" />{s.label}</span>;
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('📋 Texte copié dans le presse-papier !');
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 KB';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  const pdfUrl = document?.file_url ? `${API_ORIGIN}${document.file_url}` : null;
  const pdfViewerUrl = useMemo(() => {
    if (!pdfUrl) return null;
    if (!highlightQuery.trim()) return pdfUrl;
    return `${pdfUrl}#search=${encodeURIComponent(highlightQuery.trim())}`;
  }, [pdfUrl, highlightQuery]);
  const highlightedChunks = useMemo(() => {
    const query = highlightQuery.trim().toLowerCase();
    if (!query) return chunks;
    const terms = query.split(/\s+/).filter((word) => word.length > 2);
    if (!terms.length) return chunks;
    return chunks.filter((chunk) => terms.some((term) => (chunk.content || '').toLowerCase().includes(term)));
  }, [chunks, highlightQuery]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="d-flex justify-content-center align-items-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Chargement...</span>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !document) {
    return (
      <DashboardLayout>
        <div className="text-center py-5">
          <FileText size={48} className="text-muted mb-3" style={{ opacity: 0.2 }} />
          <h5 className="fw-bold">Document non trouvé</h5>
          <p className="text-muted small">Le document que vous cherchez n'existe pas.</p>
          <Link to="/" className="btn btn-gradient btn-sm">
            <ArrowLeft size={16} className="me-1" />
            Retour au tableau de bord
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4">
        <div className="d-flex align-items-center gap-3">
          <Link to="/" className="btn btn-outline-secondary btn-sm rounded-circle p-2 lh-1">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h4 className="fw-bold mb-0">{document.title || 'Document sans titre'}</h4>
            <div className="d-flex align-items-center gap-2 mt-1 flex-wrap">
              <span className="text-muted small">{document.file_name}</span>
              <span className="text-muted small">•</span>
              {getStatusBadge(document.status)}
            </div>
          </div>
        </div>
        <div className="d-flex gap-2 mt-2 mt-sm-0">
          <button className="btn btn-outline-secondary btn-sm" onClick={() => window.print()}>
            <Printer size={16} className="me-1" />
            Imprimer
          </button>
          <button 
            className="btn btn-outline-primary btn-sm"
            onClick={() => navigate('/upload')}
          >
            <Edit size={16} className="me-1" />
            Modifier
          </button>
        </div>
      </div>

      {/* Info document */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-md-6">
          <div className="card-modern">
            <div className="card-body">
              <h6 className="fw-semibold mb-3">📋 Informations</h6>
              <div className="d-flex flex-wrap gap-4">
                <div>
                  <div className="text-muted small">Fichier</div>
                  <div className="fw-semibold">{document.file_name}</div>
                </div>
                <div>
                  <div className="text-muted small">Taille</div>
                  <div className="fw-semibold">{formatFileSize(document.size_bytes)}</div>
                </div>
                <div>
                  <div className="text-muted small">Date d'upload</div>
                  <div className="fw-semibold">
                    {new Date(document.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric', month: 'long', year: 'numeric'
                    })}
                  </div>
                </div>
              </div>
              {document.description && (
                <div className="mt-3 pt-3 border-top">
                  <div className="text-muted small">Description</div>
                  <div className="small">{document.description}</div>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="col-12 col-md-6">
          <div className="card-modern">
            <div className="card-body">
              <h6 className="fw-semibold mb-3">📊 Statistiques</h6>
              <div className="d-flex flex-wrap gap-4">
                <div>
                  <div className="text-muted small">Chunks</div>
                  <div className="fw-semibold fs-3">{chunks.length}</div>
                </div>
                <div>
                  <div className="text-muted small">Statut</div>
                  <div>{getStatusBadge(document.status)}</div>
                </div>
                <div>
                  <div className="text-muted small">ID</div>
                  <div className="fw-semibold text-muted small">#{document.id}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="document-highlight-panel mb-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <h6 className="fw-bold mb-1">Surlignage dans le document</h6>
            <p className="text-muted small mb-0">
              Les mots recherchés sont affichés en fluo dans le contenu extrait du PDF.
            </p>
          </div>
          <div className="document-highlight-search">
            <Search size={18} />
            <input
              value={highlightQuery}
              onChange={(event) => setHighlightQuery(event.target.value)}
              placeholder="Mot ou phrase à surligner"
            />
          </div>
        </div>
        {highlightQuery.trim() && (
          <div className="highlight-summary">
            {highlightedChunks.length} passage{highlightedChunks.length > 1 ? 's' : ''} contenant au moins un mot recherché
          </div>
        )}
      </div>

      {/* Contenu du document */}
      {document.is_pdf && pdfUrl && (
        <div className="card-modern mb-4">
          <div className="card-header d-flex justify-content-between align-items-center">
            <span className="fw-semibold">Aperçu PDF</span>
            <a className="btn btn-outline-primary btn-sm" href={pdfUrl} target="_blank" rel="noreferrer">
              <Download size={16} className="me-1" />
              Ouvrir le PDF
            </a>
          </div>
          <div className="document-viewer-frame">
            <iframe src={pdfViewerUrl} title={document.title || document.file_name} />
          </div>
        </div>
      )}

      <div className="card-modern">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span className="fw-semibold">📄 Contenu du document</span>
          <span className="badge-modern info">{chunks.length} paragraphes</span>
        </div>
        <div className="card-body">
          {chunks.length === 0 ? (
            <div className="text-center py-5">
              <p className="text-muted">Aucun contenu extrait de ce document.</p>
              <p className="text-muted small">Le document est peut-être en cours d'indexation.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {highlightedChunks.map((chunk, index) => (
                <div
                  key={chunk.id || index}
                  ref={(node) => {
                    if (chunk.id) chunkRefs.current[chunk.id] = node;
                  }}
                  className={`document-chunk ${targetChunkId && String(chunk.id) === String(targetChunkId) ? 'focused' : ''}`}
                >
                  <div className="d-flex justify-content-between align-items-start mb-1">
                    <span className="badge-modern info">
                      <Hash size={12} className="me-1" />
                      Chunk #{index + 1}
                    </span>
                    <button 
                      className="btn btn-outline-secondary btn-sm p-1 lh-1"
                      onClick={() => copyToClipboard(chunk.content)}
                      title="Copier"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                  <p
                    className="mb-0 small lh-base text-dark"
                    dangerouslySetInnerHTML={{ __html: highlightText(chunk.content, highlightQuery) }}
                  />
                  {chunk.metadata && Object.keys(chunk.metadata).length > 0 && (
                    <div className="mt-1">
                      <span className="text-muted small">
                        {Object.entries(chunk.metadata).map(([key, value]) => (
                          <span key={key} className="me-3">
                            <span className="fw-semibold">{key}:</span> {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                          </span>
                        ))}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DocumentView;
