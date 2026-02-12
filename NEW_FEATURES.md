# Campus Booking System - New Features Documentation

## Overview

This document describes three major new features added to the Campus Booking System:

1. **Recurring Bookings** - Support for repeating bookings (weekly lab sessions, regular meetings, etc.)
2. **Waitlist Management** - Automatic queue for fully booked slots
3. **QR Code Check-in** - Contactless check-in using QR codes

---

## 1. Recurring Bookings

### What It Does

Recurring bookings allow users to create patterns that automatically generate multiple individual bookings. Perfect for:
- Weekly lab sessions
- Regular study group meetings
- Recurring class rooms bookings
- Sports court reservations

### How to Use

#### Creating a Recurring Booking

1. **Navigate** to "Recurring" in the main menu
2. **Select a resource** (lab, room, equipment, etc.)
3. **Choose time** (start and end times for each occurrence)
4. **Set frequency**:
   - **Weekly**: Every 7 days on the selected day
   - **Bi-weekly**: Every 14 days on the selected day
   - **Monthly**: Same date each month
5. **Pick day of week** (applies to Weekly and Bi-weekly)
6. **Set date range**: When the pattern starts and ends
7. **Add notes** (optional) - e.g., "Weekly Physics Lab"
8. **Click "Create Recurring Booking"**

The system will automatically generate all individual bookings within your date range.

#### Managing Recurring Bookings

- **View your patterns**: All active recurring bookings appear in the Recurring section
- **See generated bookings**: Each pattern shows the next 5 bookings it created
- **Delete a pattern**: Removes all future bookings instantly
- **Cancel specific instances**: Use "My Bookings" to cancel individual occurrences

### Backend API

**Create Recurring Booking**
```
POST /api/recurring
Body: {
  resourceId: number,
  startTime: "HH:MM",        // Time of day (e.g., "09:00")
  endTime: "HH:MM",          // Time of day (e.g., "10:00")
  recurrenceType: "WEEKLY" | "BIWEEKLY" | "MONTHLY",
  recurDay: 0-6,             // 0=Sunday, 1=Monday, etc.
  startDate: "YYYY-MM-DD",
  endDate: "YYYY-MM-DD",
  notes: "Optional notes"
}
```

**Get User's Recurring Bookings**
```
GET /api/recurring/my
Returns: { success: true, data: [RecurringBookings...] }
```

**Delete Recurring Pattern**
```
DELETE /api/recurring/:id
```

**Cancel Future Bookings from Pattern**
```
PUT /api/recurring/:id/cancel-future
Body: { fromDate: "YYYY-MM-DD" }
```

---

## 2. Waitlist Management

### What It Does

When a resource is fully booked, users can join a waitlist. When someone cancels, the next person in line is automatically offered the spot.

### How It Works

1. **User tries to book** a fully booked slot
2. **System detects** no available spots
3. **User is auto-added** to the waitlist (if they agree)
4. **User gets position**: e.g., "#2 on waitlist"
5. **When someone cancels**: The first person on the list is automatically promoted
6. **Automatic notification**: Email sent to promoted user
7. **User has 24 hours** to confirm (future feature)

### Booking Capacity

Each resource has a **capacity limit** (default: 30 people). The system:
- Tracks confirmed bookings against this capacity
- Shows available spots per slot
- Marks slots as "FULL" when capacity is reached
- Allows additional booking attempts on full slots (adds to waitlist)

### User Interface

**Trying to Book a Full Slot**
- Red message: "Time slot conflicts or is full"
- Option to "Join Waitlist"
- Shows your position: "#3 on waitlist"

**Waitlist Page** (`/waitlist`)
- Lists all waitlist entries
- Shows position in queue
- Can leave waitlist anytime
- Notified when promoted

### Backend API

**Join Waitlist**
```
POST /api/waitlist
Body: {
  resourceId: number,
  startTime: ISO datetime,
  endTime: ISO datetime
}
Returns: { success: true, waitlistEntry: {...}, position: 3 }
```

**Get User's Waitlist Entries**
```
GET /api/waitlist/my
Returns: { success: true, data: [WaitlistEntries...] }
```

**Get Waitlist for Specific Slot**
```
GET /api/waitlist/slot/:resourceId?start=ISO&end=ISO
```

**Leave Waitlist**
```
DELETE /api/waitlist/:id
```

**Admin: Accept Waitlist User**
```
POST /api/waitlist/:id/accept
Returns: { success: true, booking: {...} }
```

**Auto-Promote Next in Line**
```
POST /api/waitlist/auto-promote?resourceId=&start=ISO&end=ISO
(Triggered automatically when a booking is cancelled)
```

### Availability Calendar

The availability display now shows:
- **Available slots**: Green with "X/Y" (spots available/capacity)
- **Selected slots**: Blue
- **Full slots**: Yellow with "⏳" (waitlist available)
- **Booked slots**: Red

---

## 3. QR Code Check-in

### What It Does

Generate QR codes for bookings that can be scanned for contactless check-in. Perfect for:
- Laboratory sessions
- Equipment checkout
- Facility access
- Event attendance

### How It Works

1. **User makes booking** → QR code auto-generated
2. **User downloads QR** from My Bookings page
3. **At facility**: Staff scans QR code
4. **Alternative**: User taps "Check In" within facility
5. **Check-in is recorded** with timestamp
6. **Admin dashboard** shows check-in statistics

### User Experience

**In My Bookings**
1. Go to "My Bookings"
2. Find confirmed booking
3. Click **"📱 QR Code"** button
4. See large QR code
5. Options:
   - **Download QR** (for printing/display)
   - **Manual Check-in** (tap "Check In" button)
   - **Share** QR (show on phone at facility)

**QR Code Timing**
- Can check in **15 minutes before** booking starts
- Can check in up to **30 minutes after** booking ends
- Prevents early check-in errors and accommodates delays

### Admin Check-in

Admins/faculty can check-in users:
```
POST /api/qrcode/checkin/admin
Body: { bookingId: number }
```

Perfect for marking attendance without scanning.

### Backend API

**Generate QR Code for Booking**
```
GET /api/qrcode/booking/:bookingId
Returns: { success: true, qrCode: { qrData: "data:image/png;base64,..." } }
```

**Check-in Using QR Code**
```
POST /api/qrcode/checkin
Body: { qrData: "JSON encoded booking data" }
Returns: { success: true, message: "...", booking: {...} }
```

**Admin Check-in**
```
POST /api/qrcode/checkin/admin
Body: { bookingId: number }
```

**Get Check-in Statistics** (Admin)
```
GET /api/qrcode/stats
Returns: {
  stats: {
    total: number,
    checkedIn: number,
    notCheckedIn: number,
    checkInRate: "XX%"
  }
}
```

### QR Code Data

Each QR code encodes:
```json
{
  "bookingId": 123,
  "userId": 456,
  "resourceId": 789,
  "startTime": "2026-02-15T09:00:00.000Z",
  "endTime": "2026-02-15T10:00:00.000Z",
  "timestamp": "2026-02-15T08:55:00.000Z"
}
```

---

## Database Schema Changes

### New Tables

**RecurringBooking**
- Stores recurring booking patterns
- Links to User and Resource
- Contains frequency, dates, and day-of-week info

**Waitlist**
- Tracks waitlisted users per time slot
- Maintains queue position
- Unique constraint: one entry per user per slot

**QRCode**
- Links to Booking (one-to-one)
- Stores Base64-encoded QR image
- Auto-generated on booking creation

### Field Changes

**Booking Model**
- Added `recurringBookingId` (optional FK)
- Added relation to RecurringBooking
- Added relation to QRCode

**User Model**
- Added `recurringBookings` relation
- Added `waitlistEntries` relation

**Resource Model**
- Added `recurringBookings` relation
- Added `waitlistEntries` relation

---

## Email Notifications

### New Email Scenarios

1. **Promoted from Waitlist**
   - Subject: "✅ Spot Available — UniBook Campus"
   - Sent when user moves from waitlist to confirmed
   - Includes booking details

2. **Existing Emails Still Sent**
   - Booking confirmations
   - Cancellation notices
   - Booking reminders (1 hour before)

---

## Admin Features

### New Admin Endpoints

**Accept Waitlist User**
```
POST /api/waitlist/:id/accept
Only: Admin, Faculty
```

**Get Check-in Statistics**
```
GET /api/qrcode/stats
Only: Admin
View overall check-in rate and numbers
```

**Manual Admin Check-in**
```
POST /api/qrcode/checkin/admin
Only: Admin, Faculty
Mark users as checked in manually
```

---

## Frontend Routes

| Route | Component | Purpose |
|-------|-----------|---------|
| `/` | ResourceCatalog | Browse and select resources |
| `/resource/:id` | ResourceDetail | View availability, make booking |
| `/my-bookings` | MyBookings | View & manage bookings, QR codes, check-in |
| `/recurring` | RecurringBookingsManager | Create & manage recurring patterns |
| `/waitlist` | WaitlistManager | Manage waitlist entries |
| `/admin` | AdminDashboard | Admin functions (existing) |

---

## Important Notes

### Data Integrity

- Recurring pattern deletion cascades to all child bookings
- Waitlist automatically reorders positions when entries are removed
- QR codes are regenerated if needed but typically persistent
- Capacity limits are enforced at booking creation

### Performance Considerations

- Recurring bookings generation is instantaneous for < 1 year
- Waitlist position updates are atomic (single operation)
- QR code generation uses efficient library (optimized)

### Security

- QR codes are unique per booking
- Check-in window prevents unauthorized early access
- Waitlist operations require authentication
- All admin operations audit-logged (future enhancement)

---

## Configuration

### Environment Variables (if needed)

```
DATABASE_URL="postgresql://..."  # Already set
SMTP_HOST="..."                  # Email configuration
```

### Capacity Management

Modify resource capacity in admin panel:
- Default capacity: 30 people per resource
- Can be overridden per resource
- Affects waitlist behavior

---

## Troubleshooting

### Problem: QR Code Not Generating

**Solution**: Check backend logs, ensure `qrcode` package installed
```bash
npm list qrcode  # in campus-backend
```

### Problem: Waitlist Not Auto-Promoting

**Solution**: Verify booking cancellation triggers promotion
The system automatically promotes oncancel, but check server logs

### Problem: Recurring Bookings Not Creating

**Solution**: Check date ranges and ensure no conflicts
System silently skips conflicting dates

### Problem: Check-in Says "Outside Time Window"

**Solution**: Check-in only works 15 min before to 30 min after
Wait until correct time window

---

## Future Enhancements

Potential improvements for future versions:

1. **Waitlist Confirmation Timeout**: Auto-decline if not confirmed in 24 hrs
2. **Recurring Pattern Editing**: Modify future instances
3. **Bulk Import**: Create many recurring bookings from CSV
4. **QR Code Scanning App**: Mobile app for check-in
5. **SMS Notifications**: Alert users via SMS on promotion
6. **Analytics Dashboard**: Utilization reports

---

## Support

For issues or questions:
1. Check server logs: `npm start` output
2. Verify database migration: `npx prisma migrate status`
3. Test endpoints manually with Postman
4. Check browser console for frontend errors

---

**Last Updated**: February 2026
**Version**: 2.0.0 (with recurring, waitlist, and QR codes)
