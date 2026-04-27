import { useState } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

const CATEGORIES = ['General', 'Electronics', 'Apparel', 'Food & Beverage', 'Beauty', 'Sports', 'Home & Living', 'Other'];

export default function AddProductModal({ onClose, onSuccess }) {
  const [form, setForm] = useState({
    sku: '', name: '', description: '', price: '',
    totalStock: '', bufferStock: '0', lowStockThreshold: '10', category: 'General',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/products', form);
      toast.success(`✅ Product ${form.sku} added!`);
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">✨ Add New Product</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="modal-form-row">
            <div className="form-group">
              <label className="form-label">SKU *</label>
              <input id="input-sku" className="form-input" name="sku" placeholder="e.g. SHOE-001"
                value={form.sku} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select id="input-category" className="form-input" name="category"
                value={form.category} onChange={handleChange}
                style={{ background: 'var(--bg-input)', cursor: 'pointer' }}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Product Name *</label>
            <input id="input-name" className="form-input" name="name" placeholder="e.g. Air Max 90"
              value={form.name} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <input id="input-desc" className="form-input" name="description" placeholder="Short description (optional)"
              value={form.description} onChange={handleChange} />
          </div>

          <div className="modal-form-row">
            <div className="form-group">
              <label className="form-label">Price (₹) *</label>
              <input id="input-price" className="form-input" name="price" type="number" min="0" step="0.01"
                placeholder="0.00" value={form.price} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Total Stock *</label>
              <input id="input-stock" className="form-input" name="totalStock" type="number" min="0"
                placeholder="0" value={form.totalStock} onChange={handleChange} required />
            </div>
          </div>

          <div className="modal-form-row">
            <div className="form-group">
              <label className="form-label">Buffer Stock</label>
              <input id="input-buffer" className="form-input" name="bufferStock" type="number" min="0"
                placeholder="0" value={form.bufferStock} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Low Stock Threshold</label>
              <input id="input-threshold" className="form-input" name="lowStockThreshold" type="number" min="0"
                placeholder="10" value={form.lowStockThreshold} onChange={handleChange} />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button id="btn-add-product" type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? '⏳ Adding...' : '✨ Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
