const express = require('express');
const { authenticate, requireOwnerOrAdmin, prisma } = require('../middleware/auth');
const BookingService = require('../services/bookingService');

const router = express.Router();

// POST /api/bookings — Create a booking
router.post('/', authenticate, async (req, res) => {
    try {
        const result = await BookingService.createBooking(req.user.id, req.body);
        if (result.status === 'WAITLIST') {
            return res.status(202).json({
                success: true,
                status: 'WAITLIST',
                message: `Slot is fully booked. You are #${result.waitlistEntry.position} on the waitlist.`,
                waitlistEntry: result.waitlistEntry
            });
        }
        res.json({ success: true, booking: result.booking });
    } catch (error) {
        console.error('Create booking error:', error.message);
        if (error.message.includes('conflicts')) return res.status(409).json({ error: error.message });
        if (error.message.includes('privileges')) return res.status(403).json({ error: error.message });
        if (error.message.includes('not found')) return res.status(404).json({ error: error.message });
        if (error.message.includes('End time')) return res.status(400).json({ error: error.message });
        res.status(500).json({ error: 'Failed to create booking' });
    }
});

// GET /api/bookings/my — Current user's bookings
router.get('/my', authenticate, async (req, res) => {
    try {
        const bookings = await prisma.booking.findMany({
            where: { userId: req.user.id },
            include: { resource: true },
            orderBy: { startTime: 'desc' },
        });
        res.json({ success: true, data: bookings });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch bookings' });
    }
});

// PUT /api/bookings/:id — Modify booking
router.put('/:id', authenticate, async (req, res) => {
    try {
        const booking = await BookingService.updateBooking(parseInt(req.params.id), req.user.id, req.user.role, req.body);
        res.json({ success: true, booking });
    } catch (error) {
        console.error('Modify booking error:', error.message);
        if (error.message.includes('Not your booking')) return res.status(403).json({ error: error.message });
        if (error.message.includes('not found')) return res.status(404).json({ error: error.message });
        if (error.message.includes('conflicts')) return res.status(409).json({ error: error.message });
        if (error.message.includes('less than 2 hours')) return res.status(400).json({ error: error.message });
        res.status(500).json({ error: 'Failed to modify booking' });
    }
});

// PUT /api/bookings/:id/cancel — Cancel booking
router.put('/:id/cancel', authenticate, async (req, res) => {
    try {
        const booking = await BookingService.cancelBooking(parseInt(req.params.id), req.user.id, req.user.role);
        res.json({ success: true, booking });
    } catch (error) {
        console.error('Cancel booking error:', error.message);
        if (error.message.includes('Not your booking')) return res.status(403).json({ error: error.message });
        if (error.message.includes('not found')) return res.status(404).json({ error: error.message });
        if (error.message.includes('already cancelled')) return res.status(400).json({ error: error.message });
        if (error.message.includes('less than 1 hour')) return res.status(400).json({ error: error.message });
        res.status(500).json({ error: 'Failed to cancel booking' });
    }
});

// POST /api/bookings/:id/checkin — Mark check-in
router.post('/:id/checkin', authenticate, async (req, res) => {
    try {
        const booking = await BookingService.checkIn(parseInt(req.params.id), req.user.id, req.user.role);
        res.json({ success: true, booking });
    } catch (error) {
        console.error('Check-in error:', error.message);
        if (error.message.includes('Not your booking')) return res.status(403).json({ error: error.message });
        if (error.message.includes('not found')) return res.status(404).json({ error: error.message });
        if (error.message.includes('confirmed bookings')) return res.status(400).json({ error: error.message });
        res.status(500).json({ error: 'Failed to check in' });
    }
});

module.exports = router;

