const express = require('express');
const { authenticate, prisma, requireOwnerOrAdmin } = require('../middleware/auth');
const { isSlotFullyBooked, addToWaitlist, getWaitlist, removeFromWaitlist, getUserWaitlist, promoteFromWaitlist } = require('../services/waitlist');

const router = express.Router();

// POST /api/waitlist — Add user to waitlist for a slot
router.post('/', authenticate, async (req, res) => {
    try {
        const { resourceId, startTime, endTime } = req.body;
        const userId = req.user.id;

        if (!resourceId || !startTime || !endTime) {
            return res.status(400).json({ error: 'resourceId, startTime, and endTime are required' });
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

        const start = new Date(startTime);
        const end = new Date(endTime);

        // Check if user already has a confirmed booking for this slot
        const existingBooking = await prisma.booking.findFirst({
            where: {
                userId,
                resourceId: parseInt(resourceId),
                status: 'CONFIRMED',
                startTime: { lt: end },
                endTime: { gt: start },
            },
        });

        if (existingBooking) {
            return res.status(409).json({ error: 'You already have a confirmed booking for this time slot' });
        }

        // Check if user already on waitlist for this slot
        const existingWaitlist = await prisma.waitlist.findFirst({
            where: {
                userId,
                resourceId: parseInt(resourceId),
                startTime: start,
                endTime: end,
            },
        });

        if (existingWaitlist) {
            return res.status(409).json({ error: 'You are already on the waitlist for this slot', position: existingWaitlist.position });
        }

        // Check if slot is actually full
        const isFull = await isSlotFullyBooked(parseInt(resourceId), start, end);
        if (!isFull) {
            return res.status(400).json({ error: 'This slot is not fully booked yet. Try booking directly.' });
        }

        // Add to waitlist
        const waitlistEntry = await addToWaitlist(userId, parseInt(resourceId), start, end);

        res.json({
            success: true,
            waitlistEntry,
            message: `You are #${waitlistEntry.position} on the waitlist`
        });
    } catch (error) {
        console.error('Waitlist join error:', error.message);
        res.status(500).json({ error: 'Failed to join waitlist' });
    }
});

// GET /api/waitlist/my — Get current user's waitlist entries
router.get('/my', authenticate, async (req, res) => {
    try {
        const waitlist = await getUserWaitlist(req.user.id);
        res.json({ success: true, data: waitlist });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch waitlist' });
    }
});

// GET /api/waitlist/resource/:resourceId?start=&end= — Get waitlist for a specific slot
router.get('/slot/:resourceId', async (req, res) => {
    try {
        const { start, end } = req.query;

        if (!start || !end) {
            return res.status(400).json({ error: 'start and end query params required (ISO datetime)' });
        }

        const waitlist = await getWaitlist(parseInt(req.params.resourceId), start, end);
        res.json({ success: true, data: waitlist });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch waitlist' });
    }
});

// DELETE /api/waitlist/:id — Remove user from waitlist
router.delete('/:id', authenticate, async (req, res) => {
    try {
        const waitlistEntry = await prisma.waitlist.findUnique({
            where: { id: parseInt(req.params.id) },
        });

        if (!waitlistEntry) {
            return res.status(404).json({ error: 'Waitlist entry not found' });
        }

        if (!requireOwnerOrAdmin(waitlistEntry.userId, req.user)) {
            return res.status(403).json({ error: 'Not your waitlist entry' });
        }

        await removeFromWaitlist(parseInt(req.params.id));

        res.json({ success: true, message: 'Removed from waitlist' });
    } catch (error) {
        console.error('Waitlist remove error:', error.message);
        res.status(500).json({ error: 'Failed to remove from waitlist' });
    }
});

// POST /api/waitlist/:id/accept — Admin: Offer slot to waitlisted user
// This creates a confirmed booking for the next person in line
router.post('/:id/accept', authenticate, async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'faculty') {
            return res.status(403).json({ error: 'Only admins and faculty can accept waitlist users' });
        }

        const waitlistEntry = await prisma.waitlist.findUnique({
            where: { id: parseInt(req.params.id) },
            include: { resource: true, user: true },
        });

        if (!waitlistEntry) {
            return res.status(404).json({ error: 'Waitlist entry not found' });
        }

        // Create confirmed booking
        const booking = await prisma.booking.create({
            data: {
                userId: waitlistEntry.userId,
                resourceId: waitlistEntry.resourceId,
                startTime: waitlistEntry.startTime,
                endTime: waitlistEntry.endTime,
                status: 'CONFIRMED',
                notes: 'Promoted from waitlist',
            },
            include: { resource: true },
        });

        // Remove from waitlist
        await removeFromWaitlist(waitlistEntry.id);

        res.json({ success: true, booking });
    } catch (error) {
        console.error('Waitlist accept error:', error.message);
        res.status(500).json({ error: 'Failed to accept waitlist entry' });
    }
});

// POST /api/waitlist/auto-promote?resourceId=&start=&end= — Auto-promote from waitlist when a booking is cancelled
router.post('/auto-promote', authenticate, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only admins can trigger auto-promotion' });
        }

        const { resourceId, start, end } = req.query;

        if (!resourceId || !start || !end) {
            return res.status(400).json({ error: 'resourceId, start, and end query params required' });
        }

        const booking = await promoteFromWaitlist(parseInt(resourceId), start, end);

        if (!booking) {
            return res.status(200).json({ success: true, message: 'No waitlist entries to promote' });
        }

        res.json({ success: true, message: 'User promoted from waitlist', booking });
    } catch (error) {
        console.error('Waitlist promote error:', error.message);
        res.status(500).json({ error: 'Failed to promote from waitlist' });
    }
});

module.exports = router;
