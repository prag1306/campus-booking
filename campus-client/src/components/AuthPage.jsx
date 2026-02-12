import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [form, setForm] = useState({ email: '', password: '', name: '', role: 'student', department: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login, register } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            if (isLogin) {
                await login(form.email, form.password);
            } else {
                await register(form);
            }
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.error || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    const toggleTab = (loginMode) => {
        setIsLogin(loginMode);
        setError('');
        setForm({ email: '', password: '', name: '', role: 'student', department: '' });
    };

    return (
        <div className="auth-page">
            <div className="auth-container">
                <div className="auth-header">
                    <div className="auth-logo">🎓</div>
                    <h1>UniBook Campus</h1>
                    <p>Campus Facility Booking System</p>
                </div>

                <div className="auth-tabs">
                    <div className="auth-tabs">
                        <button id="btn-toggle-login" className={`auth-tab ${isLogin ? 'active' : ''}`} onClick={() => toggleTab(true)}>Sign In</button>
                        <button id="btn-toggle-register" className={`auth-tab ${!isLogin ? 'active' : ''}`} onClick={() => toggleTab(false)}>Register</button>
                    </div>
                </div>

                {error && <div className="auth-error">{error}</div>}

                <form onSubmit={handleSubmit} className="auth-form">
                    {!isLogin && (
                        <>
                            <div className="form-group">
                                <label>Full Name</label>
                                <input id="input-name" type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="John Doe" />
                            </div>
                            <div className="form-group">
                                <label>Role</label>
                                <select id="select-role" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                                    <option value="student">Student</option>
                                    <option value="faculty">Faculty</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Department</label>
                                <input id="input-department" type="text" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} placeholder="Computer Science" />
                            </div>
                        </>
                    )}
                    <div className="form-group">
                        <label>Email</label>
                        <input id="input-email" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@unibook.edu" />
                    </div>
                    <div className="form-group">
                        <label>Password</label>
                        <input id="input-password" type="password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
                    </div>
                    <button id="btn-submit-auth" type="submit" className="btn-primary btn-auth" disabled={loading}>
                        {loading ? '...' : isLogin ? 'Sign In' : 'Create Account'}
                    </button>
                </form>

                {isLogin && (
                    <div className="auth-demo-creds">
                        <p><strong>Demo Credentials:</strong></p>
                        <div id="btn-demo-admin" className="demo-cred" onClick={() => setForm({ ...form, email: 'admin@unibook.edu', password: 'admin123' })}>
                            👔 Admin: admin@unibook.edu / admin123
                        </div>
                        <div id="btn-demo-student" className="demo-cred" onClick={() => setForm({ ...form, email: 'student@unibook.edu', password: 'student123' })}>
                            🎒 Student: student@unibook.edu / student123
                        </div>
                        <div id="btn-demo-faculty" className="demo-cred" onClick={() => setForm({ ...form, email: 'faculty@unibook.edu', password: 'faculty123' })}>
                            🧑‍🏫 Faculty: faculty@unibook.edu / faculty123
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
