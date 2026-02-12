const axios = require('axios');

const API_URL = 'http://localhost:5001/api';
let token = '';
let resourceId = 0;
let bookingId = 0;

async function runTests() {
    try {
        console.log('🚀 Starting Verification...');

        // 1. Health Check
        try {
            const health = await axios.get(`${API_URL}/health`);
            console.log('✅ Health Check:', health.data.status);
        } catch (e) {
            console.error('❌ Health Check Failed:', e.message);
            process.exit(1);
        }

        // 2. Register/Login (Student)
        const email = `teststudent_${Date.now()}@unibook.edu`;
        const password = 'password123';

        try {
            await axios.post(`${API_URL}/auth/register`, {
                name: 'Test Student',
                email,
                password,
                role: 'student',
                department: 'CS'
            });
            console.log('✅ Registered Student');
        } catch (e) {
            console.error('❌ Registration Failed:', e.response?.data || e.message);
        }

        try {
            const login = await axios.post(`${API_URL}/auth/login`, { email, password });
            token = login.data.token;
            console.log('✅ Login Successful');
        } catch (e) {
            console.error('❌ Login Failed:', e.response?.data || e.message);
            process.exit(1);
        }

        const authHeader = { headers: { Authorization: `Bearer ${token}` } };

        // 3. Get Resources
        try {
            const resources = await axios.get(`${API_URL}/resources?type=LAB`, authHeader);
            if (resources.data.data.length > 0) {
                resourceId = resources.data.data[0].id;
                console.log(`✅ Fetched Resources (Found ID: ${resourceId})`);
            } else {
                console.warn('⚠️ No resources found to test booking.');
                return;
            }
        } catch (e) {
            console.error('❌ Fetch Resources Failed:', e.response?.data || e.message);
        }

        // 4. Check Availability
        try {
            const today = new Date().toISOString().split('T')[0];
            const avail = await axios.get(`${API_URL}/resources/${resourceId}/availability?date=${today}`, authHeader);
            console.log('✅ Checked Availability:', avail.data.slots.length, 'slots found');
        } catch (e) {
            console.error('❌ Availability Check Failed:', e.response?.data || e.message);
        }

        // 5. Create Booking
        try {
            const now = new Date();
            // Start next hour
            now.setMinutes(0, 0, 0);
            now.setHours(now.getHours() + 1);
            const startTime = now.toISOString();
            const endTime = new Date(now.getTime() + 30 * 60000).toISOString();

            const booking = await axios.post(`${API_URL}/bookings`, {
                resourceId,
                startTime,
                endTime,
                notes: 'Verification Test'
            }, authHeader);

            bookingId = booking.data.booking?.id || booking.data.waitlistEntry?.id; // Handle waitlist case
            console.log(`✅ Booking Created (ID: ${bookingId}, Status: ${booking.data.booking?.status || 'WAITLIST'})`);
        } catch (e) {
            console.error('❌ Create Booking Failed:', e.response?.data || e.message);
        }

        // 6. Get My Bookings
        try {
            const myBookings = await axios.get(`${API_URL}/bookings/my`, authHeader);
            console.log('✅ Fetched User Bookings:', myBookings.data.data.length);
        } catch (e) {
            console.error('❌ Fetch My Bookings Failed:', e.response?.data || e.message);
        }

        console.log('✨ Verification Complete!');
    } catch (err) {
        console.error('❌ Unexpected Error:', err);
    }
}

runTests();
