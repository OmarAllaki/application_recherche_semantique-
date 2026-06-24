import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosConfig';
import AuthShell from '../components/AuthShell';

export default function ForgotPassword() {
  const [email, setEmail] = useState('email@email.com');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const requestReset = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const { data } = await api.post('/api/auth/forgot-password', { email });
      setResetToken(data.resetToken || '');
      setMessage(data.message || 'Token de reinitialisation cree.');
    } catch (err) {
      setError(err.response?.data?.error || 'Demande impossible.');
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const { data } = await api.post('/api/auth/reset-password', { token: resetToken, password: newPassword });
      setMessage(data.message || 'Mot de passe mis a jour.');
      setNewPassword('');
    } catch (err) {
      setError(err.response?.data?.error || 'Reset impossible.');
    }
  };

  return (
    <AuthShell eyebrow="Recovery" title="Mot de passe oublie" subtitle="Pour le prototype, le backend renvoie le token directement afin de tester sans service email.">
      <form onSubmit={requestReset} className="space-y-4">
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Email</span>
          <input className="h-12 w-full rounded-lg border border-slate-300 px-4 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <button className="h-11 w-full rounded-lg bg-slate-950 font-semibold text-white hover:bg-slate-800">Generer un token</button>
      </form>

      {resetToken && (
        <form onSubmit={resetPassword} className="mt-6 space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Token</span>
            <input className="h-11 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-100" value={resetToken} onChange={(event) => setResetToken(event.target.value)} />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Nouveau mot de passe</span>
            <input className="h-11 w-full rounded-lg border border-slate-300 px-4 outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-100" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
          </label>
          <button className="h-11 w-full rounded-lg bg-teal-700 font-semibold text-white hover:bg-teal-800">Mettre a jour</button>
        </form>
      )}

      {message && <p className="mt-4 rounded-lg bg-teal-50 px-4 py-3 text-sm text-teal-900">{message}</p>}
      {error && <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <p className="mt-5 text-sm text-slate-600">
        Retour a <Link className="font-semibold text-teal-700 hover:text-teal-800" to="/login">la connexion</Link>
      </p>
    </AuthShell>
  );
}
