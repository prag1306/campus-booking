const { prisma } = require('../middleware/auth');

/**
 * Generate 30-min slots for a resource on a specific date
 * @param {number} resourceId
 * @param {string} dateStr (YYYY-MM-DD)
 */
async function getResourceAvailability(resourceId, dateStr) {
    const resource = await prisma.resource.findUnique({ where: { id: resourceId } });
    if (!resource) throw new Error('Resource not found');

    const dayStart = new Date(dateStr + 'T00:00:00');
    const dayEnd = new Date(dateStr + 'T23:59:59');

    // Get all active bookings for this resource on this day
    const bookings = await prisma.booking.findMany({
        where: {
            resourceId,
            status: { in: ['CONFIRMED', 'PENDING'] },
            startTime: { lt: dayEnd },
            endTime: { gt: dayStart },
        },
        orderBy: { startTime: 'asc' },
    });

    // Generate 30-min slots from 8:00 to 22:00
    const slots = [];
    for (let hour = 8; hour < 22; hour++) {
        for (let min = 0; min < 60; min += 30) {
            const slotStart = new Date(dateStr + `T${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}:00`);
            const slotEnd = new Date(slotStart.getTime() + 30 * 60 * 1000);

            const conflictingBookings = bookings.filter(
                b => new Date(b.startTime) < slotEnd && new Date(b.endTime) > slotStart
            );

            const numBooked = conflictingBookings.length;
            const spotsAvailable = Math.max(0, resource.capacity - numBooked);
            const isFull = spotsAvailable === 0;

            slots.push({
                startTime: slotStart.toISOString(),
                endTime: slotEnd.toISOString(),
                label: `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
                status: isFull ? 'FULL' : 'FREE',
                spotsAvailable,
                capacityTotal: resource.capacity,
                numBooked,
                bookingId: conflictingBookings.length > 0 ? conflictingBookings[0].id : null,
            });
        }
    }

    return {
        resource: { name: resource.name, capacity: resource.capacity },
        slots
    };
}

module.exports = { getResourceAvailability };
