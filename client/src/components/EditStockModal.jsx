import { useState } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function EditStockModal({ product, onClose, onSuccess }) {
  const [totalStock, setTotalStock] = useState(product.totalStock);
  const [lowStockThreshold, setLowStockThreshold] = useState(product.lowStockThreshold);
  const [bufferStock, setBufferStock] = useState(product.bufferStock);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.patch(`/products/${product.sku}`, { totalStock, lowStockThreshold, bufferStock });
      toast.success(`✅ ${product.sku} updated`);
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 420 }}>
        <div className="modal-header">
          <h3 className="modal-title">✏️ Edit Stock — <span style={{ color: 'var(--accent-light)', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.95rem' }}>{product.sku}</span></h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 20 }}>{product.name}</p>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Total Stock</label>
            <input id="edit-total-stock" className="form-input" type="number" min="0"
              value={totalStock} onChange={(e) => setTotalStock(e.target.value)} required />
          </div>
          <div className="modal-form-row">
            <div className="form-group">
              <label className="form-label">Buffer Stock</label>
              <input id="edit-buffer-stock" className="form-input" type="number" min="0"
                value={bufferStock} onChange={(e) => setBufferStock(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Low Stock Threshold</label>
              <input id="edit-threshold" className="form-input" type="number" min="0"
                value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button id="btn-save-stock" type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? '⏳ Saving...' : '💾 Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
