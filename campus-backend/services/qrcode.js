const QRCode = require('qrcode');
const { prisma } = require('../middleware/auth');

/**
 * Generate QR code for a booking
 * QR code encodes: booking ID, user ID, resource ID, and timestamp
 */
async function generateQRCode(booking) {
    try {
        const qrData = JSON.stringify({
            bookingId: booking.id,
            userId: booking.userId,
            resourceId: booking.resourceId,
            startTime: booking.startTime,
            endTime: booking.endTime,
            timestamp: new Date().toISOString(),
        });
        
        // Generate QR code as data URL
        const qrImage = await QRCode.toDataURL(qrData);
        
        // Save QR code to database
        const qrCode = await prisma.qrCode.create({
            data: {
                bookingId: booking.id,
                qrData: qrImage,
            },
        });
        
        return qrCode;
    } catch (error) {
        console.error('Failed to generate QR code:', error);
        throw error;
    }
}

/**
 * Get QR code for a booking
 */
async function getQRCode(bookingId) {
    return prisma.qrCode.findUnique({
        where: { bookingId },
    });
}

/**
 * Verify QR code data (for check-in)
 */
function verifyQRData(qrData) {
    try {
        const data = JSON.parse(qrData);
        return {
            valid: true,
            bookingId: data.bookingId,
            userId: data.userId,
            resourceId: data.resourceId,
            startTime: new Date(data.startTime),
            endTime: new Date(data.endTime),
        };
    } catch (error) {
        return { valid: false, error: 'Invalid QR code data' };
    }
}

/**
 * Check-in using QR code data
 */
async function checkInWithQRCode(qrData, scannedById) {
    const verification = verifyQRData(qrData);
    
    if (!verification.valid) {
        throw new Error(verification.error);
    }
    
    const { bookingId, userId } = verification;
    
    // Verify booking exists and belongs to user
    const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: { resource: true },
    });
    
    if (!booking) {
        throw new Error('Booking not found');
    }
    
    if (booking.userId !== userId) {
        throw new Error('QR code does not match booking user');
    }
    
    if (booking.status !== 'CONFIRMED') {
        throw new Error('Can only check in to confirmed bookings');
    }
    
    if (booking.checkedIn) {
        throw new Error('Already checked in');
    }
    
    // Check if within booking time window (allow 15 min before to 30 min after)
    const now = new Date();
    const startTime = new Date(booking.startTime);
    const endTime = new Date(booking.endTime);
    const checkInWindowStart = new Date(startTime.getTime() - 15 * 60 * 1000);
    const checkInWindowEnd = new Date(endTime.getTime() + 30 * 60 * 1000);
    
    if (now < checkInWindowStart || now > checkInWindowEnd) {
        throw new Error('Check-in outside of allowed time window');
    }
    
    // Update booking
    const updated = await prisma.booking.update({
        where: { id: bookingId },
        data: { checkedIn: true },
        include: { resource: true },
    });
    
    return updated;
}

module.exports = {
    generateQRCode,
    getQRCode,
    verifyQRData,
    checkInWithQRCode,
};
