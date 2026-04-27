export default function StockBadge({ stock, threshold }) {
  if (stock === 0) return <span className="stock-badge out">Out of Stock</span>;
  if (stock <= threshold) return <span className="stock-badge low">{stock} units — Low</span>;
  return <span className="stock-badge healthy">{stock} units</span>;
}
