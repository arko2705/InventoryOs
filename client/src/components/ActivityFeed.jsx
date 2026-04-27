const ACTIVITY_ICONS = {
  purchase: '🛒',
  restock: '📥',
  low_stock_alert: '⚠️',
  out_of_stock: '🚨',
  product_added: '✨',
  product_updated: '✏️',
};

const timeAgo = (date) => {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return new Date(date).toLocaleDateString();
};

export default function ActivityFeed({ activities = [], loading }) {
  return (
    <div className="activity-feed">
      <div className="table-header">
        <div>
          <div className="table-title">Activity Feed</div>
        </div>
        <div className="live-badge">
          <div className="live-pulse" />
          Live
        </div>
      </div>
      <div className="activity-list">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="activity-item">
              <div className="skeleton" style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div className="skeleton" style={{ height: 13, width: '70%', marginBottom: 6 }} />
                <div className="skeleton" style={{ height: 11, width: '35%' }} />
              </div>
            </div>
          ))
        ) : activities.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-text">No activity yet. Start adding products!</div>
          </div>
        ) : (
          activities.map((a) => (
            <div key={a._id} className="activity-item">
              <div className={`activity-icon ${a.type}`}>
                {ACTIVITY_ICONS[a.type] || '📌'}
              </div>
              <div className="activity-content">
                <div className="activity-message">{a.message}</div>
                <div className="activity-time">{timeAgo(a.createdAt)}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
