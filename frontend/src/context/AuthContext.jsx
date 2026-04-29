import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const OWNER_PIN = '1234'; // Change this to your desired PIN

export const AuthProvider = ({ children }) => {
  const [role, setRole] = useState(() => localStorage.getItem('userRole') || null);

  const loginAsOwner = (pin) => {
    if (pin === OWNER_PIN) {
      setRole('owner');
      localStorage.setItem('userRole', 'owner');
      return true;
    }
    return false;
  };

  const loginAsEmployee = () => {
    setRole('employee');
    localStorage.setItem('userRole', 'employee');
  };

  const logout = () => {
    setRole(null);
    localStorage.removeItem('userRole');
  };

  return (
    <AuthContext.Provider value={{ role, loginAsOwner, loginAsEmployee, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);