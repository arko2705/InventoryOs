import { useEffect, useState } from 'react';
import api from '../api/axios';
import Sidebar from '../components/Sidebar';
import toast from 'react-hot-toast';

const EVENT_TYPES = ['stock.updated', 'stock.low', 'stock.out', 'purchase.completed'];

export default function Webhooks() {
  const [webhooks, setWebhooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ url: '', eventType: 'stock.updated' });
  const [adding, setAdding] = useState(false);
  const [showSecret, setShowSecret] = useState({});

  const fetchWebhooks = async () => {
    try {
      const res = await api.get('/webhooks');
      setWebhooks(res.data.webhooks);
    } catch {
      toast.error('Failed to load webhooks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchWebhooks(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      await api.post('/webhooks/register', form);
      toast.success('🪝 Webhook registered!');
      setForm({ url: '', eventType: 'stock.updated' });
      fetchWebhooks();
    } catch (err) {
      toast.error(err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'Failed');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this webhook?')) return;
    try {
      await api.delete(`/webhooks/${id}`);
      toast.success('Webhook deleted');
      fetchWebhooks();
    } catch {
      toast.error('Delete failed');
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await api.patch(`/webhooks/${id}/toggle`);
      toast.success(res.data.isActive ? '✅ Webhook enabled' : '🔕 Webhook disabled');
      fetchWebhooks();
    } catch {
      toast.error('Toggle failed');
    }
  };

  return (
    <div className="page-wrapper">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Webhooks</h1>
            <p className="page-subtitle">Register endpoints to receive real-time inventory events</p>
          </div>
        </div>

        {/* ── Register Form ── */}
        <div className="card section-gap">
          <h3 style={{ marginBottom: 18 }}>🪝 Register Webhook</h3>
          <form onSubmit={handleAdd} style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 2, minWidth: 240 }}>
              <label className="form-label">Endpoint URL</label>
              <input
                id="webhook-url"
                className="form-input"
                placeholder="https://yourapp.com/webhook"
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                required
              />
            </div>
            <div className="form-group" style={{ flex: 1, minWidth: 180 }}>
              <label className="form-label">Event Type</label>
              <select
                id="webhook-event"
                className="form-input"
                value={form.eventType}
                onChange={(e) => setForm({ ...form, eventType: e.target.value })}
                style={{ background: 'var(--bg-input)', cursor: 'pointer' }}
              >
                {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <button id="btn-register-webhook" type="submit" className="btn btn-primary" disabled={adding} style={{ height: 42 }}>
              {adding ? '⏳' : '➕ Register'}
            </button>
          </form>
        </div>

        {/* ── Webhook List ── */}
        <div>
          <h3 style={{ marginBottom: 16, color: 'var(--text-secondary)', fontWeight: 600 }}>
            {webhooks.length} webhook{webhooks.length !== 1 ? 's' : ''} registered
          </h3>

          {loading ? (
            <div style={{ color: 'var(--text-muted)', padding: 20 }}>⏳ Loading...</div>
          ) : webhooks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🪝</div>
              <div className="empty-state-text">No webhooks registered yet.</div>
            </div>
          ) : (
            webhooks.map((hook) => (
              <div key={hook._id} className="webhook-card">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                    <span className="webhook-event">{hook.eventType}</span>
                    {!hook.isActive && (
                      <span style={{ fontSize: '0.72rem', color: 'var(--danger)', background: 'var(--danger-soft)', padding: '2px 8px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.2)' }}>
                        Disabled
                      </span>
                    )}
                    {hook.failureCount > 0 && (
                      <span style={{ fontSize: '0.72rem', color: 'var(--warning)' }}>⚠️ {hook.failureCount} failures</span>
                    )}
                  </div>
                  <div className="webhook-url">{hook.url}</div>
                  <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Secret:</span>
                    <span style={{
                      fontFamily: 'JetBrains Mono, monospace',
                      fontSize: '0.72rem',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      userSelect: 'all',
                    }}
                      onClick={() => setShowSecret({ ...showSecret, [hook._id]: !showSecret[hook._id] })}
                    >
                      {showSecret[hook._id] ? hook.secret : '••••••••••••••••'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <label className="toggle-switch">
                    <input type="checkbox" checked={hook.isActive} onChange={() => handleToggle(hook._id)} />
                    <span className="toggle-slider" />
                  </label>
                  <button
                    id={`btn-delete-webhook-${hook._id}`}
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(hook._id)}
                  >🗑️</button>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
