require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const { initEmail, sendReminder } = require('./services/email');
const { prisma } = require('./middleware/auth');

// Route imports
const authRoutes = require('./routes/auth');
const resourceRoutes = require('./routes/resources');
const bookingRoutes = require('./routes/bookings');
const recurringRoutes = require('./routes/recurring');
const waitlistRoutes = require('./routes/waitlist');
const qrcodeRoutes = require('./routes/qrcode');
const adminRoutes = require('./routes/admin');
const dependencyRoutes = require('./routes/dependencies');

const app = express();

app.use(express.json());
app.use(cors({
  origin: true,
  credentials: true
}));

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/recurring', recurringRoutes);
app.use('/api/waitlist', waitlistRoutes);
app.use('/api/qrcode', qrcodeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/resources', dependencyRoutes);

// Availability route is now in resourceRoutes
// app.use('/api', bookingRoutes); // Removed duplicate mount

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Cron job: Send reminders 1 hour before booking starts (runs every 15 min)
cron.schedule('*/15 * * * *', async () => {
  try {
    const now = new Date();
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
    const fifteenMinLater = new Date(now.getTime() + 75 * 60 * 1000);

    const upcomingBookings = await prisma.booking.findMany({
      where: {
        status: 'CONFIRMED',
        startTime: { gte: oneHourLater, lt: fifteenMinLater },
      },
      include: { user: true, resource: true },
    });

    for (const booking of upcomingBookings) {
      sendReminder(booking.user, booking, booking.resource).catch(() => { });
    }

    if (upcomingBookings.length > 0) {
      console.log(`⏰ Sent ${upcomingBookings.length} reminder(s)`);
    }
  } catch (err) {
    console.log('⏰ Reminder cron error:', err.message);
  }
});

const PORT = process.env.PORT || 5001;

async function start() {
  await initEmail();
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📋 API docs:`);
    console.log(`   Auth:       POST /api/auth/register, /api/auth/login, GET /api/auth/me`);
    console.log(`   Resources:  GET /api/resources, GET /api/resources/:id`);
    console.log(`   Bookings:   POST /api/bookings, GET /api/bookings/my, PUT /api/bookings/:id/cancel`);
    console.log(`   Calendar:   GET /api/resources/:id/availability?date=YYYY-MM-DD`);
    console.log(`   Recurring:  POST /api/recurring, GET /api/recurring/my, DELETE /api/recurring/:id`);
    console.log(`   Waitlist:   POST /api/waitlist, GET /api/waitlist/my, DELETE /api/waitlist/:id`);
    console.log(`   QR Codes:   GET/POST /api/qrcode/booking/:id, POST /api/qrcode/checkin`);
    console.log(`   Admin:      GET /api/admin/stats, GET /api/admin/bookings`);
  });
}

start();