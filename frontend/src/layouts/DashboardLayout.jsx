// frontend/src/layouts/DashboardLayout.jsx

import { Outlet, NavLink } from 'react-router-dom';

const DashboardLayout = () => {
  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar fixe */}
      <aside className="w-64 border-r border-white/10 bg-slate-950/95 p-6 text-white">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-200">RAG Workspace</p>
          <h1 className="mt-2 text-xl font-bold text-teal-300">RAG Manager</h1>
        </div>

        <nav className="space-y-2">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `group flex items-center justify-between rounded-xl px-3 py-2 transition ${
                isActive
                  ? 'bg-teal-500/15 text-teal-200'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <span className="font-medium">Tableau de bord</span>
          </NavLink>

          <NavLink
            to="/search"
            className={({ isActive }) =>
              `group flex items-center justify-between rounded-xl px-3 py-2 transition ${
                isActive
                  ? 'bg-teal-500/15 text-teal-200'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <span className="font-medium">Recherche</span>
          </NavLink>

          <NavLink
            to="/upload"
            className={({ isActive }) =>
              `group flex items-center justify-between rounded-xl px-3 py-2 transition ${
                isActive
                  ? 'bg-teal-500/15 text-teal-200'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <span className="font-medium">Ajouter document</span>
          </NavLink>

          <NavLink
            to="/chatbot"
            className={({ isActive }) =>
              `group flex items-center justify-between rounded-xl px-3 py-2 transition ${
                isActive
                  ? 'bg-teal-500/15 text-teal-200'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <span className="font-medium">Chatbot</span>
          </NavLink>
        </nav>

        <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-sm text-slate-200">Statut indexation</p>
          <p className="mt-1 text-xs text-slate-400">Pipeline BullMQ</p>
        </div>
      </aside>


      {/* Zone de contenu dynamique : C'EST LÀ QUE L'OUTLET EST CRUCIAL */}
      <main className="flex-1 p-8">
        <Outlet /> 
      </main>
    </div>
  );
};

export default DashboardLayout;