import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Mail, Send } from 'lucide-react';
import api from '../api/axiosConfig';
import documentImage from '../assets/document.webp';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    try {
      const response = await api.post('/auth/forgot-password', { email });
      setMessage(response.data?.message || 'Instructions envoyées si le compte existe.');
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de traiter la demande.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split">
      <div className="auth-visual">
        <img src={documentImage} alt="Documents" />
      </div>

      <div className="auth-form-side">
        <div className="auth-card">
          <Link to="/login" className="auth-back">
            <ArrowLeft size={16} /> Retour à la connexion
          </Link>

          <div className="mb-4">
            <h2 className="fw-bold mb-2">Mot de passe oublié</h2>
            <p className="text-muted mb-0">Entre ton email et nous préparerons les instructions de réinitialisation.</p>
          </div>

          <form onSubmit={handleSubmit}>
            <label className="form-label fw-semibold">Email</label>
            <div className="position-relative mb-3">
              <Mail size={18} className="position-absolute top-50 start-0 translate-middle-y ms-3 text-muted" />
              <input
                className="form-control auth-input"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="vous@exemple.com"
                required
              />
            </div>

            {message && (
              <div className="alert alert-success d-flex align-items-center gap-2">
                <CheckCircle size={18} /> {message}
              </div>
            )}
            {error && <div className="alert alert-danger">{error}</div>}

            <button className="btn btn-gradient w-100 py-3 d-flex align-items-center justify-content-center gap-2" disabled={loading}>
              <Send size={18} /> {loading ? 'Envoi...' : 'Envoyer les instructions'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
