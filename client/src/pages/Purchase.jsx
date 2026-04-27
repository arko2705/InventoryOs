import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useSocket } from '../context/SocketContext';
import Sidebar from '../components/Sidebar';
import StockBadge from '../components/StockBadge';
import toast from 'react-hot-toast';

export default function Purchase() {
  const { stockEvents } = useSocket();
  const [products, setProducts] = useState([]);
  const [sku, setSku] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [recentPurchases, setRecentPurchases] = useState([]);

  const fetchProducts = async () => {
    try {
      const res = await api.get('/products');
      setProducts(res.data.products);
    } catch {}
  };

  useEffect(() => { fetchProducts(); }, []);
  useEffect(() => { if (stockEvents.length > 0) fetchProducts(); }, [stockEvents]);

  const selectedProduct = products.find((p) => p.sku === sku);

  const handlePurchase = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await api.post('/purchase', { sku, quantity: parseInt(quantity) });
      setResult({ success: true, data: res.data });
      setRecentPurchases((prev) => [res.data, ...prev.slice(0, 9)]);
      toast.success(`🛒 Purchase successful! ${res.data.remainingStock} units left`);
      fetchProducts();
    } catch (err) {
      const msg = err.response?.data?.message || 'Purchase failed';
      setResult({ success: false, message: msg, availableStock: err.response?.data?.availableStock });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-wrapper">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Purchase</h1>
            <p className="page-subtitle">Simulate purchases with atomic stock deduction</p>
          </div>
        </div>

        <div className="two-col-grid">
          {/* ── Purchase Form ── */}
          <div className="card">
            <h3 style={{ marginBottom: 20 }}>🛒 Make a Purchase</h3>
            <form onSubmit={handlePurchase} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Select Product (SKU)</label>
                <select
                  id="purchase-sku"
                  className="form-input"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  required
                  style={{ background: 'var(--bg-input)', cursor: 'pointer' }}
                >
                  <option value="">— Choose a SKU —</option>
                  {products.map((p) => (
                    <option key={p.sku} value={p.sku}>
                      {p.sku} — {p.name} ({p.totalStock} in stock)
                    </option>
                  ))}
                </select>
              </div>

              {selectedProduct && (
                <div style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 10, padding: '14px 16px',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{selectedProduct.name}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Price: <span className="price-text">₹{selectedProduct.price.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                  <StockBadge stock={selectedProduct.totalStock} threshold={selectedProduct.lowStockThreshold} />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Quantity</label>
                <input
                  id="purchase-quantity"
                  className="form-input"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </div>

              <button id="btn-purchase" type="submit" className="btn btn-primary" disabled={loading || !sku}>
                {loading ? '⏳ Processing...' : '🛒 Purchase Now'}
              </button>
            </form>

            {/* ── Result Banner ── */}
            {result && (
              <div style={{
                marginTop: 20,
                padding: '16px 18px',
                borderRadius: 10,
                background: result.success ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
                border: `1px solid ${result.success ? 'rgba(16,185,129,0.25)' : 'rgba(239,68,68,0.25)'}`,
              }}>
                {result.success ? (
                  <>
                    <div style={{ fontWeight: 700, color: 'var(--success)', marginBottom: 6 }}>✅ Purchase Confirmed</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Bought <strong style={{ color: 'var(--text-primary)' }}>{quantity}x {result.data.productName}</strong>
                      &nbsp;· <strong style={{ color: 'var(--text-primary)' }}>{result.data.remainingStock}</strong> units remaining
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontWeight: 700, color: 'var(--danger)', marginBottom: 6 }}>❌ Purchase Failed</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {result.message}
                      {result.availableStock !== undefined && ` · Available: ${result.availableStock} units`}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* ── Recent Purchases ── */}
          <div className="card">
            <h3 style={{ marginBottom: 20 }}>🕐 Session History</h3>
            {recentPurchases.length === 0 ? (
              <div className="empty-state" style={{ padding: '40px 0' }}>
                <div className="empty-state-icon">🛒</div>
                <div className="empty-state-text">No purchases yet this session</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {recentPurchases.map((p, i) => (
                  <div key={i} style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 10, padding: '12px 16px',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  }}>
                    <div>
                      <span className="sku-badge" style={{ marginRight: 8 }}>{p.sku}</span>
                      <span style={{ fontSize: '0.84rem' }}>{p.productName}</span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Stock left: <strong style={{ color: 'var(--text-primary)' }}>{p.remainingStock}</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
