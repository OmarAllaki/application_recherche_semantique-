// frontend/src/pages/Login.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, KeyRound } from 'lucide-react';
import api from '../api/axiosConfig';
import AuthShell from '../components/AuthShell';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', data.token);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error || 'Erreur de connexion.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Connexion"
      title="Rentrer dans l’espace"
      subtitle="Accède à ton tableau de bord RAG et lance l’indexation en 1 clic."
    >
      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">Email</label>
          <input
            className="h-12 w-full rounded-lg border border-slate-300 bg-white px-4 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
            type="email"
            placeholder="email@exemple.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">Mot de passe</label>
          <input
            className="h-12 w-full rounded-lg border border-slate-300 bg-white px-4 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <button
          disabled={loading}
          className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Connexion...' : 'Se connecter'}
          <ArrowRight size={18} />
        </button>

        <div className="flex flex-col gap-3 pt-1">
          <div className="flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-2 text-slate-600">
              <ShieldCheck size={16} className="text-teal-700" />
              Auth sécurisée
            </span>
            <Link
              to="/forgot-password"
              className="inline-flex items-center gap-2 font-semibold text-teal-700 hover:text-teal-800"
            >
              <KeyRound size={16} />
              Mdp oublié ?
            </Link>
          </div>

          <p className="text-sm text-slate-600">
            Pas encore inscrit ?{' '}
            <Link className="font-semibold text-teal-700 hover:text-teal-800" to="/register">
              Créer un compte
            </Link>
          </p>
        </div>
      </form>
    </AuthShell>
  );
}

