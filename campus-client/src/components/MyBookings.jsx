import { useState, useEffect } from 'react';
import api from '../api';

export default function MyBookings() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('ALL');
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({ startTime: '', endTime: '', notes: '' });
    const [qrModal, setQrModal] = useState({ open: false, qrCode: null, bookingId: null });

    const fetchBookings = async () => {
        setLoading(true);
        try {
            const res = await api.get('/bookings/my');
            setBookings(res.data.data);
        } catch {
            setBookings([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchBookings(); }, []);

    const handleCancel = async (id) => {
        if (!confirm('Are you sure you want to cancel this booking?')) return;
        try {
            await api.put(`/bookings/${id}/cancel`);
            fetchBookings();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to cancel');
        }
    };

    const handleCheckIn = async (id) => {
        try {
            await api.post(`/bookings/${id}/checkin`);
            fetchBookings();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to check in');
        }
    };

    const handleShowQRCode = async (bookingId) => {
        try {
            const res = await api.get(`/qrcode/booking/${bookingId}`);
            setQrModal({ open: true, qrCode: res.data.qrCode, bookingId });
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to load QR code');
        }
    };

    const handleDownloadQRCode = () => {
        if (!qrModal.qrCode) return;
        const link = document.createElement('a');
        link.href = qrModal.qrCode.qrData;
        link.download = `booking-${qrModal.bookingId}-qr.png`;
        link.click();
    };

    const handleEdit = (booking) => {
        setEditingId(booking.id);
        setEditForm({
            startTime: new Date(booking.startTime).toISOString().slice(0, 16),
            endTime: new Date(booking.endTime).toISOString().slice(0, 16),
            notes: booking.notes,
        });
    };

    const handleSaveEdit = async () => {
        try {
            await api.put(`/bookings/${editingId}`, {
                startTime: new Date(editForm.startTime).toISOString(),
                endTime: new Date(editForm.endTime).toISOString(),
                notes: editForm.notes,
            });
            setEditingId(null);
            fetchBookings();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to modify');
        }
    };

    const filtered = filter === 'ALL' ? bookings : bookings.filter(b => b.status === filter);
    const statusCounts = {};
    bookings.forEach(b => { statusCounts[b.status] = (statusCounts[b.status] || 0) + 1; });

    const canModify = (b) => {
        if (['CANCELLED', 'REJECTED', 'NO_SHOW'].includes(b.status)) return false;
        const hoursUntil = (new Date(b.startTime) - new Date()) / (1000 * 60 * 60);
        return hoursUntil > 2;
    };

    const canCancel = (b) => {
        if (['CANCELLED', 'REJECTED', 'NO_SHOW'].includes(b.status)) return false;
        const hoursUntil = (new Date(b.startTime) - new Date()) / (1000 * 60 * 60);
        return hoursUntil > 1;
    };

    const canCheckIn = (b) => {
        if (b.status !== 'CONFIRMED' || b.checkedIn) return false;
        const now = new Date();
        const start = new Date(b.startTime);
        const end = new Date(b.endTime);
        return now >= new Date(start.getTime() - 15 * 60 * 1000) && now <= end;
    };

    if (loading) return <div className="loading-spinner">Loading bookings...</div>;

    return (
        <div className="my-bookings-page">
            <h1>📋 My Bookings</h1>

            <div className="filter-bar">
                {['ALL', 'CONFIRMED', 'PENDING', 'WAITLIST', 'CANCELLED', 'NO_SHOW'].map(s => (
                    <button id={`btn-filter-${s.toLowerCase()}`} key={s} className={`filter-btn ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
                        {s} {s !== 'ALL' && statusCounts[s] ? `(${statusCounts[s]})` : s === 'ALL' ? `(${bookings.length})` : ''}
                    </button>
                ))}
            </div>

            {filtered.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">📭</div>
                    <p>No bookings found</p>
                </div>
            ) : (
                <div className="bookings-list">
                    {filtered.map(b => (
                        <div key={b.id} className={`booking-card status-border-${b.status.toLowerCase()}`}>
                            {editingId === b.id ? (
                                <div className="booking-edit-form">
                                    <h3>✏️ Modify Booking — {b.resource.name}</h3>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label>Start Time</label>
                                            <input id="input-edit-start" type="datetime-local" value={editForm.startTime} onChange={e => setEditForm({ ...editForm, startTime: e.target.value })} />
                                        </div>
                                        <div className="form-group">
                                            <label>End Time</label>
                                            <input id="input-edit-end" type="datetime-local" value={editForm.endTime} onChange={e => setEditForm({ ...editForm, endTime: e.target.value })} />
                                        </div>
                                    </div>
                                    <div className="form-group">
                                        <label>Notes</label>
                                        <input id="input-edit-notes" type="text" value={editForm.notes} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
                                    </div>
                                    <div className="booking-actions">
                                        <button id="btn-save-edit" className="btn-primary" onClick={handleSaveEdit}>Save Changes</button>
                                        <button id="btn-cancel-edit" className="btn-secondary" onClick={() => setEditingId(null)}>Cancel</button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className="booking-card-header">
                                        <h3>{b.resource.name}</h3>
                                        <span className={`status-badge status-${b.status.toLowerCase()}`}>{b.status}</span>
                                    </div>
                                    <div className="booking-card-details">
                                        <div>📅 {new Date(b.startTime).toLocaleDateString()}</div>
                                        <div>🕐 {new Date(b.startTime).toLocaleTimeString()} — {new Date(b.endTime).toLocaleTimeString()}</div>
                                        <div>📍 {b.resource.location || 'Campus'}</div>
                                        {b.notes && <div>📝 {b.notes}</div>}
                                        {b.checkedIn && <div className="checked-in-badge">✅ Checked In</div>}
                                    </div>
                                    <div className="booking-actions">
                                        {b.status === 'CONFIRMED' && <button id={`btn-qr-${b.id}`} className="btn-qr" onClick={() => handleShowQRCode(b.id)}>📱 QR Code</button>}
                                        {canCheckIn(b) && <button id={`btn-checkin-${b.id}`} className="btn-checkin" onClick={() => handleCheckIn(b.id)}>📍 Check In</button>}
                                        {canModify(b) && <button id={`btn-modify-${b.id}`} className="btn-secondary" onClick={() => handleEdit(b)}>✏️ Modify</button>}
                                        {canCancel(b) && <button id={`btn-cancel-${b.id}`} className="btn-danger" onClick={() => handleCancel(b.id)}>❌ Cancel</button>}
                                    </div>
                                </>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {qrModal.open && (
                <div className="modal-overlay" onClick={() => setQrModal({ open: false, qrCode: null, bookingId: null })}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <h2>📱 QR Code Check-In</h2>
                        <p className="qr-modal-subtitle">Scan this QR code at the facility to check in</p>
                        {qrModal.qrCode && (
                            <div className="qr-image-container">
                                <img
                                    src={qrModal.qrCode.qrData}
                                    alt="QR Code"
                                    className="qr-image"
                                />
                            </div>
                        )}
                        <div className="qr-modal-actions">
                            <button id="btn-download-qr" className="btn-download" onClick={handleDownloadQRCode}>⬇️ Download QR</button>
                            <button id="btn-close-qr" className="btn-secondary" onClick={() => setQrModal({ open: false, qrCode: null, bookingId: null })}>Close</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
