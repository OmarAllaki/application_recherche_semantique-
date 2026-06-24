import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api from '../api/axiosConfig';
import AuthShell from '../components/AuthShell';

export default function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data } = await api.post('/auth/register', { name, email, password });

      const token = data?.token || data?.accessToken || data?.data?.token;
      if (!token) {
        throw new Error('Token manquant côté backend.');
      }

      localStorage.setItem('token', token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Inscription impossible.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell eyebrow="Inscription" title="Creer un compte" subtitle="Ajoute un utilisateur dans PostgreSQL et ouvre une session automatiquement.">
      <form onSubmit={submit}>
        <label className="mb-4 block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Nom</span>
          <input className="h-12 w-full rounded-lg border border-slate-300 px-4 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100" value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="mb-4 block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Email</span>
          <input className="h-12 w-full rounded-lg border border-slate-300 px-4 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="mb-2 block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Mot de passe</span>
          <input className="h-12 w-full rounded-lg border border-slate-300 px-4 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>

        {error && <p className="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <button disabled={loading} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60">
          {loading ? 'Creation...' : 'Creer le compte'}
          <ArrowRight size={18} />
        </button>
      </form>

      <p className="mt-5 text-sm text-slate-600">
        Deja inscrit ? <Link className="font-semibold text-teal-700 hover:text-teal-800" to="/login">Se connecter</Link>
      </p>
    </AuthShell>
  );
}
