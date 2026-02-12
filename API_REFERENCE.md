# API Quick Reference

## Authentication Header

All requests (except `/api/auth/*` and public endpoints) require:
```
Authorization: Bearer <JWT_TOKEN>
```

Get token via:
```bash
POST /api/auth/login
Body: { email, password }
Response: { token, user }
```

---

## Recurring Bookings

### Create Recurring Pattern
```http
POST /api/recurring
Authorization: Bearer TOKEN
Content-Type: application/json

{
  "resourceId": 1,
  "startTime": "09:00",
  "endTime": "10:00",
  "recurrenceType": "WEEKLY",
  "recurDay": 1,
  "startDate": "2026-02-15",
  "endDate": "2026-06-15",
  "notes": "Weekly Physics Lab"
}

Response 200:
{
  "success": true,
  "recurringBooking": { ... },
  "generatedBookings": 18,
  "bookings": [ ... ] // First 5 bookings preview
}
```

### Get All My Recurring Bookings
```http
GET /api/recurring/my
Authorization: Bearer TOKEN

Response 200:
{
  "success": true,
  "data": [
    {
      "id": 1,
      "resourceId": 1,
      "startTime": "2026-02-15T09:00:00Z",
      "endTime": "2026-02-15T10:00:00Z",
      "recurrenceType": "WEEKLY",
      "recurDay": 1,
      "startDate": "2026-02-15",
      "endDate": "2026-06-15",
      "resource": { "id": 1, "name": "Lab A" },
      "bookings": [ ... ] // Next 5 instances
    }
  ]
}
```

### Get Specific Recurring Pattern
```http
GET /api/recurring/:id
Authorization: Bearer TOKEN

Response 200:
{
  "success": true,
  "data": { ... full recurring booking with all instances ... }
}
```

### Update Recurring Pattern
```http
PUT /api/recurring/:id
Authorization: Bearer TOKEN

{
  "endDate": "2026-05-01",  // Shorten the duration
  "notes": "New notes"
}

Response 200:
{
  "success": true,
  "recurringBooking": { ... }
}
```

### Delete Recurring Pattern
```http
DELETE /api/recurring/:id
Authorization: Bearer TOKEN

Response 200:
{
  "success": true,
  "message": "Recurring booking deleted"
}
```

### Cancel Future Instances
```http
PUT /api/recurring/:id/cancel-future
Authorization: Bearer TOKEN

{
  "fromDate": "2026-04-01"
}

Response 200:
{
  "success": true,
  "cancelledCount": 12
}
```

---

## Waitlist Management

### Join Waitlist
```http
POST /api/waitlist
Authorization: Bearer TOKEN

{
  "resourceId": 1,
  "startTime": "2026-02-15T14:00:00Z",
  "endTime": "2026-02-15T15:00:00Z"
}

Response 202:
{
  "success": true,
  "waitlistEntry": {
    "id": 5,
    "userId": 10,
    "resourceId": 1,
    "startTime": "2026-02-15T14:00:00Z",
    "endTime": "2026-02-15T15:00:00Z",
    "position": 3,
    "createdAt": "2026-02-14T10:00:00Z"
  },
  "message": "You are #3 on the waitlist"
}
```

### Get My Waitlist Entries
```http
GET /api/waitlist/my
Authorization: Bearer TOKEN

Response 200:
{
  "success": true,
  "data": [
    {
      "id": 5,
      "position": 3,
      "resource": { "id": 1, "name": "Lab A" },
      "startTime": "2026-02-15T14:00:00Z",
      "endTime": "2026-02-15T15:00:00Z"
    }
  ]
}
```

### Get Waitlist for Slot (Public/Admin)
```http
GET /api/waitlist/slot/1?start=2026-02-15T14:00:00Z&end=2026-02-15T15:00:00Z
Authorization: Bearer TOKEN (optional for admin)

Response 200:
{
  "success": true,
  "data": [
    { "id": 3, "position": 1, "user": { "name": "Alice" }, ... },
    { "id": 4, "position": 2, "user": { "name": "Bob" }, ... },
    { "id": 5, "position": 3, "user": { "name": "Charlie" }, ... }
  ]
}
```

### Leave Waitlist
```http
DELETE /api/waitlist/:id
Authorization: Bearer TOKEN

Response 200:
{
  "success": true,
  "message": "Removed from waitlist"
}
```

### Admin: Accept Waitlist User
```http
POST /api/waitlist/:id/accept
Authorization: Bearer TOKEN
Role: admin or faculty

Response 200:
{
  "success": true,
  "booking": {
    "id": 50,
    "userId": 10,
    "resourceId": 1,
    "status": "CONFIRMED",
    "startTime": "2026-02-15T14:00:00Z",
    "endTime": "2026-02-15T15:00:00Z"
  }
}
```

### Auto-Promote Next (Triggered on Cancel)
```http
POST /api/waitlist/auto-promote?resourceId=1&start=2026-02-15T14:00:00Z&end=2026-02-15T15:00:00Z
Authorization: Bearer TOKEN
Role: admin

Response 200:
{
  "success": true,
  "message": "User promoted from waitlist",
  "booking": { ... }
}
```

---

## QR Code Check-in

### Get QR Code for Booking
```http
GET /api/qrcode/booking/123
Authorization: Bearer TOKEN

Response 200:
{
  "success": true,
  "qrCode": {
    "id": 5,
    "bookingId": 123,
    "qrData": "data:image/png;base64,iVBORw0KGgoAAAA...",
    "createdAt": "2026-02-14T10:00:00Z"
  }
}
```

### Generate/Regenerate QR Code
```http
POST /api/qrcode/booking/123/generate
Authorization: Bearer TOKEN

Response 200:
{
  "success": true,
  "qrCode": {
    "id": 6,
    "bookingId": 123,
    "qrData": "data:image/png;base64,..."
  }
}
```

### Check-in Using QR Code
```http
POST /api/qrcode/checkin
Authorization: Bearer TOKEN

{
  "qrData": "{\"bookingId\":123,\"userId\":10,\"resourceId\":1,\"startTime\":\"...\",\"endTime\":\"...\",\"timestamp\":\"...\"}"
}

Response 200:
{
  "success": true,
  "message": "Successfully checked in",
  "booking": {
    "id": 123,
    "checkedIn": true,
    "resource": { ... }
  }
}

Error Cases:
- 400: "Check-in outside of allowed time window"
- 400: "Already checked in"
- 400: "Can only check in to confirmed bookings"
- 404: "Booking not found"
```

### Admin: Manual Check-in
```http
POST /api/qrcode/checkin/admin
Authorization: Bearer TOKEN
Role: admin or faculty

{
  "bookingId": 123
}

Response 200:
{
  "success": true,
  "message": "User checked in successfully",
  "booking": { ... }
}
```

### Get Check-in Statistics
```http
GET /api/qrcode/stats
Authorization: Bearer TOKEN
Role: admin

Response 200:
{
  "success": true,
  "stats": {
    "total": 250,
    "checkedIn": 198,
    "notCheckedIn": 52,
    "checkInRate": "79.20%"
  }
}
```

---

## Regular Bookings (Enhanced)

### Create Booking (with Waitlist Support)
```http
POST /api/bookings
Authorization: Bearer TOKEN

{
  "resourceId": 1,
  "startTime": "2026-02-15T14:00:00Z",
  "endTime": "2026-02-15T15:00:00Z",
  "notes": "Optional notes"
}

Response 200 (Success):
{
  "success": true,
  "booking": { ... }
}

Response 202 (Waitlist Offered):
{
  "success": true,
  "status": "WAITLIST",
  "message": "Slot is fully booked. You are #3 on the waitlist.",
  "waitlistEntry": { ... }
}

Response 409 (Error):
{
  "error": "Time slot conflicts with an existing booking",
  "conflictId": 50
}
```

### Get Availability with Capacity
```http
GET /api/resources/1/availability?date=2026-02-15
Authorization: Bearer TOKEN

Response 200:
{
  "success": true,
  "date": "2026-02-15",
  "resourceId": 1,
  "resource": {
    "name": "Lab A",
    "capacity": 30
  },
  "slots": [
    {
      "startTime": "2026-02-15T08:00:00Z",
      "endTime": "2026-02-15T08:30:00Z",
      "label": "08:00",
      "status": "FREE",
      "spotsAvailable": 30,
      "capacityTotal": 30,
      "numBooked": 0
    },
    {
      "startTime": "2026-02-15T14:00:00Z",
      "endTime": "2026-02-15T14:30:00Z",
      "label": "14:00",
      "status": "FULL",
      "spotsAvailable": 0,
      "capacityTotal": 30,
      "numBooked": 30
    }
  ]
}
```

### Cancel Booking (Triggers Waitlist Promotion)
```http
PUT /api/bookings/123/cancel
Authorization: Bearer TOKEN

Response 200:
{
  "success": true,
  "booking": {
    "id": 123,
    "status": "CANCELLED",
    ...
  }
}
// Automatically promotes #1 from waitlist if exists
// Sends email notification to promoted user
```

---

## Error Response Format

All errors return:
```json
{
  "error": "Description of what went wrong"
}
```

Common HTTP Status Codes:
- **200**: Success
- **202**: Accepted (waitlist offer)
- **400**: Bad request or business logic error
- **403**: Forbidden (not authorized)
- **404**: Not found
- **409**: Conflict (duplicate/overlap)
- **500**: Server error

---

## Rate Limiting Recommendations

Implement on production:
```
/api/recurring - Max 50 creations/hour per user
/api/waitlist - Max 100 joins/hour per user
/api/qrcode - Max 200 requests/hour per user
```

---

## Testing with cURL

### Test Create Recurring
```bash
curl -X POST http://localhost:5001/api/recurring \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "resourceId": 1,
    "startTime": "09:00",
    "endTime": "10:00",
    "recurrenceType": "WEEKLY",
    "recurDay": 1,
    "startDate": "2026-02-15",
    "endDate": "2026-03-15",
    "notes": "Testing"
  }'
```

### Test Get Waitlist
```bash
curl -X GET "http://localhost:5001/api/waitlist/my" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Test Get QR Code
```bash
curl -X GET "http://localhost:5001/api/qrcode/booking/1" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## GraphQL Alternative (Future)

Consider implementing GraphQL endpoint for complex queries:
```graphql
query {
  recurringBooking(id: 1) {
    id
    resource { name }
    bookings(first: 10) {
      edges {
        node { startTime checkIn }
      }
    }
  }
  myWaitlist {
    position
    resource { name }
  }
}
```

---

## Webhook Events (Future)

Plan to emit:
```
booking.waitlisted
booking.promoted_from_waitlist
recurring.created
recurring.deleted
checkin.success
```

---

**Last Updated**: February 2026
**Version**: 2.0 API Reference
