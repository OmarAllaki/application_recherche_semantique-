import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, User, ArrowRight, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import api from '../api/axiosConfig';
import documentImage from '../assets/document.webp';

const Register = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/register', {
        email: formData.email,
        password: formData.password,
        fullName: formData.fullName
      });

      setSuccess('✅ Compte créé avec succès ! Redirection vers la connexion...');

      setTimeout(() => {
        navigate('/login');
      }, 2000);

    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de l\'inscription');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex" style={{ height: '100vh', background: '#f5f7fa', margin: 0, padding: 0 }}>

      {/* ============================================================
          PARTIE GAUCHE - IMAGE SUR FOND VERT (50%)
          ============================================================ */}
      <div style={{
        width: '50%',
        height: '100vh',
        background: '#10B981',
        overflow: 'hidden'
      }}>
        <img
          src={documentImage}
          alt="Illustration"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center'
          }}
        />
      </div>

      {/* ============================================================
          PARTIE DROITE - FORMULAIRE (50%)
          ============================================================ */}
      <div className="d-flex align-items-center justify-content-center" style={{
        width: '50%',
        height: '100vh',
        background: '#f5f7fa',
        padding: '40px'
      }}>
        <div style={{ maxWidth: '400px', width: '100%' }}>

          <div className="mb-4">
            <h2 className="fw-bold mb-1" style={{ color: '#1a1a2e', fontSize: 28, letterSpacing: '-0.5px' }}>
              Créer un compte
            </h2>
            <p style={{ color: '#6b7280', fontSize: 14 }}>
              Vous avez déjà un compte ?{' '}
              <Link to="/login" className="fw-semibold" style={{ color: '#10B981', textDecoration: 'none' }}>
                Se connecter
              </Link>
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label fw-semibold" style={{ color: '#374151', fontSize: 14, fontWeight: 600 }}>
                Nom complet
              </label>
              <div className="position-relative">
                <User size={18} className="position-absolute top-50 start-0 translate-middle-y ms-3" style={{ color: '#9ca3af' }} />
                <input
                  name="fullName"
                  type="text"
                  className="form-control"
                  placeholder="John Doe"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                  style={{
                    background: '#fff',
                    border: '2px solid #e5e7eb',
                    borderRadius: '12px',
                    padding: '12px 16px 12px 48px',
                    color: '#1a1a2e',
                    fontSize: 15,
                    transition: 'all 0.3s ease'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#10B981';
                    e.target.style.boxShadow = '0 0 0 4px rgba(16,185,129,0.08)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#e5e7eb';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold" style={{ color: '#374151', fontSize: 14, fontWeight: 600 }}>
                Email
              </label>
              <div className="position-relative">
                <Mail size={18} className="position-absolute top-50 start-0 translate-middle-y ms-3" style={{ color: '#9ca3af' }} />
                <input
                  name="email"
                  type="email"
                  className="form-control"
                  placeholder="vous@exemple.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  style={{
                    background: '#fff',
                    border: '2px solid #e5e7eb',
                    borderRadius: '12px',
                    padding: '12px 16px 12px 48px',
                    color: '#1a1a2e',
                    fontSize: 15,
                    transition: 'all 0.3s ease'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#10B981';
                    e.target.style.boxShadow = '0 0 0 4px rgba(16,185,129,0.08)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#e5e7eb';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold" style={{ color: '#374151', fontSize: 14, fontWeight: 600 }}>
                Mot de passe
              </label>
              <div className="position-relative">
                <Lock size={18} className="position-absolute top-50 start-0 translate-middle-y ms-3" style={{ color: '#9ca3af' }} />
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder="6 caractères minimum"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  style={{
                    background: '#fff',
                    border: '2px solid #e5e7eb',
                    borderRadius: '12px',
                    padding: '12px 48px 12px 48px',
                    color: '#1a1a2e',
                    fontSize: 15,
                    transition: 'all 0.3s ease'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#10B981';
                    e.target.style.boxShadow = '0 0 0 4px rgba(16,185,129,0.08)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#e5e7eb';
                    e.target.style.boxShadow = 'none';
                  }}
                />
                <button
                  type="button"
                  className="position-absolute top-50 end-0 translate-middle-y me-3 border-0 bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ color: '#9ca3af' }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <div className="mt-1" style={{ fontSize: 12, color: '#6b7280' }}>
                {formData.password.length > 0 && formData.password.length < 6 && (
                  <span style={{ color: '#ef4444' }}>⚠️ Minimum 6 caractères</span>
                )}
                {formData.password.length >= 6 && (
                  <span style={{ color: '#10B981' }}>✅ Mot de passe valide</span>
                )}
              </div>
            </div>

            {error && (
              <div className="d-flex align-items-center gap-2 p-3 rounded-3 mb-3" style={{
                background: 'rgba(239,68,68,0.06)',
                border: '1px solid rgba(239,68,68,0.1)'
              }}>
                <AlertCircle size={18} className="text-danger" />
                <span className="small text-danger">{error}</span>
              </div>
            )}

            {success && (
              <div className="d-flex align-items-center gap-2 p-3 rounded-3 mb-3" style={{
                background: 'rgba(16,185,129,0.06)',
                border: '1px solid rgba(16,185,129,0.1)'
              }}>
                <CheckCircle size={18} className="text-success" />
                <span className="small text-success">{success}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn w-100 py-3 fw-semibold border-0"
              disabled={loading}
              style={{
                background: '#10B981',
                color: '#fff',
                borderRadius: '12px',
                fontSize: 16,
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 20px rgba(16,185,129,0.25)'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 8px 35px rgba(16,185,129,0.35)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 4px 20px rgba(16,185,129,0.25)';
              }}
            >
              {loading ? (
                <div className="spinner-border spinner-border-sm" role="status">
                  <span className="visually-hidden">Chargement...</span>
                </div>
              ) : (
                <span className="d-flex align-items-center justify-content-center gap-2">
                  S'inscrire <ArrowRight size={18} />
                </span>
              )}
            </button>

            <p className="text-center mt-3" style={{ color: '#9ca3af', fontSize: 12 }}>
              Designed by <span style={{ fontWeight: 600, color: '#10B981' }}>Semantic</span>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Register;