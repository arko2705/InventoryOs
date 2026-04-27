import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const navItems = [
  { icon: '📊', label: 'Dashboard', path: '/dashboard' },
  { icon: '📦', label: 'Products', path: '/products' },
  { icon: '🛒', label: 'Purchase', path: '/purchase' },
  { icon: '🪝', label: 'Webhooks', path: '/webhooks' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">📦</div>
        <span className="sidebar-logo-text">InventoryOS</span>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <div
            key={item.path}
            id={`nav-${item.label.toLowerCase()}`}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="brand-badge">
          <div className="brand-badge-label">Brand</div>
          <div className="brand-badge-name">{user?.brand?.name || '—'}</div>
        </div>

        <div className="socket-indicator">
          <div className={`socket-dot ${connected ? 'connected' : ''}`} />
          {connected ? 'Live — connected' : 'Offline'}
        </div>

        <div
          id="nav-logout"
          className="nav-item"
          onClick={handleLogout}
          style={{ marginTop: '4px', color: 'var(--danger)' }}
        >
          <span className="nav-icon">🚪</span>
          Sign Out
        </div>
      </div>
    </aside>
  );
}
