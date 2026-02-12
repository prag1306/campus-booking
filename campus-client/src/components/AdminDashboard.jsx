import { useState, useEffect } from 'react';
import api from '../api';

export default function AdminDashboard() {
    const [stats, setStats] = useState(null);
    const [bookings, setBookings] = useState([]);
    const [noShowUsers, setNoShowUsers] = useState([]);
    const [tab, setTab] = useState('overview');
    const [statusFilter, setStatusFilter] = useState('');
    const [scanResult, setScanResult] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchAll = async () => {
        setLoading(true);
        try {
            const [statsRes, bookingsRes, noShowRes] = await Promise.all([
                api.get('/admin/stats'),
                api.get('/admin/bookings'),
                api.get('/admin/no-shows'),
            ]);
            setStats(statsRes.data);
            setBookings(bookingsRes.data.data);
            setNoShowUsers(noShowRes.data.data);
        } catch (err) {
            console.error('Failed to load admin data', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchAll(); }, []);

    const handleStatusChange = async (id, newStatus) => {
        try {
            await api.put(`/admin/bookings/${id}/status`, { status: newStatus });
            fetchAll();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to update status');
        }
    };

    const handleNoShowScan = async () => {
        try {
            const res = await api.post('/admin/no-shows/scan');
            setScanResult(res.data.message);
            fetchAll();
        } catch (err) {
            alert('Scan failed: ' + (err.response?.data?.error || err.message));
        }
    };

    const handleBan = async (userId, ban) => {
        try {
            await api.put(`/admin/users/${userId}/ban`, { banned: ban });
            fetchAll();
        } catch (err) {
            alert('Failed to update ban status');
        }
    };

    if (loading) return <div className="loading-spinner">Loading dashboard...</div>;

    const pendingBookings = bookings.filter(b => b.status === 'PENDING');
    const filteredBookings = statusFilter
        ? bookings.filter(b => b.status === statusFilter)
        : bookings;

    return (
        <div className="admin-page">
            <h1>📊 Admin Dashboard</h1>

            <div className="admin-tabs">
                {['overview', 'bookings', 'approvals', 'no-shows'].map(t => (
                    <button key={t} className={`admin-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                        {t === 'overview' && '📊 '}
                        {t === 'bookings' && '📋 '}
                        {t === 'approvals' && `✅ `}
                        {t === 'no-shows' && '🚫 '}
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                        {t === 'approvals' && pendingBookings.length > 0 && <span className="tab-badge">{pendingBookings.length}</span>}
                    </button>
                ))}
            </div>

            {/* OVERVIEW TAB */}
            {tab === 'overview' && stats && (
                <div className="admin-overview">
                    <div className="stats-grid">
                        <div className="stat-card stat-primary"><h3>Total Bookings</h3><p className="stat-number">{stats.totalBookings}</p></div>
                        <div className="stat-card stat-success"><h3>Confirmed</h3><p className="stat-number">{stats.confirmedBookings}</p></div>
                        <div className="stat-card stat-warning"><h3>Pending</h3><p className="stat-number">{stats.pendingBookings}</p></div>
                        <div className="stat-card stat-danger"><h3>No-Shows</h3><p className="stat-number">{stats.noShowBookings}</p></div>
                        <div className="stat-card"><h3>Cancelled</h3><p className="stat-number">{stats.cancelledBookings}</p></div>
                        <div className="stat-card"><h3>Total Users</h3><p className="stat-number">{stats.totalUsers}</p></div>
                    </div>

                    <div className="admin-section">
                        <h2>📈 Peak Hours</h2>
                        <div className="peak-hours-chart">
                            <div className="peak-hours-chart">
                                {stats.peakHours.map(ph => {
                                    const maxCount = Math.max(...stats.peakHours.map(p => p.count), 1);
                                    const pct = (ph.count / maxCount) * 100;
                                    return (
                                        <div key={ph.hour} className="peak-bar-row">
                                            <span className="peak-label">{String(ph.hour).padStart(2, '0')}:00</span>
                                            <div className="peak-bar-bg">
                                                <div className="peak-bar-fill" style={{ width: `${pct}%` }}></div>
                                            </div>
                                            <span className="peak-count">{ph.count}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="admin-columns">
                        <div className="admin-section">
                            <h2>🏆 Most Booked</h2>
                            {stats.resourceUsage.length === 0 ? <p>No data yet</p> : (
                                <div className="ranking-list">
                                    {stats.resourceUsage.slice(0, 5).map((r, i) => (
                                        <div key={r.resourceId} className="ranking-item">
                                            <span className="ranking-pos">{i + 1}</span>
                                            <span className="ranking-name">{r.name}</span>
                                            <span className="ranking-count">{r.bookings} bookings</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="admin-section">
                            <h2>💤 Idle Resources</h2>
                            {stats.idleResources.length === 0 ? <p>All resources are active!</p> : (
                                <div className="ranking-list">
                                    {stats.idleResources.map(r => (
                                        <div key={r.id} className="ranking-item idle">
                                            <span className="ranking-name">{r.name}</span>
                                            <span className="ranking-count">0 bookings</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="admin-section">
                            <h2>🏛️ Department Usage</h2>
                            {stats.departmentUsage.length === 0 ? <p>No data yet</p> : (
                                <div className="ranking-list">
                                    {stats.departmentUsage.map((d, i) => (
                                        <div key={d.department} className="ranking-item">
                                            <span className="ranking-pos">{i + 1}</span>
                                            <span className="ranking-name">{d.department}</span>
                                            <span className="ranking-count">{d.count} bookings</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* BOOKINGS TAB */}
            {tab === 'bookings' && (
                <div className="admin-bookings">
                    <div className="filter-bar">
                        {['', 'CONFIRMED', 'PENDING', 'CANCELLED', 'NO_SHOW', 'REJECTED'].map(s => (
                            <button key={s} className={`filter-btn ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>
                                {s || 'ALL'}
                            </button>
                        ))}
                    </div>
                    <div className="admin-table-container">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>ID</th><th>User</th><th>Resource</th><th>Date</th><th>Time</th><th>Status</th><th>Check-in</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredBookings.map(b => (
                                    <tr key={b.id}>
                                        <td>#{b.id}</td>
                                        <td><div>{b.user.name}</div><div className="table-sub">{b.user.email}</div></td>
                                        <td>{b.resource.name}</td>
                                        <td>{new Date(b.startTime).toLocaleDateString()}</td>
                                        <td>{new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} — {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                                        <td><span className={`status-badge status-${b.status.toLowerCase()}`}>{b.status}</span></td>
                                        <td>{b.checkedIn ? '✅' : '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* APPROVALS TAB */}
            {tab === 'approvals' && (
                <div className="admin-approvals">
                    <h2>Pending Approvals ({pendingBookings.length})</h2>
                    {pendingBookings.length === 0 ? (
                        <div className="empty-state"><div className="empty-icon">✅</div><p>No pending approvals</p></div>
                    ) : (
                        <div className="approval-list">
                            {pendingBookings.map(b => (
                                <div key={b.id} className="approval-card">
                                    <div className="approval-info">
                                        <h3>{b.resource.name}</h3>
                                        <div>👤 {b.user.name} ({b.user.role})</div>
                                        <div>📅 {new Date(b.startTime).toLocaleDateString()} — {new Date(b.startTime).toLocaleTimeString()} to {new Date(b.endTime).toLocaleTimeString()}</div>
                                        {b.user.department && <div>🏛️ {b.user.department}</div>}
                                    </div>
                                    <div className="approval-actions">
                                        <button className="btn-primary" onClick={() => handleStatusChange(b.id, 'CONFIRMED')}>✅ Approve</button>
                                        <button className="btn-danger" onClick={() => handleStatusChange(b.id, 'REJECTED')}>❌ Reject</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* NO-SHOWS TAB */}
            {tab === 'no-shows' && (
                <div className="admin-noshows">
                    <div className="noshow-header">
                        <h2>🚫 No-Show Tracking</h2>
                        <button className="btn-primary" onClick={handleNoShowScan}>🔍 Scan for No-Shows</button>
                    </div>
                    {scanResult && <div className="scan-result">{scanResult}</div>}

                    {noShowUsers.length === 0 ? (
                        <div className="empty-state"><div className="empty-icon">🎉</div><p>No no-show records</p></div>
                    ) : (
                        <div className="admin-table-container">
                            <table className="admin-table">
                                <thead>
                                    <tr><th>User</th><th>Email</th><th>Role</th><th>Department</th><th>No-Shows</th><th>Status</th><th>Action</th></tr>
                                </thead>
                                <tbody>
                                    {noShowUsers.map(u => (
                                        <tr key={u.id}>
                                            <td>{u.name}</td>
                                            <td>{u.email}</td>
                                            <td>{u.role}</td>
                                            <td>{u.department || '—'}</td>
                                            <td><span className={u.noShowCount >= 3 ? 'noshow-high' : ''}>{u.noShowCount}</span></td>
                                            <td>{u.isBanned ? <span className="status-badge status-no_show">BANNED</span> : <span className="status-badge status-confirmed">ACTIVE</span>}</td>
                                            <td>
                                                {u.isBanned
                                                    ? <button className="btn-secondary" onClick={() => handleBan(u.id, false)}>Unban</button>
                                                    : <button className="btn-danger" onClick={() => handleBan(u.id, true)}>Ban User</button>
                                                }
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
