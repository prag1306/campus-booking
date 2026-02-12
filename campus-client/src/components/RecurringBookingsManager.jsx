import { useState, useEffect } from 'react';
import api from '../api';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function RecurringBookingsManager() {
  const [formData, setFormData] = useState({
    resourceId: '',
    startTime: '08:00',
    endTime: '09:00',
    recurrenceType: 'WEEKLY',
    recurDay: 1,
    startDate: '',
    endDate: '',
    notes: '',
  });
  const [recurringBookings, setRecurringBookings] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [rbRes, resRes] = await Promise.all([
        api.get('/recurring/my'),
        api.get('/resources'),
      ]);
      setRecurringBookings(rbRes.data.data);
      setResources(resRes.data.data);
    } catch (err) {
      console.error('Failed to load data:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await api.post('/recurring', {
        ...formData,
        resourceId: parseInt(formData.resourceId),
        recurDay: parseInt(formData.recurDay),
      });
      setMessage({ type: 'success', text: `Created recurring booking! Generated ${res.data.generatedBookings} individual booking(s).` });
      setFormData({ resourceId: '', startTime: '08:00', endTime: '09:00', recurrenceType: 'WEEKLY', recurDay: 1, startDate: '', endDate: '', notes: '' });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to create recurring booking' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this recurring pattern and ALL its bookings?')) return;
    try {
      await api.delete(`/recurring/${id}`);
      setMessage({ type: 'success', text: 'Recurring booking deleted' });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to delete' });
    }
  };

  const handleCancelFuture = async (id) => {
    if (!confirm('Cancel all FUTURE bookings from this pattern?')) return;
    try {
      const res = await api.put(`/recurring/${id}/cancel-future`, { fromDate: new Date().toISOString() });
      setMessage({ type: 'success', text: `Cancelled ${res.data.cancelledCount} future booking(s)` });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to cancel' });
    }
  };

  return (
    <div className="recurring-page">
      <h1>🔄 Recurring Bookings</h1>
      <p className="page-subtitle">Schedule weekly, bi-weekly, or monthly recurring bookings</p>

      {message && (
        <div className={`alert alert-${message.type}`}>
          {message.type === 'success' ? '✅' : '❌'} {message.text}
        </div>
      )}

      <div className="recurring-form-card">
        <h2>Create Recurring Booking</h2>
        <form onSubmit={handleSubmit} className="recurring-form">
          <div className="form-group">
            <label>Resource</label>
            <select value={formData.resourceId} onChange={e => setFormData({ ...formData, resourceId: e.target.value })} required>
              <option value="">Select a resource...</option>
              {resources.map(r => <option key={r.id} value={r.id}>{r.name} ({r.type})</option>)}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Start Time</label>
              <input type="time" value={formData.startTime} onChange={e => setFormData({ ...formData, startTime: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>End Time</label>
              <input type="time" value={formData.endTime} onChange={e => setFormData({ ...formData, endTime: e.target.value })} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Day of Week</label>
              <select value={formData.recurDay} onChange={e => setFormData({ ...formData, recurDay: e.target.value })}>
                {DAY_NAMES.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Frequency</label>
              <select value={formData.recurrenceType} onChange={e => setFormData({ ...formData, recurrenceType: e.target.value })}>
                <option value="WEEKLY">Weekly</option>
                <option value="BIWEEKLY">Bi-weekly</option>
                <option value="MONTHLY">Monthly</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Start Date</label>
              <input type="date" value={formData.startDate} onChange={e => setFormData({ ...formData, startDate: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>End Date</label>
              <input type="date" value={formData.endDate} onChange={e => setFormData({ ...formData, endDate: e.target.value })} required />
            </div>
          </div>

          <div className="form-group">
            <label>Notes (optional)</label>
            <input type="text" value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} placeholder="e.g., Weekly lab session for CS301" />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Creating...' : '🔄 Create Recurring Booking'}
          </button>
        </form>
      </div>

      <div className="recurring-list-section">
        <h2>Your Recurring Patterns</h2>
        {recurringBookings.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">📭</div><p>No recurring bookings yet</p></div>
        ) : (
          <div className="bookings-list">
            {recurringBookings.map(rb => (
              <div key={rb.id} className="booking-card status-border-confirmed">
                <div className="booking-card-header">
                  <h3>🔄 {rb.resource.name}</h3>
                  <span className="status-badge status-confirmed">{rb.recurrenceType}</span>
                </div>
                <div className="booking-card-details">
                  <div>📅 Every {DAY_NAMES[rb.recurDay]}</div>
                  <div>🕐 {new Date(rb.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} — {new Date(rb.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  <div>📆 {new Date(rb.startDate).toLocaleDateString()} → {new Date(rb.endDate).toLocaleDateString()}</div>
                  <div>📋 {rb.bookings?.length || 0} upcoming booking(s)</div>
                  {rb.notes && <div>📝 {rb.notes}</div>}
                </div>
                <div className="booking-actions">
                  <button className="btn-secondary" onClick={() => handleCancelFuture(rb.id)}>⏹️ Cancel Future</button>
                  <button className="btn-danger" onClick={() => handleDelete(rb.id)}>🗑️ Delete All</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
