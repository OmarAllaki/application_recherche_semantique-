import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Upload as UploadIcon, 
  File, 
  X, 
  CheckCircle, 
  AlertCircle, 
  Loader2,
  FileText,
  FileCheck,
  Zap,
  Clock,
  BarChart3
} from 'lucide-react';
import api from '../api/axiosConfig';
import DashboardLayout from '../layouts/DashboardLayout';

const Upload = () => {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [progress, setProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('idle'); // idle, uploading, processing, done
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      const allowedTypes = ['application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowedTypes.includes(selected.type)) {
        setError('Type de fichier non supporté. Utilisez PDF, TXT ou DOCX.');
        setFile(null);
        return;
      }
      setFile(selected);
      if (!title) setTitle(selected.name.replace(/\.[^.]+$/, ''));
      setError('');
      setUploadStatus('idle');
    }
  };

  const removeFile = () => {
    setFile(null);
    setError('');
    setProgress(0);
    setUploadStatus('idle');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Veuillez sélectionner un fichier');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setProgress(0);
    setUploadStatus('uploading');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    formData.append('description', description);

    try {
      // Simuler la progression
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 300);

      const response = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setProgress(percentCompleted);
        }
      });

      clearInterval(progressInterval);
      setProgress(100);
      setUploadStatus('processing');

      setSuccess('Document uploadé avec succès ! Indexation en cours...');
      setUploadStatus('done');

      setTimeout(() => {
        navigate('/');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de l\'upload');
      setUploadStatus('idle');
    } finally {
      setLoading(false);
    }
  };

  const getFileIcon = (mimeType) => {
    if (mimeType?.includes('pdf')) return '📄';
    if (mimeType?.includes('text')) return '📝';
    if (mimeType?.includes('word')) return '📃';
    return '📎';
  };

  const getFileColor = (mimeType) => {
    if (mimeType?.includes('pdf')) return 'danger';
    if (mimeType?.includes('text')) return 'info';
    if (mimeType?.includes('word')) return 'primary';
    return 'secondary';
  };

  return (
    <DashboardLayout>
      <div className="mb-4">
        <h4 className="fw-bold">📤 Uploader un document</h4>
        <p className="text-muted small">Téléchargez vos documents pour les indexer et les rendre recherchables</p>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card-modern">
            <div className="card-body">
              <form onSubmit={handleSubmit}>
                {/* Zone de drop */}
                <div className="mb-4">
                  <label className="fw-semibold small d-block mb-2">Fichier</label>
                  {!file ? (
                    <div 
                      className="drop-zone"
                      onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('dragover'); }}
                      onDragLeave={(e) => e.currentTarget.classList.remove('dragover')}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.currentTarget.classList.remove('dragover');
                        const dropped = e.dataTransfer.files[0];
                        if (dropped) {
                          const event = { target: { files: [dropped] } };
                          handleFileChange(event);
                        }
                      }}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <input 
                        ref={fileInputRef}
                        type="file" 
                        className="d-none" 
                        onChange={handleFileChange}
                        accept=".pdf,.txt,.doc,.docx"
                      />
                      <div className="icon">📂</div>
                      <h6 className="fw-semibold">Cliquez ou déposez votre fichier</h6>
                      <p className="text-muted small mb-0">PDF, TXT, DOCX (max 10 Mo)</p>
                    </div>
                  ) : (
                    <div className="d-flex align-items-center gap-3 p-3 bg-light rounded-3 border">
                      <div className={`fs-2`}>{getFileIcon(file.type)}</div>
                      <div className="flex-grow-1">
                        <div className="fw-semibold">{file.name}</div>
                        <div className="d-flex gap-3">
                          <span className="text-muted small">{(file.size / 1024).toFixed(1)} KB</span>
                          <span className={`badge-modern ${getFileColor(file.type)}`}>
                            {file.type?.split('/').pop()?.toUpperCase() || 'Fichier'}
                          </span>
                        </div>
                      </div>
                      <button 
                        type="button" 
                        className="btn btn-outline-danger btn-sm rounded-circle p-2 lh-1"
                        onClick={removeFile}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Titre */}
                <div className="mb-3">
                  <label className="fw-semibold small d-block mb-1">Titre</label>
                  <input 
                    type="text" 
                    className="input-modern" 
                    placeholder="Titre du document" 
                    value={title} 
                    onChange={(e) => setTitle(e.target.value)} 
                    required 
                  />
                </div>

                {/* Description */}
                <div className="mb-3">
                  <label className="fw-semibold small d-block mb-1">Description</label>
                  <textarea 
                    className="input-modern" 
                    rows="3" 
                    placeholder="Description du document (optionnelle)" 
                    value={description} 
                    onChange={(e) => setDescription(e.target.value)} 
                  />
                </div>

                {/* Progression */}
                {uploadStatus !== 'idle' && (
                  <div className="mb-3">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="small fw-semibold">
                        {uploadStatus === 'uploading' && '⏫ Upload en cours...'}
                        {uploadStatus === 'processing' && '⚙️ Indexation en cours...'}
                        {uploadStatus === 'done' && '✅ Terminé !'}
                      </span>
                      <span className="small text-muted">{progress}%</span>
                    </div>
                    <div className="progress-modern">
                      <div className="progress-bar" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                )}

                {/* Messages */}
                {error && (
                  <div className="alert alert-danger d-flex align-items-center gap-2 py-2">
                    <AlertCircle size={18} />
                    <span className="small">{error}</span>
                  </div>
                )}
                {success && (
                  <div className="alert alert-success d-flex align-items-center gap-2 py-2">
                    <CheckCircle size={18} />
                    <span className="small">{success}</span>
                  </div>
                )}

                {/* Submit */}
                <button 
                  type="submit" 
                  className="btn btn-gradient w-100 py-3" 
                  disabled={loading || !file}
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="spinner-border spinner-border-sm me-2" />
                      {uploadStatus === 'uploading' ? 'Upload en cours...' : 'Indexation en cours...'}
                    </>
                  ) : (
                    <>
                      <UploadIcon size={18} className="me-2" />
                      Uploader et indexer
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Sidebar info */}
        <div className="col-lg-4">
          <div className="card-modern">
            <div className="card-body">
              <h6 className="fw-bold mb-3">📋 Informations</h6>
              <div className="d-flex align-items-center gap-3 mb-3">
                <div className="bg-primary bg-opacity-10 p-2 rounded-3">
                  <Zap size={20} className="text-primary" />
                </div>
                <div>
                  <div className="fw-semibold small">Indexation automatique</div>
                  <div className="text-muted small">Les documents sont indexés automatiquement</div>
                </div>
              </div>
              <div className="d-flex align-items-center gap-3 mb-3">
                <div className="bg-success bg-opacity-10 p-2 rounded-3">
                  <FileCheck size={20} className="text-success" />
                </div>
                <div>
                  <div className="fw-semibold small">Formats supportés</div>
                  <div className="text-muted small">PDF, TXT, DOCX</div>
                </div>
              </div>
              <div className="d-flex align-items-center gap-3">
                <div className="bg-warning bg-opacity-10 p-2 rounded-3">
                  <Clock size={20} className="text-warning" />
                </div>
                <div>
                  <div className="fw-semibold small">Temps d'indexation</div>
                  <div className="text-muted small">Variable selon la taille du document</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card-modern mt-3">
            <div className="card-body">
              <h6 className="fw-bold mb-2">💡 Astuce</h6>
              <p className="text-muted small mb-0">
                Pour une indexation plus rapide, utilisez des fichiers texte ou PDF bien structurés.
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Upload;