import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  const clearSession = useCallback(() => {
    setToken(null);
    setTokenState(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = getToken();
    if (!activeToken) {
      clearSession();
      setLoading(false);
      return null;
    }
    try {
      const data = await api.get('/auth/me');
      const currentUser = data?.user || data;
      setUser(currentUser);
      return currentUser;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setLoading(false);
    }
  }, [token, refreshUser]);

  const login = useCallback(async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    const nextToken = data?.token;
    if (!nextToken) {
      throw new Error('Login response did not include a token.');
    }
    setToken(nextToken);
    setTokenState(nextToken);
    setUser(data?.user || null);
    return data;
  }, []);

  const register = useCallback(async (name, email, password, role = 'reporter') => {
    const data = await api.post('/auth/register', { name, email, password, role });
    const nextToken = data?.token;
    if (nextToken) {
      setToken(nextToken);
      setTokenState(nextToken);
      setUser(data?.user || null);
    }
    return data;
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}