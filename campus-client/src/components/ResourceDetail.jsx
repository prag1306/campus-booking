import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import AvailabilityCalendar from './AvailabilityCalendar';

export default function ResourceDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [resource, setResource] = useState(null);
    const [showBooking, setShowBooking] = useState(false);
    const [selectedDate, setSelectedDate] = useState(today());
    const [selectedSlots, setSelectedSlots] = useState([]);
    const [notes, setNotes] = useState('');
    const [bookingResult, setBookingResult] = useState(null);
    const [loading, setLoading] = useState(false);

    function today() {
        return new Date().toISOString().split('T')[0];
    }

    useEffect(() => {
        api.get(`/resources/${id}`).then(res => setResource(res.data.data)).catch(() => navigate('/'));
    }, [id, navigate]);

    const handleBook = async () => {
        if (selectedSlots.length === 0) return alert('Select at least one time slot');
        if (!user) return navigate('/auth');

        const sorted = [...selectedSlots].sort();
        const startTime = sorted[0];
        const lastSlot = sorted[sorted.length - 1];
        const endTime = new Date(new Date(lastSlot).getTime() + 30 * 60 * 1000).toISOString();

        setLoading(true);
        try {
            const res = await api.post('/bookings', {
                resourceId: parseInt(id),
                startTime,
                endTime,
                notes,
            });
            setBookingResult({
                ...res.data.booking,
                status: res.status === 202 ? 'WAITLIST' : (res.data.booking?.status || 'CONFIRMED')
            });
            setShowBooking(false);
            setSelectedSlots([]);
        } catch (err) {
            alert(err.response?.data?.error || 'Booking failed');
        } finally {
            setLoading(false);
        }
    };

    if (!resource) return <div className="loading-spinner">Loading...</div>;

    return (
        <div className="detail-page">
            {bookingResult && (
                <div className="success-overlay" onClick={() => setBookingResult(null)}>
                    <div className="success-box" onClick={e => e.stopPropagation()}>
                        <div className="success-icon">
                            {bookingResult.status === 'WAITLIST' ? '⏳' : bookingResult.status === 'PENDING' ? '⏳' : '✅'}
                        </div>
                        <h2>
                            {bookingResult.status === 'WAITLIST'
                                ? 'Added to Waitlist'
                                : bookingResult.status === 'PENDING'
                                    ? 'Booking Submitted'
                                    : 'Booking Confirmed!'}
                        </h2>
                        <p>
                            {bookingResult.status === 'WAITLIST'
                                ? 'This slot is full. You have been added to the waitlist. You will be notified if a spot becomes available.'
                                : bookingResult.status === 'PENDING'
                                    ? 'Your booking is awaiting admin approval.'
                                    : `You're all set! Your booking for ${resource.name} is confirmed.`}
                        </p>
                        <div className="booking-summary">
                            <div><strong>Resource:</strong> {resource.name}</div>
                            <div><strong>Date:</strong> {new Date(bookingResult.startTime).toLocaleDateString()}</div>
                            <div><strong>Time:</strong> {new Date(bookingResult.startTime).toLocaleTimeString()} — {new Date(bookingResult.endTime).toLocaleTimeString()}</div>
                            <div><strong>Status:</strong> <span className={`status-badge status-${bookingResult.status.toLowerCase()}`}>{bookingResult.status}</span></div>
                        </div>
                        <button className="btn-primary" onClick={() => { setBookingResult(null); navigate('/my-bookings'); }}>View My Bookings</button>
                        <button className="btn-secondary" onClick={() => setBookingResult(null)} style={{ marginTop: '10px' }}>Book Another</button>
                    </div>
                </div>
            )}

            <div className="detail-hero">
                <img src={resource.photoUrl || `https://picsum.photos/seed/res${resource.id}/800/400`} alt={resource.name} className="detail-image" />
                <div className="detail-info">
                    <span className="detail-type-badge">{resource.type}</span>
                    {resource.requiresApproval && <span className="card-approval-badge">⏳ Requires Approval</span>}
                    <h1>{resource.name}</h1>
                    <p className="detail-location">📍 {resource.location || 'Campus'}</p>
                    <p className="detail-capacity">👥 Capacity: {resource.capacity} people</p>
                    <p className="detail-desc">{resource.description}</p>
                </div>
            </div>

            {/* Resource Dependencies */}
            {(resource.dependencies?.length > 0 || resource.dependedOnBy?.length > 0) && (
                <div className="dependencies-section">
                    <h2>🔗 Resource Dependencies</h2>
                    {resource.dependencies?.length > 0 && (
                        <div className="deps-group">
                            <h3>This resource requires:</h3>
                            <div className="deps-list">
                                {resource.dependencies.map(dep => (
                                    <a key={dep.id} className={`dep-chip ${dep.isRequired ? 'required' : 'optional'}`} href={`/resource/${dep.dependsOn.id}`}>
                                        <span className="dep-icon">{dep.isRequired ? '🔒' : '💡'}</span>
                                        <span>{dep.dependsOn.name}</span>
                                        <span className="dep-label">{dep.isRequired ? 'Required' : 'Suggested'}</span>
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}
                    {resource.dependedOnBy?.length > 0 && (
                        <div className="deps-group">
                            <h3>Used by:</h3>
                            <div className="deps-list">
                                {resource.dependedOnBy.map(dep => (
                                    <a key={dep.id} className="dep-chip optional" href={`/resource/${dep.resource.id}`}>
                                        <span className="dep-icon">📌</span>
                                        <span>{dep.resource.name}</span>
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
            <div className="detail-calendar-section">
                <h2>📅 Availability Calendar</h2>
                <div className="date-picker-row">
                    <label>Select Date:</label>
                    <input
                        type="date"
                        value={selectedDate}
                        min={today()}
                        onChange={e => { setSelectedDate(e.target.value); setSelectedSlots([]); }}
                    />
                </div>
                <AvailabilityCalendar
                    resourceId={id}
                    date={selectedDate}
                    selectedSlots={selectedSlots}
                    onSlotToggle={(slotTime) => {
                        setSelectedSlots(prev =>
                            prev.includes(slotTime)
                                ? prev.filter(s => s !== slotTime)
                                : [...prev, slotTime]
                        );
                    }}
                />

                {selectedSlots.length > 0 && (
                    <div className="booking-bar">
                        <div className="booking-bar-info">
                            <strong>{selectedSlots.length} slot(s) selected</strong>
                            <span>({selectedSlots.length * 30} minutes)</span>
                        </div>
                        <div className="booking-bar-actions">
                            <input
                                type="text"
                                placeholder="Notes (optional)"
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                                className="booking-notes-input"
                            />
                            <button className="btn-primary" onClick={handleBook} disabled={loading}>
                                {loading ? 'Booking...' : 'Confirm Booking'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
