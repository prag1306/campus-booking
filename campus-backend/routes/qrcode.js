const express = require('express');
const { authenticate, prisma, requireOwnerOrAdmin } = require('../middleware/auth');
const { generateQRCode, getQRCode, checkInWithQRCode } = require('../services/qrcode');

const router = express.Router();

// POST /api/qrcode/booking/:bookingId/generate — Generate or regenerate QR code
router.post('/booking/:bookingId/generate', authenticate, async (req, res) => {
    try {
        const booking = await prisma.booking.findUnique({
            where: { id: parseInt(req.params.bookingId) },
        });

        if (!booking) {
            return res.status(404).json({ error: 'Booking not found' });
        }

        if (!requireOwnerOrAdmin(booking.userId, req.user)) {
            return res.status(403).json({ error: 'Not your booking' });
        }

        // Check if QR code already exists and delete it
        const existingQr = await prisma.qrCode.findUnique({
            where: { bookingId: booking.id },
        });

        if (existingQr) {
            await prisma.qrCode.delete({ where: { id: existingQr.id } });
        }

        // Generate new QR code
        const qrCode = await generateQRCode(booking);

        res.json({ success: true, qrCode });
    } catch (error) {
        console.error('QR generate error:', error.message);
        res.status(500).json({ error: 'Failed to generate QR code' });
    }
});

// GET /api/qrcode/booking/:bookingId — Get QR code for a booking
router.get('/booking/:bookingId', authenticate, async (req, res) => {
    try {
        const booking = await prisma.booking.findUnique({
            where: { id: parseInt(req.params.bookingId) },
        });

        if (!booking) {
            return res.status(404).json({ error: 'Booking not found' });
        }

        if (!requireOwnerOrAdmin(booking.userId, req.user)) {
            return res.status(403).json({ error: 'Not your booking' });
        }

        const qrCode = await getQRCode(booking.id);

        if (!qrCode) {
            // Generate QR code if it doesn't exist
            const newQrCode = await generateQRCode(booking);
            return res.json({ success: true, qrCode: newQrCode });
        }

        res.json({ success: true, qrCode });
    } catch (error) {
        console.error('QR fetch error:', error.message);
        res.status(500).json({ error: 'Failed to get QR code' });
    }
});

// POST /api/qrcode/checkin — Check-in using QR code data
router.post('/checkin', authenticate, async (req, res) => {
    try {
        const { qrData } = req.body;

        if (!qrData) {
            return res.status(400).json({ error: 'qrData is required' });
        }

        const booking = await checkInWithQRCode(qrData, req.user.id);

        res.json({
            success: true,
            message: 'Successfully checked in',
            booking
        });
    } catch (error) {
        console.error('QR check-in error:', error.message);
        res.status(400).json({ error: 'Check-in failed. Please try again.' });
    }
});

// POST /api/qrcode/checkin/admin — Admin: Check-in a user using their booking ID
router.post('/checkin/admin', authenticate, async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'faculty') {
            return res.status(403).json({ error: 'Only admins and faculty can perform admin check-in' });
        }

        const { bookingId } = req.body;

        if (!bookingId) {
            return res.status(400).json({ error: 'bookingId is required' });
        }

        const booking = await prisma.booking.findUnique({
            where: { id: parseInt(bookingId) },
            include: { resource: true },
        });

        if (!booking) {
            return res.status(404).json({ error: 'Booking not found' });
        }

        if (booking.status !== 'CONFIRMED') {
            return res.status(400).json({ error: 'Can only check in to confirmed bookings' });
        }

        if (booking.checkedIn) {
            return res.status(400).json({ error: 'Already checked in' });
        }

        const updated = await prisma.booking.update({
            where: { id: booking.id },
            data: { checkedIn: true },
            include: { resource: true, user: true },
        });

        res.json({
            success: true,
            message: 'User checked in successfully',
            booking: updated
        });
    } catch (error) {
        console.error('Admin check-in error:', error.message);
        res.status(500).json({ error: 'Failed to check in' });
    }
});

// GET /api/qrcode/stats — Get QR code check-in statistics (admin only)
router.get('/stats', authenticate, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only admins can view stats' });
        }

        const total = await prisma.booking.count();
        const checkedIn = await prisma.booking.count({ where: { checkedIn: true } });
        const notCheckedIn = await prisma.booking.count({ where: { checkedIn: false } });

        res.json({
            success: true,
            stats: {
                total,
                checkedIn,
                notCheckedIn,
                checkInRate: total > 0 ? ((checkedIn / total) * 100).toFixed(2) + '%' : '0%'
            }
        });
    } catch (error) {
        console.error('QR stats error:', error.message);
        res.status(500).json({ error: 'Failed to get stats' });
    }
});

module.exports = router;
