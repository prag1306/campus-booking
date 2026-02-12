const { prisma } = require('../middleware/auth');
const { sendBookingConfirmation } = require('./email');

/**
 * Check if a time slot is fully booked (at resource capacity)
 */
async function isSlotFullyBooked(resourceId, startTime, endTime) {
    const resource = await prisma.resource.findUnique({
        where: { id: resourceId },
    });
    
    const confirmedCount = await prisma.booking.count({
        where: {
            resourceId,
            status: 'CONFIRMED',
            startTime: { lt: endTime },
            endTime: { gt: startTime },
        },
    });
    
    return confirmedCount >= resource.capacity;
}

/**
 * Add a user to the waitlist for a slot
 */
async function addToWaitlist(userId, resourceId, startTime, endTime) {
    // Get current position
    const maxPosition = await prisma.waitlist.findFirst({
        where: {
            resourceId,
            startTime: new Date(startTime),
            endTime: new Date(endTime),
        },
        orderBy: { position: 'desc' },
    });
    
    const position = (maxPosition?.position || 0) + 1;
    
    const waitlistEntry = await prisma.waitlist.create({
        data: {
            userId,
            resourceId,
            startTime: new Date(startTime),
            endTime: new Date(endTime),
            position,
        },
        include: { user: true, resource: true },
    });
    
    return waitlistEntry;
}

/**
 * Get waitlist for a specific slot
 */
async function getWaitlist(resourceId, startTime, endTime) {
    return prisma.waitlist.findMany({
        where: {
            resourceId,
            startTime: new Date(startTime),
            endTime: new Date(endTime),
        },
        include: { user: true, resource: true },
        orderBy: { position: 'asc' },
    });
}

/**
 * Promote the first user from waitlist to confirmed booking
 */
async function promoteFromWaitlist(resourceId, startTime, endTime) {
    const waitlistEntry = await prisma.waitlist.findFirst({
        where: {
            resourceId,
            startTime: new Date(startTime),
            endTime: new Date(endTime),
        },
        orderBy: { position: 'asc' },
        include: { user: true, resource: true },
    });
    
    if (!waitlistEntry) return null;
    
    // Create booking for this user
    const booking = await prisma.booking.create({
        data: {
            userId: waitlistEntry.userId,
            resourceId,
            startTime: new Date(startTime),
            endTime: new Date(endTime),
            status: 'CONFIRMED',
            notes: 'Promoted from waitlist',
        },
        include: { resource: true },
    });
    
    // Remove from waitlist
    await prisma.waitlist.delete({
        where: { id: waitlistEntry.id },
    });
    
    // Update remaining waitlist positions
    await updateWaitlistPositions(resourceId, startTime, endTime);
    
    // Send confirmation email
    sendBookingConfirmation(waitlistEntry.user, booking, waitlistEntry.resource).catch(() => {});
    
    return booking;
}

/**
 * Reorder waitlist positions after a removal
 */
async function updateWaitlistPositions(resourceId, startTime, endTime) {
    const entries = await prisma.waitlist.findMany({
        where: {
            resourceId,
            startTime: new Date(startTime),
            endTime: new Date(endTime),
        },
        orderBy: { position: 'asc' },
    });
    
    for (let i = 0; i < entries.length; i++) {
        await prisma.waitlist.update({
            where: { id: entries[i].id },
            data: { position: i + 1 },
        });
    }
}

/**
 * Remove user from waitlist
 */
async function removeFromWaitlist(waitlistId) {
    const entry = await prisma.waitlist.findUnique({
        where: { id: waitlistId },
    });
    
    if (entry) {
        await prisma.waitlist.delete({ where: { id: waitlistId } });
        await updateWaitlistPositions(entry.resourceId, entry.startTime, entry.endTime);
    }
}

/**
 * Get all waitlist entries for a user
 */
async function getUserWaitlist(userId) {
    return prisma.waitlist.findMany({
        where: { userId },
        include: { resource: true },
        orderBy: { createdAt: 'desc' },
    });
}

module.exports = {
    isSlotFullyBooked,
    addToWaitlist,
    getWaitlist,
    promoteFromWaitlist,
    updateWaitlistPositions,
    removeFromWaitlist,
    getUserWaitlist,
};
