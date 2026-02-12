const express = require('express');
const { authenticate, requireRole, prisma } = require('../middleware/auth');

const router = express.Router();

// GET /api/resources/:id/dependencies — Get resource dependencies
router.get('/:id/dependencies', async (req, res) => {
    try {
        const resourceId = parseInt(req.params.id);

        const dependencies = await prisma.resourceDependency.findMany({
            where: { resourceId },
            include: { dependsOn: true },
            orderBy: { isRequired: 'desc' },
        });

        const dependedOnBy = await prisma.resourceDependency.findMany({
            where: { dependsOnId: resourceId },
            include: { resource: true },
        });

        res.json({ success: true, dependencies, dependedOnBy });
    } catch (error) {
        console.error('Get dependencies error:', error.message);
        res.status(500).json({ error: 'Failed to get dependencies' });
    }
});

// POST /api/resources/:id/dependencies — Add a dependency (admin only)
router.post('/:id/dependencies', authenticate, requireRole('admin'), async (req, res) => {
    try {
        const { dependsOnId, isRequired } = req.body;
        const resourceId = parseInt(req.params.id);

        if (!dependsOnId) {
            return res.status(400).json({ error: 'dependsOnId is required' });
        }

        if (resourceId === parseInt(dependsOnId)) {
            return res.status(400).json({ error: 'A resource cannot depend on itself' });
        }

        // Verify both resources exist
        const [resource, dependsOn] = await Promise.all([
            prisma.resource.findUnique({ where: { id: resourceId } }),
            prisma.resource.findUnique({ where: { id: parseInt(dependsOnId) } }),
        ]);

        if (!resource || !dependsOn) {
            return res.status(404).json({ error: 'One or both resources not found' });
        }

        const dependency = await prisma.resourceDependency.create({
            data: {
                resourceId,
                dependsOnId: parseInt(dependsOnId),
                isRequired: isRequired !== undefined ? isRequired : true,
            },
            include: { resource: true, dependsOn: true },
        });

        res.json({ success: true, dependency });
    } catch (error) {
        if (error.code === 'P2002') {
            return res.status(409).json({ error: 'This dependency already exists' });
        }
        console.error('Add dependency error:', error.message);
        res.status(500).json({ error: 'Failed to add dependency' });
    }
});

// DELETE /api/resources/:id/dependencies/:depId — Remove a dependency (admin only)
router.delete('/:id/dependencies/:depId', authenticate, requireRole('admin'), async (req, res) => {
    try {
        await prisma.resourceDependency.delete({
            where: { id: parseInt(req.params.depId) },
        });
        res.json({ success: true, message: 'Dependency removed' });
    } catch (error) {
        console.error('Remove dependency error:', error.message);
        res.status(500).json({ error: 'Failed to remove dependency' });
    }
});

module.exports = router;
