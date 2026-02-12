import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/auth');
    };

    return (
        <nav className="navbar">
            <Link to="/" className="nav-brand">
                <span className="nav-logo">🎓</span>
                <span className="nav-title">UniBook Campus</span>
            </Link>
            <div className="nav-links">
                {user ? (
                    <>
                        <Link to="/" className="nav-link">Resources</Link>
                        <Link to="/my-bookings" className="nav-link">My Bookings</Link>
                        <Link to="/recurring" className="nav-link">Recurring</Link>
                        <Link to="/waitlist" className="nav-link">Waitlist</Link>
                        {user.role === 'admin' && (
                            <Link to="/admin" className="nav-link nav-link-admin">Admin</Link>
                        )}
                        <div className="nav-user">
                            <span className="nav-role-badge">{user.role}</span>
                            <span className="nav-username">{user.name}</span>
                            <button onClick={handleLogout} className="btn-nav-logout">Logout</button>
                        </div>
                    </>
                ) : (
                    <Link to="/auth" className="nav-link">Login</Link>
                )}
            </div>
        </nav>
    );
}
