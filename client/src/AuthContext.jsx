import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { setAuthToken, setUnauthorizedHandler } from './api/request.js';
import { loginUser, registerUser } from './api/auth.js';

const STORAGE_KEY = 'readinglist_session';

function readStoredSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { token: null, user: null };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.token === 'string' && parsed.user) {
      return { token: parsed.token, user: parsed.user };
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return { token: null, user: null };
}

// Synchronously prime the request helper before any component mounts or fetches
const initialSession = readStoredSession();
if (initialSession.token) {
  setAuthToken(initialSession.token);
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(initialSession.token);
  const [user, setUser] = useState(initialSession.user);
  const [sessionMessage, setSessionMessage] = useState('');

  const persistSession = useCallback((nextToken, nextUser) => {
    setAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    if (nextToken && nextUser) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: nextToken, user: nextUser }));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const logout = useCallback(
    (reason = '') => {
      persistSession(null, null);
      setSessionMessage(reason);
    },
    [persistSession]
  );

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout('Your session has expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = async (email, password) => {
    const result = await loginUser(email, password);
    setSessionMessage('');
    persistSession(result.token, result.user);
    return result.user;
  };

  const register = async (email, password) => {
    const createdUser = await registerUser(email, password);
    return createdUser;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        logout,
        sessionMessage,
        clearSessionMessage: () => setSessionMessage('')
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
