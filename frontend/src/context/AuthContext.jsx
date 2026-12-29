import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/auth/me`);
      setUser(data);
    } catch (error) {
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const { data } = await axios.post(`${API_BASE_URL}/auth/login`, { email, password });
    localStorage.setItem('token', data.token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
    setUser(data);
    return data;
  };

  const register = async (userData) => {
    const { data } = await axios.post(`${API_BASE_URL}/auth/register`, userData);
    // If backend returns a token directly (legacy), log in; otherwise await email OTP verification
    if (data.token) {
      localStorage.setItem('token', data.token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
      setUser(data);
    }
    return data;
  };

  const verifyEmail = async (email, code) => {
    const { data } = await axios.post(`${API_BASE_URL}/auth/verify-email`, { email, code });
    if (data.token) {
      localStorage.setItem('token', data.token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
      setUser(data);
    }
    return data;
  };

  const resendVerification = async (email) => {
    const { data } = await axios.post(`${API_BASE_URL}/auth/resend-verification`, { email });
    return data;
  };

  const forgotPassword = async (email) => {
    const { data } = await axios.post(`${API_BASE_URL}/auth/forgot-password`, { email });
    return data;
  };

  const resetPassword = async (email, code, newPassword) => {
    const { data } = await axios.post(`${API_BASE_URL}/auth/reset-password`, {
      email,
      code,
      newPassword,
    });
    return data;
  };

  const updateProfile = async (profileData) => {
    const { data } = await axios.put(`${API_BASE_URL}/auth/profile`, profileData);
    if (data.token) {
      localStorage.setItem('token', data.token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
    }
    setUser(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        verifyEmail,
        resendVerification,
        forgotPassword,
        resetPassword,
        updateProfile,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
