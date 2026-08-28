import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMe = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await api.get('/auth/me');
          setUser(res.data.user);
        } catch {
          api.clearTokens();
          setUser(null);
        }
      }
      setLoading(false);
    };

    fetchMe();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    api.setTokens(res.data.accessToken, res.data.refreshToken);
    setUser(res.data.user);
    return res.data;
  };

  const register = async (name, email, password, role = 'student', customAvatar = null) => {
    const cleanName = typeof name === 'string' ? name.trim() : 'User';
    const autoAiAvatar = customAvatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(cleanName || email)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
    const res = await api.post('/auth/register', {
      name: cleanName,
      email,
      password,
      role,
      avatar: autoAiAvatar,
      skillsLearn: ['JavaScript', 'React', 'Python']
    });
    api.setTokens(res.data.accessToken, res.data.refreshToken);
    setUser(res.data.user);
    return res.data;
  };

  const logout = async () => {
    api.clearTokens();
    setUser(null);
  };

  const updateCurrentUser = useCallback((updatedData) => {
    setUser((prev) => (prev ? { ...prev, ...updatedData } : null));
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateCurrentUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
