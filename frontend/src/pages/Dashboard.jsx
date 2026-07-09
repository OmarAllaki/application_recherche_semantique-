import { useEffect, useState } from "react";
import {
  FileText,
  MessageSquare,
  RefreshCcw,
  Upload,
  Clock,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import api from "../api/axiosConfig";
import StatCard from "../components/StatCard";
import Toast from "../components/Toast";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
);

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const fetchDashboard = async () => {
    try {
      const statsRes = await api.get("/documents/stats");
      setStats(statsRes.data);
    } catch {
      setStats({
        documents: { total: 0, ready: 0, indexing: 0, error: 0 },
        conversations: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  // Chart data
  const documentStatusData = {
    labels: ['Prêts', 'Indexation', 'Erreur'],
    datasets: [
      {
        data: [
          stats?.documents?.ready || 0,
          stats?.documents?.indexing || 0,
          stats?.documents?.error || 0,
        ],
        backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
        borderColor: ['#059669', '#d97706', '#dc2626'],
        borderWidth: 2,
      },
    ],
  };

  const documentTrendData = {
    labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin'],
    datasets: [
      {
        label: 'Documents ajoutés',
        data: [12, 19, 3, 5, 2, 3],
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const conversationData = {
    labels: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
    datasets: [
      {
        label: 'Conversations',
        data: [65, 59, 80, 81, 56, 55, 40],
        backgroundColor: '#8b5cf6',
        borderRadius: 8,
      },
    ],
  };

  const storageData = {
    labels: ['PDF', 'Chunks', 'Embeddings'],
    datasets: [
      {
        data: [300, 150, 200],
        backgroundColor: ['#6366f1', '#8b5cf6', '#a855f7'],
        borderColor: ['#4f46e5', '#7c3aed', '#9333ea'],
        borderWidth: 2,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          usePointStyle: true,
          padding: 20,
        },
      },
    },
  };

  const barOptions = {
    ...chartOptions,
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          display: false,
        },
      },
      x: {
        grid: {
          display: false,
        },
      },
    },
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Stats Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="animate-fade-in-up" style={{ animationDelay: '0ms' }}>
          <StatCard
            title="Documents indexés"
            value={stats?.documents?.total ?? "—"}
            icon={FileText}
            color="indigo"
            trend={
              stats?.documents?.ready
                ? `${stats.documents.ready} prêt(s)`
                : "Uploadez votre premier fichier"
            }
          />
        </div>
        <div className="animate-fade-in-up" style={{ animationDelay: '100ms' }}>
          <StatCard
            title="Conversations"
            value={stats?.conversations ?? "—"}
            icon={MessageSquare}
            color="emerald"
            trend="Historique chatbot"
          />
        </div>
        <div className="animate-fade-in-up" style={{ animationDelay: '200ms' }}>
          <StatCard
            title="En cours d'indexation"
            value={stats?.documents?.indexing ?? "—"}
            icon={Clock}
            color="amber"
            trend="Traitement en cours"
          />
        </div>
        <div className="animate-fade-in-up" style={{ animationDelay: '300ms' }}>
          <StatCard
            title="Erreurs"
            value={stats?.documents?.error ?? "—"}
            icon={FileText}
            color="red"
            trend="Documents en erreur"
          />
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Document Status Chart */}
        <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '400ms' }}>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Statut des documents</h3>
          <div className="h-64">
            <Doughnut data={documentStatusData} options={chartOptions} />
          </div>
        </div>

        {/* Document Trend Chart */}
        <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '500ms' }}>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Tendance des documents</h3>
          <div className="h-64">
            <Line data={documentTrendData} options={chartOptions} />
          </div>
        </div>

        {/* Conversations Chart */}
        <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '600ms' }}>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Conversations par jour</h3>
          <div className="h-64">
            <Bar data={conversationData} options={barOptions} />
          </div>
        </div>

        {/* Storage Usage Chart */}
        <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '700ms' }}>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Utilisation du stockage</h3>
          <div className="h-64">
            <Doughnut data={storageData} options={chartOptions} />
          </div>
        </div>
      </div>
    </div>
  );
}
