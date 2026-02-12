const express = require('express');
const { authenticate, requireRole, prisma } = require('../middleware/auth');

const router = express.Router();

// GET /api/resources — List all (with optional filters)
router.get('/', async (req, res) => {
    try {
        const { type, search, minCapacity } = req.query;
        const where = {};

        if (type) where.type = type;
        if (minCapacity) where.capacity = { gte: parseInt(minCapacity) };
        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
                { location: { contains: search, mode: 'insensitive' } },
            ];
        }

        const resources = await prisma.resource.findMany({
            where,
            orderBy: { name: 'asc' },
        });
        res.json({ success: true, data: resources });
    } catch (error) {
        console.error('Fetch resources error:', error.message);
        res.status(500).json({ error: 'Failed to fetch resources' });
    }
});

// GET /api/resources/:id/availability?date=YYYY-MM-DD
const { getResourceAvailability } = require('../services/availability');

router.get('/:id/availability', async (req, res) => {
    try {
        const dateStr = req.query.date;
        if (!dateStr) return res.status(400).json({ error: 'date query param required (YYYY-MM-DD)' });

        const result = await getResourceAvailability(parseInt(req.params.id), dateStr);
        res.json({ success: true, date: dateStr, resourceId: parseInt(req.params.id), ...result });
    } catch (error) {
        console.error('Availability error:', error.message);
        if (error.message === 'Resource not found') return res.status(404).json({ error: error.message });
        res.status(500).json({ error: 'Failed to get availability' });
    }
});

// GET /api/resources/:id — Single resource with dependencies
router.get('/:id', async (req, res) => {
    try {
        const resource = await prisma.resource.findUnique({
            where: { id: parseInt(req.params.id) },
            include: {
                dependencies: { include: { dependsOn: true } },
                dependedOnBy: { include: { resource: true } },
            },
        });
        if (!resource) return res.status(404).json({ error: 'Resource not found' });
        res.json({ success: true, data: resource });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch resource' });
    }
});

// POST /api/resources — Admin create
router.post('/', authenticate, requireRole('admin'), async (req, res) => {
    try {
        const { name, type, capacity, location, description, photoUrl, requiresApproval } = req.body;
        if (!name || !type) return res.status(400).json({ error: 'Name and type are required' });

        const resource = await prisma.resource.create({
            data: {
                name,
                type: type.toUpperCase(),
                capacity: parseInt(capacity) || 30,
                location: location || '',
                description: description || '',
                photoUrl: photoUrl || '',
                requiresApproval: requiresApproval || false,
            },
        });
        res.json({ success: true, data: resource });
    } catch (error) {
        console.error('Create resource error:', error.message);
        res.status(500).json({ error: 'Failed to create resource' });
    }
});

// PUT /api/resources/:id — Admin update
router.put('/:id', authenticate, requireRole('admin'), async (req, res) => {
    try {
        const { name, type, capacity, location, description, photoUrl, requiresApproval } = req.body;
        const resource = await prisma.resource.update({
            where: { id: parseInt(req.params.id) },
            data: {
                ...(name && { name }),
                ...(type && { type: type.toUpperCase() }),
                ...(capacity !== undefined && { capacity: parseInt(capacity) }),
                ...(location !== undefined && { location }),
                ...(description !== undefined && { description }),
                ...(photoUrl !== undefined && { photoUrl }),
                ...(requiresApproval !== undefined && { requiresApproval }),
            },
        });
        res.json({ success: true, data: resource });
    } catch (error) {
        console.error('Update resource error:', error.message);
        res.status(500).json({ error: 'Failed to update resource' });
    }
});

// DELETE /api/resources/:id — Admin delete
router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
    try {
        await prisma.booking.deleteMany({ where: { resourceId: parseInt(req.params.id) } });
        await prisma.resource.delete({ where: { id: parseInt(req.params.id) } });
        res.json({ success: true, message: 'Resource deleted' });
    } catch (error) {
        console.error('Delete resource error:', error.message);
        res.status(500).json({ error: 'Failed to delete resource' });
    }
});

module.exports = router;
