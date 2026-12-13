import { createContext, useContext, useEffect, useState } from 'react';
import { apiGet, apiPost, getToken, setToken } from './api.js';

const AuthContext = createContext({ user: undefined, signup: async () => {}, signin: async () => {}, signout: async () => {} });

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    let alive = true;
    apiGet('/api/auth/me')
      .then((payload) => {
        if (!alive) return;
        setUser(payload.user || null);
        if (!payload.user) setToken(null);
      })
      .catch(() => alive && setUser(null));
    return () => {
      alive = false;
    };
  }, []);

  const signup = async (payload) => {
    const result = await apiPost('/api/auth/signup', payload);
    setToken(result.token);
    setUser(result.user);
    return result.user;
  };

  const signin = async (payload) => {
    const result = await apiPost('/api/auth/signin', payload);
    setToken(result.token);
    setUser(result.user);
    return result.user;
  };

  const signout = async () => {
    try {
      await apiPost('/api/auth/signout');
    } finally {
      setToken(null);
      setUser(null);
    }
  };

  return <AuthContext.Provider value={{ user, signup, signin, signout }}>{children}</AuthContext.Provider>;
}
