// frontend/src/pages/Dashboard.jsx
import { useEffect, useState } from 'react';
import api from '../api/axiosConfig'; // Ton instance axios configurée
import StatCard from '../components/StatCard';
import DocumentsTable from '../components/DocumentsTable';

function Dashboard() {



  const [loading, setLoading] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [stats, setStats] = useState({ total: 0, indexed: 0, pending: 0 });

  // Récupération des données au chargement
  const fetchData = async () => {
    try {
      const { data } = await api.get('/documents');
      setDocuments(data);
      // Logique simplifiée pour les stats
      setStats({
        total: data.length,
        indexed: data.filter(d => d.status === 'indexed').length,
        pending: data.filter(d => d.status === 'pending').length
      });
    } catch (err) {
      console.error("Erreur chargement dashboard", err);
    }
  };

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { data } = await api.get('/documents');
        if (cancelled) return;
        setDocuments(data);
        setStats({
          total: data.length,
          indexed: data.filter((d) => d.status === 'indexed').length,
          pending: data.filter((d) => d.status === 'pending').length,
        });
      } catch (err) {
        if (!cancelled) console.error('Erreur chargement dashboard', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);



  // Fonction d'indexation
  const triggerIndexing = async () => {
    setLoading(true);
    try {
      await api.post('/documents/index');
      alert("Indexation lancée en arrière-plan (BullMQ)");
      fetchData(); // Rafraîchir les stats après l'action
    } catch (err) {
      console.error("Erreur d'indexation", err);
      alert("Erreur lors du lancement de l'indexation.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Tableau de bord</h2>
          <p className="mt-1 text-sm text-slate-600">Pilotage de l’ingestion + stats d’indexation.</p>
        </div>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Total Documents" value={stats.total} />
        <StatCard title="Indexés" value={stats.indexed} />
        <StatCard title="En attente" value={stats.pending} />
      </div>

      {/* Action Zone */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_10%,rgba(20,184,166,0.18),transparent_45%),linear-gradient(135deg,rgba(15,23,42,0.02),rgba(15,23,42,0.00))]" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold">Pipeline d'indexation</h3>
            <p className="mt-1 text-slate-600 text-sm">Synchronisez vos documents avec la base vectorielle.</p>
          </div>

          <button
            onClick={triggerIndexing}
            disabled={loading}
            className={`rounded-xl px-6 py-2 font-medium text-white transition-all ${
              loading
                ? 'cursor-not-allowed bg-slate-400'
                : 'bg-teal-700 hover:bg-teal-800 shadow-sm'
            }`}
          >
            {loading ? "Traitement en cours..." : "Lancer l'indexation"}
          </button>
        </div>
      </div>

      {/* Tableau des documents */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Liste des documents</h3>
        <DocumentsTable documents={documents} refreshData={fetchData} />
      </div>
    </div>
  );
};

export default Dashboard;