const express = require('express');
const { authenticate, requireRole, prisma } = require('../middleware/auth');
const { sendApprovalNotification, sendNoShowWarning } = require('../services/email');

const router = express.Router();

// All admin routes require admin role
router.use(authenticate, requireRole('admin'));

// --- Stats helper functions (Single Responsibility Principle) ---

async function computeBookingCounts() {
    const [totalBookings, confirmedBookings, pendingBookings, cancelledBookings, noShowBookings, totalUsers] =
        await Promise.all([
            prisma.booking.count(),
            prisma.booking.count({ where: { status: 'CONFIRMED' } }),
            prisma.booking.count({ where: { status: 'PENDING' } }),
            prisma.booking.count({ where: { status: 'CANCELLED' } }),
            prisma.booking.count({ where: { status: 'NO_SHOW' } }),
            prisma.user.count(),
        ]);
    return { totalBookings, confirmedBookings, pendingBookings, cancelledBookings, noShowBookings, totalUsers };
}

async function computePeakHours() {
    const allBookings = await prisma.booking.findMany({
        where: { status: { in: ['CONFIRMED', 'NO_SHOW'] } },
        select: { startTime: true },
    });

    const hourCounts = {};
    for (let hour = 8; hour < 22; hour++) hourCounts[hour] = 0;
    allBookings.forEach(booking => {
        const hour = new Date(booking.startTime).getHours();
        if (hourCounts[hour] !== undefined) hourCounts[hour]++;
    });

    return Object.entries(hourCounts)
        .map(([hour, count]) => ({ hour: parseInt(hour), count }))
        .sort((a, b) => b.count - a.count);
}

async function computeResourceUsage() {
    const resourceStats = await prisma.booking.groupBy({
        by: ['resourceId'],
        _count: { id: true },
        where: { status: { in: ['CONFIRMED', 'PENDING', 'NO_SHOW'] } },
    });

    const allResources = await prisma.resource.findMany();
    const resourceNameMap = {};
    allResources.forEach(resource => { resourceNameMap[resource.id] = resource.name; });

    const resourceUsage = resourceStats
        .map(stat => ({
            resourceId: stat.resourceId,
            name: resourceNameMap[stat.resourceId] || 'Unknown',
            bookings: stat._count.id,
        }))
        .sort((a, b) => b.bookings - a.bookings);

    const bookedResourceIds = resourceStats.map(stat => stat.resourceId);
    const idleResources = allResources
        .filter(resource => !bookedResourceIds.includes(resource.id))
        .map(resource => ({ id: resource.id, name: resource.name }));

    return { resourceUsage, idleResources };
}

async function computeDepartmentUsage() {
    const departmentBookings = await prisma.booking.findMany({
        where: { status: { in: ['CONFIRMED', 'NO_SHOW'] } },
        include: { user: { select: { department: true } } },
    });

    const departmentCounts = {};
    departmentBookings.forEach(booking => {
        const department = booking.user.department || 'Unspecified';
        departmentCounts[department] = (departmentCounts[department] || 0) + 1;
    });

    return Object.entries(departmentCounts)
        .map(([department, count]) => ({ department, count }))
        .sort((a, b) => b.count - a.count);
}

// GET /api/admin/stats — Dashboard analytics
router.get('/stats', async (req, res) => {
    try {
        const [counts, peakHours, resourceData, departmentUsage] = await Promise.all([
            computeBookingCounts(),
            computePeakHours(),
            computeResourceUsage(),
            computeDepartmentUsage(),
        ]);

        res.json({
            ...counts,
            peakHours,
            ...resourceData,
            departmentUsage,
        });
    } catch (error) {
        console.error('Admin stats error:', error.message);
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});


// GET /api/admin/bookings — All bookings with filters
router.get('/bookings', async (req, res) => {
    try {
        const { status, resourceId, dateFrom, dateTo } = req.query;
        const where = {};

        if (status) where.status = status;
        if (resourceId) where.resourceId = parseInt(resourceId);
        if (dateFrom || dateTo) {
            where.startTime = {};
            if (dateFrom) where.startTime.gte = new Date(dateFrom);
            if (dateTo) where.startTime.lte = new Date(dateTo);
        }

        const bookings = await prisma.booking.findMany({
            where,
            include: { resource: true, user: { select: { id: true, name: true, email: true, role: true, department: true } } },
            orderBy: { startTime: 'desc' },
        });
        res.json({ success: true, data: bookings });
    } catch (error) {
        console.error('Admin bookings error:', error.message);
        res.status(500).json({ error: 'Failed to fetch bookings' });
    }
});

// PUT /api/admin/bookings/:id/status — Approve or reject
router.put('/bookings/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        if (!['CONFIRMED', 'REJECTED'].includes(status)) {
            return res.status(400).json({ error: 'Status must be CONFIRMED or REJECTED' });
        }

        const booking = await prisma.booking.update({
            where: { id: parseInt(req.params.id) },
            data: { status },
            include: { resource: true, user: true },
        });

        sendApprovalNotification(booking.user, booking, booking.resource, status === 'CONFIRMED').catch(() => { });

        res.json({ success: true, booking });
    } catch (error) {
        console.error('Admin status update error:', error.message);
        res.status(500).json({ error: 'Failed to update status' });
    }
});

// POST /api/admin/no-shows/scan — Scan past bookings for no-shows
router.post('/no-shows/scan', async (req, res) => {
    try {
        const now = new Date();

        // Find confirmed bookings that ended >30min ago and weren't checked in
        const threshold = new Date(now.getTime() - 30 * 60 * 1000);

        const noShows = await prisma.booking.findMany({
            where: {
                status: 'CONFIRMED',
                checkedIn: false,
                endTime: { lt: threshold },
            },
            include: { user: true },
        });

        let markedCount = 0;
        for (const booking of noShows) {
            await prisma.booking.update({
                where: { id: booking.id },
                data: { status: 'NO_SHOW' },
            });

            await prisma.user.update({
                where: { id: booking.userId },
                data: { noShowCount: { increment: 1 } },
            });

            sendNoShowWarning(booking.user, booking.user.noShowCount + 1).catch(() => { });
            markedCount++;
        }

        res.json({ success: true, markedCount, message: `${markedCount} booking(s) marked as no-show` });
    } catch (error) {
        console.error('No-show scan error:', error.message);
        res.status(500).json({ error: 'No-show scan failed' });
    }
});

// GET /api/admin/no-shows — Users with high no-show counts
router.get('/no-shows', async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            where: { noShowCount: { gt: 0 } },
            select: { id: true, name: true, email: true, role: true, department: true, noShowCount: true, isBanned: true },
            orderBy: { noShowCount: 'desc' },
        });
        res.json({ success: true, data: users });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch no-show data' });
    }
});

// PUT /api/admin/users/:id/ban — Ban or unban user
router.put('/users/:id/ban', async (req, res) => {
    try {
        const { banned } = req.body;
        const user = await prisma.user.update({
            where: { id: parseInt(req.params.id) },
            data: { isBanned: banned === true },
            select: { id: true, name: true, email: true, isBanned: true, noShowCount: true },
        });
        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update user ban status' });
    }
});

module.exports = router;
