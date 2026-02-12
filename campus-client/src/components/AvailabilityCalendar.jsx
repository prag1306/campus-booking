import { useState, useEffect } from 'react';
import api from '../api';

export default function AvailabilityCalendar({ resourceId, date, selectedSlots, onSlotToggle }) {
    const [slots, setSlots] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!resourceId || !date) return;
        setLoading(true);
        api.get(`/resources/${resourceId}/availability`, { params: { date } })
            .then(res => setSlots(res.data.slots))
            .catch(() => setSlots([]))
            .finally(() => setLoading(false));
    }, [resourceId, date]);

    if (loading) return <div className="calendar-loading">Loading availability...</div>;

    const morningSlots = slots.filter(s => parseInt(s.label) < 12);
    const afternoonSlots = slots.filter(s => parseInt(s.label) >= 12 && parseInt(s.label) < 17);
    const eveningSlots = slots.filter(s => parseInt(s.label) >= 17);

    const renderSlotGroup = (title, groupSlots) => (
        <div className="slot-group">
            <h4 className="slot-group-title">{title}</h4>
            <div className="slot-grid">
                {groupSlots.map(slot => {
                    const isFree = slot.status === 'FREE';
                    const isFull = slot.status === 'FULL';
                    const isSelected = selectedSlots.includes(slot.startTime);
                    return (
                        <button
                            key={slot.startTime}
                            className={`slot-btn ${isFree ? (isSelected ? 'selected' : 'free') : isFull ? 'full' : 'booked'}`}
                            onClick={() => isFree && onSlotToggle(slot.startTime)}
                            disabled={!isFree}
                            title={
                                isFree
                                    ? `${slot.spotsAvailable} spot(s) available`
                                    : isFull
                                    ? 'Fully booked - join waitlist'
                                    : `${slot.status}`
                            }
                        >
                            <div className="slot-time">{slot.label}</div>
                            <div className="slot-capacity">
                                {isFull ? '⏳' : `${slot.spotsAvailable}/${slot.capacityTotal}`}
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );

    return (
        <div className="availability-calendar">
            <div className="slot-legend">
                <span className="legend-item"><span className="legend-dot free"></span> Available</span>
                <span className="legend-item"><span className="legend-dot selected"></span> Selected</span>
                <span className="legend-item"><span className="legend-dot full"></span> Full (Waitlist)</span>
                <span className="legend-item"><span className="legend-dot booked"></span> Booked</span>
            </div>
            {renderSlotGroup('🌅 Morning (8:00 – 12:00)', morningSlots)}
            {renderSlotGroup('☀️ Afternoon (12:00 – 17:00)', afternoonSlots)}
            {renderSlotGroup('🌙 Evening (17:00 – 22:00)', eveningSlots)}
        </div>
    );
}
