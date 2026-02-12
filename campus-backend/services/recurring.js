const { prisma } = require('../middleware/auth');

/**
 * Generate individual bookings from a recurring booking pattern
 * Handles: WEEKLY, BIWEEKLY, MONTHLY patterns
 */
async function generateBookingsFromRecurring(recurringBooking) {
    const bookings = [];
    let currentDate = new Date(recurringBooking.startDate);
    const endDate = new Date(recurringBooking.endDate);
    
    // Parse time from startTime/endTime (stored as DateTime but we only care about time)
    const startTime = new Date(recurringBooking.startTime);
    const endTime = new Date(recurringBooking.endTime);
    const startHour = startTime.getHours();
    const startMin = startTime.getMinutes();
    const endHour = endTime.getHours();
    const endMin = endTime.getMinutes();
    
    // Skip to the first occurrence on the correct day of week
    while (currentDate.getDay() !== recurringBooking.recurDay && currentDate <= endDate) {
        currentDate.setDate(currentDate.getDate() + 1);
    }
    
    while (currentDate <= endDate) {
        // Check for conflicts
        const slotStart = new Date(currentDate);
        slotStart.setHours(startHour, startMin, 0, 0);
        
        const slotEnd = new Date(currentDate);
        slotEnd.setHours(endHour, endMin, 0, 0);
        
        const conflict = await prisma.booking.findFirst({
            where: {
                resourceId: recurringBooking.resourceId,
                status: { in: ['CONFIRMED', 'PENDING'] },
                startTime: { lt: slotEnd },
                endTime: { gt: slotStart },
            },
        });
        
        if (!conflict) {
            // Create booking
            const booking = await prisma.booking.create({
                data: {
                    userId: recurringBooking.userId,
                    resourceId: recurringBooking.resourceId,
                    startTime: slotStart,
                    endTime: slotEnd,
                    status: 'CONFIRMED',
                    notes: recurringBooking.notes,
                    recurringBookingId: recurringBooking.id,
                },
            });
            bookings.push(booking);
        }
        
        // Move to next occurrence
        if (recurringBooking.recurrenceType === 'WEEKLY') {
            currentDate.setDate(currentDate.getDate() + 7);
        } else if (recurringBooking.recurrenceType === 'BIWEEKLY') {
            currentDate.setDate(currentDate.getDate() + 14);
        } else if (recurringBooking.recurrenceType === 'MONTHLY') {
            currentDate.setMonth(currentDate.getMonth() + 1);
        }
    }
    
    return bookings;
}

/**
 * Delete all bookings associated with a recurring booking
 */
async function deleteRecurringBookings(recurringBookingId) {
    await prisma.booking.deleteMany({
        where: { recurringBookingId },
    });
}

/**
 * Cancel all future bookings from a recurring pattern
 */
async function cancelFutureRecurringBookings(recurringBookingId, fromDate) {
    await prisma.booking.updateMany({
        where: {
            recurringBookingId,
            startTime: { gte: fromDate },
        },
        data: { status: 'CANCELLED' },
    });
}

module.exports = {
    generateBookingsFromRecurring,
    deleteRecurringBookings,
    cancelFutureRecurringBookings,
};
