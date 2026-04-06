'use client';
import { createContext, useContext, useState, useEffect } from 'react';
import API from '@/lib/api';

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/session`, { credentials: 'include' })
      .then(r => r.json())
      .then(data => { if (data.result === 'Success') setUser(data.user); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <UserContext.Provider value={{ user, setUser, loading }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
