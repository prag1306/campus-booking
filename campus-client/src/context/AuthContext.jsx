import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const savedToken = localStorage.getItem('unibook_token');
        const savedUser = localStorage.getItem('unibook_user');
        if (savedToken && savedUser) {
            setToken(savedToken);
            setUser(JSON.parse(savedUser));
        }
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        const res = await api.post('/auth/login', { email, password });
        const { token: tk, user: u } = res.data;
        setToken(tk);
        setUser(u);
        localStorage.setItem('unibook_token', tk);
        localStorage.setItem('unibook_user', JSON.stringify(u));
        return u;
    };

    const register = async (data) => {
        const res = await api.post('/auth/register', data);
        const { token: tk, user: u } = res.data;
        setToken(tk);
        setUser(u);
        localStorage.setItem('unibook_token', tk);
        localStorage.setItem('unibook_user', JSON.stringify(u));
        return u;
    };

    const logout = () => {
        setToken(null);
        setUser(null);
        localStorage.removeItem('unibook_token');
        localStorage.removeItem('unibook_user');
    };

    return (
        <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
