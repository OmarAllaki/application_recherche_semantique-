import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Upload, 
  Search, 
  MessageSquare, 
  History,
  LogOut,
  Menu,
  Zap,
  Bell,
  Settings,
  HelpCircle
} from 'lucide-react';

const DashboardLayout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
    }
    setLoading(false);
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Chargement...</span>
        </div>
      </div>
    );
  }

  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Tableau de bord', badge: null },
    { path: '/upload', icon: Upload, label: 'Uploader', badge: null },
    { path: '/search', icon: Search, label: 'Recherche', badge: null },
    { path: '/chatbot', icon: MessageSquare, label: 'Chatbot RAG', badge: 'Nouveau' },
    { path: '/history', icon: History, label: 'Historique', badge: null },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="d-flex min-vh-100">
      {/* Overlay mobile */}
      <div 
        className={`sidebar-overlay ${isMobileOpen ? 'show' : ''}`} 
        onClick={() => setIsMobileOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar-modern ${isMobileOpen ? 'open' : ''}`}>
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="logo">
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
          <div className="nav-section">Menu principal</div>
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
                  <span className="badge-dot" />
                )}
              </Link>
            );
          })}

          <div className="nav-section">Support</div>
          <a href="#" className="text-decoration-none">
            <HelpCircle size={20} className="icon" />
            <span>Aide</span>
          </a>
          <a href="#" className="text-decoration-none">
            <Settings size={20} className="icon" />
            <span>Paramètres</span>
          </a>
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
            <button onClick={handleLogout} className="logout-btn">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-grow-1 p-4" style={{ marginLeft: '280px' }}>
        {/* Top bar */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div className="d-flex align-items-center gap-3">
            <button 
              className="btn btn-light d-lg-none p-2 rounded-3 shadow-sm"
              onClick={() => setIsMobileOpen(true)}
            >
              <Menu size={20} />
            </button>
            <h5 className="fw-bold mb-0 d-none d-sm-block">Bienvenue, {user.fullName?.split(' ')[0] || 'Utilisateur'}</h5>
          </div>
          <div className="d-flex align-items-center gap-3">
            <button className="btn btn-light p-2 rounded-3 shadow-sm position-relative">
              <Bell size={20} />
              <span className="position-absolute top-0 start-100 translate-middle p-1 bg-danger rounded-circle border border-light" style={{ width: 8, height: 8 }} />
            </button>
            <div className="d-none d-sm-flex align-items-center gap-2">
              <div className="avatar-sm bg-primary bg-gradient rounded-circle d-flex align-items-center justify-content-center text-white fw-bold" style={{ width: 32, height: 32, fontSize: 13 }}>
                {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
              </div>
              <span className="small fw-medium text-muted">{user.fullName || 'Utilisateur'}</span>
            </div>
          </div>
        </div>

        {children}
      </main>
    </div>
  );
};

export default DashboardLayout;
