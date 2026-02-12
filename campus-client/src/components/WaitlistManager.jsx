import { useState, useEffect } from 'react';
import api from '../api';

export function WaitlistManager() {
  const [waitlist, setWaitlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  useEffect(() => { loadWaitlist(); }, []);

  const loadWaitlist = async () => {
    setLoading(true);
    try {
      const res = await api.get('/waitlist/my');
      setWaitlist(res.data.data);
    } catch (err) {
      console.error('Failed to load waitlist:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLeave = async (id) => {
    if (!confirm('Leave this waitlist?')) return;
    try {
      await api.delete(`/waitlist/${id}`);
      setMessage({ type: 'success', text: 'Removed from waitlist' });
      loadWaitlist();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to remove from waitlist' });
    }
  };

  if (loading) return <div className="loading-spinner">Loading waitlist...</div>;

  return (
    <div className="waitlist-page">
      <h1>⏳ My Waitlist</h1>
      <p className="page-subtitle">When a booked slot is cancelled, you'll be automatically promoted</p>

      {message && (
        <div className={`alert alert-${message.type}`}>
          {message.type === 'success' ? '✅' : '❌'} {message.text}
        </div>
      )}

      {waitlist.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <p>You're not on any waitlists</p>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            When you try to book a fully booked slot, you'll be offered to join the waitlist.
          </p>
        </div>
      ) : (
        <div className="bookings-list">
          {waitlist.map(entry => (
            <div key={entry.id} className="booking-card status-border-pending">
              <div className="booking-card-header">
                <h3>{entry.resource.name}</h3>
                <span className="status-badge status-pending">#{entry.position} in queue</span>
              </div>
              <div className="booking-card-details">
                <div>📅 {new Date(entry.startTime).toLocaleDateString()}</div>
                <div>🕐 {new Date(entry.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} — {new Date(entry.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                <div>📍 {entry.resource.location || 'Campus'}</div>
              </div>
              <div className="booking-actions">
                <button className="btn-danger" onClick={() => handleLeave(entry.id)}>❌ Leave Waitlist</button>
              </div>
            </div>
          ))}
          <div className="waitlist-info-box">
            💡 <strong>How it works:</strong> When someone cancels their booking, the #1 person on the waitlist is automatically promoted to a confirmed booking and notified via email.
          </div>
        </div>
      )}
    </div>
  );
}
