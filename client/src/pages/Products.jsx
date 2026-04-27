import { useEffect, useState, useCallback } from 'react';
import api from '../api/axios';
import { useSocket } from '../context/SocketContext';
import Sidebar from '../components/Sidebar';
import StockBadge from '../components/StockBadge';
import AddProductModal from '../components/AddProductModal';
import EditStockModal from '../components/EditStockModal';
import toast from 'react-hot-toast';

export default function Products() {
  const { stockEvents } = useSocket();
  const [products, setProducts] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editProduct, setEditProduct] = useState(null);

  const fetchProducts = useCallback(async () => {
    try {
      const res = await api.get('/products');
      setProducts(res.data.products);
      setFiltered(res.data.products);
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  // Refresh on socket stock events
  useEffect(() => {
    if (stockEvents.length > 0) fetchProducts();
  }, [stockEvents, fetchProducts]);

  // Search filter
  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(products.filter(
      (p) => p.sku.toLowerCase().includes(q) || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    ));
  }, [search, products]);

  const handleDelete = async (sku) => {
    if (!confirm(`Delete ${sku}? This cannot be undone.`)) return;
    try {
      await api.delete(`/products/${sku}`);
      toast.success(`🗑️ ${sku} deleted`);
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="page-wrapper">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Products</h1>
            <p className="page-subtitle">{products.length} SKUs in your catalog</p>
          </div>
          <button id="btn-add-product-open" className="btn btn-primary" onClick={() => setShowAdd(true)}>
            ✨ Add Product
          </button>
        </div>

        <div className="table-container">
          <div className="table-header">
            <div className="table-title">All Products</div>
            <div className="table-actions">
              <input
                id="search-products"
                className="search-input"
                placeholder="🔍 Search SKU, name, category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>⏳ Loading products...</div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📦</div>
              <div className="empty-state-text">
                {search ? 'No products match your search' : 'No products yet. Click "Add Product" to get started.'}
              </div>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Buffer</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p._id}>
                    <td><span className="sku-badge">{p.sku}</span></td>
                    <td style={{ fontWeight: 500 }}>{p.name}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{p.category}</td>
                    <td className="price-text">₹{Number(p.price).toLocaleString('en-IN')}</td>
                    <td style={{ fontWeight: 600 }}>{p.totalStock.toLocaleString()}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{p.bufferStock}</td>
                    <td><StockBadge stock={p.totalStock} threshold={p.lowStockThreshold} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          id={`btn-edit-${p.sku}`}
                          className="btn btn-secondary btn-sm"
                          onClick={() => setEditProduct(p)}
                        >✏️</button>
                        <button
                          id={`btn-delete-${p.sku}`}
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(p.sku)}
                        >🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {showAdd && <AddProductModal onClose={() => setShowAdd(false)} onSuccess={fetchProducts} />}
        {editProduct && <EditStockModal product={editProduct} onClose={() => setEditProduct(null)} onSuccess={fetchProducts} />}
      </main>
    </div>
  );
}
