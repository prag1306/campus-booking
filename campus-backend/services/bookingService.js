const { prisma } = require('../middleware/auth');
const { sendBookingConfirmation, sendBookingCancellation } = require('./email');
const { isSlotFullyBooked, addToWaitlist, promoteFromWaitlist } = require('./waitlist');
const { generateQRCode } = require('./qrcode');

class BookingService {
    async createBooking(userId, { resourceId, startTime, endTime, notes }) {
        // Check if user is banned
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (user.isBanned) {
            throw new Error('Your booking privileges have been suspended due to no-show violations');
        }

        const resource = await prisma.resource.findUnique({ where: { id: parseInt(resourceId) } });
        if (!resource) throw new Error('Resource not found');

        const start = new Date(startTime);
        const end = new Date(endTime);

        if (end <= start) {
            throw new Error('End time must be after start time');
        }

        // Conflict check
        const conflict = await prisma.booking.findFirst({
            where: {
                resourceId: parseInt(resourceId),
                status: { in: ['CONFIRMED', 'PENDING'] },
                startTime: { lt: end },
                endTime: { gt: start },
            },
        });

        if (conflict) {
            const isFull = await isSlotFullyBooked(parseInt(resourceId), start, end);
            if (isFull) {
                // Add to waitlist
                const waitlistEntry = await addToWaitlist(userId, parseInt(resourceId), start, end);
                return { status: 'WAITLIST', waitlistEntry };
            }
            throw new Error('Time slot conflicts with an existing booking');
        }

        // Determine status
        let status = 'CONFIRMED';
        if (resource.requiresApproval && user.role === 'student') {
            status = 'PENDING';
        }

        const booking = await prisma.booking.create({
            data: {
                userId,
                resourceId: parseInt(resourceId),
                startTime: start,
                endTime: end,
                status,
                notes: notes || '',
            },
            include: { resource: true, user: true },
        });

        // Generate QR code
        try {
            await generateQRCode(booking);
        } catch (qrError) {
            console.error('Failed to generate QR code:', qrError);
        }

        // Send confirmation
        sendBookingConfirmation(user, booking, resource).catch(() => { });

        return { status: 'CREATED', booking };
    }

    async getUserBookings(userId) {
        return prisma.booking.findMany({
            where: { userId },
            include: { resource: true },
            orderBy: { startTime: 'desc' },
        });
    }

    async updateBooking(bookingId, userId, userRole, { startTime, endTime, notes }) {
        const booking = await prisma.booking.findUnique({
            where: { id: bookingId },
            include: { resource: true },
        });

        if (!booking) throw new Error('Booking not found');
        if (booking.userId !== userId && userRole !== 'admin') {
            throw new Error('Not your booking');
        }

        const hoursUntilStart = (new Date(booking.startTime) - new Date()) / (1000 * 60 * 60);
        if (hoursUntilStart < 2 && userRole !== 'admin') {
            throw new Error('Cannot modify booking less than 2 hours before start');
        }

        const newStart = startTime ? new Date(startTime) : booking.startTime;
        const newEnd = endTime ? new Date(endTime) : booking.endTime;

        if (startTime || endTime) {
            const conflict = await prisma.booking.findFirst({
                where: {
                    id: { not: booking.id },
                    resourceId: booking.resourceId,
                    status: { in: ['CONFIRMED', 'PENDING'] },
                    startTime: { lt: newEnd },
                    endTime: { gt: newStart },
                },
            });
            if (conflict) {
                throw new Error('New time conflicts with another booking');
            }
        }

        return prisma.booking.update({
            where: { id: booking.id },
            data: {
                ...(startTime && { startTime: newStart }),
                ...(endTime && { endTime: newEnd }),
                ...(notes !== undefined && { notes }),
            },
            include: { resource: true },
        });
    }

    async cancelBooking(bookingId, userId, userRole) {
        const booking = await prisma.booking.findUnique({
            where: { id: bookingId },
            include: { user: true, resource: true },
        });

        if (!booking) throw new Error('Booking not found');
        if (booking.userId !== userId && userRole !== 'admin') {
            throw new Error('Not your booking');
        }
        if (booking.status === 'CANCELLED') {
            throw new Error('Booking already cancelled');
        }

        const hoursUntilStart = (new Date(booking.startTime) - new Date()) / (1000 * 60 * 60);
        if (hoursUntilStart < 1 && userRole !== 'admin') {
            throw new Error('Cannot cancel booking less than 1 hour before start');
        }

        const updated = await prisma.booking.update({
            where: { id: booking.id },
            data: { status: 'CANCELLED' },
            include: { resource: true },
        });

        sendBookingCancellation(booking.user, updated).catch(() => { });

        // Try to promote from waitlist
        try {
            await promoteFromWaitlist(booking.resourceId, booking.startTime, booking.endTime);
        } catch (error) {
            console.error('Waitlist promotion error:', error);
        }

        return updated;
    }

    async checkIn(bookingId, userId, userRole) {
        const booking = await prisma.booking.findUnique({
            where: { id: bookingId },
        });

        if (!booking) throw new Error('Booking not found');
        if (booking.userId !== userId && userRole !== 'admin') {
            throw new Error('Not your booking');
        }
        if (booking.status !== 'CONFIRMED') {
            throw new Error('Can only check in to confirmed bookings');
        }

        return prisma.booking.update({
            where: { id: booking.id },
            data: { checkedIn: true },
            include: { resource: true },
        });
    }
}

module.exports = new BookingService();
