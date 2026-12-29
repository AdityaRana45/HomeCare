import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('homecare_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState(() => localStorage.getItem('homecare_token') || null);

  const saveAuth = (userData, authToken) => {
    localStorage.setItem('homecare_user', JSON.stringify(userData));
    localStorage.setItem('homecare_token', authToken);
    setUser(userData);
    setToken(authToken);
  };

  const updateUser = useCallback((userData) => {
    const serialized = JSON.stringify(userData);
    setUser((prev) => {
      if (JSON.stringify(prev) === serialized) {
        return prev;
      }
      localStorage.setItem('homecare_user', serialized);
      return userData;
    });
  }, []);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    api
      .get('/user')
      .then((res) => {
        if (active && res.data) {
          updateUser(res.data);
        }
      })
      .catch((err) => {
        if (active && err.response?.status === 401) {
          localStorage.removeItem('homecare_user');
          localStorage.removeItem('homecare_token');
          setUser(null);
          setToken(null);
        }
      });
    return () => {
      active = false;
    };
  }, [token, updateUser]);

  const logout = async () => {
    try {
      if (token) {
        await api.post('/logout');
      }
    } catch {
      // Clear local session even if token already expired
    } finally {
      localStorage.removeItem('homecare_user');
      localStorage.removeItem('homecare_token');
      setUser(null);
      setToken(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, saveAuth, updateUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
