import { useEffect, useState, useCallback } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import ActivityFeed from '../components/ActivityFeed';
import Sidebar from '../components/Sidebar';
import toast from 'react-hot-toast';

const StatCard = ({ icon, label, value, color, prefix = '' }) => (
  <div className="stat-card">
    <div className={`stat-icon ${color}`}>{icon}</div>
    <div className="stat-info">
      <div className="stat-value">{prefix}{value ?? '—'}</div>
      <div className="stat-label">{label}</div>
    </div>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const { stockEvents } = useSocket();
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingActivity, setLoadingActivity] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get('/dashboard/stats');
      setStats(res.data);
    } catch {
      toast.error('Failed to load stats');
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const fetchActivity = useCallback(async () => {
    try {
      const res = await api.get('/dashboard/activity?limit=25');
      setActivities(res.data.activities);
    } catch {
      // silent
    } finally {
      setLoadingActivity(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchActivity();
  }, [fetchStats, fetchActivity]);

  // Refresh stats when real-time stock events arrive
  useEffect(() => {
    if (stockEvents.length > 0) {
      fetchStats();
      fetchActivity();
    }
  }, [stockEvents, fetchStats, fetchActivity]);

  const formatCurrency = (val) =>
    val !== undefined ? `₹${Number(val).toLocaleString('en-IN')}` : '—';

  return (
    <div className="page-wrapper">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Welcome back, {user?.email} · {user?.brand?.name}</p>
          </div>
          <button id="btn-refresh-stats" className="btn btn-secondary btn-sm" onClick={() => { fetchStats(); fetchActivity(); }}>
            🔄 Refresh
          </button>
        </div>

        {/* ── Stats Grid ── */}
        <div className="stats-grid">
          <StatCard icon="📦" label="Total Products" color="purple"
            value={loadingStats ? '...' : stats?.totalProducts} />
          <StatCard icon="🗂️" label="Total Stock Units" color="cyan"
            value={loadingStats ? '...' : stats?.totalStock?.toLocaleString()} />
          <StatCard icon="💰" label="Inventory Value" color="green"
            value={loadingStats ? '...' : formatCurrency(stats?.totalInventoryValue)} />
          <StatCard icon="⚠️" label="Low Stock Items" color="amber"
            value={loadingStats ? '...' : stats?.lowStockCount} />
          <StatCard icon="🚨" label="Out of Stock" color="red"
            value={loadingStats ? '...' : stats?.outOfStockCount} />
        </div>

        {/* ── Low Stock Warning ── */}
        {stats?.lowStockItems?.length > 0 && (
          <div className="card section-gap" style={{ borderColor: 'rgba(245,158,11,0.3)', background: 'rgba(245,158,11,0.05)' }}>
            <h3 style={{ color: 'var(--warning)', marginBottom: 14 }}>⚠️ Low Stock Alerts</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {stats.lowStockItems.map((item) => (
                <div key={item.sku} style={{
                  background: 'rgba(245,158,11,0.08)',
                  border: '1px solid rgba(245,158,11,0.2)',
                  borderRadius: 8, padding: '8px 14px',
                  display: 'flex', alignItems: 'center', gap: 10,
                }}>
                  <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.8rem', color: 'var(--warning)' }}>{item.sku}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{item.name}</span>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--warning)' }}>{item.stock} left</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Activity Feed ── */}
        <ActivityFeed activities={activities} loading={loadingActivity} />
      </main>
    </div>
  );
}
