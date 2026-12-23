import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  MessageSquare,
  Database,
  HardDrive,
  Search,
  Sparkles,
  CloudUpload,
  ArrowRight,
} from "lucide-react";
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
  Filler,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import api from "../api/axiosConfig";
import StatCard from "../components/StatCard";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
);

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (!n) return "0 Ko";
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} Mo`;
  return `${(n / 1024).toFixed(1)} Ko`;
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get("/documents/stats");
        if (!cancelled) setStats(res.data);
      } catch {
        if (!cancelled) {
          setStats({
            documents: { total: 0, ready: 0, indexing: 0, error: 0, total_bytes: 0 },
            conversations: 0,
            chunks: { total: 0, embedded: 0 },
            by_type: { pdf: 0, docx: 0, txt: 0 },
            documents_by_month: [],
            conversations_by_day: [],
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const ready = stats?.documents?.ready || 0;
  const indexing = stats?.documents?.indexing || 0;
  const error = stats?.documents?.error || 0;

  const documentStatusData = {
    labels: ["Prêts", "Indexation", "Erreur"],
    datasets: [
      {
        data: ready + indexing + error > 0 ? [ready, indexing, error] : [1, 0, 0],
        backgroundColor: ["#10b981", "#f59e0b", "#ef4444"],
        borderColor: ["#059669", "#d97706", "#dc2626"],
        borderWidth: 2,
      },
    ],
  };

  const months = stats?.documents_by_month || [];
  const documentTrendData = {
    labels: months.length ? months.map((m) => m.label) : ["—"],
    datasets: [
      {
        label: "Documents indexés",
        data: months.length ? months.map((m) => m.count) : [0],
        borderColor: "#6366f1",
        backgroundColor: "rgba(99, 102, 241, 0.14)",
        tension: 0.35,
        fill: true,
      },
    ],
  };

  const days = stats?.conversations_by_day || [];
  const conversationData = {
    labels: days.length ? days.map((d) => d.label) : ["—"],
    datasets: [
      {
        label: "Questions RAG",
        data: days.length ? days.map((d) => d.count) : [0],
        backgroundColor: "#8b5cf6",
        borderRadius: 8,
      },
    ],
  };

  const pdfCount = stats?.by_type?.pdf || 0;
  const docxCount = stats?.by_type?.docx || 0;
  const txtCount = stats?.by_type?.txt || 0;
  const hasFormats = pdfCount + docxCount + txtCount > 0;

  const formatData = {
    labels: ["PDF", "DOCX", "TXT"],
    datasets: [
      {
        data: hasFormats ? [pdfCount, docxCount, txtCount] : [1, 0, 0],
        backgroundColor: ["#6366f1", "#8b5cf6", "#14b8a6"],
        borderColor: ["#4f46e5", "#7c3aed", "#0d9488"],
        borderWidth: 2,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: { usePointStyle: true, padding: 18 },
      },
    },
  };

  const axisOptions = {
    ...chartOptions,
    scales: {
      y: { beginAtZero: true, ticks: { precision: 0 }, grid: { display: false } },
      x: { grid: { display: false } },
    },
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Hero Banner */}
      <div className="hero-banner flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-indigo-100 backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" />
            Moteur hybride PostgreSQL · pgvector HNSW · RRF
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            Bienvenue{user.name ? `, ${user.name}` : ""}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-indigo-100/90">
            Explorez votre base documentaire par similarité vectorielle ou plein texte, et
            interrogez vos documents en langage naturel avec réponses sourcées.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/search"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-900 dark:text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-indigo-50"
          >
            <Search className="h-4 w-4 text-indigo-600" />
            Rechercher
          </Link>
          <Link
            to="/chatbot"
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/20"
          >
            <Sparkles className="h-4 w-4" />
            Assistant RAG
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/upload"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/20"
          >
            <CloudUpload className="h-4 w-4" />
            Uploader
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Documents indexés"
          value={stats?.documents?.total ?? "—"}
          icon={FileText}
          color="indigo"
          trend={
            stats
              ? `${ready} prêt(s) · ${indexing} en cours`
              : "Chargement..."
          }
        />
        <StatCard
          title="Passages vectorisés"
          value={stats?.chunks?.total ?? "—"}
          icon={Database}
          color="emerald"
          trend={
            stats
              ? `${stats.chunks?.embedded ?? 0} embeddings HNSW (768d)`
              : "Index pgvector"
          }
        />
        <StatCard
          title="Échanges Chatbot RAG"
          value={stats?.conversations ?? "—"}
          icon={MessageSquare}
          color="amber"
          trend="Questions & réponses sourcées"
        />
        <StatCard
          title="Volume documentaire"
          value={stats ? formatBytes(stats.documents?.total_bytes) : "—"}
          icon={HardDrive}
          color="red"
          trend={
            error > 0
              ? `${error} document(s) en erreur`
              : "Aucune erreur d'indexation"
          }
        />
      </div>

      {/* Real-time PostgreSQL Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              Statut d&apos;indexation
            </h3>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              Temps réel PostgreSQL
            </span>
          </div>
          <div className="h-64">
            <Doughnut data={documentStatusData} options={chartOptions} />
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              Documents ajoutés (6 derniers mois)
            </h3>
            <span className="text-xs text-slate-400">Mensuel</span>
          </div>
          <div className="h-64">
            <Line data={documentTrendData} options={axisOptions} />
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              Activité Chatbot RAG (7 derniers jours)
            </h3>
            <span className="text-xs text-slate-400">Quotidien</span>
          </div>
          <div className="h-64">
            <Bar data={conversationData} options={axisOptions} />
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              Répartition par format de fichier
            </h3>
            <span className="text-xs text-slate-400">PDF · DOCX · TXT</span>
          </div>
          <div className="h-64">
            <Doughnut data={formatData} options={chartOptions} />
          </div>
        </div>
      </div>
    </div>
  );
}
