const { authenticate, prisma, requireOwnerOrAdmin } = require('../middleware/auth');
const { generateBookingsFromRecurring, cancelFutureRecurringBookings } = require('../services/recurring');
const express = require('express');

const router = express.Router();

// POST /api/recurring — Create a recurring booking
router.post('/', authenticate, async (req, res) => {
    try {
        const { resourceId, startTime, endTime, recurrenceType, startDate, endDate, recurDay, notes } = req.body;
        const userId = req.user.id;

        // Validate required fields
        if (!resourceId || !startTime || !endTime || !recurrenceType || !startDate || !endDate || recurDay === undefined) {
            return res.status(400).json({
                error: 'resourceId, startTime, endTime, recurrenceType, startDate, endDate, and recurDay are required'
            });
        }

        // Validate recurrence type
        if (!['WEEKLY', 'BIWEEKLY', 'MONTHLY'].includes(recurrenceType)) {
            return res.status(400).json({ error: 'Invalid recurrence type' });
        }

        // Check if user is banned
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (user.isBanned) {
            return res.status(403).json({ error: 'Your booking privileges have been suspended' });
        }

        // Verify resource exists
        const resource = await prisma.resource.findUnique({ where: { id: parseInt(resourceId) } });
        if (!resource) {
            return res.status(404).json({ error: 'Resource not found' });
        }

        // Validate date ranges
        const start = new Date(startDate);
        const end = new Date(endDate);
        if (end <= start) {
            return res.status(400).json({ error: 'End date must be after start date' });
        }

        // Create recurring booking record
        const recurringBooking = await prisma.recurringBooking.create({
            data: {
                userId,
                resourceId: parseInt(resourceId),
                startTime: new Date(startTime),
                endTime: new Date(endTime),
                recurrenceType,
                recurDay: parseInt(recurDay),
                startDate: start,
                endDate: end,
                notes: notes || '',
            },
            include: { resource: true, user: true },
        });

        // Generate individual bookings
        let bookings = [];
        try {
            bookings = await generateBookingsFromRecurring(recurringBooking);
        } catch (error) {
            // If booking generation fails, delete the recurring booking
            await prisma.recurringBooking.delete({ where: { id: recurringBooking.id } });
            console.error('Generate recurring error:', error.message);
            return res.status(400).json({ error: 'Failed to generate bookings' });
        }

        res.json({
            success: true,
            recurringBooking,
            generatedBookings: bookings.length,
            bookings: bookings.slice(0, 5), // Return first 5 bookings as preview
        });
    } catch (error) {
        console.error('Create recurring error:', error.message);
        res.status(500).json({ error: 'Failed to create recurring booking' });
    }
});

// GET /api/recurring/my — Get current user's recurring bookings
router.get('/my', authenticate, async (req, res) => {
    try {
        const recurringBookings = await prisma.recurringBooking.findMany({
            where: { userId: req.user.id },
            include: {
                resource: true,
                bookings: {
                    where: { startTime: { gte: new Date() } },
                    orderBy: { startTime: 'asc' },
                    take: 5, // Show next 5 bookings
                }
            },
            orderBy: { startDate: 'desc' },
        });

        res.json({ success: true, data: recurringBookings });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch recurring bookings' });
    }
});

// GET /api/recurring/:id — Get specific recurring booking
router.get('/:id', authenticate, async (req, res) => {
    try {
        const recurringBooking = await prisma.recurringBooking.findUnique({
            where: { id: parseInt(req.params.id) },
            include: {
                resource: true,
                bookings: { orderBy: { startTime: 'asc' } }
            },
        });

        if (!recurringBooking) {
            return res.status(404).json({ error: 'Recurring booking not found' });
        }

        if (!requireOwnerOrAdmin(recurringBooking.userId, req.user)) {
            return res.status(403).json({ error: 'Not your recurring booking' });
        }

        res.json({ success: true, data: recurringBooking });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch recurring booking' });
    }
});

// PUT /api/recurring/:id — Update recurring booking (affects future bookings)
router.put('/:id', authenticate, async (req, res) => {
    try {
        const recurringBooking = await prisma.recurringBooking.findUnique({
            where: { id: parseInt(req.params.id) },
        });

        if (!recurringBooking) {
            return res.status(404).json({ error: 'Recurring booking not found' });
        }

        if (!requireOwnerOrAdmin(recurringBooking.userId, req.user)) {
            return res.status(403).json({ error: 'Not your recurring booking' });
        }

        const { endDate, notes } = req.body;

        const updated = await prisma.recurringBooking.update({
            where: { id: recurringBooking.id },
            data: {
                ...(endDate && { endDate: new Date(endDate) }),
                ...(notes !== undefined && { notes }),
            },
            include: { resource: true, bookings: true },
        });

        res.json({ success: true, recurringBooking: updated });
    } catch (error) {
        console.error('Update recurring error:', error.message);
        res.status(500).json({ error: 'Failed to update recurring booking' });
    }
});

// DELETE /api/recurring/:id — Delete recurring booking and all associated bookings
router.delete('/:id', authenticate, async (req, res) => {
    try {
        const recurringBooking = await prisma.recurringBooking.findUnique({
            where: { id: parseInt(req.params.id) },
        });

        if (!recurringBooking) {
            return res.status(404).json({ error: 'Recurring booking not found' });
        }

        if (!requireOwnerOrAdmin(recurringBooking.userId, req.user)) {
            return res.status(403).json({ error: 'Not your recurring booking' });
        }

        // Delete all bookings created from this recurring pattern
        await prisma.booking.deleteMany({
            where: { recurringBookingId: recurringBooking.id },
        });

        // Delete the recurring booking
        await prisma.recurringBooking.delete({
            where: { id: recurringBooking.id },
        });

        res.json({ success: true, message: 'Recurring booking deleted' });
    } catch (error) {
        console.error('Delete recurring error:', error.message);
        res.status(500).json({ error: 'Failed to delete recurring booking' });
    }
});

// PUT /api/recurring/:id/cancel-future — Cancel all future bookings from this pattern
router.put('/:id/cancel-future', authenticate, async (req, res) => {
    try {
        const { fromDate } = req.body;
        if (!fromDate) {
            return res.status(400).json({ error: 'fromDate is required' });
        }

        const recurringBooking = await prisma.recurringBooking.findUnique({
            where: { id: parseInt(req.params.id) },
        });

        if (!recurringBooking) {
            return res.status(404).json({ error: 'Recurring booking not found' });
        }

        if (recurringBooking.userId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Not your recurring booking' });
        }

        const fromTime = new Date(fromDate);

        const updated = await prisma.booking.updateMany({
            where: {
                recurringBookingId: recurringBooking.id,
                startTime: { gte: fromTime },
            },
            data: { status: 'CANCELLED' },
        });

        res.json({ success: true, cancelledCount: updated.count });
    } catch (error) {
        console.error('Cancel future bookings error:', error.message);
        res.status(500).json({ error: 'Failed to cancel future bookings' });
    }
});

module.exports = router;
