import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, onSessionChange, refreshSession, setSession, type ApiUser, type TokenResponse } from './api';

type AuthState = {
    user: ApiUser | null;
    /** True until the first silent refresh (page load) has finished. */
    booting: boolean;
    login: (email: string, password: string) => Promise<ApiUser>;
    logout: () => Promise<void>;
    reloadUser: () => Promise<void>;
    /** Replace the cached user after a profile / PIN change returned a fresh copy. */
    updateUser: (user: ApiUser) => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<ApiUser | null>(null);
    const [booting, setBooting] = useState(true);

    useEffect(() => onSessionChange((tokens: TokenResponse | null) => setUser(tokens?.user ?? null)), []);

    // On page load the access token is gone (memory only); the refresh cookie restores the session.
    useEffect(() => {
        refreshSession().finally(() => setBooting(false));
    }, []);

    const login = useCallback(async (email: string, password: string) => {
        // No device_name: the server derives a readable one ("Chrome on Windows") from the User-Agent.
        const res = await api.post<TokenResponse>('/auth/login', { email, password });
        setSession(res.data);
        return res.data.user;
    }, []);

    const logout = useCallback(async () => {
        try {
            await api.post('/auth/logout');
        } finally {
            setSession(null, true); // also signs out other open tabs
        }
    }, []);

    const reloadUser = useCallback(async () => {
        const res = await api.get<{ data: ApiUser }>('/auth/me');
        setUser(res.data.data);
    }, []);

    const value = useMemo(
        () => ({ user, booting, login, logout, reloadUser, updateUser: setUser }),
        [user, booting, login, logout, reloadUser],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
    return ctx;
}
