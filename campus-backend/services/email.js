const nodemailer = require('nodemailer');

let transporter = null;
let testAccount = null;

// Initialize email transporter (Ethereal for dev)
async function initEmail() {
    try {
        if (process.env.SMTP_HOST) {
            // Production SMTP config
            transporter = nodemailer.createTransport({
                host: process.env.SMTP_HOST,
                port: parseInt(process.env.SMTP_PORT || '587'),
                secure: process.env.SMTP_SECURE === 'true',
                auth: {
                    user: process.env.SMTP_USER,
                    pass: process.env.SMTP_PASS,
                },
            });
            console.log('📧 Email configured with production SMTP');
        } else {
            // Dev: Ethereal test account
            testAccount = await nodemailer.createTestAccount();
            transporter = nodemailer.createTransport({
                host: 'smtp.ethereal.email',
                port: 587,
                secure: false,
                auth: {
                    user: testAccount.user,
                    pass: testAccount.pass,
                },
            });
            console.log('📧 Email configured with Ethereal test account');
            console.log(`   📬 View sent emails at: https://ethereal.email/login`);
            console.log(`   👤 User: ${testAccount.user}`);
            console.log(`   🔑 Pass: ${testAccount.pass}`);
        }
    } catch (err) {
        console.log('⚠️  Email service unavailable:', err.message);
    }
}

async function sendMail(to, subject, html) {
    if (!transporter) {
        console.log(`📧 [SKIP] Email not configured. Would send to ${to}: ${subject}`);
        return null;
    }

    try {
        const info = await transporter.sendMail({
            from: '"UniBook Campus" <noreply@unibook.campus>',
            to,
            subject,
            html,
        });

        if (testAccount) {
            console.log(`📧 Email sent! Preview: ${nodemailer.getTestMessageUrl(info)}`);
        }
        return info;
    } catch (err) {
        console.log(`📧 [ERROR] Failed to send email: ${err.message}`);
        return null;
    }
}

async function sendBookingConfirmation(user, booking, resource) {
    return sendMail(
        user.email,
        '✅ Booking Confirmed — UniBook Campus',
        `<div style="font-family:sans-serif;max-width:500px;margin:auto;padding:20px">
      <h2 style="color:#2563eb">🎓 Booking Confirmed!</h2>
      <p>Hi <strong>${user.name}</strong>,</p>
      <p>Your booking has been confirmed:</p>
      <table style="width:100%;border-collapse:collapse;margin:15px 0">
        <tr><td style="padding:8px;border-bottom:1px solid #eee"><strong>Resource</strong></td><td style="padding:8px;border-bottom:1px solid #eee">${resource.name}</td></tr>
        <tr><td style="padding:8px;border-bottom:1px solid #eee"><strong>Date</strong></td><td style="padding:8px;border-bottom:1px solid #eee">${new Date(booking.startTime).toLocaleDateString()}</td></tr>
        <tr><td style="padding:8px;border-bottom:1px solid #eee"><strong>Time</strong></td><td style="padding:8px;border-bottom:1px solid #eee">${new Date(booking.startTime).toLocaleTimeString()} — ${new Date(booking.endTime).toLocaleTimeString()}</td></tr>
        <tr><td style="padding:8px;border-bottom:1px solid #eee"><strong>Status</strong></td><td style="padding:8px;border-bottom:1px solid #eee">${booking.status}</td></tr>
      </table>
      <p style="color:#64748b;font-size:0.9em">Remember to check in when you arrive!</p>
    </div>`
    );
}

async function sendBookingCancellation(user, booking) {
    return sendMail(
        user.email,
        '❌ Booking Cancelled — UniBook Campus',
        `<div style="font-family:sans-serif;max-width:500px;margin:auto;padding:20px">
      <h2 style="color:#ef4444">Booking Cancelled</h2>
      <p>Hi <strong>${user.name}</strong>,</p>
      <p>Your booking #${booking.id} has been cancelled.</p>
    </div>`
    );
}

async function sendApprovalNotification(user, booking, resource, approved) {
    const statusText = approved ? '✅ Approved' : '❌ Rejected';
    const color = approved ? '#22c55e' : '#ef4444';
    return sendMail(
        user.email,
        `${statusText} — UniBook Campus`,
        `<div style="font-family:sans-serif;max-width:500px;margin:auto;padding:20px">
      <h2 style="color:${color}">Booking ${statusText}</h2>
      <p>Hi <strong>${user.name}</strong>,</p>
      <p>Your booking for <strong>${resource.name}</strong> has been <strong>${approved ? 'approved' : 'rejected'}</strong>.</p>
    </div>`
    );
}

async function sendReminder(user, booking, resource) {
    return sendMail(
        user.email,
        '⏰ Booking Reminder — UniBook Campus',
        `<div style="font-family:sans-serif;max-width:500px;margin:auto;padding:20px">
      <h2 style="color:#2563eb">⏰ Upcoming Booking</h2>
      <p>Hi <strong>${user.name}</strong>,</p>
      <p>Reminder: You have a booking for <strong>${resource.name}</strong> starting at <strong>${new Date(booking.startTime).toLocaleTimeString()}</strong> today.</p>
    </div>`
    );
}

async function sendNoShowWarning(user, count) {
    return sendMail(
        user.email,
        '⚠️ No-Show Warning — UniBook Campus',
        `<div style="font-family:sans-serif;max-width:500px;margin:auto;padding:20px">
      <h2 style="color:#f59e0b">⚠️ No-Show Warning</h2>
      <p>Hi <strong>${user.name}</strong>,</p>
      <p>You have <strong>${count}</strong> no-show(s) on record. After 3 no-shows, your booking privileges may be suspended.</p>
    </div>`
    );
}

module.exports = {
    initEmail,
    sendBookingConfirmation,
    sendBookingCancellation,
    sendApprovalNotification,
    sendReminder,
    sendNoShowWarning,
};
