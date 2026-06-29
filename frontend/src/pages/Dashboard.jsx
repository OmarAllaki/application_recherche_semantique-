import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FileText, 
  Upload, 
  TrendingUp, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Sparkles, 
  ArrowUpRight,
  Database,
  Trash2,
  Edit,
  Eye,
  RefreshCw
} from 'lucide-react';
import api from '../api/axiosConfig';
import DashboardLayout from '../layouts/DashboardLayout';

const StatCard = ({ icon: Icon, label, value, color, trend, subtitle }) => {
  return (
    <div className="stat-card animate-fade-in-up">
      <div className="d-flex justify-content-between align-items-start">
        <div>
          <div className="stat-label">{label}</div>
          <div className="stat-value">{value}</div>
          {subtitle && <div className="small text-muted mt-1">{subtitle}</div>}
        </div>
        <div className={`stat-icon ${color}`}>
          <Icon size={22} />
        </div>
      </div>
      {trend && (
        <div className={`stat-trend up mt-2`}>
          <TrendingUp size={14} />
          <span>{trend}</span>
        </div>
      )}
    </div>
  );
};

const Dashboard = () => {
  const [documents, setDocuments] = useState([]);
  const [stats, setStats] = useState({ total: 0, indexed: 0, pending: 0, failed: 0 });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(null);
  const [showEditModal, setShowEditModal] = useState(null);
  const [editData, setEditData] = useState({ title: '', description: '' });
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const response = await api.get('/documents');
      const docs = response.data.documents || [];
      setDocuments(docs);
      const total = docs.length;
      const indexed = docs.filter(d => d.status === 'indexed').length;
      const pending = docs.filter(d => d.status === 'pending').length;
      const failed = docs.filter(d => d.status === 'failed').length;
      setStats({ total, indexed, pending, failed });
    } catch (error) {
      console.error('Erreur chargement:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      indexed: { class: 'badge-modern success', label: '✅ Indexé' },
      pending: { class: 'badge-modern warning', label: '⏳ En cours' },
      failed: { class: 'badge-modern danger', label: '❌ Échec' },
    };
    const s = map[status] || map.pending;
    return <span className={s.class}>{s.label}</span>;
  };

  // ===== SUPPRIMER UN DOCUMENT =====
  const handleDelete = async (id) => {
    setActionLoading(id);
    try {
      await api.delete(`/documents/${id}`);
      setShowDeleteModal(null);
      fetchDocuments();
    } catch (error) {
      console.error('Erreur suppression:', error);
      alert('Erreur lors de la suppression du document');
    } finally {
      setActionLoading(null);
    }
  };

  // ===== MODIFIER UN DOCUMENT =====
  const handleEdit = async (id) => {
    setActionLoading(id);
    try {
      await api.put(`/documents/${id}`, {
        title: editData.title,
        description: editData.description
      });
      setShowEditModal(null);
      setEditData({ title: '', description: '' });
      fetchDocuments();
    } catch (error) {
      console.error('Erreur modification:', error);
      alert('Erreur lors de la modification du document');
    } finally {
      setActionLoading(null);
    }
  };

  // ===== RÉINDEXER UN DOCUMENT =====
  const handleReindex = async (id) => {
    setActionLoading(id);
    try {
      await api.post(`/documents/${id}/reindex`);
      alert('✅ Réindexation lancée ! Le document sera indexé dans quelques instants.');
      setTimeout(fetchDocuments, 3000);
    } catch (error) {
      console.error('Erreur réindexation:', error);
      alert('Erreur lors de la réindexation');
    } finally {
      setActionLoading(null);
    }
  };

  // Ouvrir le modal de modification
  const openEditModal = (doc) => {
    setEditData({ title: doc.title || '', description: doc.description || '' });
    setShowEditModal(doc.id);
  };

  const openDeleteModal = (id) => {
    setShowDeleteModal(id);
  };

  const progressPercent = stats.total > 0 ? Math.round((stats.indexed / stats.total) * 100) : 0;

  return (
    <DashboardLayout>
      {/* ===== HEADER ===== */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4">
        <div>
          <h4 className="fw-bold mb-1">Tableau de bord</h4>
          <p className="text-muted small">Vue d'ensemble de vos documents et indexations</p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/upload" className="btn btn-gradient">
            <Upload size={18} className="me-1" />
            Nouveau document
          </Link>
        </div>
      </div>

      {/* ===== STATS ===== */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard 
            icon={FileText} 
            label="Total documents" 
            value={stats.total} 
            color="primary" 
            subtitle={`${stats.indexed} indexés`} 
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard 
            icon={CheckCircle} 
            label="Indexés" 
            value={stats.indexed} 
            color="success" 
            trend={`${progressPercent}%`} 
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard 
            icon={Clock} 
            label="En attente" 
            value={stats.pending} 
            color="warning" 
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard 
            icon={AlertCircle} 
            label="Échecs" 
            value={stats.failed} 
            color="danger" 
          />
        </div>
      </div>

      {/* ===== PROGRESSION ===== */}
      <div className="card-modern mb-4">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="fw-semibold">Progression d'indexation</span>
            <span className="badge-modern info">{progressPercent}%</span>
          </div>
          <div className="progress-modern">
            <div className="progress-bar" style={{ width: `${progressPercent}%` }} />
          </div>
          <div className="d-flex justify-content-between mt-2">
            <small className="text-muted">{stats.indexed} indexés</small>
            <small className="text-muted">{stats.total} total</small>
          </div>
        </div>
      </div>

      {/* ===== DOCUMENTS RÉCENTS ===== */}
      <div className="card-modern">
        <div className="card-header d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-2">
            <Database size={18} className="text-primary" />
            <span>Documents récents</span>
          </div>
          {documents.length > 0 && (
            <span className="badge-modern info">{documents.length} documents</span>
          )}
        </div>
        <div className="card-body p-0">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Chargement...</span>
              </div>
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-5">
              <FileText size={48} className="text-muted mb-3" style={{ opacity: 0.2 }} />
              <h6 className="fw-bold">Aucun document</h6>
              <p className="text-muted small">Commencez par uploader un fichier</p>
              <Link to="/upload" className="btn btn-gradient btn-sm">
                <Upload size={16} className="me-1" />
                Uploader
              </Link>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="bg-light">
                  <tr>
                    <th style={{ width: '30%' }}>Document</th>
                    <th style={{ width: '15%' }}>Statut</th>
                    <th style={{ width: '20%' }}>Date</th>
                    <th style={{ width: '35%' }} className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.slice(0, 10).map((doc) => (
                    <tr key={doc.id} className="animate-fade-in-up" style={{ animationDelay: `${doc.id * 50}ms` }}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <FileText size={16} className="text-primary" />
                          <div>
                            <div className="fw-semibold small">{doc.title}</div>
                            <div className="text-muted small">{doc.file_name}</div>
                          </div>
                        </div>
                      </td>
                      <td>{getStatusBadge(doc.status)}</td>
                      <td className="text-muted small">
                        {new Date(doc.created_at).toLocaleDateString('fr-FR', {
                          day: 'numeric', month: 'short', year: 'numeric'
                        })}
                      </td>
                      <td className="text-end">
                        <div className="d-flex gap-1 justify-content-end">
                          {/* Bouton Voir */}
                          <Link 
                            to={`/documents/${doc.id}`}
                            className="btn btn-outline-secondary btn-sm rounded-circle p-1 lh-1"
                            style={{ width: 32, height: 32 }}
                            title="Voir le document"
                          >
                            <Eye size={16} />
                          </Link>

                          {/* Bouton Réindexer */}
                          <button 
                            className="btn btn-outline-warning btn-sm rounded-circle p-1 lh-1"
                            style={{ width: 32, height: 32 }}
                            title="Réindexer"
                            onClick={() => handleReindex(doc.id)}
                            disabled={actionLoading === doc.id}
                          >
                            {actionLoading === doc.id ? (
                              <div className="spinner-border spinner-border-sm" style={{ width: 14, height: 14 }} />
                            ) : (
                              <RefreshCw size={16} />
                            )}
                          </button>

                          {/* Bouton Modifier */}
                          <button 
                            className="btn btn-outline-primary btn-sm rounded-circle p-1 lh-1"
                            style={{ width: 32, height: 32 }}
                            title="Modifier"
                            onClick={() => openEditModal(doc)}
                          >
                            <Edit size={16} />
                          </button>

                          {/* Bouton Supprimer */}
                          <button 
                            className="btn btn-outline-danger btn-sm rounded-circle p-1 lh-1"
                            style={{ width: 32, height: 32 }}
                            title="Supprimer"
                            onClick={() => openDeleteModal(doc.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ===== MODAL SUPPRESSION ===== */}
      {showDeleteModal && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 400 }}>
            <div className="modal-content" style={{ borderRadius: '16px' }}>
              <div className="modal-body text-center p-4">
                <div className="bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3" style={{ width: 64, height: 64 }}>
                  <Trash2 size={28} className="text-danger" />
                </div>
                <h5 className="fw-bold">Supprimer le document ?</h5>
                <p className="text-muted small">Cette action est irréversible.</p>
                <div className="d-flex gap-2 justify-content-center mt-3">
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => setShowDeleteModal(null)}
                  >
                    Annuler
                  </button>
                  <button 
                    className="btn btn-danger" 
                    onClick={() => handleDelete(showDeleteModal)}
                    disabled={actionLoading === showDeleteModal}
                  >
                    {actionLoading === showDeleteModal ? (
                      <div className="spinner-border spinner-border-sm me-1" />
                    ) : null}
                    Supprimer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== MODAL MODIFICATION ===== */}
      {showEditModal && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 500 }}>
            <div className="modal-content" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0">
                <h5 className="fw-bold">✏️ Modifier le document</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(null)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="fw-semibold small d-block mb-1">Titre</label>
                  <input 
                    type="text" 
                    className="input-modern" 
                    value={editData.title} 
                    onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                    placeholder="Titre du document"
                  />
                </div>
                <div className="mb-3">
                  <label className="fw-semibold small d-block mb-1">Description</label>
                  <textarea 
                    className="input-modern" 
                    rows="3" 
                    value={editData.description} 
                    onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                    placeholder="Description du document"
                  />
                </div>
              </div>
              <div className="modal-footer border-0">
                <button className="btn btn-secondary" onClick={() => setShowEditModal(null)}>
                  Annuler
                </button>
                <button 
                  className="btn btn-primary" 
                  onClick={() => handleEdit(showEditModal)}
                  disabled={actionLoading === showEditModal}
                >
                  {actionLoading === showEditModal ? (
                    <div className="spinner-border spinner-border-sm me-1" />
                  ) : null}
                  Enregistrer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Dashboard;