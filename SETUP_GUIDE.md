# Getting Started with New Features

## Quick Setup

### 1. Update Dependencies

```bash
# Backend
cd campus-backend
npm install qrcode

# Frontend
cd campus-client
# No new dependencies needed - uses existing packages
```

### 2. Run Database Migration

```bash
cd campus-backend
npx prisma migrate dev --name add_recurring_waitlist_qrcode
```

This creates:
- `RecurringBooking` table
- `Waitlist` table
- `QRCode` table
- Updates Booking, User, Resource relationships

### 3. Start the Application

**Terminal 1 - Backend:**
```bash
cd campus-backend
npm start
# Runs on http://localhost:5001
```

**Terminal 2 - Frontend:**
```bash
cd campus-client
npm run dev
# Runs on http://localhost:5173
```

## First Steps

### Try Recurring Bookings

1. Login as any user
2. Go to "Recurring" tab in navbar
3. Select a resource (e.g., "Lab A")
4. Set times (9:00 AM - 10:00 AM)
5. Select "Weekly" on Monday
6. Set date range (this month)
7. Click "Create Recurring Booking"
8. Check "My Bookings" - should see multiple bookings created

### Try Waitlist

1. Create a booking for tomorrow
2. Book the same resource for the same time 30+ times (or up to capacity)
3. Try to book the same slot again
4. System should offer to add you to waitlist
5. Go to "Waitlist" tab to see your position
6. When someone cancels, you'll get an email and be promoted

### Try QR Codes

1. Go to "My Bookings"
2. Find a confirmed booking (status = "CONFIRMED")
3. Click "📱 QR Code" button
4. See the QR code
5. Option to download or share
6. Use "Check In" button to manually check in
7. Check shows "✅ Checked In" after successful check-in

## API Testing

### Using Curl

**Create Recurring Booking:**
```bash
curl -X POST http://localhost:5001/api/recurring \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "resourceId": 1,
    "startTime": "09:00",
    "endTime": "10:00",
    "recurrenceType": "WEEKLY",
    "recurDay": 1,
    "startDate": "2026-02-15",
    "endDate": "2026-03-15",
    "notes": "Weekly Lab"
  }'
```

**Get User Waitlist:**
```bash
curl -X GET http://localhost:5001/api/waitlist/my \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Get QR Code:**
```bash
curl -X GET http://localhost:5001/api/qrcode/booking/123 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Database Verification

### Check Tables Created

```bash
cd campus-backend
npx prisma studio
# Opens visual database explorer
# Look for: RecurringBooking, Waitlist, QRCode tables
```

### Run Prisma Commands

```bash
# Show current schema
npx prisma db execute --stdin < schema.prisma

# Generate Prisma client
npx prisma generate

# Reset database (⚠️ deletes all data)
npx prisma migrate reset
```

## Troubleshooting Deployment

### Issue: Migration Fails

**Solution:**
```bash
# Reset if database is corrupted
npx prisma migrate reset --force
# Then restart backend
```

### Issue: QR Code Not Generating

**Check:**
1. Verify `qrcode` package installed: `npm list qrcode`
2. Check server console for errors
3. Restart backend: `npm start`

### Issue: Waitlist Not Working

**Check:**
1. Resource has capacity set (default is 30)
2. You've booked it 30+ times
3. Check database: `npx prisma studio`

### Issue: Recurring Bookings Creating Too Many

**Check:**
1. Date range too long?
2. Switch frequency (weekly vs biweekly may overlap)
3. Delete pattern and try again with shorter range

## Test Scenarios

### Scenario 1: Set Up Weekly Lab Session

1. Resource: "Chemistry Lab"
2. Time: Monday 10:00 AM - 11:00 AM
3. Pattern: Weekly
4. Duration: 12 weeks (full semester)
5. Expected: 12 bookings created

### Scenario 2: Test Waitlist Promotion

1. Resource: "Meeting Room" (capacity: 5)
2. Create 5 confirmed bookings for same slot
3. Try to create 6th booking - should offer waitlist
4. Cancel one of the 5 - #6 should be auto-promoted
5. Check "My Bookings" - should show as CONFIRMED

### Scenario 3: QR Code Check-in

1. Create booking for today
2. Click "📱 QR Code" - download image
3. Click "Check In" button
4. Should see "✅ Checked In" badge
5. Refresh page - badge persists

## Performance Testing

### Expected Performance

- Creating 100 recurring bookings: < 2 seconds
- Promoting from waitlist: < 500ms
- Generating QR code: < 200ms
- Loading availability calendar: < 1 second

### Monitor with Network Tab

1. Open browser DevTools (F12)
2. Go to Network tab
3. Perform actions
4. Check response times
5. Red items = errors, green = success

## Next Steps

1. **Read** [NEW_FEATURES.md](./NEW_FEATURES.md) for detailed documentation
2. **Test** each feature thoroughly
3. **Configure** capacity limits for your resources  
4. **Customize** email templates if needed
5. **Deploy** to production with proper backups

## Rollback (if needed)

If you need to remove features and revert:

```bash
# Down-migrate to previous version
npx prisma migrate resolve --rolled-back 20260211105006_add_recurring_waitlist_qrcode

# Or reset everything
npx prisma migrate reset --force
```

Then rebuild UI without new components/routes.

## Support Commands

```bash
# View all available migrations
npx prisma migrate status

# Inspect database
npx prisma studio

# Check if schema is synced
npx prisma validate

# View generated types
cat node_modules/.prisma/client/index.d.ts | grep "RecurringBooking"
```

---

**Ready to go!** 🚀 Your campus booking system now has recurring bookings, waitlist management, and QR code check-in.
