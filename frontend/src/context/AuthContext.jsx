import { createContext, useContext, useState, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

function getInitialUser() {
    const token = localStorage.getItem('accessToken');
    const userData = localStorage.getItem('user');
    if (token && userData) {
        try {
            return JSON.parse(userData);
        } catch {
            localStorage.clear();
        }
    }
    return null;
}

 
export function AuthProvider({ children }) {
    const [user, setUser] = useState(getInitialUser);
    const [loading] = useState(false);

    const login = useCallback(async (email, password) => {
        const res = await authAPI.login({ email, password });
        const { accessToken, refreshToken, user: userInfo } = res.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        localStorage.setItem('user', JSON.stringify(userInfo));
        setUser(userInfo);
        return res.data;
    }, []);

    const register = useCallback(async (data) => {
        const res = await authAPI.register(data);
        const { accessToken, refreshToken, user: userInfo } = res.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        localStorage.setItem('user', JSON.stringify(userInfo));
        setUser(userInfo);
        return res.data;
    }, []);

    const logout = useCallback(() => {
        localStorage.clear();
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout, isAuthenticated: !!user }}>
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
}
