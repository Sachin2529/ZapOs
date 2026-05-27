import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('zapos_token');
    const savedUser = localStorage.getItem('zapos_user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Login failed');

    setToken(json.data.token);
    setUser(json.data.user);
    localStorage.setItem('zapos_token', json.data.token);
    localStorage.setItem('zapos_user', JSON.stringify(json.data.user));
    return json.data.user;
  };

  const employeeLogin = async (storeCode, pin) => {
    const res = await fetch(`${API_BASE}/api/auth/employee-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ store_code: storeCode, pin })
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Login failed');

    setToken(json.data.token);
    setUser(json.data.user);
    localStorage.setItem('zapos_token', json.data.token);
    localStorage.setItem('zapos_user', JSON.stringify(json.data.user));
    return json.data.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('zapos_token');
    localStorage.removeItem('zapos_user');
  };

  // Helper to make authenticated API calls
  const authFetch = async (url, options = {}) => {
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
      }
    });
  };

  const role = user?.role || null;
  const isOwner = role === 'owner';
  const isEmployee = role === 'employee';
  const isSuperAdmin = role === 'superadmin';

  return (
    <AuthContext.Provider value={{
      user, token, loading, role,
      isOwner, isEmployee, isSuperAdmin,
      login, employeeLogin, logout, authFetch
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);