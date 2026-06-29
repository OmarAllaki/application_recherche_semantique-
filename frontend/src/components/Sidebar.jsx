import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Upload, 
  Search, 
  MessageSquare, 
  LogOut,
  Menu,
  X,
  Sparkles,
  Zap,
  TrendingUp
} from 'lucide-react';

const Sidebar = ({ onLogout }) => {
  const location = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Tableau de bord', badge: null },
    { path: '/upload', icon: Upload, label: 'Uploader', badge: null },
    { path: '/search', icon: Search, label: 'Recherche', badge: null },
    { path: '/chatbot', icon: MessageSquare, label: 'Chatbot RAG', badge: 'NEW' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Mobile Toggle */}
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden p-3 rounded-xl bg-white/5 backdrop-blur-xl border border-white/5 text-white/60 hover:text-white transition-all"
      >
        {isMobileOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        sidebar
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0
      `}>
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="logo-wrapper">
            <div className="logo-icon">
              <Zap size={24} className="text-white" />
            </div>
            <div>
              <h1>Semantic</h1>
              <span>Recherche RAG</span>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          <p className="nav-label">Menu principal</p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileOpen(false)}
                className={active ? 'active' : ''}
              >
                <Icon size={20} className="icon" />
                <span>{item.label}</span>
                {item.badge && (
                  <span className="badge-count">{item.badge}</span>
                )}
                {active && (
                  <span className="ml-auto text-xs text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full">
                    Actif
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <div className="user-card">
            <div className="avatar">
              {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="user-info">
              <div className="name">{user.fullName || 'Utilisateur'}</div>
              <div className="email">{user.email || ''}</div>
            </div>
            <button onClick={onLogout} className="logout-btn">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;