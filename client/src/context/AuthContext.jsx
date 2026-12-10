import React, { createContext, useContext, useState, useEffect } from 'react';
import { loginUser, registerUser, logoutUser, getCurrentUserProfile } from '../services/authService';

const AuthContext = createContext(null);

const TOKEN_STORAGE_KEY = 'fixit_token';
const ROLE_STORAGE_KEY = 'fixit_role';
const USER_STORAGE_KEY = 'fixit_user';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '');
  const [role, setRole] = useState(() => localStorage.getItem(ROLE_STORAGE_KEY) || '');
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (err) {
      return null;
    }
  });
  const [isInitializing, setIsInitializing] = useState(true);

  const persistSession = (nextToken, nextRole, nextUser) => {
    const resolvedRole = nextRole || (nextUser && nextUser.role) || '';
    setToken(nextToken || '');
    setRole(resolvedRole);
    setUser(nextUser || null);

    if (nextToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }

    if (resolvedRole) {
      localStorage.setItem(ROLE_STORAGE_KEY, resolvedRole);
    } else {
      localStorage.removeItem(ROLE_STORAGE_KEY);
    }

    if (nextUser) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  };

  useEffect(() => {
    let active = true;

    async function hydrateUser() {
      if (!token) {
        if (active) setIsInitializing(false);
        return;
      }

      try {
        const profile = await getCurrentUserProfile(token);
        const normalizedUser = profile && profile.user ? profile.user : profile;
        if (active && normalizedUser) {
          persistSession(token, normalizedUser.role || role, normalizedUser);
        }
      } catch (err) {
        if (active && (err.status === 401 || err.status === 403)) {
          persistSession('', '', null);
        }
      } finally {
        if (active) setIsInitializing(false);
      }
    }

    hydrateUser();

    return () => {
      active = false;
    };
  }, []);

  const login = async (credentials) => {
    const data = await loginUser(credentials);
    const nextToken = data.token || '';
    const nextUser = data.user || null;
    const nextRole = data.role || (nextUser && nextUser.role) || '';
    persistSession(nextToken, nextRole, nextUser);
    return data;
  };

  const register = async (formData) => {
    const data = await registerUser(formData);
    if (data && data.token) {
      const nextUser = data.user || null;
      const nextRole = data.role || (nextUser && nextUser.role) || formData.role || 'customer';
      persistSession(data.token, nextRole, nextUser);
    }
    return data;
  };

  const logout = () => {
    if (token) logoutUser(token).catch(() => {}); // tell the server, then delete the token locally
    persistSession('', '', null);
  };

  const value = {
    token,
    role,
    user,
    setUser: (nextUser) => persistSession(token, (nextUser && nextUser.role) || role, nextUser),
    isAuthenticated: Boolean(token),
    isInitializing,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}