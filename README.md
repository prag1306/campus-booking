# 🏛️ UniBook Campus — Facility Booking System

A full-stack campus resource booking platform built for universities. Students, faculty, and administrators can discover, reserve, and manage campus facilities — rooms, labs, courts, and equipment — with real-time availability, recurring bookings, waitlists, QR code check-in, and an admin analytics dashboard.

## ✨ Features

### Core Booking
- **Resource Catalog** — Browse rooms, labs, courts, and equipment with search, filters, and capacity info
- **Real-time Availability** — Interactive 30-minute slot calendar showing booked/available/full status
- **Booking Management** — Create, modify, and cancel bookings with conflict detection
- **Email Notifications** — Automated reminders, approval notifications, and waitlist promotions

### Advanced Features
- **📅 Recurring Bookings** — Create weekly, bi-weekly, or monthly patterns for an entire semester
- **⏳ Waitlist Management** — Automatic queuing when slots are full, with auto-promotion on cancellations
- **📱 QR Code Check-in** — Contactless check-in with downloadable QR codes and time-window validation
- **🔗 Resource Dependencies** — Define required/optional links between resources (e.g., projector → room)
- **📲 Progressive Web App** — Installable on mobile with offline caching via service worker

### Admin Dashboard
- **Analytics** — Booking counts, peak hours, resource utilization, department usage
- **Approval Workflow** — Approve or reject bookings for high-demand resources
- **No-Show Tracking** — Scan for no-shows, track repeat offenders, ban/unban users
- **Resource CRUD** — Create, update, and delete campus resources

### User Roles
| Role | Permissions |
|------|-------------|
| **Student** | Browse, book, join waitlist, check in, manage own bookings |
| **Faculty** | Same as student + priority access |
| **Admin** | Full access + approve/reject + analytics + user management |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 19, Vite 7, React Router v7 |
| **Styling** | Vanilla CSS design system with CSS variables |
| **Backend** | Node.js, Express 4 |
| **Database** | PostgreSQL with Prisma ORM |
| **Auth** | JWT tokens, bcryptjs password hashing |
| **Email** | Nodemailer (Ethereal in dev, SMTP in production) |
| **QR Codes** | `qrcode` npm package |
| **Scheduling** | `node-cron` for automated reminders and no-show scans |

---

## 🚀 Installation & Setup

### Prerequisites
- **Node.js** 16+ and npm
- **PostgreSQL** running locally or remotely

### 1. Clone the repository
```bash
git clone <repository-url>
cd campus-booking-system
```

### 2. Configure environment variables
```bash
cp .env.example campus-backend/.env
```
Edit `campus-backend/.env` with your database credentials:
```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/campus_booking?schema=public"
JWT_SECRET="your-secure-random-string"
PORT=5001
```

### 3. Install dependencies
```bash
# Backend
cd campus-backend && npm install

# Frontend
cd ../campus-client && npm install
```

### 4. Set up the database
```bash
cd campus-backend
npx prisma db push      # Create tables
node seed.js             # Seed sample data
```

### 5. Start the application
```bash
# Terminal 1 — Backend
cd campus-backend && npm start

# Terminal 2 — Frontend
cd campus-client && npm run dev
```

### 6. Access the app
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5001

### Demo Accounts
| Email | Password | Role |
|-------|----------|------|
| `admin@unibook.edu` | `admin123` | Admin |
| `student@unibook.edu` | `student123` | Student |
| `faculty@unibook.edu` | `faculty123` | Faculty |

---

## 📡 API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login and receive JWT |
| GET | `/api/auth/me` | Get current user profile |

### Resources
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/resources` | List resources (filters: type, search, minCapacity) |
| GET | `/api/resources/:id` | Get resource with dependencies |
| POST | `/api/resources` | Create resource (admin) |
| PUT | `/api/resources/:id` | Update resource (admin) |
| DELETE | `/api/resources/:id` | Delete resource (admin) |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/resources/:id/availability?date=YYYY-MM-DD` | Slot availability |
| POST | `/api/bookings` | Create booking (auto-waitlists if full) |
| GET | `/api/bookings/my` | List user's bookings |
| PUT | `/api/bookings/:id` | Modify booking |
| PUT | `/api/bookings/:id/cancel` | Cancel booking |
| POST | `/api/bookings/:id/checkin` | Check in to booking |

### Recurring Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/recurring` | Create recurring pattern |
| GET | `/api/recurring/my` | List user's recurring bookings |
| PUT | `/api/recurring/:id` | Update pattern |
| DELETE | `/api/recurring/:id` | Delete pattern and all bookings |
| POST | `/api/recurring/:id/cancel-future` | Cancel future occurrences |

### Waitlist
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/waitlist` | Join waitlist for a slot |
| GET | `/api/waitlist/my` | List user's waitlist entries |
| DELETE | `/api/waitlist/:id` | Leave waitlist |

### QR Codes
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/qrcode/booking/:id` | Get QR code for booking |
| POST | `/api/qrcode/checkin` | Check in via QR scan |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | Dashboard analytics |
| GET | `/api/admin/bookings` | All bookings with filters |
| PUT | `/api/admin/bookings/:id/status` | Approve/reject booking |
| POST | `/api/admin/no-shows/scan` | Scan for no-shows |
| GET | `/api/admin/no-shows` | List no-show users |
| PUT | `/api/admin/users/:id/ban` | Ban/unban user |

All endpoints except auth require a JWT token in the `Authorization: Bearer <token>` header.

---

## 📁 Project Structure

```
campus-booking-system/
├── campus-backend/
│   ├── middleware/auth.js        # JWT auth + role middleware
│   ├── routes/
│   │   ├── auth.js               # Register, login, profile
│   │   ├── bookings.js           # CRUD + availability + check-in
│   │   ├── resources.js          # Resource CRUD
│   │   ├── recurring.js          # Recurring booking patterns
│   │   ├── waitlist.js           # Waitlist queue management
│   │   ├── qrcode.js             # QR generation + verification
│   │   ├── admin.js              # Analytics + approvals + no-shows
│   │   └── dependencies.js       # Resource dependency management
│   ├── services/
│   │   ├── email.js              # Nodemailer integration
│   │   ├── recurring.js          # Recurring pattern generation
│   │   ├── waitlist.js           # Auto-promotion logic
│   │   └── qrcode.js             # QR code generation + check-in
│   ├── prisma/schema.prisma      # Database schema (7 models)
│   ├── seed.js                   # Sample data seeder
│   └── server.js                 # Express app entry point
├── campus-client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ResourceCatalog.jsx
│   │   │   ├── ResourceDetail.jsx
│   │   │   ├── AvailabilityCalendar.jsx
│   │   │   ├── MyBookings.jsx
│   │   │   ├── RecurringBookingsManager.jsx
│   │   │   ├── WaitlistManager.jsx
│   │   │   ├── AdminDashboard.jsx
│   │   │   └── Auth.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── api.js                # Axios instance with JWT
│   │   ├── App.jsx               # Router setup
│   │   └── App.css               # Design system (1100+ lines)
│   └── public/
│       ├── manifest.json         # PWA manifest
│       └── sw.js                 # Service worker
├── .gitignore
├── .env.example
└── README.md
```

---

## 🔐 Security

- **Password hashing** — bcryptjs with 10 salt rounds
- **JWT authentication** — 24-hour expiry tokens
- **Role-based access control** — Student, Faculty, Admin
- **Input validation** — All routes validate required fields
- **Error sanitization** — Generic error messages to clients; raw errors logged server-side only
- **Environment variables** — Secrets stored in `.env`, excluded from version control via `.gitignore`

---

## 📝 License

This project is proprietary to the institution.
